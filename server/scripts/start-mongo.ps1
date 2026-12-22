$mongod = Join-Path $env:LOCALAPPDATA "Programs\MongoDB\mongodb-win32-x86_64-windows-8.0.15\bin\mongod.exe"
$dataDir = Join-Path $env:LOCALAPPDATA "MongoDB\data"

if (-not (Test-Path $mongod)) {
  Write-Error "mongod.exe not found at $mongod"
  exit 1
}

New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
Write-Host "Starting MongoDB on mongodb://127.0.0.1:27017 (data: $dataDir)"
& $mongod --dbpath $dataDir --bind_ip 127.0.0.1 --port 27017
