[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$j = [Console]::In.ReadToEnd() | ConvertFrom-Json

$esc = [char]27
function U($cp) { [char]::ConvertFromUtf32($cp) }
function C($n, $t) { "$esc[38;5;${n}m$t$esc[0m" }

$GREEN = 71; $ORANGE = 208; $RED = 167; $DIM = 238; $BLUE = 75; $YELLOW = 220; $GRAY = 245; $WHITE = 255

function Level-Color($p) {
    if ($p -ge 80) { return $RED }
    if ($p -ge 50) { return $ORANGE }
    return $GREEN
}

function Bar($p, $col) {
    $block = [string][char]0x2588
    $filled = [int][math]::Round($p / 10)
    if ($filled -gt 10) { $filled = 10 }
    if ($filled -lt 0) { $filled = 0 }
    if ($p -gt 0 -and $filled -eq 0) { $filled = 1 }
    (C $col ($block * $filled)) + (C $DIM ($block * (10 - $filled)))
}

function Remaining($r) {
    if ($null -eq $r) { return $null }
    try {
        if ($r -is [string] -and $r -notmatch '^\d+(\.\d+)?$') { $t = [DateTimeOffset]::Parse($r) }
        else { $t = [DateTimeOffset]::FromUnixTimeSeconds([long][double]$r) }
    } catch { return $null }
    $d = $t - [DateTimeOffset]::UtcNow
    if ($d.TotalSeconds -le 0) { return '0h00' }
    if ($d.TotalHours -ge 24) { return ('{0}j{1}h' -f [int]$d.Days, $d.Hours) }
    return ('{0}h{1:00}' -f [int][math]::Floor($d.TotalHours), $d.Minutes)
}

function Meter($icon, $label, $w, $skull) {
    if ($null -eq $w -or $null -eq $w.used_percentage) {
        return "$icon $(C $GRAY $label) $(C $DIM 'n/a')"
    }
    $p = [double]$w.used_percentage
    $col = Level-Color $p
    $s = "$icon $(C $WHITE $label) "
    if ($skull -and $p -ge 80) { $s += (U 0x1F480) + ' ' }
    $s += (Bar $p $col) + ' ' + (C $col ('{0:N0}%' -f $p))
    $rem = Remaining $w.resets_at
    if ($rem) { $s += ' ' + (C $GRAY ([string][char]0xB7 + ' ' + $rem)) }
    return $s
}

$model = $j.model.display_name
$dir = $j.workspace.current_dir
if (-not $dir) { $dir = $j.cwd }
$folder = if ($dir) { Split-Path $dir -Leaf } else { '?' }

$branch = $null
if ($dir) {
    $branch = (git -C $dir branch --show-current 2>$null)
    if (-not $branch) { $branch = (git -C $dir rev-parse --short HEAD 2>$null) }
}

$sep = ' ' + (C $DIM ([string][char]0x2502)) + ' '
$l1 = (U 0x1F916) + ' ' + (C $WHITE $model) + $sep + (U 0x1F4C1) + ' ' + (C $BLUE $folder)
if ($branch) { $l1 += $sep + (U 0x1F33F) + ' ' + (C $GREEN $branch) }

$ctxPct = $null
if ($j.context_window) {
    if ($null -ne $j.context_window.used_percentage) { $ctxPct = [double]$j.context_window.used_percentage }
}
if ($null -ne $ctxPct) {
    $ctxLine = (U 0x1F9E0) + ' ' + (C $WHITE 'ctx') + ' ' + (Bar $ctxPct (Level-Color $ctxPct)) + ' ' + (C (Level-Color $ctxPct) ('{0:N0}%' -f $ctxPct))
} else {
    $ctxLine = (U 0x1F9E0) + ' ' + (C $WHITE 'ctx') + ' ' + (C $DIM 'n/a')
}

$l3 = Meter (U 0x23F3) '5h' $j.rate_limits.five_hour $false
$l4 = Meter (U 0x1F4C5) '7j' $j.rate_limits.seven_day $true

Write-Output $l1
Write-Output $ctxLine
Write-Output $l3
Write-Output $l4
