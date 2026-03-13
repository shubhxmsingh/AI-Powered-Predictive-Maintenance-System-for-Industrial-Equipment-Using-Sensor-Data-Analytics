@echo off
REM Predictive Maintenance System - Windows Launcher
REM This script starts all components automatically

echo ===============================================
echo  AI-Powered Predictive Maintenance System
echo  Automated Launcher for Windows
echo ===============================================
echo.

REM Check Python installation
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8 or higher
    pause
    exit /b 1
)

echo [1/4] Checking dependencies...
python -c "import flask, sklearn, numpy, pandas" >nul 2>&1
if errorlevel 1 (
    echo WARNING: Dependencies not found. Installing...
    cd backend
    pip install -r requirements.txt
    cd ..
    if errorlevel 1 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)
echo      Dependencies OK

echo.
echo [2/4] Starting Backend API Server...
start "Backend API" cmd /k "cd backend && python app.py"
timeout /t 3 /nobreak >nul

echo [3/4] Starting Sensor Simulator...
start "Sensor Simulator" cmd /k "cd backend && python sensor_simulator.py continuous"
timeout /t 2 /nobreak >nul

echo [4/4] Starting Frontend Dashboard...
cd frontend
start "Dashboard Server" cmd /k "python -m http.server 8000"
timeout /t 2 /nobreak >nul

echo.
echo ===============================================
echo  System Started Successfully!
echo ===============================================
echo.
echo  Backend API:    http://localhost:5000
echo  Dashboard:      http://localhost:8000
echo.
echo  Three windows have been opened:
echo  1. Backend API Server
echo  2. Sensor Simulator
echo  3. Dashboard Web Server
echo.
echo  Opening dashboard in browser...
timeout /t 2 /nobreak >nul
start http://localhost:8000

echo.
echo  To stop the system:
echo  - Close all three command windows
echo  - Or press Ctrl+C in each window
echo.
echo Press any key to exit this launcher...
pause >nul
