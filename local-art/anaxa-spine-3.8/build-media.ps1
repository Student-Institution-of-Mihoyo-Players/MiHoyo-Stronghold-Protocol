param(
  [Parameter(Mandatory)] [string] $Source,
  [Parameter(Mandatory)] [string] $Illustration
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$sourceDir = (Resolve-Path -LiteralPath $Source).Path
$image = (Resolve-Path -LiteralPath $Illustration).Path
$pluginDir = Join-Path $repo 'plugins/hsr-anaxa-test'
$spineDir = Join-Path $pluginDir 'assets/spine/anaxa'
$artDir = Join-Path $pluginDir 'assets/art/anaxa'
$localDir = Join-Path $repo '.cache/anaxa-work'
New-Item -ItemType Directory -Path $spineDir, $artDir, $localDir -Force | Out-Null

$authored = Join-Path $localDir 'anaxa.json'
$skel = Join-Path $spineDir 'anaxa.skel'
node (Join-Path $PSScriptRoot 'author-recoil.mjs') (Join-Path $sourceDir '1405_3.8/1405.json') $authored
if ($LASTEXITCODE -ne 0) { throw 'Could not build the attack timeline.' }
node (Join-Path $PSScriptRoot 'export-skeleton.mjs') $authored $skel
if ($LASTEXITCODE -ne 0) { throw 'Could not encode the Spine skeleton.' }

# The original 1000 × 1000 composition places Anaxa right of center.
# Keep separate crops for small square icons, shop cards and large illustrations.
$artwork = [Drawing.Image]::FromFile($image)
function Save-ArtCrop([string] $Name, [int[]] $Crop, [int] $Width, [int] $Height) {
  $scale = $artwork.Width / 1000.0
  $sourceRect = [Drawing.RectangleF]::new(
    ($Crop[0] * $scale), ($Crop[1] * $scale), ($Crop[2] * $scale), ($Crop[3] * $scale)
  )
  $result = [Drawing.Bitmap]::new($Width, $Height, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $canvas = [Drawing.Graphics]::FromImage($result)
  try {
    $canvas.CompositingMode = [Drawing.Drawing2D.CompositingMode]::SourceCopy
    $canvas.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $destRect = [Drawing.RectangleF]::new(0, 0, $Width, $Height)
    $canvas.DrawImage($artwork, $destRect, $sourceRect, [Drawing.GraphicsUnit]::Pixel)
    $result.Save((Join-Path $artDir $Name), [Drawing.Imaging.ImageFormat]::Png)
  }
  finally {
    $canvas.Dispose()
    $result.Dispose()
  }
}
try {
  if ($artwork.Width -ne $artwork.Height) { throw 'Use the original square Anaxa illustration for these crops.' }
  Save-ArtCrop 'avatar.png' @(518, 257, 150, 150) 180 180
  Save-ArtCrop 'shop-portrait.png' @(518, 252, 152, 304) 180 360
  Save-ArtCrop 'illustration.png' @(310, 0, 560, 1000) 560 1000
}
finally { $artwork.Dispose() }

Copy-Item -LiteralPath (Join-Path $sourceDir '1405.png') -Destination (Join-Path $spineDir '1405.png') -Force
$atlas = [IO.File]::ReadAllText((Join-Path $sourceDir '1405.atlas')).TrimEnd()
$props = @'
anaxa-fx.png
size:152,64
filter:Linear,Linear
anaxa-pistol
bounds:2,2,94,60
anaxa-muzzle
bounds:98,2,52,50
'@
[IO.File]::WriteAllText((Join-Path $spineDir 'anaxa.atlas'), "$atlas`n`n$props`n")

# Draw an original, neutral prop and its muzzle flash on a separate transparent atlas page.
$bitmap = [Drawing.Bitmap]::new(152, 64, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
function Paint-Polygon([string] $Color, [int[]] $XY) {
  $points = [Drawing.Point[]]@(
    for ($i = 0; $i -lt $XY.Length; $i += 2) {
      [Drawing.Point]::new($XY[$i], $XY[$i + 1])
    }
  )
  $brush = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($Color))
  try { $graphics.FillPolygon($brush, $points) }
  finally { $brush.Dispose() }
}
try {
  $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
  Paint-Polygon '#13202d' @(6,16,19,7,89,7,95,13,95,27,61,29,56,42,33,42,27,60,10,60,7,54,17,31,6,28)
  Paint-Polygon '#43586b' @(10,16,21,11,88,11,91,15,91,23,14,25,10,24)
  Paint-Polygon '#88a9b9' @(21,11,88,11,90,15,17,16)
  Paint-Polygon '#26384b' @(21,33,33,35,24,55,13,55)
  Paint-Polygon '#76d5c6' @(66,17,84,16,83,20,65,21)
  Paint-Polygon '#142632' @(43,28,58,28,53,38,43,38)
  Paint-Polygon '#5bddc6' @(99,24,112,16,123,5,128,19,148,15,138,26,149,32,129,34,123,49,113,37)
  Paint-Polygon '#e9fff5' @(100,24,117,20,123,12,125,23,141,25,125,29,121,40,115,32)
  $bitmap.Save((Join-Path $spineDir 'anaxa-fx.png'), [Drawing.Imaging.ImageFormat]::Png)
}
finally {
  $graphics.Dispose()
  $bitmap.Dispose()
}
Write-Output "Wrote Spine runtime media to $spineDir and editable JSON to $authored."
