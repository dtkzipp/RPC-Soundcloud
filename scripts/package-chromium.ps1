param(
  [string]$OutputDirectory = ""
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $root "dist" }
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null

# Build Chromium MV3 from the same verified SoundCloud content/background sources.
$chromium = Join-Path $OutputDirectory "rpc-soundcloud-chromium-unpacked"
New-Item -ItemType Directory -Path (Join-Path $chromium "icons") -Force | Out-Null
Copy-Item (Join-Path $root "extension-chromium\manifest.json") (Join-Path $chromium "manifest.json") -Force
Copy-Item (Join-Path $root "extension-zen\background.js") (Join-Path $chromium "background.js") -Force
Copy-Item (Join-Path $root "extension-zen\soundcloud.js") (Join-Path $chromium "soundcloud.js") -Force
# Chrome does not support SVG files for icons declared by the manifest.
# Draw simple SoundCloud-inspired raster PNGs using Windows System.Drawing.
Add-Type -AssemblyName System.Drawing
foreach ($size in @(16, 32, 48, 128)) {
  $bitmap = [System.Drawing.Bitmap]::new($size, $size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $orange = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 85, 0))
  $ink = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(19, 19, 19))
  try {
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.ScaleTransform($size / 128.0, $size / 128.0)
    $graphics.FillRectangle($orange, 0, 0, 128, 128)
    foreach ($bar in @(
      @(12, 74, 5, 29), @(20, 67, 5, 36), @(28, 60, 5, 43),
      @(36, 55, 5, 48), @(44, 51, 5, 52), @(52, 46, 5, 57)
    )) {
      $graphics.FillRectangle($ink, $bar[0], $bar[1], $bar[2], $bar[3])
    }
    $graphics.FillEllipse($ink, 55, 42, 45, 51)
    $graphics.FillEllipse($ink, 84, 58, 33, 35)
    $graphics.FillRectangle($ink, 58, 75, 44, 28)
    $graphics.FillEllipse($ink, 60, 74, 55, 29)
    $imagePath = Join-Path $chromium "icons\icon-$size.png"
    $bitmap.Save($imagePath, [System.Drawing.Imaging.ImageFormat]::Png)
  }
  finally {
    $graphics.Dispose()
    $orange.Dispose()
    $ink.Dispose()
    $bitmap.Dispose()
  }
}

$manifest = Get-Content (Join-Path $chromium "manifest.json") -Raw | ConvertFrom-Json
$version = $manifest.version
$zipPath = Join-Path $OutputDirectory "rpc-soundcloud-chromium-$version.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stream = [System.IO.File]::Open($zipPath, [System.IO.FileMode]::CreateNew)
try {
  $zip = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create, $false)
  try {
    Get-ChildItem -LiteralPath $chromium -Recurse -File | ForEach-Object {
      $relative = $_.FullName.Substring($chromium.Length).TrimStart([char]'\', [char]'/').Replace('\','/')
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $zip, $_.FullName, $relative, [System.IO.Compression.CompressionLevel]::Optimal
      ) | Out-Null
    }
  } finally { $zip.Dispose() }
} finally { $stream.Dispose() }

Write-Host "Extension Chromium construite : $chromium" -ForegroundColor Green
Write-Host "ZIP pour soumission aux boutiques : $zipPath"
Write-Host "Pour tester : chrome://extensions > Mode developpeur > Charger l'extension non empaquetee."
Write-Host "L'identifiant obtenu doit etre autorise via distribution/windows/install.ps1."
