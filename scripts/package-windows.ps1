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
3. Pour Zen/Firefox : .\install.ps1
4. Pour Chrome : .\install.ps1 -ChromeExtensionId "ID_CHROME"
5. Pour Edge : .\install.ps1 -EdgeExtensionId "ID_EDGE"
   Pour les deux : combiner les deux paramètres.
6. Installer également l'extension dans le navigateur.
7. Ouvrir Discord Desktop et écouter SoundCloud.

Les IDs de 32 lettres a-p se trouvent dans chrome://extensions
et edge://extensions. Ne pas utiliser les mots ID_CHROME ou ID_EDGE
littéralement ; attendre un vrai ID, différent selon le navigateur.

Ce paquet ne contient pas d'extension signée ou publiée en boutique.
'@
[System.IO.File]::WriteAllText((Join-Path $folder "LIRE-MOI.txt"), $instructions, [System.Text.UTF8Encoding]::new($false))

$archive = Join-Path $OutputDirectory "rpc-soundcloud-windows-win-x64.zip"
if (Test-Path $archive) { Remove-Item $archive -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($folder, $archive)
Write-Host "Windows standalone package: $archive" -ForegroundColor Green
Write-Host "Users do not need Visual Studio or .NET SDK to run the packaged host."
