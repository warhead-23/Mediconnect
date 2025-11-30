@echo off
echo 🏥 Shadani Clinic - Development Setup
echo ====================================

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js is not installed. Please install Node.js 16+ first.
    pause
    exit /b 1
)

REM Check if PostgreSQL is installed
psql --version >nul 2>&1
if errorlevel 1 (
    echo Error: PostgreSQL is not installed. Please install PostgreSQL first.
    echo You can download it from: https://www.postgresql.org/download/windows/
    pause
    exit /b 1
)

echo [INFO] Installing Node.js dependencies...
call npm install
if errorlevel 1 (
    echo Error: Failed to install dependencies
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist .env (
    echo [WARNING] .env file not found. Creating from template...
    copy .env.example .env
    echo Please edit .env file with your settings before continuing.
    echo Opening .env file for editing...
    notepad .env
    echo After editing the .env file, run this script again.
    pause
    exit /b 0
)

echo [INFO] Setting up database...
echo.
echo Please make sure PostgreSQL is running and you have created a database.
echo Default database name: shadani_clinic
echo.
pause

echo [INFO] Running database migrations...
call npm run migrate
if errorlevel 1 (
    echo Error: Database migration failed. Please check your database settings.
    pause
    exit /b 1
)

REM Ask if user wants to seed database
set /p seed_db="Do you want to seed the database with sample data? (y/N): "
if /i "%seed_db%"=="y" (
    echo [INFO] Seeding database...
    call npm run seed
)

echo [INFO] Starting development server...
echo.
echo 🎉 Setup complete!
echo.
echo The application will start at: http://localhost:5000
echo.
echo Default credentials:
echo Admin: admin@shadaniclinic.com / admin123
echo Doctor: sarah.smith@shadaniclinic.com / password123
echo Patient: john.doe@email.com / password123
echo.
echo Starting server in development mode...
call npm run dev