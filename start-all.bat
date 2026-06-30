@echo off
setlocal enabledelayedexpansion

echo ========================================
echo AI Novel Writer - Start All Services
echo ========================================
echo.

REM Set project root directory
set PROJECT_ROOT=%~dp0
cd /d %PROJECT_ROOT%

REM Step 1: Detect JDK 21
echo [Step 1] Detecting JDK 21...
set "JAVA_HOME="

REM Check E:\devtools first (user's custom installation)
if exist "E:\devtools\jdk-21.0.10" (
    set "JAVA_HOME=E:\devtools\jdk-21.0.10"
) else if exist "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2025.2.4\jbr" (
    set "JAVA_HOME=C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2025.2.4\jbr"
) else if exist "D:\Program Files\Android\Android Studio\jbr" (
    set "JAVA_HOME=D:\Program Files\Android\Android Studio\jbr"
) else if defined JAVA_HOME (
    if not exist "%JAVA_HOME%\bin\java.exe" set "JAVA_HOME="
)

if defined JAVA_HOME (
    set "PATH=%JAVA_HOME%\bin;%PATH%"
    echo [OK] JDK found: %JAVA_HOME%
    "%JAVA_HOME%\bin\java.exe" -version 2>&1 | findstr /i "version"
) else (
    java -version >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Java not found
        echo Please install JDK 21 and set JAVA_HOME
        pause
        exit /b 1
    )
    echo [OK] Java found in PATH
)

REM Detect Maven
set "MAVEN_CMD=mvn"

REM Check E:\devtools first (user's custom installation)
if exist "E:\devtools\apache-maven-3.9.16\bin\mvn.cmd" (
    set "MAVEN_CMD=E:\devtools\apache-maven-3.9.16\bin\mvn.cmd"
    echo [OK] Maven found in E:\devtools
) else (
    where mvn >nul 2>&1
    if not errorlevel 1 (
        echo [OK] Maven found in PATH
    ) else (
        if exist "D:\vscode\extensions\oracle.oracle-java-24.0.0\nbcode\java\maven\bin\mvn.cmd" (
            set "MAVEN_CMD=D:\vscode\extensions\oracle.oracle-java-24.0.0\nbcode\java\maven\bin\mvn.cmd"
            echo [OK] Maven found in VS Code extensions
        ) else (
            echo [ERROR] Maven not found
            echo Please install Maven 3.9+
            pause
            exit /b 1
        )
    )
)

REM Check Node.js
echo Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found
    echo Please install Node.js v18+ from https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js:
node --version

REM Check Docker
echo Checking Docker...
docker --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker not found
    echo Please install Docker Desktop from https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)
echo [OK] Docker found

echo.
echo ========================================
echo Environment check complete
echo ========================================
echo.

REM Step 2: Start Docker services (PostgreSQL + Redis)
echo [Step 2] Starting Docker services - PostgreSQL + Redis...
echo.

REM Check if Docker is running
docker ps >nul 2>&1
if errorlevel 1 (
    echo [WARNING] Docker Desktop not running, trying to start...
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    echo Waiting 30 seconds for Docker to start...
    timeout /t 30 /nobreak >nul
    docker ps >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Docker could not start
        pause
        exit /b 1
    )
)

REM Check if containers are already running
docker ps | findstr "ai_novel_writer_postgres" >nul
if not errorlevel 1 (
    echo PostgreSQL container already running
) else (
    echo Starting PostgreSQL and Redis containers...
    docker-compose up -d
    if errorlevel 1 (
        echo [ERROR] Docker Compose failed
        pause
        exit /b 1
    )
    timeout /t 10 /nobreak >nul
)

REM Verify PostgreSQL
echo Verifying PostgreSQL on port 5433...
docker exec ai_novel_writer_postgres pg_isready -U postgres >nul 2>&1
if errorlevel 1 (
    echo [WARNING] PostgreSQL not ready, waiting...
    timeout /t 5 /nobreak >nul
)

REM Verify Redis
echo Verifying Redis on port 6379...
docker exec ai_novel_writer_redis redis-cli ping >nul 2>&1
if errorlevel 1 (
    echo [WARNING] Redis not ready, waiting...
    timeout /t 5 /nobreak >nul
)

echo.
echo [OK] Docker services started
echo   - PostgreSQL: localhost:5433
echo   - Redis:      localhost:6379
echo.

REM Step 3: Initialize database
echo [Step 3] Initializing database...
echo.

REM Check if database is already initialized
docker exec ai_novel_writer_postgres psql -U postgres -d ai_novel_writer -c "SELECT COUNT(*) FROM users;" >nul 2>&1
if errorlevel 1 (
    echo Running database init script...
    docker exec -i ai_novel_writer_postgres psql -U postgres -d ai_novel_writer < "%PROJECT_ROOT%database\init.sql"
    if errorlevel 1 (
        echo [WARNING] Database init failed, may already have data
    ) else (
        echo [OK] Database initialized
    )
) else (
    echo Database already initialized
)

echo.

REM Step 4: Install frontend dependencies
echo [Step 4] Checking frontend dependencies...
echo.

cd /d "%PROJECT_ROOT%frontend"
if not exist "node_modules" (
    echo Installing npm dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed
        cd /d "%PROJECT_ROOT%"
        pause
        exit /b 1
    )
) else (
    echo Frontend dependencies already installed
)

cd /d "%PROJECT_ROOT%"
echo.
echo [OK] Frontend dependencies ready
echo.

REM Step 5: Start backend
echo [Step 5] Starting backend service...
echo.

cd /d "%PROJECT_ROOT%backend"

REM Check for existing Java process
tasklist | findstr "java.exe" >nul
if not errorlevel 1 (
    echo [WARNING] Java process already running
    echo To restart, please close existing process first
)

echo Starting Spring Boot application on port 8080...

REM Create a temporary script to start backend
set "BACKEND_SCRIPT=%TEMP%\start_backend_%RANDOM%.bat"
(
    echo @echo off
    echo set "JAVA_HOME=%JAVA_HOME%"
    echo set "PATH=%JAVA_HOME%\bin;%PATH%"
    echo cd /d "%PROJECT_ROOT%backend"
    echo "%MAVEN_CMD%" spring-boot:run
    echo pause
) > "%BACKEND_SCRIPT%"

start "AI Novel Writer Backend" "%BACKEND_SCRIPT%"

cd /d "%PROJECT_ROOT%"

REM Wait for backend to start
echo Waiting 30 seconds for backend to start...
timeout /t 30 /nobreak >nul

echo.
echo [OK] Backend service started
echo   - API: http://localhost:8080
echo.

REM Step 6: Start frontend
echo [Step 6] Starting frontend service...
echo.

cd /d "%PROJECT_ROOT%frontend"

echo Starting React dev server on port 3000...

REM Create a temporary script to start frontend
set "FRONTEND_SCRIPT=%TEMP%\start_frontend_%RANDOM%.bat"
(
    echo @echo off
    echo cd /d "%PROJECT_ROOT%frontend"
    echo npm run dev
    echo pause
) > "%FRONTEND_SCRIPT%"

start "AI Novel Writer Frontend" "%FRONTEND_SCRIPT%"

cd /d "%PROJECT_ROOT%"

REM Wait for frontend to start
echo Waiting 15 seconds for frontend to start...
timeout /t 15 /nobreak >nul

echo.
echo [OK] Frontend service started
echo   - App: http://localhost:3000
echo.

REM Done
echo ========================================
echo All services started!
echo ========================================
echo.
echo Services:
echo   - PostgreSQL: localhost:5433 - Docker
echo   - Redis:      localhost:6379 - Docker
echo   - Backend API: http://localhost:8080
echo   - Frontend:    http://localhost:3000
echo.
echo Open http://localhost:3000 in your browser.
echo.
echo Press any key to open browser...
pause >nul

start http://localhost:3000

echo.
echo Tips:
echo   - Closing this window will NOT stop services
echo   - Use stop-all.bat to stop all services
echo.

pause