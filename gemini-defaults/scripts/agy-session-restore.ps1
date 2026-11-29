param(
    [switch]$DryRun,
    [ValidateSet('split', 'tabs')]
    [string]$Layout = 'split',
    [string]$SnapshotFile
)

$ErrorActionPreference = 'Continue'
$configDir = Join-Path $env:USERPROFILE '.gemini\config'
$snapshotPath = if ($SnapshotFile) { $SnapshotFile } else { Join-Path $configDir 'session-snapshot.json' }
$selftestPath = Join-Path $configDir 'post-reboot-selftest.json'
$lockPath = Join-Path $configDir 'session-restore.lock'
$tabsDir = Join-Path $configDir 'cache\restore-tabs'
$logDir = Join-Path $configDir 'logs'
$logFile = Join-Path $logDir 'session-restore.log'

if (-not (Test-Path $logDir)) {
    $null = New-Item -ItemType Directory -Path $logDir -Force
}

function Write-RestoreLog([string]$Message) {
    $line = "[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Add-Content -Path $logFile -Value $line -Encoding UTF8 -ErrorAction SilentlyContinue
    if ($DryRun) {
        Write-Host $line
    }
}

function ConvertTo-PsSingleQuoted([string]$Text) {
    return "'" + ($Text -replace "'", "''") + "'"
}

function ConvertTo-WinCmdArg([string]$Arg) {
    if ($null -eq $Arg -or $Arg -eq '') { return '""' }
    if ($Arg -notmatch '[\s"]') { return $Arg }
    $escaped = [regex]::Replace($Arg, '(\\+)"', '$1$1\"')
    $escaped = [regex]::Replace($escaped, '(\\+)$', '$1$1')
    return '"' + $escaped + '"'
}

function Get-SafeTitle([string]$RawTitle, [string]$Fallback) {
    $t = [string]$RawTitle
    if (-not $t) { return $Fallback }
    $t = ($t -replace '[^\x20-\x7E]', '')
    $t = ($t -replace '[%&|^<>"]', '').Trim()
    if (-not $t) { return $Fallback }
    if ($t.Length -gt 48) { $t = $t.Substring(0, 48).Trim() }
    return $t
}

if (-not (Test-Path $snapshotPath)) {
    Write-RestoreLog "No snapshot found at $snapshotPath. Nothing to restore."
    return
}

try {
    $raw = [System.IO.File]::ReadAllText($snapshotPath, [System.Text.UTF8Encoding]::new($false))
    $snap = $raw | ConvertFrom-Json
} catch {
    Write-RestoreLog "ERROR reading snapshot: $($_.Exception.Message)"
    return
}

$selftest = $null
if (Test-Path -LiteralPath $selftestPath) {
    try {
        $stRaw = [System.IO.File]::ReadAllText($selftestPath, [System.Text.UTF8Encoding]::new($false))
        $selftest = $stRaw | ConvertFrom-Json
    } catch {}
}

$sessions = if ($snap.sessions) { @($snap.sessions) } else { @() }
$claudeSessions = if ($snap.claudeSessions) { @($snap.claudeSessions) } else { @() }
$vmAttachTabs = if ($snap.vmAttachTabs) { @($snap.vmAttachTabs) } else { @() }
$tunnels = if ($snap.sshTunnels) { @($snap.sshTunnels) } else { @() }
$hasKriya = [bool]$snap.kriyaLiveTerminals

if ($sessions.Count -eq 0 -and $claudeSessions.Count -eq 0 -and $vmAttachTabs.Count -eq 0 -and $tunnels.Count -eq 0 -and -not $hasKriya) {
    Write-RestoreLog "Nothing open before last shutdown; skipping restore."
    return
}

Write-RestoreLog "Starting restore (DryRun=$DryRun) from snapshot savedAt=$($snap.savedAt)"

$hasAutoContinue = $false
foreach ($s in $sessions) {
    if ($s -and ($s.autoContinue -or ($selftest -and $selftest.conversationId -eq $s.conversationId))) {
        $hasAutoContinue = $true
        break
    }
}

try {
    if (-not $DryRun) {
        [System.IO.File]::WriteAllText($lockPath, (Get-Date).ToString('o'), [System.Text.UTF8Encoding]::new($false))
        # Wait briefly when starting immediately after Windows logon so explorer, desktop, and MSIX AppX settle
        $osInfo = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
        if ($osInfo -and $osInfo.LastBootUpTime) {
            $uptime = (Get-Date) - $osInfo.LastBootUpTime
            if ($uptime.TotalSeconds -lt 90) {
                Start-Sleep -Seconds 8
            }
        }
        for ($ei = 0; $ei -lt 10; $ei++) {
            if (@(Get-Process explorer -ErrorAction SilentlyContinue).Count -gt 0) {
                break
            }
            Start-Sleep -Seconds 1
        }
    }

    # 1. Restore saved SSH port-forward tunnels
    foreach ($t in $tunnels) {
        if (-not $t -or -not $t.host -or -not $t.forwards) { continue }
        $fwds = @($t.forwards) -join ' '
        $ports = @($t.localPorts)
        $alreadyListening = $false
        foreach ($p in $ports) {
            if ($p -and (Get-NetTCPConnection -LocalPort ([int]$p) -State Listen -ErrorAction SilentlyContinue)) {
                $alreadyListening = $true
                break
            }
        }
        if ($alreadyListening -and -not $DryRun) {
            Write-RestoreLog "SSH tunnel ($fwds -> $($t.host)) skipped: local port already listening."
            continue
        }
        $loopScript = "while (`$true) { ssh -N -o BatchMode=yes -o ServerAliveInterval=15 -o ServerAliveCountMax=3 -o TCPKeepAlive=yes -o ExitOnForwardFailure=yes $fwds $($t.host) 2>`$null; Start-Sleep -Seconds 2 }"
        if ($DryRun) {
            Write-RestoreLog "DRY-RUN tunnel ($($t.host)): $loopScript"
        } else {
            $pInfo = Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoProfile", "-WindowStyle", "Hidden", "-Command", $loopScript) -WindowStyle Hidden -PassThru
            Write-RestoreLog "Started SSH tunnel loop PID=$($pInfo.Id) ($fwds -> $($t.host))"
        }
    }

    # 2. Restore Kriya Live Terminals if it was running
    if ($hasKriya) {
        $repo = if ($snap.sutraRepoPath) { [string]$snap.sutraRepoPath } else { 'D:\1 - Projects\Projects\Sutra' }
        $apiUp = Get-NetTCPConnection -LocalPort 3002 -State Listen -ErrorAction SilentlyContinue
        $webUp = Get-NetTCPConnection -LocalPort 5174 -State Listen -ErrorAction SilentlyContinue
        if ($DryRun) {
            Write-RestoreLog "DRY-RUN Kriya Live Terminals in $repo (API_PORT=3002, WEB_PORT=5174)"
        } else {
            if (-not $apiUp -and (Test-Path $repo)) {
                $apiCmd = "`$env:API_PORT='3002'; Set-Location $(ConvertTo-PsSingleQuoted $repo); node --env-file-if-exists=.env apps/api/test/kriya-terminals-local.ts"
                $pApi = Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoProfile", "-WindowStyle", "Hidden", "-Command", $apiCmd) -WindowStyle Hidden -PassThru
                Write-RestoreLog "Started Kriya API PID=$($pApi.Id) on 127.0.0.1:3002"
            }
            if (-not $webUp -and (Test-Path $repo)) {
                $webCmd = "`$env:API_PORT='3002'; `$env:WEB_PORT='5174'; Set-Location $(ConvertTo-PsSingleQuoted $repo); pnpm --filter @sutra/web dev"
                $pWeb = Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoProfile", "-WindowStyle", "Hidden", "-Command", $webCmd) -WindowStyle Hidden -PassThru
                Write-RestoreLog "Started Kriya Web PID=$($pWeb.Id) on localhost:5174"
            }
        }
    }

    # 3. Use cached Oracle VM tmux sessions from snapshot (avoid blocking SSH during restore)
    $liveOracleTmux = @()
    if ($snap.vmTmux -and $snap.vmTmux.oracle) {
        $liveOracleTmux = @($snap.vmTmux.oracle)
    }
    $vmListText = if ($liveOracleTmux.Count -gt 0) { $liveOracleTmux -join ', ' } else { 'none reported' }

    # Collect already-running conversationIds so manual/double restore stays idempotent
    $osBootTime = [datetime]::MinValue
    try {
        $osInfo2 = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
        if ($osInfo2 -and $osInfo2.LastBootUpTime) {
            $osBootTime = [datetime]$osInfo2.LastBootUpTime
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

    $runningConvs = @{}
    if (-not $DryRun) {
        $sDir = Join-Path $env:TEMP 'agy-sessions'
        if (Test-Path $sDir) {
            foreach ($sf in (Get-ChildItem -Path $sDir -Filter '*.json' -ErrorAction SilentlyContinue)) {
                try {
                    $sd = [System.IO.File]::ReadAllText($sf.FullName, [System.Text.UTF8Encoding]::new($false)) | ConvertFrom-Json
                    if ((Test-AgySessionFileLive $sd $sf.FullName $osBootTime) -and $sd.conversationId) {
                        $runningConvs[[string]$sd.conversationId] = $true
                    }
                } catch {}
            }
        }
    }

    # Prepare clean restore-tabs folder when live
    if (-not $DryRun) {
        if (-not (Test-Path $tabsDir)) {
            $null = New-Item -ItemType Directory -Path $tabsDir -Force
        } else {
            Get-ChildItem -Path $tabsDir -Filter 'tab-*.ps1' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
            Get-ChildItem -Path $tabsDir -Filter 'started-*.ok' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
        }
    }

    $paneSpecs = New-Object System.Collections.Generic.List[object]
    $tabIndex = 0

    function Add-WtTabSpec([string]$TabTitle, [string]$TabColor, [string]$StartDir, [string]$ScriptBody, [string]$LogLabel) {
        $script:tabIndex++
        $idx = $script:tabIndex
        $tabScriptPath = Join-Path $tabsDir ("tab-{0}.ps1" -f $idx)
        $markerPath = Join-Path $tabsDir ("started-{0}.ok" -f $idx)
        if ($DryRun) {
            Write-RestoreLog ("DRY-RUN {0} [{1}] -> {2}: {3}" -f $LogLabel, $TabTitle, $tabScriptPath, ($ScriptBody -replace "`r?`n", "; "))
        } else {
            $fullBody = "[System.IO.File]::WriteAllText($(ConvertTo-PsSingleQuoted $markerPath), [string]`$PID, [System.Text.UTF8Encoding]::new(`$false))`r`n" + $ScriptBody + "`r`n"
            [System.IO.File]::WriteAllText($tabScriptPath, $fullBody, [System.Text.UTF8Encoding]::new($false))
        }

        $paneSpecs.Add([PSCustomObject]@{
            Index      = $idx
            TabTitle   = $TabTitle
            TabColor   = $TabColor
            StartDir   = $StartDir
            ScriptPath = $tabScriptPath
            MarkerPath = $markerPath
        })
    }

    function Format-WtPaneCmd([string]$Verb, [string]$ExtraFlags, $Spec, [bool]$IncludeTabColor) {
        $subParts = New-Object System.Collections.Generic.List[string]
        $subParts.Add($Verb)
        if ($ExtraFlags) {
            $subParts.Add($ExtraFlags)
        }
        if ($IncludeTabColor -and $Spec.TabColor) {
            $subParts.Add('--tabColor')
            $subParts.Add($Spec.TabColor)
        }
        $subParts.Add('--title')
        $subParts.Add((ConvertTo-WinCmdArg $Spec.TabTitle))
        if ($Spec.StartDir) {
            $subParts.Add('-d')
            $subParts.Add((ConvertTo-WinCmdArg $Spec.StartDir))
        }
        $subParts.Add('--')
        $subParts.Add('powershell.exe')
        $subParts.Add('-NoExit')
        $subParts.Add('-ExecutionPolicy')
        $subParts.Add('Bypass')
        $subParts.Add('-File')
        $subParts.Add((ConvertTo-WinCmdArg $Spec.ScriptPath))
        return ($subParts.ToArray() -join ' ')
    }

    # 4. Prepare interactive VM tmux attach tabs
    foreach ($vt in $vmAttachTabs) {
        if (-not $vt -or -not $vt.host) { continue }
        $vHost = [string]$vt.host
        $vSess = [string]$vt.tmuxSession
        $tabTitle = Get-SafeTitle $(if ($vSess) { "VM: $vSess" } else { "VM: $vHost" }) 'vm'
        if ($vHost -eq 'sutra-oracle' -and $vSess -like 'agy*') {
            $tabScript = "vagy -Session $(ConvertTo-PsSingleQuoted $vSess)"
        } elseif ($vSess) {
            $tabScript = "ssh -t $(ConvertTo-PsSingleQuoted $vHost) $(ConvertTo-PsSingleQuoted ('tmux new-session -A -s ' + $vSess))"
        } else {
            $tabScript = "ssh -t $(ConvertTo-PsSingleQuoted $vHost)"
        }
        Add-WtTabSpec -TabTitle $tabTitle -TabColor '' -StartDir '' -ScriptBody $tabScript -LogLabel 'VM tab'
    }

    # 5. Prepare local claude tabs
    foreach ($cs in $claudeSessions) {
        if (-not $cs) { continue }
        $cCwd = if ($cs.cwd -and (Test-Path $cs.cwd)) { [string]$cs.cwd } else { 'D:\1 - Projects\Projects\Sutra' }
        $cLeaf = Split-Path $cCwd -Leaf
        $cTitle = Get-SafeTitle ([string]$cs.title) $cLeaf
        $cColor = if ($cs.color) { [string]$cs.color } else { '' }
        $cAccent = if ($cs.accent) { [string]$cs.accent } else { '' }

        $cParts = New-Object System.Collections.Generic.List[string]
        $cParts.Add('claude')
        if ($cColor) {
            $cParts.Add('-Color')
            $cParts.Add((ConvertTo-PsSingleQuoted $cColor))
        }
        $cParts.Add('-Title')
        $cParts.Add((ConvertTo-PsSingleQuoted $cTitle))
        $cParts.Add('--continue')

        $cScript = "Set-Location $(ConvertTo-PsSingleQuoted $cCwd)`r`n" + ($cParts.ToArray() -join ' ')
        Add-WtTabSpec -TabTitle $cTitle -TabColor $cAccent -StartDir $cCwd -ScriptBody $cScript -LogLabel 'Claude tab'
    }

    # 6. Prepare local agy tabs
    foreach ($sess in $sessions) {
        if (-not $sess -or -not $sess.conversationId) { continue }
        $cid = [string]$sess.conversationId
        if (-not $DryRun -and $runningConvs.ContainsKey($cid)) {
            Write-RestoreLog "Skipped agy conv=$cid (already running in a live tab)."
            continue
        }
        $cwd = if ($sess.cwd -and (Test-Path $sess.cwd)) { [string]$sess.cwd } else { 'D:\1 - Projects\Projects\Sutra' }
        $folderLeaf = Split-Path $cwd -Leaf
        $safeTitle = Get-SafeTitle ([string]$sess.title) $folderLeaf
        $colorName = if ($sess.color) { [string]$sess.color } else { '' }
        $accentHex = if ($sess.accent) { [string]$sess.accent } else { '' }

        $agyParts = New-Object System.Collections.Generic.List[string]
        $agyParts.Add('agy')
        if ($colorName) {
            $agyParts.Add('-Color')
            $agyParts.Add((ConvertTo-PsSingleQuoted $colorName))
        }
        $agyParts.Add('-Title')
        $agyParts.Add((ConvertTo-PsSingleQuoted $safeTitle))

        foreach ($fl in @($sess.flags)) {
            $flStr = [string]$fl
            if ($flStr) {
                if ($flStr.StartsWith('-')) { $agyParts.Add($flStr) }
                else { $agyParts.Add((ConvertTo-PsSingleQuoted $flStr)) }
            }
        }

        $agyParts.Add('--conversation')
        $agyParts.Add((ConvertTo-PsSingleQuoted $cid))

        $isSelftestTarget = ($selftest -and ([string]$selftest.conversationId -eq $cid) -and $selftest.prompt)
        $shouldAutoContinue = ([bool]$sess.autoContinue) -or $isSelftestTarget
        if ($shouldAutoContinue) {
            if ($isSelftestTarget) {
                $resumePrompt = [string]$selftest.prompt
                if (-not $DryRun) {
                    Remove-Item -LiteralPath $selftestPath -Force -ErrorAction SilentlyContinue
                    Write-RestoreLog "Consumed one-shot post-reboot-selftest.json for conv=$cid"
                }
            } else {
                $resumePrompt = "PC rebooted and auto-restored this session. Active Oracle VM tmux sessions ($vmListText) kept running uninterrupted - check tmux ls on sutra-oracle, verify/reconnect to any VM work or tunnels you own, and continue where you left off."
            }
            $agyParts.Add('-i')
            $agyParts.Add((ConvertTo-PsSingleQuoted $resumePrompt))
        }

        $tabScript = "Set-Location $(ConvertTo-PsSingleQuoted $cwd)`r`n" + ($agyParts.ToArray() -join ' ')
        Add-WtTabSpec -TabTitle $safeTitle -TabColor $accentHex -StartDir $cwd -ScriptBody $tabScript -LogLabel ("WT agy tab (autoContinue={0}, conv={1})" -f $shouldAutoContinue, $cid)
    }

    # 7. Build Windows Terminal window batches (max 3 split panes per window by default, or separate tabs with -Layout tabs)
    $wtWindowBatches = New-Object System.Collections.Generic.List[string]
    if ($paneSpecs.Count -gt 0) {
        if ($Layout -eq 'tabs') {
            $tabSubs = New-Object System.Collections.Generic.List[string]
            foreach ($ps in $paneSpecs) {
                $tabSubs.Add((Format-WtPaneCmd -Verb 'new-tab' -ExtraFlags '' -Spec $ps -IncludeTabColor $true))
            }
            $tabsTarget = if (@(Get-Process WindowsTerminal -ErrorAction SilentlyContinue).Count -gt 0) { '-w 0' } else { '-w new' }
            $wtWindowBatches.Add("$tabsTarget " + ($tabSubs.ToArray() -join ' ; '))
        } else {
            $chunkIdx = 0
            for ($ci = 0; $ci -lt $paneSpecs.Count; $ci += 3) {
                $end = [Math]::Min($ci + 2, $paneSpecs.Count - 1)
                $slice = New-Object System.Collections.Generic.List[object]
                for ($j = $ci; $j -le $end; $j++) {
                    $slice.Add($paneSpecs[$j])
                }
                $chunk = $slice.ToArray()
                $cnt = $chunk.Count
                $chunkSubs = New-Object System.Collections.Generic.List[string]

                if ($cnt -eq 1) {
                    $chunkSubs.Add((Format-WtPaneCmd -Verb 'new-tab' -ExtraFlags '' -Spec $chunk[0] -IncludeTabColor $true))
                } elseif ($cnt -eq 2) {
                    $chunkSubs.Add((Format-WtPaneCmd -Verb 'new-tab' -ExtraFlags '' -Spec $chunk[0] -IncludeTabColor $true))
                    $chunkSubs.Add((Format-WtPaneCmd -Verb 'split-pane' -ExtraFlags '-V -s 0.5' -Spec $chunk[1] -IncludeTabColor $false))
                } else {
                    $chunkSubs.Add((Format-WtPaneCmd -Verb 'new-tab' -ExtraFlags '' -Spec $chunk[0] -IncludeTabColor $true))
                    $chunkSubs.Add((Format-WtPaneCmd -Verb 'split-pane' -ExtraFlags '-V -s 0.67' -Spec $chunk[1] -IncludeTabColor $false))
                    $chunkSubs.Add((Format-WtPaneCmd -Verb 'split-pane' -ExtraFlags '-V -s 0.5' -Spec $chunk[2] -IncludeTabColor $false))
                }

                $winTarget = '-w new'
                $wtWindowBatches.Add("$winTarget " + ($chunkSubs.ToArray() -join ' ; '))
                $chunkIdx++
            }
        }
    }

    # 8. Deterministic 3-stage launch:
    # Stage 1: Native Start-Process wt.exe (primary in WinSta0\Default at Windows logon)
    # Stage 2: Cold-start + cmd.exe via Win32_Process.Create (only if 0 panes started in Stage 1)
    # Stage 3: Per-pane visible powershell.exe fallback for any pane still missing started-<idx>.ok
    if ($wtWindowBatches.Count -gt 0) {
        if ($DryRun) {
            for ($bi = 0; $bi -lt $wtWindowBatches.Count; $bi++) {
                Write-RestoreLog ("DRY-RUN WT WINDOW {0}/{1} ({2} panes, layout={3}): wt.exe {4}" -f ($bi + 1), $wtWindowBatches.Count, $paneSpecs.Count, $Layout, $wtWindowBatches[$bi])
            }
        } else {
            # Stage 1: Primary Start-Process wt.exe
            for ($bi = 0; $bi -lt $wtWindowBatches.Count; $bi++) {
                try {
                    Start-Process -FilePath 'wt.exe' -ArgumentList $wtWindowBatches[$bi] -WindowStyle Normal
                    Write-RestoreLog ("Stage 1 launched WT window {0}/{1} via Start-Process wt.exe" -f ($bi + 1), $wtWindowBatches.Count)
                } catch {
                    Write-RestoreLog ("WARN: Stage 1 Start-Process wt.exe failed for window {0}/{1}: {2}" -f ($bi + 1), $wtWindowBatches.Count, $_.Exception.Message)
                }
                if ($bi -lt ($wtWindowBatches.Count - 1)) {
                    Start-Sleep -Seconds 2
                }
            }

            $startedCount = 0
            for ($p = 0; $p -lt 20; $p++) {
                Start-Sleep -Milliseconds 500
                $startedCount = @(Get-ChildItem -Path $tabsDir -Filter 'started-*.ok' -ErrorAction SilentlyContinue).Count
                if ($startedCount -ge $paneSpecs.Count) {
                    break
                }
            }
            Write-RestoreLog ("Stage 1 started count: {0}/{1}" -f $startedCount, $paneSpecs.Count)

            # Stage 2: Secondary cmd.exe -> start "" wt.exe if Stage 1 started 0 panes
            if ($startedCount -eq 0) {
                $batPath = Join-Path $tabsDir 'launch-wt.cmd'
                $batLines = New-Object System.Collections.Generic.List[string]
                $batLines.Add('@echo off')
                for ($bi = 0; $bi -lt $wtWindowBatches.Count; $bi++) {
                    if ($bi -gt 0) {
                        $batLines.Add('timeout /t 2 /nobreak >nul')
                    }
                    $batLines.Add(('start "" wt.exe ' + ($wtWindowBatches[$bi] -replace '%', '%%')))
                }
                $batContent = ($batLines.ToArray() -join "`r`n") + "`r`n"

                if (@(Get-Process WindowsTerminal -ErrorAction SilentlyContinue).Count -eq 0) {
                    $bootBat = Join-Path $tabsDir 'boot-wt.cmd'
                    [System.IO.File]::WriteAllText($bootBat, "@echo off`r`nstart `"`" wt.exe`r`n", [System.Text.UTF8Encoding]::new($false))
                    try {
                        Start-Process -FilePath 'cmd.exe' -ArgumentList ('/c "' + $bootBat + '"') -WindowStyle Hidden
                        Write-RestoreLog "Stage 2 cold-started WindowsTerminal via Start-Process cmd.exe"
                    } catch {
                        Write-RestoreLog ("WARN: Stage 2 cold-start cmd.exe failed: {0}" -f $_.Exception.Message)
                    }
                    for ($w = 0; $w -lt 12; $w++) {
                        Start-Sleep -Milliseconds 500
                        if (@(Get-Process WindowsTerminal -ErrorAction SilentlyContinue).Count -gt 0) {
                            Start-Sleep -Seconds 2
                            break
                        }
                    }
                }

                [System.IO.File]::WriteAllText($batPath, $batContent, [System.Text.UTF8Encoding]::new($false))
                $cmdLine = 'C:\Windows\System32\cmd.exe /c "' + $batPath + '"'
                $res = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmdLine } -ErrorAction SilentlyContinue
                $rv = if ($res) { $res.ReturnValue } else { 'null' }
                $pidOut = if ($res -and $res.ProcessId) { $res.ProcessId } else { 'none' }
                Write-RestoreLog "Stage 2 launched WT batch ($($paneSpecs.Count) panes across $($wtWindowBatches.Count) window(s), layout=$Layout) via cmd.exe ReturnValue=$rv ProcessId=$pidOut"

                for ($p = 0; $p -lt 16; $p++) {
                    Start-Sleep -Milliseconds 500
                    $startedCount = @(Get-ChildItem -Path $tabsDir -Filter 'started-*.ok' -ErrorAction SilentlyContinue).Count
                    if ($startedCount -ge $paneSpecs.Count) {
                        break
                    }
                }
                Write-RestoreLog ("Stage 2 started count: {0}/{1}" -f $startedCount, $paneSpecs.Count)
            }

            # Stage 3: Per-pane visible powershell.exe fallback for any pane still missing started-<idx>.ok
            $missingSpecs = @($paneSpecs | Where-Object { -not (Test-Path -LiteralPath $_.MarkerPath) })
            if ($missingSpecs.Count -gt 0) {
                Write-RestoreLog ("WARN: Stage 3 launching visible PowerShell fallback for {0}/{1} pane(s) missing started markers." -f $missingSpecs.Count, $paneSpecs.Count)
                foreach ($ms in $missingSpecs) {
                    try {
                        Start-Process -FilePath 'powershell.exe' -ArgumentList ('-NoExit -ExecutionPolicy Bypass -File "' + $ms.ScriptPath + '"') -WindowStyle Normal
                    } catch {
                        $fbCmd = 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe -NoExit -ExecutionPolicy Bypass -File "' + $ms.ScriptPath + '"'
                        $null = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $fbCmd } -ErrorAction SilentlyContinue
                    }
                    Start-Sleep -Milliseconds 500
                }
            }
        }
    }

    Write-RestoreLog "Restore sequence finished (panes=$($paneSpecs.Count), windows=$($wtWindowBatches.Count), layout=$Layout)."
}
finally {
    if (-not $DryRun) {
        Remove-Item -LiteralPath $lockPath -Force -ErrorAction SilentlyContinue
    }
}
