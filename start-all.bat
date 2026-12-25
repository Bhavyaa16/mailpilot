@echo off
echo ========================================================
echo        Starting GmailClassifier Full Stack
echo ========================================================

echo [1/4] Starting ML Flask Service (Port 8000)...
start "GmailClassifier - ML Service" cmd /k "cd GmailClassifierML && .\venv\Scripts\python.exe app.py"

echo [2/4] Starting Backend Node.js Service (Port 5000)...
start "GmailClassifier - Backend" cmd /k "cd backend && node server.js"

echo [3/4] Starting Ngrok Webhook Tunnel for Port 5000...
start "GmailClassifier - Webhook Tunnel" cmd /k "ngrok http 5000"

echo [4/4] Starting Frontend Vite Server (Port 5173)...
start "GmailClassifier - Frontend" cmd /k "npm run dev"

echo.
echo All 4 services have been launched in separate terminal windows!
echo - Frontend:  http://localhost:5173
echo - Backend:   http://localhost:5000
echo - ML Model:  http://127.0.0.1:8000
echo - Ngrok UI:  http://127.0.0.1:4040
echo ========================================================
pause

