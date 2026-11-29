param(
    [Parameter(Position = 0)]
    [string]$Target = '1'
)

$ErrorActionPreference = 'Stop'
$nowScript = Join-Path $PSScriptRoot 'agy-now.js'
$json = (& node $nowScript --json) -join "`n"
$board = $json | ConvertFrom-Json

$candidates = @()
if ($board.waiting) { $candidates += @($board.waiting) }
if ($board.running) { $candidates += @($board.running) }

if ($candidates.Count -eq 0) {
    Write-Host 'No live agy sessions found.' -ForegroundColor Yellow
    return
}

$match = $null
$idx = 0
if ([int]::TryParse($Target, [ref]$idx) -and $idx -ge 1) {
    $match = $candidates | Where-Object { $_.index -eq $idx } | Select-Object -First 1
}
if (-not $match) {
    $match = $candidates | Where-Object { $_.color -ieq $Target } | Select-Object -First 1
}
if (-not $match) {
    $match = $candidates | Where-Object {
        ($_.title -and $_.title -like "*$Target*") -or
        ($_.conversationId -and $_.conversationId.StartsWith($Target, [System.StringComparison]::OrdinalIgnoreCase))
    } | Select-Object -First 1
}

if (-not $match) {
    Write-Host "No session matched '$Target'. Run 'agy-now' to see active sessions." -ForegroundColor Yellow
    return
}

Write-Host ""
Write-Host ("[{0}] {1}" -f $match.color, $match.title) -ForegroundColor Cyan
if ($match.goal) { Write-Host ("  Goal:   {0}" -f $match.goal) }
if ($match.lastResult) { Write-Host ("  Result: {0}" -f $match.lastResult) }
if ($match.urls -and $match.urls.Count -gt 0) { Write-Host ("  URL:    {0}" -f ($match.urls -join ' | ')) -ForegroundColor Blue }

Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

public static class AgyWinFocus {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);

    public static bool FocusTerminal(string needle1, string needle2) {
        var wtPids = new HashSet<uint>();
        foreach (var p in Process.GetProcessesByName("WindowsTerminal")) wtPids.Add((uint)p.Id);
        IntPtr best = IntPtr.Zero;
        IntPtr fallback = IntPtr.Zero;
        EnumWindows((h, l) => {
            if (!IsWindowVisible(h)) return true;
            uint pid;
            GetWindowThreadProcessId(h, out pid);
            if (!wtPids.Contains(pid)) return true;
            var sb = new StringBuilder(512);
            GetWindowText(h, sb, sb.Capacity);
            var title = sb.ToString();
            if (string.IsNullOrWhiteSpace(title)) return true;
            if (fallback == IntPtr.Zero) fallback = h;
            if ((!string.IsNullOrEmpty(needle1) && title.IndexOf(needle1, StringComparison.OrdinalIgnoreCase) >= 0) ||
                (!string.IsNullOrEmpty(needle2) && title.IndexOf(needle2, StringComparison.OrdinalIgnoreCase) >= 0)) {
                best = h;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        IntPtr target = best != IntPtr.Zero ? best : fallback;
        if (target == IntPtr.Zero) return false;
        ShowWindow(target, 9);
        return SetForegroundWindow(target);
    }
}
"@ -ErrorAction SilentlyContinue

$focused = [AgyWinFocus]::FocusTerminal([string]$match.title, [string]$match.color)
if ($focused) {
    Write-Host "Focused Windows Terminal window." -ForegroundColor Green
} else {
    Write-Host "Could not locate an open Windows Terminal window to focus." -ForegroundColor Yellow
}
