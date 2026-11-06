param([string]$OutputDirectory = "")
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $root "dist\site-pages" }
$source = Join-Path $root "site"
if (Test-Path -LiteralPath $OutputDirectory) { Remove-Item -LiteralPath $OutputDirectory -Recurse -Force }
New-Item -ItemType Directory -Path (Join-Path $OutputDirectory "downloads") -Force | Out-Null
foreach ($name in @("index.html","privacy.html","favicon.svg")) {
  $src = Join-Path $source $name
  if (-not (Test-Path -LiteralPath $src -PathType Leaf)) { throw "Fichier requis absent : $src" }
  Copy-Item -LiteralPath $src -Destination (Join-Path $OutputDirectory $name) -Force
}
foreach ($name in @("rpc-soundcloud-firefox.xpi","rpc-soundcloud-chrome.zip")) {
  $src = Join-Path $source "downloads\$name"
  if (Test-Path -LiteralPath $src -PathType Leaf) {
    $file = Get-Item -LiteralPath $src
    if ($file.Length -gt 25MB) { throw "$name depasse 25 Mio, limite Cloudflare Pages." }
    Copy-Item -LiteralPath $src -Destination (Join-Path $OutputDirectory "downloads\$name") -Force
    Write-Host "Inclus : $name" -ForegroundColor Green
  } else { Write-Warning "$name absent : son bouton restera indisponible sur le site." }
}
# The Windows ZIP is hosted on R2, never upload the 30 MiB file to Pages.
Write-Host "Dossier pret a deployer : $OutputDirectory" -ForegroundColor Green
Write-Host "Cloudflare Pages : Workers & Pages > Creer > Pages > Televersement direct."
Write-Host "Glisse ce dossier dans Cloudflare Pages, pas le dossier site original."
