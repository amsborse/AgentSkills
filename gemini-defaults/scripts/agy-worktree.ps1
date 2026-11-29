param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Slug,
    [string]$Base = 'main',
    [string]$Title,
    [string]$Color,
    [string]$RepoPath,
    [switch]$Clean,
    [switch]$NoLaunch
)

$ErrorActionPreference = 'Stop'
$leasesScript = Join-Path $PSScriptRoot 'agy-leases.js'

function Resolve-MainRepo([string]$ExplicitPath) {
    $start = if ($ExplicitPath) { $ExplicitPath } else { (Get-Location).Path }
    $top = (& git -C $start rev-parse --show-toplevel 2>$null)
    if ($LASTEXITCODE -ne 0 -or -not $top) {
        $fallback = 'D:\1 - Projects\Projects\Sutra'
        if (Test-Path $fallback) { $top = $fallback }
        else { throw "Not inside a git repository and fallback '$fallback' not found." }
    }
    $wtLines = & git -C $top worktree list --porcelain 2>$null
    foreach ($line in $wtLines) {
        if ($line -match '^worktree\s+(.+)$') {
            return [System.IO.Path]::GetFullPath($Matches[1].Trim())
        }
    }
    return [System.IO.Path]::GetFullPath($top.Trim())
}

$cleanSlug = ($Slug.Trim() -replace '[^a-zA-Z0-9._-]+', '-').Trim('-')
if (-not $cleanSlug) {
    Write-Error 'Slug produced an empty worktree name.'
    exit 1
}

$mainRepo = Resolve-MainRepo $RepoPath
$repoName = Split-Path $mainRepo -Leaf
$parentDir = Split-Path $mainRepo -Parent
$wtDir = Join-Path $parentDir ("{0}-wt-{1}" -f $repoName, $cleanSlug)
$branch = "wt/$cleanSlug"
$displayTitle = if ($Title) { $Title } else { $cleanSlug }

if ($Clean) {
    if (-not (Test-Path $wtDir)) {
        Write-Host "Worktree directory not found: $wtDir" -ForegroundColor Yellow
        & node $leasesScript release worktree $wtDir | Out-Null
        return
    }
    $dirty = @(& git -C $wtDir status --porcelain 2>$null | Where-Object { $_ -and $_.Trim() })
    if ($dirty.Count -gt 0) {
        Write-Error ("Refusing to remove dirty worktree '{0}' ({1} uncommitted change(s)). Commit or clean first." -f $wtDir, $dirty.Count)
        exit 1
    }
    & git -C $mainRepo worktree remove $wtDir
    if ($LASTEXITCODE -ne 0) {
        Write-Error "git worktree remove failed for $wtDir"
        exit $LASTEXITCODE
    }
    & node $leasesScript release worktree $wtDir | Out-Null
    Write-Host ("Removed worktree {0} and released lease." -f $wtDir) -ForegroundColor Green
    return
}

if (-not (Test-Path $wtDir)) {
    $branchExists = $false
    & git -C $mainRepo show-ref --verify --quiet ("refs/heads/" + $branch) 2>$null
    if ($LASTEXITCODE -eq 0) { $branchExists = $true }

    if ($branchExists) {
        & git -C $mainRepo worktree add $wtDir $branch
    } else {
        & git -C $mainRepo worktree add -b $branch $wtDir $Base
    }
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed to create worktree at $wtDir"
        exit $LASTEXITCODE
    }
}

# Copy .env and any entries listed in .worktreeinclude (never overwrite existing files)
$includeEntries = New-Object System.Collections.Generic.List[string]
$includeEntries.Add('.env')
$incFile = Join-Path $mainRepo '.worktreeinclude'
if (Test-Path -LiteralPath $incFile) {
    foreach ($rawLine in (Get-Content -LiteralPath $incFile -Encoding UTF8)) {
        $line = $rawLine.Trim()
        if (-not $line -or $line.StartsWith('#')) { continue }
        if (-not $includeEntries.Contains($line)) { $includeEntries.Add($line) }
    }
}
foreach ($rel in $includeEntries) {
    $src = Join-Path $mainRepo $rel
    $dst = Join-Path $wtDir $rel
    if ((Test-Path -LiteralPath $src) -and -not (Test-Path -LiteralPath $dst)) {
        $dstParent = Split-Path $dst -Parent
        if ($dstParent -and -not (Test-Path -LiteralPath $dstParent)) {
            $null = New-Item -ItemType Directory -Path $dstParent -Force
        }
        Copy-Item -LiteralPath $src -Destination $dst -Recurse -Force -ErrorAction SilentlyContinue
    }
}

$claimArgs = @($leasesScript, 'claim', 'worktree', $wtDir, '--host', 'local', '--title', $displayTitle, '--note', $branch)
if ($Color) { $claimArgs += @('--color', $Color) }
& node @claimArgs | Out-Null

Write-Host ("Worktree ready: {0} (branch {1})" -f $wtDir, $branch) -ForegroundColor Green

if ($NoLaunch) {
    return
}

$wtExe = Get-Command wt.exe -ErrorAction SilentlyContinue
$agyCmd = "agy -Title '$($displayTitle -replace "'", "''")'"
if ($Color) { $agyCmd += " -Color '$($Color -replace "'", "''")'" }
$psCmd = "Set-Location '$($wtDir -replace "'", "''")'; $agyCmd"

if ($wtExe) {
    $targetWin = if (@(Get-Process WindowsTerminal -ErrorAction SilentlyContinue).Count -gt 0) { '-w 0' } else { '-w new' }
    Start-Process -FilePath 'wt.exe' -ArgumentList "$targetWin new-tab --title `"$displayTitle`" -d `"$wtDir`" -- powershell.exe -NoExit -Command `"$psCmd`""
} else {
    Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoExit', '-Command', $psCmd)
}
