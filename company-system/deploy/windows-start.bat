@echo off
echo Starting Company System...
cd ..
call npm install pm2 -g
pm2 start deploy\pm2.config.js
pm2 save
pm2 startup
echo System started successfully.
pause
