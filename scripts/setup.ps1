# ==============================================================================
# KrishiBlock Windows PowerShell Environment Setup Script
# Target OS: Windows 10 / 11 (Native PowerShell & Docker Desktop)
# ==============================================================================

$ErrorActionPreference = "Stop"

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "🌾 KrishiBlock Environment Setup for Native Windows PowerShell" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan

# 1. Check Node.js
Write-Host "`n[1/4] Checking Node.js..." -ForegroundColor Yellow
if (Get-Command node -ErrorAction SilentlyContinue) {
    $nodeVer = node -v
    Write-Host "✔ Node.js installed: $nodeVer" -ForegroundColor Green
} else {
    Write-Host "✘ Node.js not found in PATH. Please install Node.js v18+ from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# 2. Check Docker Desktop
Write-Host "`n[2/4] Checking Docker Desktop..." -ForegroundColor Yellow
if (Get-Command docker -ErrorAction SilentlyContinue) {
    $dockerVer = docker --version
    Write-Host "✔ Docker installed: $dockerVer" -ForegroundColor Green
} else {
    Write-Host "⚠ Docker not detected. Node backend will automatically run in High-Fidelity Gateway Mock Mode." -ForegroundColor Yellow
}

# 3. Compile Chaincode & Install Dependencies across monorepo
Write-Host "`n[3/4] Installing dependencies & building smart contract..." -ForegroundColor Yellow

Write-Host "-> Installing /blockchain dependencies..." -ForegroundColor Gray
Push-Location "$PSScriptRoot\..\blockchain"
npm install
npm run build
Pop-Location

Write-Host "-> Installing /backend dependencies..." -ForegroundColor Gray
Push-Location "$PSScriptRoot\..\backend"
npm install
Pop-Location

Write-Host "-> Installing /web-dashboard dependencies..." -ForegroundColor Gray
Push-Location "$PSScriptRoot\..\web-dashboard"
npm install
Pop-Location

Write-Host "-> Installing /mobile-app dependencies..." -ForegroundColor Gray
Push-Location "$PSScriptRoot\..\mobile-app"
npm install
Pop-Location

# 4. Summary & Instructions
Write-Host "`n======================================================================" -ForegroundColor Green
Write-Host "🎉 KrishiBlock Windows Setup Complete!" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Green
Write-Host "You can now run all components directly on Windows:"
Write-Host "  1. Express Backend API:   cd backend; npm run dev" -ForegroundColor Cyan
Write-Host "  2. Citi Web Dashboard:    cd web-dashboard; npm run dev" -ForegroundColor Cyan
Write-Host "  3. Farmer Mobile App:     cd mobile-app; npm start" -ForegroundColor Cyan
Write-Host "`nNote: If running a full live Fabric Docker network on Windows, using WSL2 (Ubuntu) is recommended." -ForegroundColor Gray
Write-Host "======================================================================" -ForegroundColor Green
