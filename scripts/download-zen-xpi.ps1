param(
    [string]$LocalXpi = "",
    [string]$Url = ""
)
$ErrorActionPreference = "Stop"

# For unlisted extensions, download the signed XPI from your Mozilla
# Developer Hub. Old copied /firefox/downloads/file/... links may return 404.
# The script deliberately requires an explicit source instead of a stale URL.
if ([bool]$LocalXpi -eq [bool]$Url) {
    throw "Indique soit -LocalXpi 'C:\chemin\module-signe.xpi', soit -Url 'https://addons.mozilla.org/.../module.xpi'. Pour une extension non repertoriee, telecharge le XPI dans le Mozilla Developer Hub, puis utilise -LocalXpi."
}
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$downloads = Join-Path $root "site\downloads"
New-Item -ItemType Directory -Path $downloads -Force | Out-Null
$destination = Join-Path $downloads "rpc-soundcloud-firefox.xpi"
$temp = Join-Path $downloads "rpc-soundcloud-firefox.download"
if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }

try {
    if ($LocalXpi) {
        if (-not (Test-Path -LiteralPath $LocalXpi -PathType Leaf) -or
            [System.IO.Path]::GetExtension($LocalXpi) -ine ".xpi") {
            throw "Fichier .xpi local introuvable : $LocalXpi"
        }
        Copy-Item -LiteralPath $LocalXpi -Destination $temp -Force
    }
    else {
        $uri = [Uri]$Url
        if ($uri.Scheme -ne "https" -or $uri.Host -ne "addons.mozilla.org" -or
            -not $uri.AbsolutePath.EndsWith(".xpi")) {
            throw "Le lien doit pointer vers un fichier .xpi HTTPS d'addons.mozilla.org."
        }
        try {
            Invoke-WebRequest -Uri $Url -OutFile $temp -MaximumRedirection 5 -ErrorAction Stop
        }
        catch {
            throw "Telechargement Mozilla impossible ($($_.Exception.Message)). Les liens XPI copies peuvent devenir indisponibles. Ouvre https://addons.mozilla.org/developers/ -> ton module -> Gerer les versions -> 0.5.6, enregistre le fichier XPI signe via clic droit puis relance avec -LocalXpi 'C:\chemin\module.xpi'."
        }
    }

    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::OpenRead($temp)
    try {
        $entry = $zip.GetEntry("manifest.json")
        if (-not $entry) { throw "Archive XPI invalide : manifest.json absent." }
        $reader = [System.IO.StreamReader]::new($entry.Open())
        try { $manifest = $reader.ReadToEnd() | ConvertFrom-Json }
        finally { $reader.Dispose() }
        if ($manifest.browser_specific_settings.gecko.id -ne "rpc-soundcloud@dtkzipp.local") {
            throw "Ce XPI ne correspond pas a RPC SoundCloud."
        }
        if ($manifest.version -ne "0.5.6") {
            throw "Version inattendue : $($manifest.version). Ce script attend le XPI 0.5.6."
        }
        $hasSignature = @($zip.Entries | Where-Object {
            $_.FullName -match '^META-INF/.*\.(rsa|sf)$'
        }).Count -gt 0
        if (-not $hasSignature) {
            throw "Aucune trace de signature Mozilla dans le XPI."
        }
    }
    finally { $zip.Dispose() }

    Move-Item -LiteralPath $temp -Destination $destination -Force
    Write-Host "XPI de Zen/Firefox pret : $destination" -ForegroundColor Green
    Write-Host "Signature detectee dans l'archive (verifiee par le navigateur a l'installation)."
}
finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
}
