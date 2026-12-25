@echo off
echo ========================================================
echo        Stopping GmailClassifier Services
echo ========================================================

echo Stopping ngrok...
taskkill /F /IM ngrok.exe 2>nul

echo Freeing ports 5000, 5173, 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5000 ^| findstr LISTENING') do taskkill /F /PID %%a 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5173 ^| findstr LISTENING') do taskkill /F /PID %%a 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do taskkill /F /PID %%a 2>nul

echo All services stopped.
echo ========================================================
pause

