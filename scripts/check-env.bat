@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo AI辅助小说写作工具 - 环境检测脚本
echo ========================================
echo.

REM 设置项目根目录
set PROJECT_ROOT=%~dp0..
cd /d %PROJECT_ROOT%

echo [检测项目]
echo 项目根目录: %PROJECT_ROOT%
echo.

REM 检测 Java
echo ----------------------------------------
echo [1] Java 环境
echo ----------------------------------------
java -version 2>&1 | findstr "version" >nul
if errorlevel 1 (
    echo [✗] Java 未安装或未配置环境变量
    echo.
    echo 安装指南:
    echo   1. 下载 JDK 21: https://www.oracle.com/java/technologies/downloads/#java21
    echo   2. 安装到: C:\Program Files\Java\jdk-21
    echo   3. 配置环境变量:
    echo      - JAVA_HOME = C:\Program Files\Java\jdk-21
    echo      - Path 添加 %JAVA_HOME%\bin
    echo.
) else (
    for /f "tokens=3" %%v in ('java -version 2^>^&1 ^| findstr /i "version"') do (
        set JAVA_VERSION=%%v
    )
    set JAVA_VERSION=%JAVA_VERSION:"=%
    echo [✓] Java 已安装
    echo 版本: %JAVA_VERSION%
    
    REM 检查是否为 JDK 21
    echo %JAVA_VERSION% | findstr "21" >nul
    if errorlevel 1 (
        echo [警告] 建议使用 JDK 21,当前版本: %JAVA_VERSION%
    )
)
echo.

REM 检测 Node.js
echo ----------------------------------------
echo [2] Node.js 环境
echo ----------------------------------------
node --version >nul 2>&1
if errorlevel 1 (
    echo [✗] Node.js 未安装
    echo.
    echo 安装指南:
    echo   1. 下载 Node.js LTS: https://nodejs.org/
    echo   2. 运行安装程序,勾选 "Add to PATH"
    echo.
) else (
    for /f %%v in ('node --version') do set NODE_VERSION=%%v
    echo [✓] Node.js 已安装
    echo 版本: %NODE_VERSION%
    
    REM 检查版本是否 >= 18
    echo %NODE_VERSION% | findstr /r "v1[89]" >nul
    if errorlevel 1 (
        echo [警告] 建议使用 Node.js v18 或更高版本
    )
)
echo.

REM 检测 npm
npm --version >nul 2>&1
if errorlevel 1 (
    echo [✗] npm 未安装
) else (
    for /f %%v in ('npm --version') do set NPM_VERSION=%%v
    echo [✓] npm 已安装
    echo 版本: %NPM_VERSION%
)
echo.

REM 检测 Maven
echo ----------------------------------------
echo [3] Maven 环境
echo ----------------------------------------
mvn --version >nul 2>&1
if errorlevel 1 (
    echo [✗] Maven 未安装
    echo.
    echo 安装指南:
    echo   1. 下载 Maven: https://maven.apache.org/download.cgi
    echo   2. 解压到: C:\Program Files\Apache\maven
    echo   3. 配置环境变量:
    echo      - MAVEN_HOME = C:\Program Files\Apache\maven
    echo      - Path 添加 %MAVEN_HOME%\bin
    echo.
) else (
    for /f "tokens=3" %%v in ('mvn --version 2^>^&1 ^| findstr /i "Apache Maven"') do (
        set MAVEN_VERSION=%%v
    )
    echo [✓] Maven 已安装
    echo 版本: %MAVEN_VERSION%
)
echo.

REM 检测 Docker
echo ----------------------------------------
echo [4] Docker 环境
echo ----------------------------------------
docker --version >nul 2>&1
if errorlevel 1 (
    echo [✗] Docker 未安装
    echo.
    echo 安装指南:
    echo   1. 下载 Docker Desktop: https://www.docker.com/products/docker-desktop
    echo   2. 安装并启动 Docker Desktop
    echo   3. 确保 Docker 服务正在运行
    echo.
) else (
    echo [✓] Docker 已安装
    docker --version
    
    REM 检查 Docker 是否运行
    docker ps >nul 2>&1
    if errorlevel 1 (
        echo [✗] Docker Desktop 未运行
        echo 请启动 Docker Desktop
    ) else (
        echo [✓] Docker 服务正在运行
        
        REM 检查容器状态
        echo.
        echo 容器状态:
        docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | findstr "ai_novel_writer"
        if errorlevel 1 (
            echo [提示] 项目容器未启动
            echo 使用 start-all.bat 启动服务
        )
    )
)
echo.

REM 检测 PostgreSQL 连接
echo ----------------------------------------
echo [5] PostgreSQL 数据库
echo ----------------------------------------
docker ps | findstr "ai_novel_writer_postgres" >nul
if errorlevel 1 (
    echo [✗] PostgreSQL 容器未运行
    echo 使用 start-all.bat 启动 Docker 服务
) else (
    echo [✓] PostgreSQL 容器运行中
    docker exec ai_novel_writer_postgres pg_isready -U postgres >nul 2>&1
    if errorlevel 1 (
        echo [✗] PostgreSQL 未就绪
    ) else (
        echo [✓] PostgreSQL 就绪 (端口 5433)
        echo 连接信息:
        echo   - Host: localhost
        echo   - Port: 5433
        echo   - Database: ai_novel_writer
        echo   - User: postgres
        echo   - Password: postgres
    )
)
echo.

REM 检测 Redis 连接
echo ----------------------------------------
echo [6] Redis 缓存
echo ----------------------------------------
docker ps | findstr "ai_novel_writer_redis" >nul
if errorlevel 1 (
    echo [✗] Redis 容器未运行
    echo 使用 start-all.bat 启动 Docker 服务
) else (
    echo [✓] Redis 容器运行中
    docker exec ai_novel_writer_redis redis-cli ping >nul 2>&1
    if errorlevel 1 (
        echo [✗] Redis 未就绪
    ) else (
        echo [✓] Redis 就绪 (端口 6379)
        for /f %%v in ('docker exec ai_novel_writer_redis redis-cli ping') do (
            set REDIS_PING=%%v
        )
        echo 响应: %REDIS_PING%
    )
)
echo.

REM 检测前端依赖
echo ----------------------------------------
echo [7] 前端依赖
echo ----------------------------------------
cd frontend
if exist "node_modules" (
    echo [✓] 前端依赖已安装
    echo 路径: %PROJECT_ROOT%\frontend\node_modules
) else (
    echo [✗] 前端依赖未安装
    echo 运行: cd frontend && npm install
)
cd ..
echo.

REM 检测后端配置
echo ----------------------------------------
echo [8] 后端配置
echo ----------------------------------------
if exist "backend\pom.xml" (
    echo [✓] 后端项目配置存在
) else (
    echo [✗] 后端项目配置缺失
)

if exist "backend\src\main\resources\application.yml" (
    echo [✓] 后端配置文件存在
    
    REM 检查数据库端口配置
    type "backend\src\main\resources\application.yml" | findstr "5433" >nul
    if errorlevel 1 (
        echo [警告] 数据库端口可能配置错误,应为 5433
    ) else (
        echo [✓] 数据库端口配置正确 (5433)
    )
) else (
    echo [✗] 后端配置文件缺失
)
echo.

REM 检测 AI 配置
echo ----------------------------------------
echo [9] AI 服务配置
echo ----------------------------------------
if exist "backend\src\main\resources\application.yml" (
    type "backend\src\main\resources\application.yml" | findstr "OPENAI_API_KEY" >nul
    if errorlevel 1 (
        echo [提示] OpenAI API Key 配置存在
        
        REM 检查是否设置环境变量
        if defined OPENAI_API_KEY (
            echo [✓] OPENAI_API_KEY 环境变量已设置
        ) else (
            echo [警告] OPENAI_API_KEY 环境变量未设置
            echo 设置方法: set OPENAI_API_KEY=your-api-key
        )
    )
    
    type "backend\src\main\resources\application.yml" | findstr "ollama" >nul
    if not errorlevel 1 (
        echo [✓] Ollama 本地模型配置存在
    )
) else (
    echo [✗] 无法检查 AI 配置
)
echo.

REM 检测端口占用
echo ----------------------------------------
echo [10] 端口占用检测
echo ----------------------------------------
netstat -ano | findstr ":3000" >nul
if errorlevel 1 (
    echo [✓] 端口 3000 (前端) 未占用
) else (
    echo [✗] 端口 3000 已被占用
    netstat -ano | findstr ":3000"
)

netstat -ano | findstr ":8080" >nul
if errorlevel 1 (
    echo [✓] 端口 8080 (后端) 未占用
) else (
    echo [✗] 端口 8080 已被占用
    netstat -ano | findstr ":8080"
)

netstat -ano | findstr ":5433" >nul
if errorlevel 1 (
    echo [✓] 端口 5433 (PostgreSQL) 未占用
) else (
    echo [提示] 端口 5433 已被占用 (可能是 PostgreSQL 容器)
)

netstat -ano | findstr ":6379" >nul
if errorlevel 1 (
    echo [✓] 端口 6379 (Redis) 未占用
) else (
    echo [提示] 端口 6379 已被占用 (可能是 Redis 容器)
)
echo.

REM 总结
echo ========================================
echo 环境检测总结
echo ========================================
echo.

REM 统计检测结果
set PASS=0
set FAIL=0

java -version 2>&1 | findstr "version" >nul
if not errorlevel 1 set /a PASS+=1
if errorlevel 1 set /a FAIL+=1

node --version >nul 2>&1
if not errorlevel 1 set /a PASS+=1
if errorlevel 1 set /a FAIL+=1

mvn --version >nul 2>&1
if not errorlevel 1 set /a PASS+=1
if errorlevel 1 set /a FAIL+=1

docker --version >nul 2>&1
if not errorlevel 1 set /a PASS+=1
if errorlevel 1 set /a FAIL+=1

echo 检测结果: %PASS% 项通过, %FAIL% 项失败
echo.

if %FAIL% gtr 0 (
    echo [建议] 请先安装缺失的环境组件
    echo 参考: QUICK_SETUP.md 或 SETUP.md
) else (
    echo [✓] 环境配置完整
    echo 可以运行: scripts\start-all.bat
)

echo.
pause