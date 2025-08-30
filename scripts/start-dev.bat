@echo off
REM VHDL AI IDE Development Startup Script for Windows

echo 🚀 Starting VHDL AI IDE Development Environment...

REM Check prerequisites
echo 📋 Checking prerequisites...

where go >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Go is not installed. Please install Go 1.21 or later.
    pause
    exit /b 1
)

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18 or later.
    pause
    exit /b 1
)

where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm.
    pause
    exit /b 1
)

echo ✅ Prerequisites check passed!

REM Start backend
echo 🔧 Starting backend server...
cd backend
start "VHDL AI IDE Backend" cmd /k "go run cmd/server/main.go"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend
echo 🎨 Starting frontend development server...
cd ..\frontend
start "VHDL AI IDE Frontend" cmd /k "npm run dev"

echo.
echo 🎉 VHDL AI IDE is starting up!
echo 📱 Frontend: http://localhost:3000
echo 🔧 Backend API: http://localhost:8081/api
echo ❤️  Health Check: http://localhost:8081/health
echo.
echo Press any key to exit...
pause >nul