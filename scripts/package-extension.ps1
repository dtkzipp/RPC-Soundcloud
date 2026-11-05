param(
    [string]$OutputDirectory = ""
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$extension = Join-Path $root "extension-zen"
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $root "dist" }
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$manifest = Get-Content -LiteralPath (Join-Path $extension "manifest.json") -Raw | ConvertFrom-Json
$version = $manifest.version
$name = "rpc-soundcloud-zen-$version-unsigned.zip"
$archive = Join-Path $OutputDirectory $name
if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($extension, $archive)
Write-Host "Paquet créé : $archive" -ForegroundColor Green
Write-Host "Ce ZIP n'est PAS une extension signée ni installable durablement."
Write-Host "Soumets-le dans le portail développeur Mozilla pour une signature Unlisted."
Write-Host "Installe ensuite le fichier .xpi signé renvoyé par Mozilla."
