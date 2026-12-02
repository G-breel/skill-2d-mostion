# Bungkus skill + channel-kit + project template jadi satu zip untuk dibagikan.
# usage: powershell -File pack.ps1 [-Out C:\path\cartoon-short-kit.zip]
param([string]$Out = "")

$ErrorActionPreference = "Stop"
$root = "C:\Users\breel\Documents\ai video\ai conten v2"
$proj = "C:\shorts\pisa"
$stage = Join-Path $env:TEMP "cartoon-short-pack"
$zip = if ($Out) { $Out } else { Join-Path $root "dist\cartoon-short-kit.zip" }

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
$pack = Join-Path $stage "cartoon-short-kit"
New-Item -ItemType Directory -Path (Join-Path $pack "skill") -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $pack "channel-kit") -Force | Out-Null

Copy-Item (Join-Path $root "skills\cartoon-3d-short") (Join-Path $pack "skill\cartoon-3d-short") -Recurse
Copy-Item (Join-Path $root "channel-kit\*") (Join-Path $pack "channel-kit") -Recurse
Copy-Item (Join-Path $root "channel-kit\INSTALL.md") (Join-Path $pack "INSTALL.md")

# template: semua yang perlu, tanpa node_modules / hasil render / VO / cerita lama
robocopy $proj (Join-Path $pack "template") /E /XD node_modules out voice .git .cache stories /XF .env *.log | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy gagal: $LASTEXITCODE" }

$outDir = Split-Path $zip -Parent
New-Item -ItemType Directory -Path $outDir -Force | Out-Null
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path (Join-Path $pack "*") -DestinationPath $zip -CompressionLevel Optimal

"{0:N1} MB -> {1}" -f ((Get-Item $zip).Length / 1MB), $zip
