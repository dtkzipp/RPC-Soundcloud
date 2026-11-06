param(
  [string]$ChromeExtensionId = "",
  [string]$EdgeExtensionId = ""
)
$ErrorActionPreference = "Stop"

# This script lives next to host/ in the downloadable Windows package.
$sourceHost = Join-Path $PSScriptRoot "host\RpcSoundcloud.Host.exe"
if (-not (Test-Path -LiteralPath $sourceHost)) {
  throw "host\RpcSoundcloud.Host.exe introuvable. Utilise le paquet Windows complet."
}
foreach ($id in @($ChromeExtensionId, $EdgeExtensionId)) {
  if ($id -and $id -cnotmatch '^[a-p]{32}$') {
    throw "Identifiant Chromium invalide : $id (32 lettres a-p attendues)."
  }
}
$target = Join-Path $env:LOCALAPPDATA "RPC-Soundcloud"
$hostDir = Join-Path $target "host"
New-Item -ItemType Directory -Path $hostDir -Force | Out-Null
$targetExe = Join-Path $hostDir "RpcSoundcloud.Host.exe"

# An old host may still be connected to Zen/Discord. Stop only our own host.
Get-Process -Name "RpcSoundcloud.Host" -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -eq $targetExe } |
  Stop-Process -Force
Copy-Item -LiteralPath $sourceHost -Destination $targetExe -Force

$nativeHostName = "com.dtkzipp.rpc_soundcloud"
$common = @{ name=$nativeHostName; description="SoundCloud Discord Rich Presence"; path=$targetExe; type="stdio" }
$mozilla = $common.Clone()
$mozilla["allowed_extensions"] = @("rpc-soundcloud@dtkzipp.local")
$mozillaPath = Join-Path $target "native-host-mozilla.json"
[System.IO.File]::WriteAllText($mozillaPath, ($mozilla | ConvertTo-Json -Depth 5), [System.Text.UTF8Encoding]::new($false))
$mozillaKey = "HKCU:\Software\Mozilla\NativeMessagingHosts\$nativeHostName"
New-Item -Path $mozillaKey -Force | Out-Null
Set-Item -Path $mozillaKey -Value $mozillaPath
Write-Host "Zen / Firefox : hote enregistre." -ForegroundColor Green

# Chrome and Edge require extension-specific, exact allowed_origins, not wildcards.
$settings = @(
  @{ id=$ChromeExtensionId; folder="Google\Chrome"; filename="native-host-chrome.json"; browser="Chrome" },
  @{ id=$EdgeExtensionId; folder="Microsoft\Edge"; filename="native-host-edge.json"; browser="Edge" }
)
foreach ($setting in $settings) {
  if (-not $setting.id) {
    Write-Host "$($setting.browser) : pas d'ID fourni, inscription ignoree."
    continue
  }
  $chromium = $common.Clone()
  $chromium["allowed_origins"] = @("chrome-extension://$($setting.id)/")
  $manifestPath = Join-Path $target $setting.filename
  [System.IO.File]::WriteAllText($manifestPath, ($chromium | ConvertTo-Json -Depth 5), [System.Text.UTF8Encoding]::new($false))
  $key = "HKCU:\Software\$($setting.folder)\NativeMessagingHosts\$nativeHostName"
  New-Item -Path $key -Force | Out-Null
  Set-Item -Path $key -Value $manifestPath
  Write-Host "$($setting.browser) : hote enregistre." -ForegroundColor Green
}
Write-Host "Installation terminee. Ouvre Discord et SoundCloud dans ton navigateur."
