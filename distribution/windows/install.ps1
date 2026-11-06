param(
    [string]$ChromeExtensionId = ""
)
$ErrorActionPreference = "Stop"

# Native Messaging host installer for Windows 10/11, Chrome and Firefox/Zen.
# Use this script from the extracted distribution ZIP, alongside host/.
$sourceHost = Join-Path $PSScriptRoot "host\RpcSoundcloud.Host.exe"
if (-not (Test-Path -LiteralPath $sourceHost -PathType Leaf)) {
    throw "Fichier host\RpcSoundcloud.Host.exe introuvable : extrais le ZIP Windows complet."
}
if ($ChromeExtensionId -and $ChromeExtensionId -cnotmatch '^[a-p]{32}$') {
    throw "ID d'extension Chrome invalide : 32 lettres comprises entre a et p attendues."
}

$target = Join-Path $env:LOCALAPPDATA "RPC-Soundcloud"
$hostDir = Join-Path $target "host"
$targetExe = Join-Path $hostDir "RpcSoundcloud.Host.exe"
New-Item -ItemType Directory -Force -Path $hostDir | Out-Null

# Avoid replacing a running binary when it is identical to the packaged one.
$copyRequired = $true
if (Test-Path -LiteralPath $targetExe) {
    if ((Get-FileHash -LiteralPath $targetExe -Algorithm SHA256).Hash -eq
        (Get-FileHash -LiteralPath $sourceHost -Algorithm SHA256).Hash) {
        $copyRequired = $false
        Write-Host "Le compagnon Windows est deja a jour." -ForegroundColor Cyan
    }
}
if ($copyRequired) {
    $running = @(Get-Process -Name "RpcSoundcloud.Host" -ErrorAction SilentlyContinue |
        Where-Object { $_.Path -eq $targetExe })
    if ($running.Count -gt 0) {
        throw "Le compagnon RPC est actif. Ferme Zen, Firefox et Chrome, puis relance l'installation."
    }
    try {
        Copy-Item -LiteralPath $sourceHost -Destination $targetExe -Force -ErrorAction Stop
    }
    catch {
        throw "Impossible de copier le programme Windows : $($_.Exception.Message)"
    }
}

$hostName = "com.dtkzipp.rpc_soundcloud"
$common = @{
    name = $hostName
    description = "SoundCloud Discord Rich Presence"
    path = $targetExe
    type = "stdio"
}
$utf8 = [System.Text.UTF8Encoding]::new($false)

# Firefox/Zen share the same fixed extension ID.
$firefoxManifest = $common.Clone()
$firefoxManifest["allowed_extensions"] = @("rpc-soundcloud@dtkzipp.local")
$firefoxPath = Join-Path $target "native-host-mozilla.json"
[System.IO.File]::WriteAllText($firefoxPath, ($firefoxManifest | ConvertTo-Json -Depth 5), $utf8)
$firefoxRegistry = "HKCU:\Software\Mozilla\NativeMessagingHosts\$hostName"
New-Item -Path $firefoxRegistry -Force | Out-Null
Set-Item -Path $firefoxRegistry -Value $firefoxPath
Write-Host "Firefox / Zen : liaison installee." -ForegroundColor Green

# Chrome's unpacked extension ID depends on the unpacked directory.
# Only register a real 32-character ID explicitly supplied by the user.
if ($ChromeExtensionId) {
    $chromeManifest = $common.Clone()
    $chromeManifest["allowed_origins"] = @("chrome-extension://$ChromeExtensionId/")
    $chromePath = Join-Path $target "native-host-chrome.json"
    [System.IO.File]::WriteAllText($chromePath, ($chromeManifest | ConvertTo-Json -Depth 5), $utf8)
    $chromeRegistry = "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$hostName"
    New-Item -Path $chromeRegistry -Force | Out-Null
    Set-Item -Path $chromeRegistry -Value $chromePath
    Write-Host "Google Chrome : liaison installee pour $ChromeExtensionId." -ForegroundColor Green
}
else {
    Write-Host "Google Chrome : utilise -ChromeExtensionId pour activer la liaison."
}
Write-Host "Installation terminee. Ouvre Discord et SoundCloud dans ton navigateur." -ForegroundColor Green
