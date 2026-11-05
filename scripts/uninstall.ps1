$ErrorActionPreference = "Stop"
$key = "HKCU:\Software\Mozilla\NativeMessagingHosts\com.dtkzipp.rpc_soundcloud"
if (Test-Path $key) { Remove-Item -Path $key -Force }
$folder = Join-Path $env:LOCALAPPDATA "RPC-Soundcloud"
if (Test-Path $folder) { Remove-Item -LiteralPath $folder -Recurse -Force }
Write-Host "Hôte RPC SoundCloud désinstallé. Retire aussi l'extension dans Zen." -ForegroundColor Green
