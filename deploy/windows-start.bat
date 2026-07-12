@echo off
chcp 65001 >nul 2>&1
title Engineering System - Windows Services Setup
setlocal enabledelayedexpansion

set "LOG_FILE=D:\6-19-2026\deploy\setup-log.txt"

for %%A in ("%~dp0..") do set "ROOT_DIR=%%~fA"
set "NSSM_DIR=%ROOT_DIR%\deploy\nssm"
set "NSSM_EXE=%NSSM_DIR%\nssm.exe"
set "NODE_EXE="

if "%1"=="--remove" goto :remove_services
if "%1"=="--help" goto :show_help
if "%1"=="--status" goto :show_status

echo === Engineering System Setup === > "%LOG_FILE%"
echo Started: %DATE% %TIME% >> "%LOG_FILE%"
echo ROOT_DIR=%ROOT_DIR% >> "%LOG_FILE%"
echo NSSM_EXE=%NSSM_EXE% >> "%LOG_FILE%"

:check_admin
openfiles >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Administrator privileges required.
    echo        Attempting to restart with admin rights...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs -Wait"
    echo [WARN] Elevation attempt finished. If services were not created, run this file as Administrator.
    echo.
    timeout /t 10
    exit /b
)

echo [OK] Running as administrator >> "%LOG_FILE%"

echo =============================================
echo  Engineering System - Windows Services Setup
echo =============================================

REM ---- NSSM ----
echo [..] Checking NSSM... >> "%LOG_FILE%"
if not exist "%NSSM_EXE%" (
    echo [..] Downloading NSSM...
    if not exist "%NSSM_DIR%" mkdir "%NSSM_DIR%"
    echo [..] Download URL: https://github.com/ONLYOFFICE/nssm/releases/download/v2.24.1/nssm_x64.zip
    powershell -NoProfile -Command ^
        "$zip='%NSSM_DIR%\nssm.zip'; " ^
        "$url='https://github.com/ONLYOFFICE/nssm/releases/download/v2.24.1/nssm_x64.zip'; " ^
        "try { [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing; " ^
        "Expand-Archive -Path $zip -DestinationPath '%NSSM_DIR%' -Force; " ^
        "if (Test-Path '%NSSM_DIR%\nssm-2.24.1\nssm.exe') { Move-Item -Path '%NSSM_DIR%\nssm-2.24.1\nssm.exe' -Destination '%NSSM_EXE%' -Force } " ^
        "elseif (Test-Path '%NSSM_DIR%\nssm.exe') { Move-Item -Path '%NSSM_DIR%\nssm.exe' -Destination '%NSSM_EXE%' -Force } " ^
        "Remove-Item -Recurse -Force $zip -ErrorAction 0 } catch { 'NSSM download failed: ' + $_.Exception.Message }"
    if not exist "%NSSM_EXE%" (
        echo [FAIL] Could not download NSSM.
        echo        Try: winget install NSSM.NSSM
        pause
        exit /b 1
    )
    echo [OK] NSSM installed.
) else (
    echo [OK] NSSM found.
)
echo [OK] NSSM ready >> "%LOG_FILE%"

echo.

REM ---- Node.js ----
echo [..] Finding Node.js... >> "%LOG_FILE%"
for /f "tokens=*" %%i in ('where node 2^>nul') do (
    if not defined NODE_EXE set "NODE_EXE=%%i"
)
if not defined NODE_EXE (
    echo [FAIL] Node.js not found. Install from https://nodejs.org
    echo [FAIL] Node.js not found >> "%LOG_FILE%"
    pause
    exit /b 1
)
echo [OK] Node.js: %NODE_EXE%
echo [OK] Node.js: %NODE_EXE% >> "%LOG_FILE%"

echo.

REM ---- npm dependencies ----
echo [..] Installing backend dependencies...
cd /d "%ROOT_DIR%\Engineering-System-Backend-main"
call npm install --loglevel=warn >> "%LOG_FILE%" 2>&1
if %errorlevel% neq 0 (
    echo [FAIL] Backend npm install failed. Check: %LOG_FILE%
    pause
    exit /b 1
)
echo [OK] Backend dependencies

echo [..] Installing frontend dependencies...
cd /d "%ROOT_DIR%\Engineering-System-Frontend-main"
call npm install --loglevel=warn >> "%LOG_FILE%" 2>&1
if %errorlevel% neq 0 (
    echo [FAIL] Frontend npm install failed. Check: %LOG_FILE%
    pause
    exit /b 1
)
echo [OK] Frontend dependencies

echo [..] Installing admin-panel dependencies...
cd /d "%ROOT_DIR%\company-system\admin-panel"
call npm install --loglevel=warn >> "%LOG_FILE%" 2>&1
if %errorlevel% neq 0 (
    echo [FAIL] Admin-panel npm install failed. Check: %LOG_FILE%
    pause
    exit /b 1
)
echo [OK] Admin-panel dependencies

echo.
if not exist "%ROOT_DIR%\deploy\logs" mkdir "%ROOT_DIR%\deploy\logs"
echo [OK] Logs directory ready >> "%LOG_FILE%"

echo =============================================
echo  Creating Windows Services
echo =============================================
echo [..] Creating services... >> "%LOG_FILE%"

for %%s in (EngineeringBackend EngineeringFrontend EngineeringAdminPanel) do (
    "%NSSM_EXE%" stop %%s >nul 2>&1
    "%NSSM_EXE%" remove %%s confirm >nul 2>&1
    sc delete %%s >nul 2>&1
)

REM ---- Backend (port 5000) ----
echo [..] Creating EngineeringBackend...
echo [..] Creating EngineeringBackend... >> "%LOG_FILE%"
"%NSSM_EXE%" install EngineeringBackend "%NODE_EXE%"
if %errorlevel% neq 0 ( echo [FAIL] NSSM install failed & pause & exit /b 1 )
"%NSSM_EXE%" set EngineeringBackend AppParameters "restart-server.js"
"%NSSM_EXE%" set EngineeringBackend AppDirectory "%ROOT_DIR%\Engineering-System-Backend-main"
"%NSSM_EXE%" set EngineeringBackend AppEnvironmentExtra NODE_ENV=production PORT=5000
"%NSSM_EXE%" set EngineeringBackend DisplayName "Engineering System Backend"
"%NSSM_EXE%" set EngineeringBackend Description "Express API Server on port 5000"
"%NSSM_EXE%" set EngineeringBackend Start SERVICE_AUTO_START
"%NSSM_EXE%" set EngineeringBackend AppStdout "%ROOT_DIR%\deploy\logs\backend-out.log"
"%NSSM_EXE%" set EngineeringBackend AppStderr "%ROOT_DIR%\deploy\logs\backend-err.log"
"%NSSM_EXE%" set EngineeringBackend AppRotateFiles 1
"%NSSM_EXE%" set EngineeringBackend AppRotateSeconds 86400
"%NSSM_EXE%" set EngineeringBackend AppNoConsole 1
echo [OK] EngineeringBackend created

REM ---- Frontend (port 5174) ----
echo [..] Creating EngineeringFrontend...
echo [..] Creating EngineeringFrontend... >> "%LOG_FILE%"
"%NSSM_EXE%" install EngineeringFrontend "%NODE_EXE%"
if %errorlevel% neq 0 ( echo [FAIL] NSSM install failed & pause & exit /b 1 )
"%NSSM_EXE%" set EngineeringFrontend AppParameters "%ROOT_DIR%\Engineering-System-Frontend-main\node_modules\vite\bin\vite.js --port 5174 --host 0.0.0.0"
"%NSSM_EXE%" set EngineeringFrontend AppDirectory "%ROOT_DIR%\Engineering-System-Frontend-main"
"%NSSM_EXE%" set EngineeringFrontend DisplayName "Engineering System Frontend"
"%NSSM_EXE%" set EngineeringFrontend Description "Vite dev server for admin frontend on port 5174"
"%NSSM_EXE%" set EngineeringFrontend Start SERVICE_AUTO_START
"%NSSM_EXE%" set EngineeringFrontend AppStdout "%ROOT_DIR%\deploy\logs\frontend-out.log"
"%NSSM_EXE%" set EngineeringFrontend AppStderr "%ROOT_DIR%\deploy\logs\frontend-err.log"
"%NSSM_EXE%" set EngineeringFrontend AppRotateFiles 1
"%NSSM_EXE%" set EngineeringFrontend AppRotateSeconds 86400
"%NSSM_EXE%" set EngineeringFrontend AppNoConsole 1
echo [OK] EngineeringFrontend created

REM ---- Admin Panel (port 4000) ----
echo [..] Creating EngineeringAdminPanel...
echo [..] Creating EngineeringAdminPanel... >> "%LOG_FILE%"
"%NSSM_EXE%" install EngineeringAdminPanel "%NODE_EXE%"
if %errorlevel% neq 0 ( echo [FAIL] NSSM install failed & pause & exit /b 1 )
"%NSSM_EXE%" set EngineeringAdminPanel AppParameters "%ROOT_DIR%\company-system\admin-panel\node_modules\vite\bin\vite.js --port 4000 --host 0.0.0.0"
"%NSSM_EXE%" set EngineeringAdminPanel AppDirectory "%ROOT_DIR%\company-system\admin-panel"
"%NSSM_EXE%" set EngineeringAdminPanel DisplayName "Engineering System Admin Panel"
"%NSSM_EXE%" set EngineeringAdminPanel Description "Vite dev server for admin panel on port 4000"
"%NSSM_EXE%" set EngineeringAdminPanel Start SERVICE_AUTO_START
"%NSSM_EXE%" set EngineeringAdminPanel AppStdout "%ROOT_DIR%\deploy\logs\admin-out.log"
"%NSSM_EXE%" set EngineeringAdminPanel AppStderr "%ROOT_DIR%\deploy\logs\admin-err.log"
"%NSSM_EXE%" set EngineeringAdminPanel AppRotateFiles 1
"%NSSM_EXE%" set EngineeringAdminPanel AppRotateSeconds 86400
"%NSSM_EXE%" set EngineeringAdminPanel AppNoConsole 1
echo [OK] EngineeringAdminPanel created

echo.
echo =============================================
echo  Starting Services...
echo =============================================
echo [..] Starting services... >> "%LOG_FILE%"

"%NSSM_EXE%" start EngineeringBackend   && (echo [OK] Backend started      & echo [OK] Backend started >> "%LOG_FILE%") || (echo [FAIL] Backend did not start & echo [FAIL] Backend did not start >> "%LOG_FILE%")
"%NSSM_EXE%" start EngineeringFrontend  && (echo [OK] Frontend started     & echo [OK] Frontend started >> "%LOG_FILE%") || (echo [FAIL] Frontend did not start & echo [FAIL] Frontend did not start >> "%LOG_FILE%")
"%NSSM_EXE%" start EngineeringAdminPanel && (echo [OK] Admin Panel started & echo [OK] Admin Panel started >> "%LOG_FILE%") || (echo [FAIL] Admin Panel did not start & echo [FAIL] Admin Panel did not start >> "%LOG_FILE%")

echo.
echo =============================================
echo  DONE - Services installed
echo =============================================
echo.
echo  Service Name           Port   Description
echo  -------------------------------------------
echo  EngineeringBackend     :5000  API Server
echo  EngineeringFrontend    :5174  Admin Frontend
echo  EngineeringAdminPanel  :4000  Admin Panel
echo.
echo  These services start automatically on boot.
echo.
echo  Manage:  services.msc
echo  Status:  %~nx0 --status
echo  Remove:  %~nx0 --remove
echo.
echo [OK] Setup complete >> "%LOG_FILE%"
echo Log file: %LOG_FILE%

echo.
echo Window will close in 60 seconds or press any key to exit...
timeout /t 60
exit /b 0

:remove_services
openfiles >nul 2>&1
if %errorlevel% neq 0 (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -ArgumentList '--remove' -Verb RunAs -Wait"
    exit /b
)
echo [INFO] Stopping and removing services...
for %%s in (EngineeringBackend EngineeringFrontend EngineeringAdminPanel) do (
    if exist "%NSSM_EXE%" (
        "%NSSM_EXE%" stop %%s >nul 2>&1
        "%NSSM_EXE%" remove %%s confirm >nul 2>&1
    )
    sc delete %%s >nul 2>&1
    echo [OK] %%s removed
)
echo.
pause
exit /b 0

:show_status
echo Service Status:
echo ===============
for %%s in (EngineeringBackend EngineeringFrontend EngineeringAdminPanel) do (
    if exist "%NSSM_EXE%" (
        "%NSSM_EXE%" status %%s | find "SERVICE_RUNNING" >nul && echo [RUNNING] %%s || echo [STOPPED] %%s
    ) else (
        sc query %%s 2>nul | find "STATE" | find "RUNNING" >nul && echo [RUNNING] %%s || echo [STOPPED] %%s
    )
)
echo.
pause
exit /b 0

:show_help
echo Usage: %~nx0 [--remove^|--status^|--help]
echo.
echo   (no args)   Creates and starts Windows services
echo   --remove    Stops and removes all services
echo   --status    Shows service status
echo   --help      Shows this help
echo.
echo Services:
echo   EngineeringBackend    - port 5000  (Express API)
echo   EngineeringFrontend   - port 5174  (Admin Frontend)
echo   EngineeringAdminPanel - port 4000  (Admin Panel)
echo.
pause
exit /b 0