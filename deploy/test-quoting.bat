@echo off
echo Testing argument passing...
set "testarg=%~f0"
echo Batch path: %testarg%
echo.
echo Command that would be run:
echo powershell -NoProfile -Command "Start-Process cmd -Verb RunAs -ArgumentList '/c \"%testarg%\"' -Wait"
echo.
echo Testing simpler version:
powershell -NoProfile -Command "Write-Host 'PowerShell is reachable'"
echo.
echo Testing Start-Process:
powershell -NoProfile -Command "Start-Process cmd -Verb RunAs -ArgumentList '/c \"echo HelloFromAdmin ^> D:\6-19-2026\deploy\admin-hello.txt\"' -Wait"
echo.
if exist "D:\6-19-2026\deploy\admin-hello.txt" (
    echo [OK] Admin file was created
    type "D:\6-19-2026\deploy\admin-hello.txt"
) else (
    echo [FAIL] Admin file was NOT created
)
pause
