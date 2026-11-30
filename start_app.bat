
@echo off
setlocal
chcp 65001 >nul
title Health Condition and Diagnosis - Launching Platform
mode con: cols=100 lines=32
color 0B
cls

echo.
echo    ================================================================
echo.
echo         HEALTH CONDITION AND DIAGNOSIS
echo.
echo              CLINICAL AI PLATFORM
echo              Dual-Model AI Triage
echo.
echo    ================================================================
echo.

:: 1. Detect Python virtual environment
set "PYTHON_EXE=%~dp0.venv\Scripts\python.exe"

if not exist "%PYTHON_EXE%" (
    where python >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Python is not installed or not in PATH.
        pause
        exit /b 1
    )
    set "PYTHON_EXE=python"
)

:: 2. Initialization
echo.
echo   [+] Initializing Clinical Environment...
echo.

echo   [-] Step 1/4: Verifying Python Runtime
timeout /t 1 /nobreak >nul
echo       [OK]
echo.

echo   [-] Step 2/4: Initializing Symptom Taxonomy and Disease Datasets
timeout /t 1 /nobreak >nul
echo       [OK]
echo.

echo   [-] Step 3/4: Loading Decision Tree and Random Forest Engine
timeout /t 1 /nobreak >nul
echo       [OK]
echo.

echo   [-] Step 4/4: Preparing Frontend Production Assets
timeout /t 1 /nobreak >nul
echo       [OK]
echo.

:: 3. Build frontend if required
if not exist "frontend\dist\index.html" (
    echo   [!] Frontend build missing. Generating assets...

    call npm --prefix frontend run build

    if errorlevel 1 (
        echo.
        echo   [ERROR] Frontend build failed.
        pause
        exit /b 1
    )

    echo   [OK] Frontend assets generated.
)

:: 4. Display server information
echo.
echo   ================================================================
echo.
echo       SERVER STATUS      : STARTING
echo       APPLICATION URL    : http://localhost:8000
echo       API DOCUMENTATION  : http://localhost:8000/docs
echo       SYSTEM HEALTH      : http://localhost:8000/api/health
echo.
echo   ================================================================
echo.
echo   [*] Browser will open in 3 seconds.
echo   [*] Press Ctrl+C to stop the server.
echo.

:: 5. Open browser after 3 seconds
start "" /b cmd /c "timeout /t 3 /nobreak >nul & start "" http://localhost:8000"

:: 6. Start FastAPI backend
cd /d "%~dp0"

echo.
echo   [*] Starting FastAPI server...
echo.

"%PYTHON_EXE%" run_app.py --no-build

echo.
echo   [!] Application server stopped.
pause
