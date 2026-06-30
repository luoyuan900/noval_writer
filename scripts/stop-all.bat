@echo off
chcp 65001 >nul

echo ========================================
echo AI辅助小说写作工具 - 停止所有服务
echo ========================================
echo.

REM 设置项目根目录
set PROJECT_ROOT=%~dp0..
cd /d %PROJECT_ROOT%

echo [步骤1] 停止前端服务...
taskkill /FI "WINDOWTITLE eq AI Novel Writer Frontend*" /F >nul 2>&1
if errorlevel 1 (
    echo 前端服务未运行
) else (
    echo [✓] 前端服务已停止
)
echo.

echo [步骤2] 停止后端服务...
taskkill /FI "WINDOWTITLE eq AI Novel Writer Backend*" /F >nul 2>&1
if errorlevel 1 (
    echo 后端服务未运行
) else (
    echo [✓] 后端服务已停止
)
echo.

echo [步骤3] 停止 Docker 容器...
docker ps | findstr "ai_novel_writer" >nul
if errorlevel 1 (
    echo Docker 容器未运行
) else (
    echo 停止 PostgreSQL 和 Redis 容器...
    docker-compose down
    if errorlevel 1 (
        echo [警告] Docker 容器停止失败
    ) else (
        echo [✓] Docker 容器已停止
    )
)
echo.

echo ========================================
echo 所有服务已停止
echo ========================================
echo.

pause