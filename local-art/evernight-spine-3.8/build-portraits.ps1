param(
  [string] $Source
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
if (-not $Source) { $Source = Join-Path $repo 'local-art/evernight-art/evernight-illustration-source.png' }
$imagePath = (Resolve-Path -LiteralPath $Source).Path
$artDir = Join-Path $repo 'plugins/hsr-evernight-test/assets/art/evernight'
New-Item -ItemType Directory -Path $artDir -Force | Out-Null

$artwork = [Drawing.Image]::FromFile($imagePath)
function Save-ArtCrop([string] $Name, [int[]] $Crop, [int] $Width, [int] $Height) {
  $sourceRect = [Drawing.Rectangle]::new($Crop[0], $Crop[1], $Crop[2], $Crop[3])
  $result = [Drawing.Bitmap]::new($Width, $Height, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $canvas = [Drawing.Graphics]::FromImage($result)
  try {
    $canvas.CompositingMode = [Drawing.Drawing2D.CompositingMode]::SourceCopy
    $canvas.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $canvas.DrawImage($artwork, [Drawing.Rectangle]::new(0, 0, $Width, $Height), $sourceRect, [Drawing.GraphicsUnit]::Pixel)
    $result.Save((Join-Path $artDir $Name), [Drawing.Imaging.ImageFormat]::Png)
  }
  finally {
    $canvas.Dispose()
    $result.Dispose()
  }
}

try {
  if ($artwork.Width -ne 2560 -or $artwork.Height -ne 1440) {
    throw 'Expected the supplied 2560 x 1440 Evernight illustration.'
  }
  # All three crops use the supplied pixels; no repainting or generated detail.
  Save-ArtCrop 'avatar.png' @(900, 248, 260, 260) 180 180
  Save-ArtCrop 'shop-portrait.png' @(865, 210, 340, 680) 180 360
  Save-ArtCrop 'illustration.png' @(760, 20, 850, 1400) 595 980
}
finally { $artwork.Dispose() }

Write-Output "Wrote Evernight UI portraits to $artDir"
