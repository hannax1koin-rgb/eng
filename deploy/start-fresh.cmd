@echo off
cd /d "D:\6-19-2026\deploy"
echo Starting from fresh cmd...
echo Attempting admin elevation test...
powershell -NoProfile -Command "Start-Process cmd -Verb RunAs -ArgumentList '/c \"echo AdminWorks ^> D:\6-19-2026\deploy\admin-test2.txt\"' -Wait"
echo After PowerShell command
pause
