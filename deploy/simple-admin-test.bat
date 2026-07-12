@echo off
echo [INFO] Checking admin...
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Not admin, trying to elevate...
    powershell -NoProfile -Command "Start-Process cmd -Verb RunAs -ArgumentList '/c \"D:\6-19-2026\deploy\simple-admin-test.bat\"' -Wait"
    echo [INFO] After elevation command
    pause
    exit /b
)
echo [INFO] Running as admin!
echo Admin test > "%TEMP%\admin-test-%RANDOM%.txt"
echo [INFO] File created
pause
