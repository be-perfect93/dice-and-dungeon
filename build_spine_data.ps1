# Rebuilds assets/spine/spine_data.js from the Spine exports in assets/spine/<name>/.
#
# The game loads every skeleton's json + atlas from spine_data.js (so it runs straight from the folder,
# without a web server). Run this after replacing or adding a Spine export, otherwise the game keeps
# showing the old animation. The png pages are read from the folders directly and need nothing.
#
# Each folder assets/spine/<name>/ must hold <name>.json, <name>.atlas and the png page(s) the atlas names.
# The old spine_data.js is kept as spine_data.backup.js.
#
# Run it by double-clicking build_spine_data.bat (or: powershell -ExecutionPolicy Bypass -File build_spine_data.ps1).

$ErrorActionPreference = 'Stop'
$root  = Split-Path -Parent $MyInvocation.MyCommand.Path
$spine = Join-Path $root 'assets\spine'
$out   = Join-Path $spine 'spine_data.js'
$utf8  = New-Object System.Text.UTF8Encoding($false)

function Quote([string]$s) {
  # JSON string literal (backslash, quote and control characters escaped)
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append('"')
  foreach ($c in $s.ToCharArray()) {
    switch ($c) {
      '"'  { [void]$sb.Append('\"') }
      '\'  { [void]$sb.Append('\\') }
      "`n" { [void]$sb.Append('\n') }
      "`r" { [void]$sb.Append('\r') }
      "`t" { [void]$sb.Append('\t') }
      default {
        if ([int]$c -lt 32) { [void]$sb.Append(('\u{0:x4}' -f [int]$c)) } else { [void]$sb.Append($c) }
      }
    }
  }
  [void]$sb.Append('"')
  $sb.ToString()
}

$entries = @()
foreach ($dir in Get-ChildItem -LiteralPath $spine -Directory | Sort-Object Name) {
  $name  = $dir.Name
  $json  = Join-Path $dir.FullName "$name.json"
  $atlas = Join-Path $dir.FullName "$name.atlas"
  if (-not (Test-Path -LiteralPath $json) -or -not (Test-Path -LiteralPath $atlas)) {
    Write-Host "skipped $name (needs $name.json and $name.atlas)"
    continue
  }
  $jsonText  = [IO.File]::ReadAllText($json, $utf8).Trim()
  $atlasText = [IO.File]::ReadAllText($atlas, $utf8)
  # page lines of the atlas: a line that is just a file name ending in .png
  $pages = @($atlasText -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object { $_ -match '^[^:\s]+\.png$' })
  if ($pages.Count -eq 0) { throw "$name.atlas names no png page" }
  foreach ($p in $pages) {
    if (-not (Test-Path -LiteralPath (Join-Path $dir.FullName $p))) { Write-Host "warning: $name/$p is missing" }
  }
  $entry = (Quote $name) + ':{"json":' + $jsonText + ',"atlas":' + (Quote $atlasText) + ',"page":' + (Quote $pages[0])
  if ($pages.Count -gt 1) { $entry += ',"pages":[' + (($pages | ForEach-Object { Quote $_ }) -join ',') + ']' }
  $entry += '}'
  $entries += $entry
  Write-Host ("added {0} ({1} page{2})" -f $name, $pages.Count, $(if ($pages.Count -gt 1) { 's' } else { '' }))
}

if (Test-Path -LiteralPath $out) { Copy-Item -LiteralPath $out -Destination (Join-Path $spine 'spine_data.backup.js') -Force }
$text = "// Generated from the Spine exports in this folder (json + atlas), so the game also runs from file://.`n" +
        'window.SPINE_FILES = {' + ($entries -join ',') + "};`n"
[IO.File]::WriteAllText($out, $text, $utf8)
Write-Host "wrote $out"
