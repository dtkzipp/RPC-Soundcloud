param(
  [string]$ChromeExtensionId = ""
)
$ErrorActionPreference = "Stop"

# This script lives next to host/ in the downloadable Windows package.
$sourceHost = Join-Path $PSScriptRoot "host\RpcSoundcloud.Host.exe"
if (-not (Test-Path -LiteralPath $sourceHost)) {
  throw "host\RpcSoundcloud.Host.exe introuvable. Utilise le paquet Windows complet."
}
if ($ChromeExtensionId -and $ChromeExtensionId -cnotmatch '^[a-p]{32}
$target = Join-Path $env:LOCALAPPDATA "RPC-Soundcloud"
$hostDir = Join-Path $target "host"
New-Item -ItemType Directory -Path $hostDir -Force | Out-Null
$targetExe = Join-Path $hostDir "RpcSoundcloud.Host.exe"

# An already-installed host may be running under Zen. When its binary
# matches the packaged one, there is no reason to replace or stop it:
# we only need to register additional browser Native Messaging manifests.
$copyRequired = $true
if (Test-Path -LiteralPath $targetExe) {
  $installedHash = (Get-FileHash -LiteralPath $targetExe -Algorithm SHA256).Hash
  $packageHash = (Get-FileHash -LiteralPath $sourceHost -Algorithm SHA256).Hash
  if ($installedHash -eq $packageHash) {
    $copyRequired = $false
    Write-Host "Compagnon Windows deja installe : fichier identique, copie ignoree." -ForegroundColor Cyan
  }
}
if ($copyRequired) {
  $active = @(Get-Process -Name "RpcSoundcloud.Host" -ErrorAction SilentlyContinue |
    Where-Object { $_.Path -eq $targetExe })
  if ($active.Count -gt 0) {
    throw "Le programme RPC SoundCloud est utilise par un navigateur. Ferme Zen/Chrome, puis relance le script."
  }
  try {
    Copy-Item -LiteralPath $sourceHost -Destination $targetExe -Force -ErrorAction Stop
  }
  catch {
    throw "Impossible de mettre a jour le programme RPC SoundCloud. Ferme les navigateurs, puis relance le script. $($_.Exception.Message)"
  }
}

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

# Chrome requires an exact, extension-specific allowed_origins entry.
if ($ChromeExtensionId) {
  $chrome = $common.Clone()
  $chrome["allowed_origins"] = @("chrome-extension://$ChromeExtensionId/")
  $manifestPath = Join-Path $target "native-host-chrome.json"
  [System.IO.File]::WriteAllText($manifestPath, ($chrome | ConvertTo-Json -Depth 5), [System.Text.UTF8Encoding]::new($false))
  $key = "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$nativeHostName"
  New-Item -Path $key -Force | Out-Null
  Set-Item -Path $key -Value $manifestPath
  Write-Host "Google Chrome : hote enregistre." -ForegroundColor Green
} else {
  Write-Host "Google Chrome : aucun ID fourni, inscription ignoree."
}
Write-Host "Installation terminee. Ouvre Discord et SoundCloud dans ton navigateur."
) {
  throw "Identifiant Chrome invalide : $ChromeExtensionId (32 lettres a-p attendues)."
}
$target = Join-Path $env:LOCALAPPDATA "RPC-Soundcloud"
$hostDir = Join-Path $target "host"
New-Item -ItemType Directory -Path $hostDir -Force | Out-Null
$targetExe = Join-Path $hostDir "RpcSoundcloud.Host.exe"

# An already-installed host may be running under Zen. When its binary
# matches the packaged one, there is no reason to replace or stop it:
# we only need to register additional browser Native Messaging manifests.
$copyRequired = $true
if (Test-Path -LiteralPath $targetExe) {
  $installedHash = (Get-FileHash -LiteralPath $targetExe -Algorithm SHA256).Hash
  $packageHash = (Get-FileHash -LiteralPath $sourceHost -Algorithm SHA256).Hash
  if ($installedHash -eq $packageHash) {
    $copyRequired = $false
    Write-Host "Compagnon Windows deja installe : fichier identique, copie ignoree." -ForegroundColor Cyan
  }
}
if ($copyRequired) {
  $active = @(Get-Process -Name "RpcSoundcloud.Host" -ErrorAction SilentlyContinue |
    Where-Object { $_.Path -eq $targetExe })
  if ($active.Count -gt 0) {
    throw "Le programme RPC SoundCloud est utilise par un navigateur. Ferme Zen/Chrome, puis relance le script."
  }
  try {
    Copy-Item -LiteralPath $sourceHost -Destination $targetExe -Force -ErrorAction Stop
  }
  catch {
    throw "Impossible de mettre a jour le programme RPC SoundCloud. Ferme les navigateurs, puis relance le script. $($_.Exception.Message)"
  }
}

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
