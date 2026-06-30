@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo AI辅助小说写作工具 - 一键启动脚本
echo ========================================
echo.

set PROJECT_ROOT=%~dp0..
cd /d %PROJECT_ROOT%

echo [步骤1] 检查运行环境...
echo.

echo 检查 Java...
java -version 2>&1 | findstr "version" >nul
if errorlevel 1 (
    echo [错误] Java 未安装或未配置环境变量
    pause
    exit /b 1
)
for /f "tokens=3" %%v in ('java -version 2^>^&1 ^| findstr /i "version"') do (
    set JAVA_VERSION=%%v
)
set JAVA_VERSION=%JAVA_VERSION:"=%
echo Java 版本: %JAVA_VERSION%

echo 检查 Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] Node.js 未安装
    pause
    exit /b 1
)
for /f %%v in ('node --version') do set NODE_VERSION=%%v
echo Node.js 版本: %NODE_VERSION%

echo 检查 npm...
npm --version >nul 2>&1
if errorlevel 1 (
    echo [错误] npm 未安装
    pause
    exit /b 1
)
for /f %%v in ('npm --version') do set NPM_VERSION=%%v
echo npm 版本: %NPM_VERSION%

echo 检查 Maven...
mvn --version >nul 2>&1
if errorlevel 1 (
    echo [错误] Maven 未安装
    pause
    exit /b 1
)
echo Maven 已安装

echo 检查 Docker...
docker --version >nul 2>&1
if errorlevel 1 (
    echo [错误] Docker 未安装
    pause
    exit /b 1
)
echo Docker 已安装

echo.
echo [OK] 环境检查完成
echo.

echo [步骤2] 检查 Docker 服务...
echo.

docker ps >nul 2>&1
if errorlevel 1 (
    echo [警告] Docker 未运行,正在启动...
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    call :wait_for_docker 30
)

docker ps | findstr "ai_novel_writer_postgres" >nul
if not errorlevel 1 (
    echo PostgreSQL 容器已运行
) else (
    echo 启动容器...
    docker-compose up -d
    call :wait_for_container ai_novel_writer_postgres 15
)

echo 验证 PostgreSQL...
docker exec ai_novel_writer_postgres pg_isready -U postgres >nul 2>&1
if errorlevel 1 (
    echo [警告] PostgreSQL 未就绪,等待中...
    timeout /t 5 >nul
)

echo 验证 Redis...
docker exec ai_novel_writer_redis redis-cli ping >nul 2>&1
if errorlevel 1 (
    echo [警告] Redis 未就绪,等待中...
    timeout /t 5 >nul
)

echo.
echo [OK] Docker 服务已就绪
echo   - PostgreSQL: localhost:5433
echo   - Redis: localhost:6379
echo.

echo [步骤3] 初始化数据库...
echo.

docker exec ai_novel_writer_postgres psql -U postgres -d ai_novel_writer -c "SELECT 1" >nul 2>&1
if errorlevel 1 (
    echo 执行初始化脚本...
    docker exec -i ai_novel_writer_postgres psql -U postgres -d ai_novel_writer < database\init.sql
    if errorlevel 1 (
        echo [警告] 数据库初始化失败
    ) else (
        echo [OK] 数据库初始化完成
    )
) else (
    echo 数据库已初始化
)

echo.

echo [步骤4] 安装前端依赖...
echo.

cd frontend
if not exist "node_modules" (
    echo 安装 npm 依赖...
    npm install
    if errorlevel 1 (
        echo [错误] npm install 失败
        pause
        exit /b 1
    )
) else (
    echo 前端依赖已安装
)

cd ..
echo [OK] 前端依赖就绪
echo.

echo [步骤5] 启动后端服务...
echo.

cd backend
tasklist | findstr "java.exe" >nul
if not errorlevel 1 (
    echo [警告] 已有 Java 进程运行
)

echo 启动 Spring Boot...
start "AI Novel Writer Backend" cmd /k "mvn spring-boot:run"

cd ..
echo 等待后端启动...
timeout /t 30 >nul

echo [OK] 后端服务已启动
echo   - API: http://localhost:8080
echo.

echo [步骤6] 启动前端服务...
echo.

cd frontend
echo 启动 React...
start "AI Novel Writer Frontend" cmd /k "npm run dev"

cd ..
echo 等待前端启动...
timeout /t 15 >nul

echo [OK] 前端服务已启动
echo   - 应用: http://localhost:3000
echo.

echo ========================================
echo 启动完成!
echo ========================================
echo.
echo 服务状态:
echo   - PostgreSQL: localhost:5433
echo   - Redis: localhost:6379
echo   - 后端API: http://localhost:8080
echo   - 前端应用: http://localhost:3000
echo.
echo 按任意键打开浏览器...
pause >nul
start http://localhost:3000

echo.
pause
exit /b 0

:wait_for_docker
set timeout=%1
set count=0
:wait_docker_loop
docker ps >nul 2>&1
if not errorlevel 1 goto wait_docker_done
timeout /t 2 >nul
set /a count+=2
if %count% lss %timeout% goto wait_docker_loop
echo [错误] Docker 启动超时
pause
exit /b 1
:wait_docker_done
goto :eof

:wait_for_container
set container=%1
set timeout=%2
set count=0
:wait_container_loop
docker ps | findstr "%container%" >nul
if not errorlevel 1 goto wait_container_done
timeout /t 1 >nul
set /a count+=1
if %count% lss %timeout% goto wait_container_loop
echo [错误] 容器 %container% 启动超时
pause
exit /b 1
:wait_container_done
goto :eof