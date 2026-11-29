param(
    [switch]$Fast,
    [switch]$ArmReboot,
    [string]$ExcludeConversationId
)

$ErrorActionPreference = 'Continue'
$configDir = Join-Path $env:USERPROFILE '.gemini\config'
$snapshotPath = Join-Path $configDir 'session-snapshot.json'
$snapshotTmp = Join-Path $configDir 'session-snapshot.json.tmp'
$lockPath = Join-Path $configDir 'session-restore.lock'
$restoreScript = Join-Path $configDir 'scripts\agy-session-restore.ps1'
$vbsRunner = Join-Path $configDir 'scripts\agy-silent-run.vbs'

function Read-Utf8JsonSafe([string]$Path) {
    try {
        $raw = [System.IO.File]::ReadAllText($Path, [System.Text.UTF8Encoding]::new($false))
        return ($raw | ConvertFrom-Json)
    } catch {
        return $null
    }
}

$osBootTime = [datetime]::MinValue
try {
    $osInfo = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
    if ($osInfo -and $osInfo.LastBootUpTime) {
        $osBootTime = [datetime]$osInfo.LastBootUpTime
    }
} catch {}

function Test-AgySessionFileLive($Data, [string]$FilePath, [datetime]$BootTime) {
    if (-not $Data -or -not $Data.pid) { return $false }
    if ($BootTime -gt [datetime]::MinValue -and $Data.startedAt) {
        try {
            $startedLocal = [DateTimeOffset]::FromUnixTimeMilliseconds([int64]$Data.startedAt).LocalDateTime
            if ($startedLocal -lt $BootTime) {
                Remove-Item -LiteralPath $FilePath -Force -ErrorAction SilentlyContinue
                return $false
            }
        } catch {}
    }
    $proc = Get-Process -Id ([int]$Data.pid) -ErrorAction SilentlyContinue
    if (-not $proc -or ($proc.ProcessName -notmatch '^(powershell|pwsh)$')) {
        return $false
    }
    return $true
}

# Boot / restore lock guard: never overwrite the pre-shutdown snapshot while restore is running or right after boot
if (Test-Path -LiteralPath $lockPath) {
    try {
        $lockAge = (Get-Date) - (Get-Item -LiteralPath $lockPath).LastWriteTime
        if ($lockAge.TotalMinutes -lt 5) {
            return
        }
    } catch {}
}

if ($Fast -and $osBootTime -gt [datetime]::MinValue) {
    try {
        $uptime = (Get-Date) - $osBootTime
        if ($uptime.TotalSeconds -lt 120) {
            return
        }
    } catch {}
}

function Get-AgyFlagsFromCmdLine([string]$CmdLine) {
    $flags = New-Object System.Collections.Generic.List[string]
    if (-not $CmdLine) { return @() }
    if ($CmdLine -match '(?<!\S)--dangerously-skip-permissions(?!\S)') {
        $flags.Add('--dangerously-skip-permissions')
    }
    foreach ($opt in @('--model', '--mode', '--effort', '--agent')) {
        $pattern = '(?<!\S)' + [regex]::Escape($opt) + '\s+(?:"([^"]+)"|(\S+))'
        $m = [regex]::Match($CmdLine, $pattern)
        if ($m.Success) {
            $val = if ($m.Groups[1].Success) { $m.Groups[1].Value } else { $m.Groups[2].Value }
            if ($val) {
                $flags.Add($opt)
                $flags.Add($val)
            }
        }
    }
    return [string[]]$flags.ToArray()
}

function Get-VmTmuxNames([string]$HostAlias) {
    try {
        $out = & ssh -o BatchMode=yes -o ConnectTimeout=5 $HostAlias "tmux ls -F '#{session_name}' 2>/dev/null || true" 2>$null
        if ($LASTEXITCODE -ne 0 -or -not $out) { return @() }
        $names = New-Object System.Collections.Generic.List[string]
        foreach ($line in ($out -split "`r?`n")) {
            $t = $line.Trim()
            if ($t) { $names.Add($t) }
        }
        return [string[]]$names.ToArray()
    } catch {
        return @()
    }
}

# Build live process map once for child/ancestor lookups (tunnel ownership, agy flags, ssh tabs, kriya)
$allProcs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue
$procById = @{}
$sshProcs = New-Object System.Collections.Generic.List[object]
$agyChildByPpid = @{}
$kriyaRunning = $false

foreach ($p in $allProcs) {
    $pidInt = [int]$p.ProcessId
    $procById[$pidInt] = $p
    $name = [string]$p.Name
    if ($name -ieq 'ssh.exe') {
        $sshProcs.Add($p)
    } elseif ($name -ieq 'agy.exe') {
        $ppidInt = [int]$p.ParentProcessId
        if (-not $agyChildByPpid.ContainsKey($ppidInt)) {
            $agyChildByPpid[$ppidInt] = $p
        }
    } elseif ($name -ieq 'node.exe' -and ([string]$p.CommandLine -like '*kriya-terminals-local.ts*')) {
        $kriyaRunning = $true
    }
}

# 1. Collect live SSH port-forward tunnels AND map their ancestor PIDs to detect which agy session owns a tunnel
$tunnels = New-Object System.Collections.Generic.List[object]
$seenTunnels = @{}
$tunnelAncestorPids = @{}

# 2. Also collect interactive VM tmux attach tabs (ssh.exe with -t targeting oracle/gcp)
$vmAttachTabs = New-Object System.Collections.Generic.List[object]
$seenVmAttach = @{}

foreach ($sp in $sshProcs) {
    $cmd = [string]$sp.CommandLine
    if (-not $cmd) { continue }

    if ($cmd -match '\s-(L|R)\s+') {
        $forwards = New-Object System.Collections.Generic.List[string]
        $localPorts = New-Object System.Collections.Generic.List[int]
        $matches = [regex]::Matches($cmd, '\s-(L|R)\s+(\S+)')
        foreach ($m in $matches) {
            $dirFlag = '-' + $m.Groups[1].Value
            $spec = $m.Groups[2].Value
            $forwards.Add("$dirFlag $spec")
            if ($dirFlag -eq '-L') {
                $parts = $spec -split ':'
                $pStr = if ($parts.Count -ge 4) { $parts[1] } elseif ($parts.Count -eq 3) { $parts[0] } else { '' }
                $pNum = 0
                if ([int]::TryParse($pStr, [ref]$pNum) -and $pNum -gt 0) {
                    $localPorts.Add($pNum)
                }
            }
        }
        if ($forwards.Count -gt 0) {
            $tokens = ($cmd.Trim() -split '\s+')
            $hostAlias = $tokens[$tokens.Count - 1]
            if ($hostAlias -and -not $hostAlias.StartsWith('-')) {
                # Walk ancestor chain so owning agy session gets autoContinue = true
                $curPid = [int]$sp.ProcessId
                for ($hop = 0; $hop -lt 10; $hop++) {
                    if (-not $procById.ContainsKey($curPid)) { break }
                    $tunnelAncestorPids[$curPid] = $true
                    $nextPid = [int]$procById[$curPid].ParentProcessId
                    if ($nextPid -le 0 -or $nextPid -eq $curPid) { break }
                    $curPid = $nextPid
                }

                $dedupKey = $hostAlias + '|' + ($forwards.ToArray() -join ' ')
                if (-not $seenTunnels.ContainsKey($dedupKey)) {
                    $seenTunnels[$dedupKey] = $true
                    $tunnels.Add([PSCustomObject]@{
                        host       = $hostAlias
                        forwards   = @($forwards.ToArray())
                        localPorts = @($localPorts.ToArray())
                    })
                }
            }
        }
        continue
    }

    if ($cmd -match '\s-t\s' -and ($cmd -match 'sutra-oracle|agent-micro-01\.us-west1-b\.ultra-agent-farm|129\.146\.167\.177')) {
        $vmHost = if ($cmd -match 'agent-micro-01\.us-west1-b\.ultra-agent-farm') {
            'agent-micro-01.us-west1-b.ultra-agent-farm'
        } else {
            'sutra-oracle'
        }
        $tmuxSess = ''
        $m1 = [regex]::Match($cmd, "(?:-s|attach(?:-session)?\s+-t)\s+'?([A-Za-z0-9._-]+)'?")
        if ($m1.Success) {
            $tmuxSess = $m1.Groups[1].Value
        } else {
            $m2 = [regex]::Match($cmd, "\.local/bin/cc\s+'?([A-Za-z0-9._-]+)'?")
            if ($m2.Success) {
                $tmuxSess = $m2.Groups[1].Value
            }
        }
        $attachKey = "$vmHost|$tmuxSess"
        if (-not $seenVmAttach.ContainsKey($attachKey)) {
            $seenVmAttach[$attachKey] = $true
            $vmAttachTabs.Add([PSCustomObject]@{
                host        = $vmHost
                tmuxSession = $tmuxSess
            })
        }
    }
}

# 3. Collect active local agy sessions from %TEMP%\agy-sessions\*.json
$leasesPath = Join-Path $configDir 'leases.json'
$leasesByConv = @{}
if (Test-Path -LiteralPath $leasesPath) {
    $leasesDoc = Read-Utf8JsonSafe $leasesPath
    if ($leasesDoc -and $leasesDoc.leases) {
        foreach ($l in @($leasesDoc.leases)) {
            if ($l -and $l.conversationId) {
                $k = [string]$l.conversationId
                if (-not $leasesByConv.ContainsKey($k)) {
                    $leasesByConv[$k] = New-Object System.Collections.Generic.List[object]
                }
                $leasesByConv[$k].Add($l)
            }
        }
    }
}

$sessionDir = Join-Path $env:TEMP 'agy-sessions'
$sessions = New-Object System.Collections.Generic.List[object]
$seenConvs = @{}
$nowMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

if (Test-Path $sessionDir) {
    $files = Get-ChildItem -Path $sessionDir -Filter '*.json' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending
    foreach ($f in $files) {
        $data = Read-Utf8JsonSafe $f.FullName
        if (-not (Test-AgySessionFileLive $data $f.FullName $osBootTime)) { continue }
        if (-not $data.conversationId) { continue }
        $shellPid = [int]$data.pid
        if (-not $procById.ContainsKey($shellPid)) { continue }
        $cid = [string]$data.conversationId
        if ($seenConvs.ContainsKey($cid)) { continue }
        $seenConvs[$cid] = $true

        $childAgy = if ($agyChildByPpid.ContainsKey($shellPid)) { $agyChildByPpid[$shellPid] } else { $null }
        $flags = if ($childAgy) { Get-AgyFlagsFromCmdLine ([string]$childAgy.CommandLine) } else { @() }
        $status = [string]$data.status
        $ownsTunnel = $tunnelAncestorPids.ContainsKey($shellPid)
        if ($childAgy -and $tunnelAncestorPids.ContainsKey([int]$childAgy.ProcessId)) {
            $ownsTunnel = $true
        }

        $convLeases = if ($leasesByConv.ContainsKey($cid)) { @($leasesByConv[$cid].ToArray()) } else { @() }
        $hasLease = $convLeases.Count -gt 0
        $hasTunnelLease = @($convLeases | Where-Object { $_.kind -eq 'tunnel' -or $_.kind -eq 'tmux' }).Count -gt 0
        if ($hasTunnelLease) { $ownsTunnel = $true }
        $updatedRecently = $false
        if ($data.updatedAt) {
            try {
                $updatedRecently = ($nowMs - [int64]$data.updatedAt) -le (10 * 60 * 1000)
            } catch {}
        }
        $autoContinue = ($status -eq 'working' -or $ownsTunnel -or $hasLease -or $updatedRecently) -and ($cid -ne $ExcludeConversationId)

        $sessions.Add([PSCustomObject]@{
            conversationId = $cid
            cwd            = [string]$data.cwd
            color          = [string]$data.color
            accent         = [string]$data.accent
            title          = [string]$data.title
            status         = $status
            ownsTunnel     = [bool]$ownsTunnel
            hasLease       = [bool]$hasLease
            autoContinue   = [bool]$autoContinue
            lastSummary    = [string]$data.lastSummary
            needsDecision  = [bool]$data.needsDecision
            flags          = @($flags)
        })
    }
}

# 4. Collect active local claude sessions from %TEMP%\claude-sessions\*.json
$claudeDir = Join-Path $env:TEMP 'claude-sessions'
$claudeSessions = New-Object System.Collections.Generic.List[object]
$seenClaudePids = @{}

if (Test-Path $claudeDir) {
    $cFiles = Get-ChildItem -Path $claudeDir -Filter '*.json' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending
    foreach ($cf in $cFiles) {
        $cdata = Read-Utf8JsonSafe $cf.FullName
        if (-not (Test-AgySessionFileLive $cdata $cf.FullName $osBootTime)) { continue }
        $cPid = [int]$cdata.pid
        if (-not $procById.ContainsKey($cPid)) { continue }
        if ($seenClaudePids.ContainsKey($cPid)) { continue }
        $seenClaudePids[$cPid] = $true

        $claudeSessions.Add([PSCustomObject]@{
            cwd    = [string]$cdata.cwd
            color  = [string]$cdata.color
            accent = [string]$cdata.accent
            title  = [string]$cdata.title
            status = [string]$cdata.status
        })
    }
}

# 5. Probe VM tmux sessions (or preserve previous vmTmux when -Fast)
$oracleTmux = @()
$gcpTmux = @()
if ($Fast) {
    $prevSnap = if (Test-Path -LiteralPath $snapshotPath) { Read-Utf8JsonSafe $snapshotPath } else { $null }
    if ($prevSnap -and $prevSnap.vmTmux) {
        if ($prevSnap.vmTmux.oracle) { $oracleTmux = @($prevSnap.vmTmux.oracle) }
        if ($prevSnap.vmTmux.gcp) { $gcpTmux = @($prevSnap.vmTmux.gcp) }
    }
} else {
    $oracleTmux = Get-VmTmuxNames 'sutra-oracle'
    $gcpTmux = Get-VmTmuxNames 'agent-micro-01.us-west1-b.ultra-agent-farm'
}

$snapshot = [PSCustomObject]@{
    savedAt            = (Get-Date).ToString('o')
    sutraRepoPath      = 'D:\1 - Projects\Projects\Sutra'
    kriyaLiveTerminals = [bool]$kriyaRunning
    sessions           = @($sessions.ToArray())
    claudeSessions     = @($claudeSessions.ToArray())
    vmAttachTabs       = @($vmAttachTabs.ToArray())
    sshTunnels         = @($tunnels.ToArray())
    vmTmux             = [PSCustomObject]@{
        oracle = @($oracleTmux)
        gcp    = @($gcpTmux)
    }
}

if (-not (Test-Path $configDir)) {
    $null = New-Item -ItemType Directory -Path $configDir -Force
}
$json = $snapshot | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText($snapshotTmp, $json, [System.Text.UTF8Encoding]::new($false))
Move-Item -LiteralPath $snapshotTmp -Destination $snapshotPath -Force
if ($sessions.Count -gt 0 -or $claudeSessions.Count -gt 0 -or $vmAttachTabs.Count -gt 0) {
    $backupPath = Join-Path $configDir 'session-snapshot.last-nonempty.json'
    Copy-Item -LiteralPath $snapshotPath -Destination $backupPath -Force -ErrorAction SilentlyContinue
}

$runArmed = $false
if ($ArmReboot) {
    $runKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
    if (-not (Test-Path $runKey)) {
        $null = New-Item -Path $runKey -Force
    }
    $runCmd = "wscript.exe //B //NoLogo `"$vbsRunner`" `"$restoreScript`""
    Set-ItemProperty -Path $runKey -Name 'AgySessionRestore' -Value $runCmd -ErrorAction Stop
    $runArmed = $true
}

if (-not $Fast) {
    Write-Host "Snapshot saved: $snapshotPath" -ForegroundColor Green
    Write-Host ("  Local agy sessions: {0} (autoContinue: {1})" -f $sessions.Count, (@($sessions | Where-Object { $_.autoContinue }).Count))
    Write-Host ("  Local claude sessions: {0} | VM attach tabs: {1}" -f $claudeSessions.Count, $vmAttachTabs.Count)
    Write-Host ("  SSH tunnels: {0}" -f $tunnels.Count)
    Write-Host ("  Oracle tmux: {0}" -f ($(if ($oracleTmux.Count -gt 0) { $oracleTmux -join ', ' } else { 'none' })))
    Write-Host ("  GCP tmux: {0}" -f ($(if ($gcpTmux.Count -gt 0) { $gcpTmux -join ', ' } else { 'none' })))
    Write-Host ("  Kriya Live Terminals (3002/5174): {0}" -f $kriyaRunning)
    if ($runArmed) {
        Write-Host "  Permanent Run armed: HKCU\...\Run\AgySessionRestore" -ForegroundColor Cyan
    }
}
