param(
    [ValidatePattern('^[0-9]{10,25}$')]
    [string]$DiscordApplicationId = "1567987858822922350"
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$destination = Join-Path $env:LOCALAPPDATA "RPC-Soundcloud"
$publish = Join-Path $destination "host"
$staging = Join-Path $destination "staging"
New-Item -ItemType Directory -Force -Path $publish | Out-Null
New-Item -ItemType Directory -Force -Path $staging | Out-Null

$project = Join-Path $root "src\RpcSoundcloud.Host\RpcSoundcloud.Host.csproj"
$logs = Join-Path $destination "logs"
New-Item -ItemType Directory -Force -Path $logs | Out-Null
$buildLog = Join-Path $logs "last-build.log"
$buildLogArgument = "-flp:logfile=$buildLog;verbosity=normal"
Write-Host "Building RPC SoundCloud..." -ForegroundColor Cyan
dotnet publish $project -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:PublishTrimmed=false -o $staging -v:minimal $buildLogArgument
if ($LASTEXITCODE -ne 0) {
    Write-Host "Build errors:" -ForegroundColor Red
    if (Test-Path $buildLog) {
        Get-Content -LiteralPath $buildLog | Where-Object { $_ -match "error (CS|NETSDK|NU|MSB)[0-9]+" } | Select-Object -Last 15 | ForEach-Object { Write-Host $_ -ForegroundColor Red }
    }
    throw "Compilation failed. Full log: $buildLog"
}

# Build into staging first to avoid overwriting a running native host.
$hostExe = Join-Path $publish "RpcSoundcloud.Host.exe"
if (Test-Path $hostExe) {
    $running = @(Get-Process -Name "RpcSoundcloud.Host" -ErrorAction SilentlyContinue |
        Where-Object { $_.Path -eq $hostExe })
    foreach ($process in $running) {
        Write-Host "Stopping old RPC SoundCloud host (PID $($process.Id))..." -ForegroundColor Yellow
        Stop-Process -Id $process.Id -Force -ErrorAction Stop
    }
}
try {
    Get-ChildItem -LiteralPath $staging -File | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $publish $_.Name) -Force -ErrorAction Stop
    }
}
catch {
    throw "Could not replace RPC host. Close Zen Browser and retry. $($_.Exception.Message)"
}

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
