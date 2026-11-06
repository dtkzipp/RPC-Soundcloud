param(
    [string]$Url = "https://addons.mozilla.org/firefox/downloads/file/5214251/468344a51a814e9fa413-0.5.6.xpi"
)
$ErrorActionPreference = "Stop"

$uri = [Uri]$Url
if ($uri.Scheme -ne "https" -or $uri.Host -ne "addons.mozilla.org" -or
    -not $uri.AbsolutePath.EndsWith(".xpi")) {
    throw "L'URL doit etre un fichier XPI HTTPS provenant d'addons.mozilla.org."
}

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$downloads = Join-Path $root "site\downloads"
New-Item -ItemType Directory -Path $downloads -Force | Out-Null
$destination = Join-Path $downloads "rpc-soundcloud-firefox.xpi"
$temp = Join-Path $downloads "rpc-soundcloud-firefox.download"

if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
try {
    Invoke-WebRequest -Uri $Url -OutFile $temp -MaximumRedirection 5 -ErrorAction Stop

    # XPI is a ZIP archive; inspect it before exposing as a site download.
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::OpenRead($temp)
    try {
        $manifestEntry = $zip.GetEntry("manifest.json")
        if ($null -eq $manifestEntry) {
            throw "Ce fichier n'est pas un module Firefox : manifest.json absent."
        }
        $reader = [System.IO.StreamReader]::new($manifestEntry.Open())
        try {
            $manifest = $reader.ReadToEnd() | ConvertFrom-Json
        }
        finally { $reader.Dispose() }
        if ($manifest.browser_specific_settings.gecko.id -ne "rpc-soundcloud@dtkzipp.local") {
            throw "L'ID de ce module Firefox ne correspond pas a RPC SoundCloud."
        }
        if ($manifest.version -ne "0.5.6") {
            throw "Le XPI fourni n'est pas la version 0.5.6 attendue."
        }
        $hasSignature = @($zip.Entries | Where-Object { $_.FullName -match '^META-INF/.*\.(rsa|sf)$' }).Count -gt 0
        if (-not $hasSignature) {
            throw "La signature Mozilla n'a pas ete trouvee dans le fichier."
        }
    }
    finally { $zip.Dispose() }

    Move-Item -LiteralPath $temp -Destination $destination -Force
    Write-Host "Fichier Firefox/Zen recupere : $destination" -ForegroundColor Green
    Write-Host "Version 0.5.6 - signature detectee (verification finale a l'installation)."
}
finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
}
