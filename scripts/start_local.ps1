<#
.SYNOPSIS
    Starts all Polaris NIDS services locally (ML Service, Backend API, and Frontend Dashboard).
.DESCRIPTION
    Launches uvicorn on port 8000, express backend on port 3001, and vite frontend on port 5173.
#>

$root = Split-Path -Parent $PSScriptRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "🛡️  Starting Polaris NIDS Services Locally" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

# 1. Start ML Service (Port 8000)
Write-Host "`n[1/3] Starting FastAPI ML Inference Service on port 8000..." -ForegroundColor Yellow
$mlJob = Start-Process -FilePath "$root\.venv\Scripts\python.exe" -ArgumentList "-m uvicorn app.main:app --host 0.0.0.0 --port 8000" -WorkingDirectory "$root\ml-service" -PassThru -NoNewWindow

# 2. Start Backend API (Port 3001)
Write-Host "[2/3] Starting Node.js / Express Backend on port 3001..." -ForegroundColor Yellow
$backendJob = Start-Process -FilePath "node" -ArgumentList "src/index.js" -WorkingDirectory "$root\backend" -PassThru -NoNewWindow

# 3. Start Frontend Dashboard (Port 5173)
Write-Host "[3/3] Starting Vite React Frontend Dashboard on port 5173..." -ForegroundColor Yellow
$frontendJob = Start-Process -FilePath "npx.cmd" -ArgumentList "vite --host 0.0.0.0" -WorkingDirectory "$root\frontend" -PassThru -NoNewWindow

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host "✅ All Polaris NIDS services have been launched!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  🖥️  Frontend Dashboard:  http://localhost:5173" -ForegroundColor White
Write-Host "  🛡️  Backend API:         http://localhost:3001" -ForegroundColor White
Write-Host "  🔬  ML Service & Docs:   http://localhost:8000/docs" -ForegroundColor White
Write-Host "`nTo stop all services, run: .\scripts\stop_local.ps1" -ForegroundColor Gray
