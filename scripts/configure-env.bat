@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo 配置环境变量
echo ========================================
echo.

REM 设置路径
set JAVA_HOME_PATH=E:\devtools\jdk-21.0.10
set MAVEN_HOME_PATH=E:\devtools\apache-maven-3.9.16

echo [步骤1] 验证安装路径...
echo.

REM 验证 JDK 路径
if exist "%JAVA_HOME_PATH%\bin\java.exe" (
    echo [OK] JDK 路径存在: %JAVA_HOME_PATH%
) else (
    echo [ERROR] JDK 路径不存在: %JAVA_HOME_PATH%
    pause
    exit /b 1
)

REM 验证 Maven 路径
if exist "%MAVEN_HOME_PATH%\bin\mvn.cmd" (
    echo [OK] Maven 路径存在: %MAVEN_HOME_PATH%
) else (
    echo [ERROR] Maven 路径不存在: %MAVEN_HOME_PATH%
    pause
    exit /b 1
)

echo.

echo [步骤2] 配置 JAVA_HOME...
echo.

REM 使用 setx 设置系统环境变量
setx JAVA_HOME "%JAVA_HOME_PATH%" /M >nul 2>&1
if errorlevel 1 (
    echo [ERROR] 设置 JAVA_HOME 失败
    echo 提示: 要以管理员权限运行此脚本
    pause
    exit /b 1
) else (
    echo [OK] JAVA_HOME 已设置为: %JAVA_HOME_PATH%
)

echo.

echo [步骤3] 配置 MAVEN_HOME...
echo.

setx MAVEN_HOME "%MAVEN_HOME_PATH%" /M >nul 2>&1
if errorlevel 1 (
    echo [ERROR] 设置 MAVEN_HOME 失败
    pause
    exit /b 1
) else (
    echo [OK] MAVEN_HOME 已设置为: %MAVEN_HOME_PATH%
)

echo.

echo [步骤4] 配置 PATH...
echo.

REM 获取当前 PATH
for /f "tokens=2*" %%a in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul') do set CURRENT_PATH=%%b

REM 添加 Java 和 Maven bin 路径
set JAVA_BIN=%JAVA_HOME_PATH%\bin
set MAVEN_BIN=%MAVEN_HOME_PATH%\bin

REM 检查是否已存在
echo %CURRENT_PATH% | findstr /C:"%JAVA_BIN%" >nul
if errorlevel 1 (
    REM 在最前面添加
    set NEW_PATH=%JAVA_BIN%;%MAVEN_BIN%;%CURRENT_PATH%
    
    REM 使用 setx 设置新的 PATH
    setx Path "%NEW_PATH%" /M >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] 设置 PATH 失败
        pause
        exit /b 1
    ) else (
        echo [OK] PATH 已更新
        echo 添加路径:
        echo   - %JAVA_BIN%
        echo   - %MAVEN_BIN%
    )
) else (
    echo [OK] PATH 已包含 Java 和 Maven 路径
)

echo.

echo [步骤5] 验证配置...
echo.

REM 临时设置环境变量用于测试
set JAVA_HOME=%JAVA_HOME_PATH%
set MAVEN_HOME=%MAVEN_HOME_PATH%
set Path=%JAVA_BIN%;%MAVEN_BIN%;%Path%

echo 当前环境变量:
echo JAVA_HOME = %JAVA_HOME%
echo MAVEN_HOME = %MAVEN_HOME%
echo.

REM 测试 Java
echo 测试 Java...
"%JAVA_BIN%\java.exe" -version
if errorlevel 1 (
    echo [ERROR] Java 测试失败
) else (
    echo [OK] Java 测试成功
)

echo.

REM 测试 Maven
echo 测试 Maven...
"%MAVEN_BIN%\mvn.cmd" --version
if errorlevel 1 (
    echo [ERROR] Maven 测试失败
) else (
    echo [OK] Maven 测试成功
)

echo.

echo ========================================
echo 配置完成!
echo ========================================
echo.

echo 重要提示:
echo   1. 关闭当前命令行窗口
echo   2. 打开新的命令行窗口
echo   3. 运行以下命令验证:
echo      java -version
echo      mvn --version
echo.

echo 如果验证成功,运行以下命令启动应用:
echo   scripts\start-all.bat
echo.

pause