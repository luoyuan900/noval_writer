@echo off
echo ========================================
echo 验证 Java 和 Maven 安装
echo ========================================
echo.

echo JDK 路径: E:\devtools\jdk-21.0.10
echo Maven 路径: E:\devtools\apache-maven-3.9.16
echo.

echo [测试 1] Java 版本...
"E:\devtools\jdk-21.0.10\bin\java.exe" -version
echo.

echo [测试 2] Maven 版本...
"E:\devtools\apache-maven-3.9.16\bin\mvn.cmd" --version
echo.

echo ========================================
echo 测试完成
echo ========================================
pause