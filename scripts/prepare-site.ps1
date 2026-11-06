param(
  [string]$SignedFirefoxXpi = "",
  [switch]$SkipBuild
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$dist = Join-Path $root "dist"
$downloads = Join-Path $root "site\downloads"
New-Item -ItemType Directory -Path $downloads -Force | Out-Null

if (-not $SkipBuild) {
  & (Join-Path $PSScriptRoot "package-chromium.ps1")
  if (-not $?) { throw "La preparation du ZIP Chrome a echoue." }
  & (Join-Path $PSScriptRoot "package-windows.ps1")
  if (-not $?) { throw "La preparation du paquet Windows a echoue." }
}

$chromiumManifest = Get-Content (Join-Path $root "extension-chromium\manifest.json") -Raw | ConvertFrom-Json
$chromeSource = Join-Path $dist "rpc-soundcloud-chromium-$($chromiumManifest.version).zip"
$windowsSource = Join-Path $dist "rpc-soundcloud-windows-win-x64.zip"
foreach ($pair in @(
  @{ src=$chromeSource; dst="rpc-soundcloud-chrome.zip" },
  @{ src=$windowsSource; dst="rpc-soundcloud-windows.zip" }
)) {
  if (-not (Test-Path -LiteralPath $pair.src -PathType Leaf)) {
    throw "Fichier de distribution manquant : $($pair.src)"
  }
  $destination = Join-Path $downloads $pair.dst
  Copy-Item -LiteralPath $pair.src -Destination $destination -Force
  Write-Host "Prepare : $destination" -ForegroundColor Green
}

if ($SignedFirefoxXpi) {
  if ([System.IO.Path]::GetExtension($SignedFirefoxXpi) -ine ".xpi" -or
      -not (Test-Path -LiteralPath $SignedFirefoxXpi -PathType Leaf)) {
    throw "Fournis un fichier .xpi signe par Mozilla, existant sur ton PC."
  }
  $destination = Join-Path $downloads "rpc-soundcloud-firefox.xpi"
  Copy-Item -LiteralPath $SignedFirefoxXpi -Destination $destination -Force
  Write-Host "Prepare : $destination" -ForegroundColor Green
}
else {
  Write-Host "Firefox / Zen : aucun XPI fourni. Le bouton reste indisponible." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Fichiers pour ton site : $downloads" -ForegroundColor Cyan
Write-Host "Verifie les tailles avant de deployer sur ton hebergeur."
Get-ChildItem -LiteralPath $downloads -File | Where-Object {
  $_.Extension -in ".zip", ".xpi"
} | ForEach-Object {
  $sizeMiB = [math]::Round($_.Length / 1MB, 2)
  if ($_.Length -gt 25MB) {
    Write-Warning "$($_.Name) : $sizeMiB MiB. Cloudflare Pages limite un fichier a 25 MiB."
  }
  else {
    Write-Host "$($_.Name) : $sizeMiB MiB"
  }
}
