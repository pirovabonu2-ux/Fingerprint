@echo off
echo Starting Biometric Admin Panel...

echo Installing Python requirements...
cd backend
pip install -r requirements.txt

echo Starting Backend Server...
start cmd /k "python app.py"

cd ../frontend
echo Starting Frontend Dashboard locally...
start cmd /k "python -m http.server 8000"

echo Opening Dashboard in Browser...
timeout /t 2 /nobreak > nul
start http://localhost:8000

echo Done! Two terminal windows will remain open to run the servers.
