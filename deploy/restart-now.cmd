@echo off
chcp 65001 >nul 2>&1
cd /d "D:\6-19-2026\deploy"
"D:\6-19-2026\deploy\nssm\nssm.exe" restart EngineeringBackend
echo EngineeringBackend: %errorlevel%
"D:\6-19-2026\deploy\nssm\nssm.exe" restart EngineeringFrontend
echo EngineeringFrontend: %errorlevel%
"D:\6-19-2026\deploy\nssm\nssm.exe" restart EngineeringAdminPanel
echo EngineeringAdminPanel: %errorlevel%
echo All done.
pause
