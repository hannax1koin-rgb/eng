@echo off
chcp 65001 >nul 2>&1

set "ROOT_DIR=%~dp0.."
set "NSSM_DIR=%ROOT_DIR%\deploy\nssm"
set "NSSM_EXE=%NSSM_DIR%\nssm.exe"

echo [1] Testing PATH components...
echo ROOT_DIR=%ROOT_DIR%
echo NSSM_EXE=%NSSM_EXE%

echo [2] Checking NSSM...
if exist "%NSSM_EXE%" (echo [OK] NSSM found) else (echo [FAIL] NSSM not found)

echo [3] Finding Node.js...
set "NODE_EXE="
for /f "tokens=*" %%i in ('where node 2^>nul') do (
    if not defined NODE_EXE set "NODE_EXE=%%i"
)
if defined NODE_EXE (echo [OK] Node.js: %NODE_EXE%) else (echo [FAIL] Node.js not found)

echo [4] Checking backend dirs...
if exist "%ROOT_DIR%\Engineering-System-Backend-main\package.json" (echo [OK] Backend package.json) else (echo [FAIL] Backend package.json)
if exist "%ROOT_DIR%\Engineering-System-Frontend-main\package.json" (echo [OK] Frontend package.json) else (echo [FAIL] Frontend package.json)
if exist "%ROOT_DIR%\company-system\admin-panel\package.json" (echo [OK] Admin-panel package.json) else (echo [FAIL] Admin-panel package.json)

echo [5] Testing npm install (backend)...
cd /d "%ROOT_DIR%\Engineering-System-Backend-main"
call npm install --loglevel=warn
if %errorlevel% equ 0 (echo [OK] Backend npm install) else (echo [FAIL] Backend npm install)

echo [6] Testing npm install (frontend)...
cd /d "%ROOT_DIR%\Engineering-System-Frontend-main"
call npm install --loglevel=warn
if %errorlevel% equ 0 (echo [OK] Frontend npm install) else (echo [FAIL] Frontend npm install)

echo [7] Testing npm install (admin-panel)...
cd /d "%ROOT_DIR%\company-system\admin-panel"
call npm install --loglevel=warn
if %errorlevel% equ 0 (echo [OK] Admin-panel npm install) else (echo [FAIL] Admin-panel npm install)

echo [DONE] All checks complete
pause
