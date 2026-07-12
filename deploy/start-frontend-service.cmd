@echo off
chcp 65001 >nul 2>&1
setlocal

for %%A in ("%~dp0..") do set "ROOT_DIR=%%~fA"
set "FRONTEND_DIR=%ROOT_DIR%\Engineering-System-Frontend-main"

set "HOST=0.0.0.0"
set "VITE_PORT=5174"
set "VITE_API_URL=http://10.1.2.31:5000"
set "VITE_API_BASE_URL=http://10.1.2.31:5000/api"
set "VITE_PROXY_TARGET=http://10.1.2.31:5000"
set "__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=10.1.2.31"

echo [frontend-wrapper] Started: %DATE% %TIME%
echo [frontend-wrapper] ROOT_DIR=%ROOT_DIR%
echo [frontend-wrapper] FRONTEND_DIR=%FRONTEND_DIR%
echo [frontend-wrapper] HOST=%HOST%
echo [frontend-wrapper] VITE_PORT=%VITE_PORT%
echo [frontend-wrapper] VITE_API_URL=%VITE_API_URL%

if not exist "%FRONTEND_DIR%\package.json" (
    echo [frontend-wrapper] FAIL: package.json not found.
    exit /b 1
)

cd /d "%FRONTEND_DIR%" || exit /b 1

where node
node -v

if not exist "%FRONTEND_DIR%\node_modules\vite\bin\vite.js" (
    echo [frontend-wrapper] FAIL: frontend dependencies are missing. Run npm install in %FRONTEND_DIR%.
    exit /b 1
)

node "%FRONTEND_DIR%\node_modules\vite\bin\vite.js" --port 5174 --host 0.0.0.0
