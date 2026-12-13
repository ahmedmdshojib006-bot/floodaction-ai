# FloodAction AI One-Click Local Launcher (Windows PowerShell)
# Starts FastAPI Backend (port 8000), Telegram Bot Polling, and Vite Frontend (port 5173)

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PythonExe = "C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe"
if (-not (Test-Path $PythonExe)) {
    $PythonExe = "python"
}

Write-Host "Starting FloodAction AI Backend (http://127.0.0.1:8000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootDir'; & '$PythonExe' -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload"

Start-Sleep -Seconds 2

Write-Host "Starting FloodAction AI Telegram Bot (@flood_action_test_bot)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootDir'; & '$PythonExe' backend/run_bot.py"

Write-Host "Starting FloodAction AI Frontend (http://localhost:5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootDir'; npm run dev"

Start-Sleep -Seconds 3
Start-Process "http://localhost:5173"

Write-Host "`nAll 3 services launched! Opened http://localhost:5173 (live Telegram sync active here)." -ForegroundColor White
