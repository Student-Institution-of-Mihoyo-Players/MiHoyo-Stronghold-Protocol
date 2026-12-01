# Download the selected Chinese and English voice clips into the Git-ignored plugin media tree.
# Source: https://honkai-star-rail.fandom.com/wiki/Evernight/Voice-Overs[/Chinese]
$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$voiceRoot = Join-Path $repoRoot 'plugins/hsr-evernight-test/voice'
$clips = [ordered]@{
  'select' = 'Evernight_Battle_Begins_-_Weakness_Break_01'
  'place' = 'Evernight_Treasure_Opening_02'
  'start' = 'Evernight_Turn_Begins_02'
  'face-enemy' = 'Evernight_Battle_Begins_-_Danger_Alert_01'
  'attack-assist' = 'March_7th_Assist_Skill_01'
  'attack-basic' = 'Evernight_Basic_ATK_01'
  'skill-enemy-found' = 'Evernight_Enemy_Target_Found_01'
  'skill-activate' = 'Evernight_Ultimate_-_Activate_01'
  'skill-unleash' = 'Evernight_Ultimate_-_Unleash_01'
  'result' = 'Evernight_Talent_01'
  'downed' = 'Evernight_Downed_02'
}

foreach ($lang in @('cn', 'en')) {
  $dir = Join-Path $voiceRoot $lang
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
  foreach ($entry in $clips.GetEnumerator()) {
    $prefix = if ($lang -eq 'cn') { 'VO_ZH_' } else { 'VO_' }
    $title = "File:$prefix$($entry.Value).ogg"
    $api = 'https://honkai-star-rail.fandom.com/api.php?action=query&titles=' + [uri]::EscapeDataString($title) + '&prop=imageinfo&iiprop=url%7Csize%7Cmime&format=json'
    $page = ((Invoke-RestMethod -Uri $api -TimeoutSec 20).query.pages.PSObject.Properties.Value | Select-Object -First 1)
    $info = $page.imageinfo | Select-Object -First 1
    if (-not $info -or $info.mime -ne 'application/ogg') { throw "Missing OGG source: $title" }
    $dest = Join-Path $dir "$($entry.Key).ogg"
    if ((Test-Path $dest) -and (Get-Item $dest).Length -eq $info.size) { continue }
    & curl.exe --fail --location --silent --show-error --retry 2 --max-time 30 --user-agent 'Mozilla/5.0' --referer 'https://honkai-star-rail.fandom.com/' --output $dest $info.url
    if ($LASTEXITCODE -ne 0) { throw "Download failed: $title" }
    $bytes = [IO.File]::ReadAllBytes($dest)
    if ($bytes.Length -ne $info.size -or [Text.Encoding]::ASCII.GetString($bytes, 0, 4) -ne 'OggS') {
      Remove-Item -LiteralPath $dest -Force
      throw "Invalid OGG file: $title"
    }
    Write-Output "$lang/$($entry.Key).ogg ($($bytes.Length) bytes)"
  }
}
