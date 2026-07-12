@echo off
powershell -Command "& {
    $zip = 'test.zip'
    Write-Host $zip
}" >nul 2>&1
echo AFTER
