@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo 环境依赖安装助手
echo ========================================
echo.

REM 设置下载目录
set DOWNLOAD_DIR=%USERPROFILE%\Downloads\ai-novel-writer-deps
set INSTALL_DIR=C:\Program Files

echo 下载目录: %DOWNLOAD_DIR%
echo 安装目录: %INSTALL_DIR%
echo.

REM 检查下载目录是否存在
if not exist "%DOWNLOAD_DIR%" (
    echo [错误] 下载目录不存在
    echo 请先运行 download-deps.bat 下载依赖
    pause
    exit /b 1
)

echo ----------------------------------------
echo [1] 安装 JDK 21
echo ----------------------------------------
echo.

REM 查找 JDK 安装文件
set JDK_FILE=
for %%f in ("%DOWNLOAD_DIR%\jdk-21*.exe") do set JDK_FILE=%%f
for %%f in ("%DOWNLOAD_DIR%\openjdk-21*.zip") do set JDK_FILE=%%f

if "%JDK_FILE%"=="" (
    echo [警告] 未找到 JDK 21 安装文件
    echo 请确保已下载 JDK 21 到: %DOWNLOAD_DIR%
    echo.
    echo 手动安装步骤:
    echo   1. 如果是 .exe 文件: 双击运行安装
    echo   2. 如果是 .zip 文件: 解压到 C:\Program Files\Java\jdk-21
    echo   3. 配置环境变量:
    echo      - JAVA_HOME = C:\Program Files\Java\jdk-21
    echo      - Path 添加 %JAVA_HOME%\bin
) else (
    echo 找到 JDK 文件: %JDK_FILE%
    echo.
    
    REM 检查文件类型
    echo %JDK_FILE% | findstr ".exe" >nul
    if not errorlevel 1 (
        echo 正在运行 JDK 安装程序...
        start /wait "" "%JDK_FILE%"
        echo [✓] JDK 安装完成
    ) else (
        echo %JDK_FILE% | findstr ".zip" >nul
        if not errorlevel 1 (
            echo 正在解压 OpenJDK...
            set JDK_INSTALL_DIR=%INSTALL_DIR%\Java\jdk-21
            if not exist "%JDK_INSTALL_DIR%" mkdir "%JDK_INSTALL_DIR%"
            
            REM 使用 PowerShell 解压
            powershell -Command "Expand-Archive -Path '%JDK_FILE%' -DestinationPath '%JDK_INSTALL_DIR%' -Force"
            
            echo [✓] OpenJDK 解压完成
            echo 安装位置: %JDK_INSTALL_DIR%
        )
    )
)

echo.
echo 按任意键继续安装 Maven...
pause >nul

echo.
echo ----------------------------------------
echo [2] 安装 Maven
echo ----------------------------------------
echo.

REM 查找 Maven 文件
set MAVEN_FILE=
for %%f in ("%DOWNLOAD_DIR%\apache-maven-*.zip") do set MAVEN_FILE=%%f

if "%MAVEN_FILE%"=="" (
    echo [警告] 未找到 Maven 文件
    echo 请确保已下载 Maven 到: %DOWNLOAD_DIR%
    echo.
    echo 手动安装步骤:
    echo   1. 解压 apache-maven-3.9.x-bin.zip 到 C:\Program Files\Apache\maven
    echo   2. 配置环境变量:
    echo      - MAVEN_HOME = C:\Program Files\Apache\maven
    echo      - Path 添加 %MAVEN_HOME%\bin
) else (
    echo 找到 Maven 文件: %MAVEN_FILE%
    echo.
    
    echo 正在解压 Maven...
    set MAVEN_INSTALL_DIR=%INSTALL_DIR%\Apache\maven
    if not exist "%MAVEN_INSTALL_DIR%" mkdir "%MAVEN_INSTALL_DIR%"
    
    REM 使用 PowerShell 解压
    powershell -Command "Expand-Archive -Path '%MAVEN_FILE%' -DestinationPath '%MAVEN_INSTALL_DIR%' -Force"
    
    REM 查找解压后的实际目录
    for /d %%d in ("%MAVEN_INSTALL_DIR%\apache-maven-*") do (
        set MAVEN_REAL_DIR=%%d
    )
    
    echo [✓] Maven 解压完成
    echo 安装位置: %MAVEN_REAL_DIR%
)

echo.
echo ----------------------------------------
echo [3] 配置环境变量
echo ----------------------------------------
echo.

echo 正在配置环境变量...
echo.

REM 配置 JAVA_HOME
echo 检测 JDK 安装位置...
set JAVA_HOME_PATH=

REM 检查常见安装位置
if exist "C:\Program Files\Java\jdk-21" (
    set JAVA_HOME_PATH=C:\Program Files\Java\jdk-21
) else if exist "C:\Program Files\Java\jdk-21.0.1" (
    set JAVA_HOME_PATH=C:\Program Files\Java\jdk-21.0.1
) else (
    REM 尝试查找
    for /d %%d in ("C:\Program Files\Java\jdk-21*") do set JAVA_HOME_PATH=%%d
)

if not "%JAVA_HOME_PATH%"=="" (
    echo 设置 JAVA_HOME = %JAVA_HOME_PATH%
    
    REM 使用 setx 设置系统环境变量
    setx JAVA_HOME "%JAVA_HOME_PATH%" /M >nul 2>&1
    
    REM 添加到 Path
    setx Path "%Path%;%JAVA_HOME_PATH%\bin" /M >nul 2>&1
    
    echo [✓] JAVA_HOME 配置完成
) else (
    echo [警告] 未找到 JDK 安装目录
    echo 请手动配置 JAVA_HOME
)

echo.

REM 配置 MAVEN_HOME
echo 检测 Maven 安装位置...
set MAVEN_HOME_PATH=

REM 检查解压位置
if exist "%MAVEN_REAL_DIR%" (
    set MAVEN_HOME_PATH=%MAVEN_REAL_DIR%
) else (
    for /d %%d in ("C:\Program Files\Apache\maven\apache-maven-*") do set MAVEN_HOME_PATH=%%d
)

if not "%MAVEN_HOME_PATH%"=="" (
    echo 设置 MAVEN_HOME = %MAVEN_HOME_PATH%
    
    REM 使用 setx 设置系统环境变量
    setx MAVEN_HOME "%MAVEN_HOME_PATH%" /M >nul 2>&1
    
    REM 添加到 Path
    setx Path "%Path%;%MAVEN_HOME_PATH%\bin" /M >nul 2>&1
    
    echo [✓] MAVEN_HOME 配置完成
) else (
    echo [警告] 未找到 Maven 安装目录
    echo 请手动配置 MAVEN_HOME
)

echo.
echo ========================================
echo 安装完成
echo ========================================
echo.
echo 提示:
echo   1. 关闭当前命令行窗口
echo   2. 打开新的命令行窗口
echo   3. 运行验证: java -version 和 mvn --version
echo.
echo 如果环境变量未生效,请:
echo   1. 手动打开: 控制面板 → 系统 → 高级系统设置 → 环境变量
echo   2. 添加/修改 JAVA_HOME 和 MAVEN_HOME
echo   3. 在 Path 中添加对应的 bin 目录
echo.

pause