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
Copy-Item (Join-Path $root "extension-zen\icons\soundcloud.svg") (Join-Path $chromium "icons\soundcloud.svg") -Force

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
