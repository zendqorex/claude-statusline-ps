<#
.SYNOPSIS
    Installe la status line dans Claude Code (Windows / PowerShell).

.DESCRIPTION
    - Copie statusline.ps1 dans ~/.claude/
    - Ajoute (ou remplace) le bloc "statusLine" dans ~/.claude/settings.json
    - Sauvegarde l'ancien settings.json en settings.json.bak

.EXAMPLE
    .\install.ps1
#>
$ErrorActionPreference = 'Stop'

$claudeDir = Join-Path $env:USERPROFILE '.claude'
$target    = Join-Path $claudeDir 'statusline.ps1'
$settings  = Join-Path $claudeDir 'settings.json'
$source    = Join-Path $PSScriptRoot 'statusline.ps1'

if (-not (Test-Path $source)) { throw "statusline.ps1 introuvable a cote de install.ps1" }
if (-not (Test-Path $claudeDir)) { New-Item -ItemType Directory -Path $claudeDir | Out-Null }

Copy-Item $source $target -Force
Write-Host "[ok] Script copie vers $target"

if (Test-Path $settings) {
    Copy-Item $settings "$settings.bak" -Force
    $raw = Get-Content $settings -Raw -Encoding UTF8
    $cfg = if ($raw.Trim()) { $raw | ConvertFrom-Json } else { New-Object PSObject }
    Write-Host "[ok] Sauvegarde : $settings.bak"
} else {
    $cfg = New-Object PSObject
}

$statusLine = [pscustomobject]@{
    type    = 'command'
    command = "powershell -NoProfile -ExecutionPolicy Bypass -File `"$target`""
}

if ($cfg.PSObject.Properties.Name -contains 'statusLine') {
    $cfg.statusLine = $statusLine
} else {
    $cfg | Add-Member -NotePropertyName statusLine -NotePropertyValue $statusLine
}

$json = $cfg | ConvertTo-Json -Depth 32
[System.IO.File]::WriteAllText($settings, $json, (New-Object System.Text.UTF8Encoding $false))
Write-Host "[ok] statusLine configuree dans $settings"
Write-Host "Redemarrez Claude Code pour voir la nouvelle status line."
