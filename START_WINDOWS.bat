@echo off
echo ==========================================
echo   InternHub - Setup Script (Windows)
echo ==========================================
echo.

echo [Step 1] Edit the .env file with your MySQL password if needed...
echo          Open .env and set DB_PASSWORD=your_mysql_password
echo.
pause

echo [Step 2] Setting up MySQL database...
echo          Run this in MySQL Workbench or MySQL CLI:
echo          source config/schema.sql
echo.
echo          OR if mysql is in your PATH, run:
echo          mysql -u root -p ^< config/schema.sql
echo.
pause

echo [Step 3] Starting InternHub server...
node server.js

pause
