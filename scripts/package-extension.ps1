param(
    [string]$OutputDirectory = ""
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$extension = Join-Path $root "extension-zen"
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $root "dist" }
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null

$manifest = Get-Content -LiteralPath (Join-Path $extension "manifest.json") -Raw | ConvertFrom-Json
$version = $manifest.version
$archive = Join-Path $OutputDirectory "rpc-soundcloud-zen-$version-unsigned.zip"
if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

# Explicitly create POSIX-style ZIP entries. ZipFile.CreateFromDirectory on
# some Windows runtimes creates entries with backslashes, rejected by AMO.
$stream = [System.IO.File]::Open($archive, [System.IO.FileMode]::CreateNew)
try {
    $zip = [System.IO.Compression.ZipArchive]::new(
        $stream,
        [System.IO.Compression.ZipArchiveMode]::Create,
        $false
    )
    try {
        foreach ($file in Get-ChildItem -LiteralPath $extension -File -Recurse) {
            $relative = $file.FullName.Substring($extension.Length).TrimStart([char]'\', [char]'/')
            $entryName = $relative.Replace('\', '/')
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $zip, $file.FullName, $entryName,
                [System.IO.Compression.CompressionLevel]::Optimal
            ) | Out-Null
        }
    }
    finally { $zip.Dispose() }
}
finally { $stream.Dispose() }

# Check that all ZIP entry names are normalized before uploading to Mozilla.
$zipCheck = [System.IO.Compression.ZipFile]::OpenRead($archive)
try {
    $badEntries = @($zipCheck.Entries | Where-Object {
        $_.FullName.Contains('\') -or $_.FullName.StartsWith('/')
    })
    if ($badEntries.Count -gt 0) {
        throw "Invalid ZIP entry paths: $($badEntries.FullName -join ', ')"
    }
    if (-not ($zipCheck.Entries | Where-Object { $_.FullName -eq 'manifest.json' })) {
        throw "manifest.json is missing from ZIP root."
    }
}
finally { $zipCheck.Dispose() }

Write-Host "Mozilla-compatible ZIP created: $archive" -ForegroundColor Green
Write-Host "Every ZIP entry uses forward slashes."
Write-Host "Upload this unsigned ZIP to Mozilla for Unlisted signing."
