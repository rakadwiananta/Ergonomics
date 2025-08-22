@echo off
REM Ergonomic Posture Monitor Setup Script
REM For Windows systems

echo 🚀 Setting up Ergonomic Posture Monitor...

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% == 0 (
    echo [ERROR] This script should not be run as administrator
    pause
    exit /b 1
)

REM Check system requirements
echo [INFO] Checking system requirements...

REM Check Python version
python --version >nul 2>&1
if %errorLevel% == 0 (
    for /f "tokens=2" %%i in ('python --version 2^>^&1') do set PYTHON_VERSION=%%i
    echo [SUCCESS] Python %PYTHON_VERSION% found
) else (
    echo [ERROR] Python is required but not installed
    echo [INFO] Please install Python 3.9+ and try again
    pause
    exit /b 1
)

REM Check Node.js version
node --version >nul 2>&1
if %errorLevel% == 0 (
    for /f "tokens=1" %%i in ('node --version 2^>^&1') do set NODE_VERSION=%%i
    echo [SUCCESS] Node.js %NODE_VERSION% found
) else (
    echo [ERROR] Node.js is required but not installed
    echo [INFO] Please install Node.js 16+ and try again
    pause
    exit /b 1
)

REM Check npm
npm --version >nul 2>&1
if %errorLevel% == 0 (
    for /f "tokens=1" %%i in ('npm --version 2^>^&1') do set NPM_VERSION=%%i
    echo [SUCCESS] npm %NPM_VERSION% found
) else (
    echo [ERROR] npm is required but not installed
    pause
    exit /b 1
)

REM Check git
git --version >nul 2>&1
if %errorLevel% == 0 (
    echo [SUCCESS] Git found
) else (
    echo [WARNING] Git not found - some features may not work
)

REM Setup Backend
echo [INFO] Setting up backend...

cd backend

REM Create virtual environment
if not exist "venv" (
    echo [INFO] Creating virtual environment...
    python -m venv venv
    echo [SUCCESS] Virtual environment created
) else (
    echo [INFO] Virtual environment already exists
)

REM Activate virtual environment
echo [INFO] Activating virtual environment...
call venv\Scripts\activate.bat

REM Upgrade pip
echo [INFO] Upgrading pip...
python -m pip install --upgrade pip

REM Install Python dependencies
echo [INFO] Installing Python dependencies...
pip install -r requirements.txt

REM Create .env file if it doesn't exist
if not exist ".env" (
    echo [INFO] Creating .env file...
    copy env.example .env
    echo [SUCCESS] .env file created
) else (
    echo [INFO] .env file already exists
)

REM Create data directory
if not exist "data" (
    echo [INFO] Creating data directory...
    mkdir data
    echo [SUCCESS] Data directory created
)

cd ..

REM Setup Frontend
echo [INFO] Setting up frontend...

cd frontend

REM Install Node.js dependencies
echo [INFO] Installing Node.js dependencies...
npm install

REM Create .env file if it doesn't exist
if not exist ".env" (
    echo [INFO] Creating frontend .env file...
    echo REACT_APP_API_URL=http://localhost:8000 > .env
    echo REACT_APP_WS_URL=ws://localhost:8000/ws >> .env
    echo [SUCCESS] Frontend .env file created
) else (
    echo [INFO] Frontend .env file already exists
)

cd ..

REM Setup Docker (optional)
docker --version >nul 2>&1
if %errorLevel% == 0 (
    echo [INFO] Docker found - setting up Docker configuration...
    
    REM Check if docker-compose is available
    docker-compose --version >nul 2>&1
    if %errorLevel% == 0 (
        echo [SUCCESS] Docker Compose found
    ) else (
        echo [WARNING] Docker Compose not found - Docker setup skipped
    )
) else (
    echo [WARNING] Docker not found - Docker setup skipped
)

REM Create startup scripts
echo [INFO] Creating startup scripts...

REM Backend startup script
echo @echo off > start-backend.bat
echo cd backend >> start-backend.bat
echo call venv\Scripts\activate.bat >> start-backend.bat
echo uvicorn main:app --reload --host 0.0.0.0 --port 8000 >> start-backend.bat

REM Frontend startup script
echo @echo off > start-frontend.bat
echo cd frontend >> start-frontend.bat
echo npm start >> start-frontend.bat

REM Full startup script
echo @echo off > start-all.bat
echo echo Starting Ergonomic Posture Monitor... >> start-all.bat
echo. >> start-all.bat
echo REM Start backend in background >> start-all.bat
echo cd backend >> start-all.bat
echo call venv\Scripts\activate.bat >> start-all.bat
echo start "Backend" cmd /k "uvicorn main:app --reload --host 0.0.0.0 --port 8000" >> start-all.bat
echo. >> start-all.bat
echo REM Wait a moment for backend to start >> start-all.bat
echo timeout /t 3 /nobreak ^>nul >> start-all.bat
echo. >> start-all.bat
echo REM Start frontend >> start-all.bat
echo cd ../frontend >> start-all.bat
echo start "Frontend" cmd /k "npm start" >> start-all.bat
echo. >> start-all.bat
echo echo Services started in separate windows >> start-all.bat
echo echo Close the windows to stop the services >> start-all.bat
echo pause >> start-all.bat

REM Stop script
echo @echo off > stop-all.bat
echo echo Stopping Ergonomic Posture Monitor... >> stop-all.bat
echo. >> stop-all.bat
echo REM Kill processes on ports 8000 and 3000 >> stop-all.bat
echo for /f "tokens=5" %%%%a in ('netstat -aon ^| findstr :8000') do taskkill /f /pid %%%%a 2^>nul >> stop-all.bat
echo for /f "tokens=5" %%%%a in ('netstat -aon ^| findstr :3000') do taskkill /f /pid %%%%a 2^>nul >> stop-all.bat
echo. >> stop-all.bat
echo echo Services stopped >> stop-all.bat
echo pause >> stop-all.bat

REM Development script
echo @echo off > dev.bat
echo echo Starting development environment... >> dev.bat
echo. >> dev.bat
echo REM Start backend in new window >> dev.bat
echo start "Backend" cmd /k "cd backend ^& call venv\Scripts\activate.bat ^& uvicorn main:app --reload --host 0.0.0.0 --port 8000" >> dev.bat
echo. >> dev.bat
echo REM Wait a moment for backend to start >> dev.bat
echo timeout /t 3 /nobreak ^>nul >> dev.bat
echo. >> dev.bat
echo REM Start frontend in new window >> dev.bat
echo start "Frontend" cmd /k "cd frontend ^& npm start" >> dev.bat
echo. >> dev.bat
echo echo Development environment started >> dev.bat
echo echo Close the windows to stop the services >> dev.bat
echo pause >> dev.bat

REM Test script
echo @echo off > test.bat
echo echo Running tests... >> test.bat
echo. >> test.bat
echo REM Backend tests >> test.bat
echo echo Running backend tests... >> test.bat
echo cd backend >> test.bat
echo call venv\Scripts\activate.bat >> test.bat
echo python -m pytest -v || echo Backend tests failed or not configured >> test.bat
echo. >> test.bat
echo REM Frontend tests >> test.bat
echo echo Running frontend tests... >> test.bat
echo cd ../frontend >> test.bat
echo npm test -- --watchAll=false || echo Frontend tests failed or not configured >> test.bat
echo. >> test.bat
echo echo Tests completed >> test.bat
echo pause >> test.bat

REM Cleanup script
echo @echo off > cleanup.bat
echo echo Cleaning up development environment... >> cleanup.bat
echo. >> cleanup.bat
echo REM Stop all services >> cleanup.bat
echo call stop-all.bat >> cleanup.bat
echo. >> cleanup.bat
echo REM Remove node_modules (optional) >> cleanup.bat
echo set /p REMOVE_NODE="Remove node_modules? (y/N): " >> cleanup.bat
echo if /i "%%REMOVE_NODE%%"=="y" ( >> cleanup.bat
echo     echo Removing node_modules... >> cleanup.bat
echo     rmdir /s /q frontend\node_modules 2^>nul >> cleanup.bat
echo ) >> cleanup.bat
echo. >> cleanup.bat
echo REM Remove virtual environment (optional) >> cleanup.bat
echo set /p REMOVE_VENV="Remove virtual environment? (y/N): " >> cleanup.bat
echo if /i "%%REMOVE_VENV%%"=="y" ( >> cleanup.bat
echo     echo Removing virtual environment... >> cleanup.bat
echo     rmdir /s /q backend\venv >> cleanup.bat
echo ) >> cleanup.bat
echo. >> cleanup.bat
echo echo Cleanup completed >> cleanup.bat
echo pause >> cleanup.bat

echo [SUCCESS] Startup scripts created

REM Print completion message
echo.
echo [SUCCESS] Setup completed successfully!
echo.
echo 📋 Next steps:
echo 1. Start backend: start-backend.bat
echo 2. Start frontend: start-frontend.bat
echo 3. Start both: start-all.bat
echo 4. Development mode: dev.bat
echo 5. Run tests: test.bat
echo.
echo 🌐 Access the application:
echo    Frontend: http://localhost:3000
echo    Backend API: http://localhost:8000
echo    API Docs: http://localhost:8000/docs
echo.
echo 📚 Documentation:
echo    User Guide: docs\USER_GUIDE.md
echo    API Docs: docs\API.md
echo    Development: docs\DEVELOPMENT.md
echo.
echo [SUCCESS] Happy coding! 🎉
pause
