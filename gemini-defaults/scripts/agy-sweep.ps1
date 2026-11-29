param(
    [switch]$LocalOnly,
    [string]$RepoPath = 'D:\1 - Projects\Projects\Sutra'
)

$ErrorActionPreference = 'Continue'
$leasesScript = Join-Path $PSScriptRoot 'agy-leases.js'
$nowScript = Join-Path $PSScriptRoot 'agy-now.js'

Write-Host "`n=== AGY END-OF-DAY SWEEP ===" -ForegroundColor Cyan

# 1. Local git worktrees
Write-Host "`n[1] Local Git Worktrees" -ForegroundColor Yellow
if (Test-Path $RepoPath) {
    $wtList = & git -C $RepoPath worktree list --porcelain 2>$null
    $worktrees = New-Object System.Collections.Generic.List[object]
    $cur = $null
    foreach ($line in $wtList) {
        if ($line -match '^worktree\s+(.+)$') {
            $cur = [ordered]@{ path = $Matches[1].Trim(); branch = 'detached' }
            $worktrees.Add($cur)
        } elseif ($cur -and $line -match '^branch\s+refs/heads/(.+)$') {
            $cur.branch = $Matches[1].Trim()
        }
    }
    foreach ($w in $worktrees) {
        $dirty = @(& git -C $w.path status --porcelain 2>$null | Where-Object { $_ -and $_.Trim() }).Count
        $aheadRaw = (& git -C $w.path rev-list --count '@{u}..HEAD' 2>$null)
        $ahead = if ($LASTEXITCODE -eq 0 -and $aheadRaw) { [int]$aheadRaw.Trim() } else { 0 }
        $flags = @()
        if ($dirty -gt 0) { $flags += "$dirty dirty" }
        if ($ahead -gt 0) { $flags += "$ahead ahead" }
        $flagTxt = if ($flags.Count -gt 0) { " [" + ($flags -join ', ') + "]" } else { " [clean]" }
        $col = if ($dirty -gt 0 -or $ahead -gt 0) { 'Yellow' } else { 'Green' }
        Write-Host ("  - {0} ({1}){2}" -f $w.path, $w.branch, $flagTxt) -ForegroundColor $col
    }
} else {
    Write-Host "  Repo not found at $RepoPath" -ForegroundColor DarkGray
}

# 2. Local dev ports & SSH tunnels
Write-Host "`n[2] Local Ports & SSH Tunnels" -ForegroundColor Yellow
$ports = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in @(3001, 3002, 5173, 5174, 5175, 5176, 5177, 5178, 5179) } |
    Select-Object -ExpandProperty LocalPort -Unique | Sort-Object)
Write-Host ("  Listening dev ports: {0}" -f ($(if ($ports.Count) { $ports -join ', ' } else { 'none' })))

$tunnels = @(Get-CimInstance Win32_Process -Filter "Name='ssh.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match '\s-(L|R)\s' } |
    ForEach-Object { $_.CommandLine })
if ($tunnels.Count -gt 0) {
    foreach ($t in $tunnels) { Write-Host "  SSH tunnel: $t" -ForegroundColor Cyan }
} else {
    Write-Host "  SSH tunnels: none" -ForegroundColor DarkGray
}

# 3. Live sessions & leases
Write-Host "`n[3] Live Sessions & Leases" -ForegroundColor Yellow
$nowJson = (& node $nowScript --json 2>$null) -join "`n"
if ($nowJson) {
    $board = $nowJson | ConvertFrom-Json
    Write-Host ("  Waiting on you: {0} | Running local: {1} | Leases: {2}" -f @($board.waiting).Count, @($board.running).Count, @($board.leases).Count)
    foreach ($w in @($board.waiting)) {
        Write-Host ("    [{0}] {1} · {2} ({3})" -f $w.index, $w.color, $w.title, $w.status)
    }
}
$leaseRaw = & node $leasesScript list 2>$null
if ($leaseRaw) {
    foreach ($l in $leaseRaw) { Write-Host "  $l" -ForegroundColor DarkCyan }
}

# 4. Oracle VM compact sweep
if (-not $LocalOnly) {
    Write-Host "`n[4] Oracle VM (sutra-oracle)" -ForegroundColor Yellow
    $remoteCmd = 'free -m | awk ''NR==2{printf "RAM:%sMB avail/%sMB\n",$7,$2}''; df -BG / | awk ''NR==2{printf "DISK:%s avail\n",$4}''; echo "TMUX:"; tmux ls 2>/dev/null || echo "  none"; echo "TUNNELS:"; ps -eo pid,args | grep -E "cloudflared|shopping-share" | grep -v grep || echo "  none"; echo "REPOS:"; for d in ~/sutra* ~/swadhyay*; do [ -d "$d/.git" ] && printf "  %s [%s] dirty=%s\n" "$d" "$(git -C "$d" branch --show-current 2>/dev/null)" "$(git -C "$d" status --porcelain 2>/dev/null | wc -l)"; done'
    $out = & ssh -o BatchMode=yes -o ConnectTimeout=4 sutra-oracle $remoteCmd 2>&1
    if ($LASTEXITCODE -eq 0) {
        foreach ($line in $out) { Write-Host "  $line" }
    } else {
        Write-Host "  Oracle VM unreachable or timed out." -ForegroundColor DarkYellow
    }
}
Write-Host ""
