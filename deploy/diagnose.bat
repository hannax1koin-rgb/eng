@echo off
set "LOG=D:\6-19-2026\deploy\diagnose-log.txt"
echo Starting diagnosis at %DATE% %TIME% > "%LOG%"

echo Step 1: Variables >> "%LOG%"
set "ROOT_DIR=%~dp0.."
set "NSSM_DIR=%ROOT_DIR%\deploy\nssm"
set "NSSM_EXE=%NSSM_DIR%\nssm.exe"
echo ROOT_DIR=%ROOT_DIR% >> "%LOG%"
echo NSSM_EXE=%NSSM_EXE% >> "%LOG%"
echo Full path: %~f0 >> "%LOG%"

echo Step 2: Admin check >> "%LOG%"
net session >nul 2>&1
echo Admin check errorlevel: %errorlevel% >> "%LOG%"

echo Step 3: NSSM check >> "%LOG%"
if exist "%NSSM_EXE%" (
    echo NSSM found >> "%LOG%"
) else (
    echo NSSM NOT FOUND >> "%LOG%"
)

echo Step 4: Node.js >> "%LOG%"
where node >> "%LOG%" 2>&1
echo where node errorlevel: %errorlevel% >> "%LOG%"

echo Step 5: npm install (backend) >> "%LOG%"
cd /d "%ROOT_DIR%\Engineering-System-Backend-main"
echo Current dir: >> "%LOG%"
cd >> "%LOG%" 2>&1
echo Starting npm install... >> "%LOG%"
call npm install --loglevel=warn >> "%LOG%" 2>&1
echo npm install exit: %errorlevel% >> "%LOG%"

echo Step 6: npm install (frontend) >> "%LOG%"
cd /d "%ROOT_DIR%\Engineering-System-Frontend-main"
echo Starting npm install... >> "%LOG%"
call npm install --loglevel=warn >> "%LOG%" 2>&1
echo npm install exit: %errorlevel% >> "%LOG%"

echo Step 7: npm install (admin-panel) >> "%LOG%"
cd /d "%ROOT_DIR%\company-system\admin-panel"
echo Starting npm install... >> "%LOG%"
call npm install --loglevel=warn >> "%LOG%" 2>&1
echo npm install exit: %errorlevel% >> "%LOG%"

echo Step 8: NSSM test >> "%LOG%"
if exist "%NSSM_EXE%" (
    "%NSSM_EXE%" >> "%LOG%" 2>&1
    echo NSSM run exit: %errorlevel% >> "%LOG%"
)

echo DONE >> "%LOG%"
