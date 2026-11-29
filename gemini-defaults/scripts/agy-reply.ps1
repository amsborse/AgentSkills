param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Target,
    [Parameter(Mandatory = $true, Position = 1, ValueFromRemainingArguments = $true)]
    [string[]]$Message
)

$ErrorActionPreference = 'Stop'
$nowScript = Join-Path $PSScriptRoot 'agy-now.js'
$json = (& node $nowScript --json) -join "`n"
$board = $json | ConvertFrom-Json

$candidates = @()
if ($board.waiting) { $candidates += @($board.waiting) }
if ($board.running) { $candidates += @($board.running) }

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

if (-not $match -or -not $match.conversationId) {
    Write-Error "No live session with conversationId matched '$Target'."
    exit 1
}

$promptText = ($Message -join ' ').Trim()
if (-not $promptText) {
    Write-Error 'Message cannot be empty.'
    exit 1
}

$exe = (Get-Command agy -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
Write-Host ("Routing to [{0}] {1} ({2})..." -f $match.color, $match.title, $match.conversationId.Substring(0, 8)) -ForegroundColor Cyan
& $exe --conversation $match.conversationId -p $promptText
exit $LASTEXITCODE
