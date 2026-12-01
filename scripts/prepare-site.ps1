
param(
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (
    Join-Path $PSScriptRoot ".."
)).Path

if (-not $SkipBuild) {
    Write-Host "Packaging Firefox extension..." -ForegroundColor Cyan

    & (Join-Path $PSScriptRoot "package-extension.ps1")

    Write-Host "Building Windows installer..." -ForegroundColor Cyan

    & (Join-Path $PSScriptRoot "package-windows.ps1")
}

Write-Host "Preparing Cloudflare Pages..." -ForegroundColor Cyan

& (Join-Path $PSScriptRoot "prepare-pages.ps1")

Write-Host ""
Write-Host "Distribution successfully prepared." -ForegroundColor Green
Write-Host ""
Write-Host "Windows installer:"
Write-Host (Join-Path $root "dist\RPC-SoundCloud-Setup.exe")
Write-Host ""
Write-Host "Cloudflare Pages:"
Write-Host (Join-Path $root "dist\site-pages")
