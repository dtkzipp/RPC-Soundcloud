param(
    [ValidatePattern('^[0-9]{10,25}$')]
    [string]$DiscordApplicationId = "1567987858822922350"
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$destination = Join-Path $env:LOCALAPPDATA "RPC-Soundcloud"
$publish = Join-Path $destination "host"
New-Item -ItemType Directory -Force -Path $publish | Out-Null

dotnet publish (Join-Path $root "src\RpcSoundcloud.Host\RpcSoundcloud.Host.csproj") -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:PublishTrimmed=false -o $publish
if ($LASTEXITCODE -ne 0) { throw "Build failed. Check the dotnet publish output." }

$config = @{ discordApplicationId = $DiscordApplicationId } | ConvertTo-Json
[System.IO.File]::WriteAllText((Join-Path $publish "config.json"), $config, [System.Text.UTF8Encoding]::new($false))

$manifestPath = Join-Path $destination "native-host.json"
$manifest = @{
    name = "com.dtkzipp.rpc_soundcloud"
    description = "SoundCloud Discord Rich Presence"
    path = (Join-Path $publish "RpcSoundcloud.Host.exe")
    type = "stdio"
    allowed_extensions = @("rpc-soundcloud@dtkzipp.local")
} | ConvertTo-Json
[System.IO.File]::WriteAllText($manifestPath, $manifest, [System.Text.UTF8Encoding]::new($false))

$key = "HKCU:\Software\Mozilla\NativeMessagingHosts\com.dtkzipp.rpc_soundcloud"
New-Item -Path $key -Force | Out-Null
Set-Item -Path $key -Value $manifestPath

Write-Host "RPC SoundCloud native host installed." -ForegroundColor Green
Write-Host "Discord Application ID: $DiscordApplicationId"
Write-Host "Reload the extension in Zen: about:debugging"
