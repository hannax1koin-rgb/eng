@echo off
chcp 65001 >nul 2>&1
setlocal

for %%A in ("%~dp0..") do set "ROOT_DIR=%%~fA"
set "BACKEND_DIR=%ROOT_DIR%\Engineering-System-Backend-main"

set "NODE_ENV=production"
set "PORT=5000"
set "BACKEND_HOST=0.0.0.0"
set "FRONTEND_ORIGIN=http://10.1.2.31:5174"
set "MONGO_URL=mongodb://127.0.0.1:27017/System_All"
set "CENTRAL_FETCH_SCHEDULE_ENABLED=true"
set "CENTRAL_FETCH_CRON=0 */6 * * *"
set "CENTRAL_FETCH_USERNAME=ادارة الاشغال العسكرية"
set "CENTRAL_FETCH_PASSWORD=WMA243548"
set "CENTRAL_FETCH_DATE=01/1/2025"
set "CENTRAL_FETCH_FORM_TYPE=paid"
set "CENTRAL_FETCH_SERVER_DOWNLOADS_DIR=%PUBLIC%\Downloads"

echo [backend-wrapper] Started: %DATE% %TIME%
echo [backend-wrapper] ROOT_DIR=%ROOT_DIR%
echo [backend-wrapper] BACKEND_DIR=%BACKEND_DIR%
echo [backend-wrapper] NODE_ENV=%NODE_ENV%
echo [backend-wrapper] BACKEND_HOST=%BACKEND_HOST%
echo [backend-wrapper] PORT=%PORT%
echo [backend-wrapper] FRONTEND_ORIGIN=%FRONTEND_ORIGIN%
echo [backend-wrapper] MONGO_URL=%MONGO_URL%
echo [backend-wrapper] CENTRAL_FETCH_SCHEDULE_ENABLED=%CENTRAL_FETCH_SCHEDULE_ENABLED%
echo [backend-wrapper] CENTRAL_FETCH_CRON=%CENTRAL_FETCH_CRON%
echo [backend-wrapper] CENTRAL_FETCH_SERVER_DOWNLOADS_DIR=%CENTRAL_FETCH_SERVER_DOWNLOADS_DIR%

if not exist "%BACKEND_DIR%\package.json" (
    echo [backend-wrapper] FAIL: package.json not found.
    exit /b 1
)

cd /d "%BACKEND_DIR%" || exit /b 1

where node
node -v

if not exist "%BACKEND_DIR%\node_modules\express\package.json" (
    echo [backend-wrapper] FAIL: backend dependencies are missing. Run npm install in %BACKEND_DIR%.
    exit /b 1
)

echo [backend-wrapper] Checking MongoDB on 127.0.0.1:27017...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$port=27017; " ^
    "function Test-MongoPort { " ^
    "  $client=New-Object Net.Sockets.TcpClient; " ^
    "  try { $async=$client.BeginConnect('127.0.0.1',$port,$null,$null); if (-not $async.AsyncWaitHandle.WaitOne(2000,$false)) { return $false }; $client.EndConnect($async); return $true } " ^
    "  catch { return $false } " ^
    "  finally { $client.Close() } " ^
    "}; " ^
    "if (-not (Test-MongoPort)) { " ^
    "  $svc=Get-Service -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'mongo' -or $_.DisplayName -match 'mongo' } | Select-Object -First 1; " ^
    "  if ($svc) { Write-Output ('[backend-wrapper] Found MongoDB service: ' + $svc.Name + ' (' + $svc.Status + ')'); if ($svc.Status -ne 'Running') { try { Start-Service -Name $svc.Name -ErrorAction Stop; Write-Output '[backend-wrapper] MongoDB service start requested.' } catch { Write-Output ('[backend-wrapper] Could not start MongoDB service: ' + $_.Exception.Message) } } } " ^
    "  else { Write-Output '[backend-wrapper] No MongoDB Windows service found.' } " ^
    "}; " ^
    "$deadline=(Get-Date).AddSeconds(60); " ^
    "while ((Get-Date) -lt $deadline) { if (Test-MongoPort) { Write-Output '[backend-wrapper] MongoDB is reachable on 127.0.0.1:27017.'; exit 0 }; Start-Sleep -Seconds 2 }; " ^
    "Write-Output '[backend-wrapper] FAIL: MongoDB is not reachable on 127.0.0.1:27017. Start/install MongoDB before starting the backend.'; exit 2"
if errorlevel 1 (
    echo [backend-wrapper] FAIL: MongoDB is not reachable. Backend cannot start.
    exit /b 1
)

node restart-server.js
