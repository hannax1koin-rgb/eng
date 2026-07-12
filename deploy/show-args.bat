@echo off
setlocal enabledelayedexpansion
set "p0=%~f0"
echo %p0%
echo.
echo Testing quoting interpretation...
echo.
echo Line 1:
echo powershell -NoProfile -Command "Start-Process cmd -Verb RunAs -ArgumentList '/c \"%p0%\"' -Wait"
echo.
echo Capturing what PowerShell receives:
powershell -NoProfile -Command "Write-Host 'PowerShell received:'; Write-Host ('/c \"%p0%\"')" 
echo.
pause
