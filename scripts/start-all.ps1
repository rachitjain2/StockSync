# ==============================================================================
# StockSync Multi-Service Cluster Orchestrator (Windows PowerShell)
# Track PS21: Microservices & Distributed Systems with Graftcode
# ==============================================================================

Write-Host "====================================================================" -ForegroundColor Cyan
Write-Host "  StockSync — Distributed Inventory & Order Management Platform    " -ForegroundColor Cyan
Write-Host "  Starting Graftcode Gateways & Frontend Cluster...                " -ForegroundColor Cyan
Write-Host "====================================================================" -ForegroundColor Cyan

$EnvFile = Join-Path $PSScriptRoot "..\.env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        if ($_ -match "^\s*([^#=]+)=(.*)$") {
            [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim())
        }
    }
}

$ProjectKey = $env:GC_PROJECT_KEY
if (-not $ProjectKey) {
    Write-Warning "GC_PROJECT_KEY not found in environment or .env. Using default configured project key."
    $ProjectKey = "rachitjain:eyJhbGciOiJSUzI1NiIsImtpZCI6IjAxYTIyM2M4LTVjNTgtNzI3OC04MGM5LWFkMDA4ZDdlYTc4ZCIsInR5cCI6IkpXVCJ9.eyJwaWQiOiIwMWEyMjNjNy1kMjkwLTc3OWItOGYxYy1hZTkzMGFhYTBiODYiLCJraWQiOiIwMWEyMjNjOC01YzU4LTcyNzgtODBjOS1hZDAwOGQ3ZWE3OGQiLCJpYXQiOjE3OTU4OTY2NjMsImV4cCI6MjUzNDAyMzAwNzk5LCJpc3MiOiJncmFmdGNvZGUtZ2F0ZXdheSIsImF1ZCI6ImdyYWZ0Y29kZS1hcGkifQ.mGBDklVdiaIuQvaNcgfFezO0gF2CfS2-X_IEL8rhWshToI8WBNBRiMhxLByd2hyLiTkrVFg6wXKsTHwS8018UEcVXsuMrAyqXEDfbRnU99xI3NmXXzMmXDWLHfq25bJo8RpQiKl9_a6VZ8BvUpxMt_31QYn-sxfQbyeVX2fH9fGC2u7pYcdqqdkL1s5oUVsfyiJFTChBZLvszDiPc6zztEKXZKvyT2Axku1qv9pAAAumhTK1S3GqTj4HEwDbkEoZ-VQRx_GLM0NPSG0BFfMA3HIwNJtZ484EwUKq4ip_Duk-sMHXCHW1eF8ubF1ffFz0f6f-3tkl9DHO83m0CZ-Z4w"
}

$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $RootDir

# 1. Start Inventory Service Gateway (:8081)
Write-Host "[1/4] Launching Inventory Service Gateway on Port 8081..." -ForegroundColor Green
$InvProcess = Start-Process -FilePath ".\gg.exe" -ArgumentList "--runtime nodejs --modules .\services\inventory-service\package.json --port 8081 --httpPort 8181 --projectKey `"$ProjectKey`"" -PassThru -NoNewWindow

# 2. Start Order Service Gateway (:8082)
Write-Host "[2/4] Launching Order Service Gateway on Port 8082..." -ForegroundColor Green
$OrdProcess = Start-Process -FilePath ".\gg.exe" -ArgumentList "--runtime nodejs --modules .\services\order-service\package.json --port 8082 --httpPort 8182 --projectKey `"$ProjectKey`"" -PassThru -NoNewWindow

# 3. Start Analytics Service Gateway (:8083)
Write-Host "[3/4] Launching Analytics Service Gateway on Port 8083..." -ForegroundColor Green
$AnaProcess = Start-Process -FilePath ".\gg.exe" -ArgumentList "--runtime nodejs --modules .\services\analytics-service\package.json --port 8083 --httpPort 8183 --projectKey `"$ProjectKey`"" -PassThru -NoNewWindow

Start-Sleep -Seconds 3

# 4. Start Next.js Frontend (:3000)
Write-Host "[4/4] Starting Next.js Frontend Dashboard on http://localhost:3000..." -ForegroundColor Cyan
Write-Host ""
Write-Host "Services successfully running:" -ForegroundColor Yellow
Write-Host "  • Inventory Gateway : ws://localhost:8081/ws | Vision: http://localhost:8081/GV" -ForegroundColor White
Write-Host "  • Order Gateway     : ws://localhost:8082/ws | Vision: http://localhost:8082/GV" -ForegroundColor White
Write-Host "  • Analytics Gateway : ws://localhost:8083/ws | Vision: http://localhost:8083/GV" -ForegroundColor White
Write-Host "  • Frontend UI       : http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to stop all cluster services." -ForegroundColor Gray

try {
    npm --prefix frontend run dev
} finally {
    Write-Host "`nStopping cluster gateways..." -ForegroundColor Yellow
    Stop-Process -Id $InvProcess.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $OrdProcess.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $AnaProcess.Id -ErrorAction SilentlyContinue
    Write-Host "Cluster stopped." -ForegroundColor Green
}
