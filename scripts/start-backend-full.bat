@echo off
setlocal

rem 设置环境变量
set JAVA_HOME=E:\devtools\jdk-21.0.10
set MAVEN_HOME=E:\devtools\apache-maven-3.9.16
set PATH=%JAVA_HOME%\bin;%MAVEN_HOME%\bin;%PATH%

cd /d "c:\Users\luo\Documents\trae_projects\noval_writer\backend"

echo 启动 Spring Boot 后端服务...
echo Java 版本:
java -version
echo.
echo Maven 版本:
mvn --version
echo.
echo 启动中...
mvn spring-boot:run