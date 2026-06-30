@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo 环境依赖下载助手
echo ========================================
echo.

REM 设置下载目录
set DOWNLOAD_DIR=%USERPROFILE%\Downloads\ai-novel-writer-deps
if not exist "%DOWNLOAD_DIR%" mkdir "%DOWNLOAD_DIR%"

echo 下载目录: %DOWNLOAD_DIR%
echo.

echo ----------------------------------------
echo [1] JDK 21 下载
echo ----------------------------------------
echo.

echo 正在准备 JDK 21 下载...
echo.
echo 请选择 JDK 版本:
echo   1. Oracle JDK 21 (官方推荐)
echo   2. OpenJDK 21 (开源版本)
echo.
set /p JDK_CHOICE="请输入选择 (1 或 2): "

if "%JDK_CHOICE%"=="1" (
    echo.
    echo Oracle JDK 21 下载地址:
    echo https://www.oracle.com/java/technologies/downloads/#java21
    echo.
    echo 请手动下载: jdk-21_windows-x64_bin.exe
    echo 保存到: %DOWNLOAD_DIR%
    echo.
    
    REM 尝试打开下载页面
    start https://www.oracle.com/java/technologies/downloads/#java21
    
) else if "%JDK_CHOICE%"=="2" (
    echo.
    echo OpenJDK 21 下载地址:
    echo https://jdk.java.net/21/
    echo.
    echo 请手动下载: openjdk-21_windows-x64_bin.zip
    echo 保存到: %DOWNLOAD_DIR%
    echo.
    
    REM 尝试打开下载页面
    start https://jdk.java.net/21/
) else (
    echo 无效选择
    pause
    exit /b 1
)

echo.
echo 按任意键继续下载 Maven...
pause >nul

echo.
echo ----------------------------------------
echo [2] Maven 下载
echo ----------------------------------------
echo.

echo 正在准备 Maven 下载...
echo.
echo Maven 下载地址:
echo https://maven.apache.org/download.cgi
echo.
echo 请下载: apache-maven-3.9.9-bin.zip
echo 保存到: %DOWNLOAD_DIR%
echo.

REM 尝试打开下载页面
start https://maven.apache.org/download.cgi

echo.
echo ========================================
echo 下载完成提示
echo ========================================
echo.
echo 请将以下文件保存到: %DOWNLOAD_DIR%
echo   - JDK 21 安装文件
echo   - Maven zip 文件
echo.
echo 下载完成后,运行: install-deps.bat
echo.

pause