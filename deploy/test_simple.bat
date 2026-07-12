@echo off
echo %%1 is: [%1]
echo %%* is: [%*]
echo ROOT_DIR: %ROOT_DIR%
echo NSSM_EXE: %NSSM_EXE%
if "%1"=="--help" echo WOULD SHOW HELP
net session >nul 2>&1
echo net session exit: %errorlevel%
