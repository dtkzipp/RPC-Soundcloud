param()

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$url = "https://pub-ebdc514ce16c4787b05ea0c4b2f1c58c.r2.dev/RPC-SoundCloud-Setup.exe"
$temp = Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString() + ".exe")

try {
    Write-Host "Downloading the currently published Windows installer..."
    Invoke-WebRequest -Uri $url -OutFile $temp -UseBasicParsing

    $stream = [System.IO.File]::OpenRead($temp)
    try {
        if ($stream.ReadByte() -ne 77 -or $stream.ReadByte() -ne 90) {
            throw "The download is not a Windows executable."
        }
    }
    finally {
        $stream.Dispose()
    }

    $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $temp).Hash
    $path = Join-Path $root "site\assets\installer-checksum.json"
    $reference = [ordered]@{
        filename = "RPC-SoundCloud-Setup.exe"
        sha256 = $hash
    }
    $json = ($reference | ConvertTo-Json) + [Environment]::NewLine
    [System.IO.File]::WriteAllText($path, $json, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "SHA-256: $hash" -ForegroundColor Green
    Write-Host "Updated: $path"
}
finally {
    if (Test-Path -LiteralPath $temp) {
        Remove-Item -LiteralPath $temp -Force
    }
}
