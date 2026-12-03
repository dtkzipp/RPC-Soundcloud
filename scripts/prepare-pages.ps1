
param(
    [string]$OutputDirectory = ""
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (
    Join-Path $PSScriptRoot ".."
)).Path

$site = Join-Path $root "site"

if (-not $OutputDirectory) {
    $OutputDirectory = Join-Path $root "dist\site-pages"
}

New-Item -ItemType Directory `
    -Path $OutputDirectory -Force | Out-Null

$legacyDownloads = Join-Path $OutputDirectory "downloads"

if (Test-Path -LiteralPath $legacyDownloads) {
    Remove-Item -LiteralPath $legacyDownloads -Recurse -Force
}

$files = @(
    "index.html",
    "features.html",
    "downloads.html",
    "installation.html",
    "privacy.html",
    "support.html",
    "changelog.html",
    "troubleshooting.html",
    "404.html",
    "favicon.svg",
    "style.css",
    "script.js"
)

foreach ($file in $files) {
    $source = Join-Path $site $file

    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
        throw "Required website file missing: $file"
    }

    Copy-Item -LiteralPath $source `
        -Destination $OutputDirectory -Force
}

$assets = Join-Path $site "assets"

if (Test-Path -LiteralPath $assets) {
    Copy-Item -LiteralPath $assets `
        -Destination $OutputDirectory -Recurse -Force
}

Write-Host ""
Write-Host "Website successfully prepared." -ForegroundColor Green
Write-Host ""
Write-Host "Deployment directory:"
Write-Host $OutputDirectory
Write-Host ""
Write-Host "Extension distribution: Mozilla Add-ons"
Write-Host "Windows distribution: GitHub Releases"
Write-Host "Website hosting: Cloudflare Pages"
Write-Host ""
