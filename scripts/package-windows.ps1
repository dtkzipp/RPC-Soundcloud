param([string]$OutputDirectory = "")
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $root "dist" }
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null

$folder = Join-Path $OutputDirectory "rpc-soundcloud-windows"
$hostDir = Join-Path $folder "host"
New-Item -ItemType Directory -Path $hostDir -Force | Out-Null
$project = Join-Path $root "src\RpcSoundcloud.Host\RpcSoundcloud.Host.csproj"
Write-Host "Building self-contained Windows native host..." -ForegroundColor Cyan
dotnet publish $project -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:PublishTrimmed=false -o $hostDir
if ($LASTEXITCODE -ne 0) { throw "Windows host compilation failed." }
Copy-Item (Join-Path $root "distribution\windows\install.ps1") (Join-Path $folder "install.ps1") -Force
$instructions = @'
RPC SoundCloud - Compagnon Windows

1. Extraire tout le ZIP dans un dossier.
2. Ouvrir PowerShell dans ce dossier.
3. Pour Zen / Firefox : .\install.ps1
4. Pour Chrome : .\install.ps1 -ChromeExtensionId "ID_CHROME"
5. Installer egalement l'extension correspondante dans le navigateur.
6. Ouvrir Discord Desktop et ecouter SoundCloud.

Remplacer ID_CHROME par l'identifiant de 32 lettres a-p de l'extension,
affiche dans chrome://extensions. Ne pas utiliser la valeur exemple.

Ce paquet contient le programme Windows. L'extension est distribuee
separement : XPI signe Mozilla ou ZIP Chrome a charger en mode developpeur.
'@
[System.IO.File]::WriteAllText((Join-Path $folder "LIRE-MOI.txt"), $instructions, [System.Text.UTF8Encoding]::new($false))

$archive = Join-Path $OutputDirectory "rpc-soundcloud-windows-win-x64.zip"
if (Test-Path $archive) { Remove-Item $archive -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($folder, $archive)
Write-Host "Windows standalone package: $archive" -ForegroundColor Green
Write-Host "Users do not need Visual Studio or .NET SDK to run the packaged host."
