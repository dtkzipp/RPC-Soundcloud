
param(
    [string]$OutputDirectory = "",
    [ValidatePattern('^\d+\.\d+\.\d+$')]
    [string]$Version = "0.8.13"
)

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (
    Join-Path $PSScriptRoot ".."
)).Path

if (-not $OutputDirectory) {
    $OutputDirectory = Join-Path $root "dist"
}

New-Item -ItemType Directory `
    -Path $OutputDirectory -Force | Out-Null

$payload = Join-Path $root "dist\setup-payload"
$setupOutput = Join-Path $root "dist\setup-build"

foreach ($folder in @($payload, $setupOutput)) {
    if (Test-Path -LiteralPath $folder) {
        Remove-Item -LiteralPath $folder -Recurse -Force
    }

    New-Item -ItemType Directory `
        -Path $folder -Force | Out-Null
}

$hostProject = Join-Path $root `
    "src\RpcSoundcloud.Host\RpcSoundcloud.Host.csproj"

$setupProject = Join-Path $root `
    "src\RpcSoundcloud.Setup\RpcSoundcloud.Setup.csproj"

Write-Host "Building native host..." -ForegroundColor Cyan

dotnet publish $hostProject `
    -c Release `
    -p:Version=$Version `
    -r win-x64 `
    --self-contained true `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:EnableCompressionInSingleFile=true `
    -p:PublishTrimmed=false `
    -p:DebugType=None `
    -p:DebugSymbols=false `
    -o $payload

if ($LASTEXITCODE -ne 0) {
    throw "Native host compilation failed."
}

$hostExecutable = Join-Path $payload "RpcSoundcloud.Host.exe"

if (-not (Test-Path -LiteralPath $hostExecutable -PathType Leaf)) {
    throw "Native host executable not found."
}

Write-Host "Building Windows installer..." -ForegroundColor Cyan

dotnet publish $setupProject `
    -c Release `
    -p:Version=$Version `
    -r win-x64 `
    --self-contained true `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:EnableCompressionInSingleFile=true `
    -p:PublishTrimmed=false `
    -p:DebugType=None `
    -p:DebugSymbols=false `
    -o $setupOutput

if ($LASTEXITCODE -ne 0) {
    throw "Installer compilation failed."
}

$source = Join-Path $setupOutput "RPC-SoundCloud-Setup.exe"
$destination = Join-Path $OutputDirectory "RPC-SoundCloud-Setup.exe"

if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
    throw "Installer executable not found."
}

Copy-Item -LiteralPath $source `
    -Destination $destination -Force

$size = [math]::Round(
    (Get-Item -LiteralPath $destination).Length / 1MB,
    2
)

Write-Host ""
Write-Host "Installer successfully created." -ForegroundColor Green
Write-Host ""
Write-Host "File: $destination"
Write-Host "Size: $size MiB"
Write-Host ""
