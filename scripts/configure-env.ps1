# 配置环境变量脚本

param(
    [string]$JavaHome = "E:\devtools\jdk-21.0.10",
    [string]$MavenHome = "E:\devtools\apache-maven-3.9.16"
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "配置环境变量" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 验证路径是否存在
Write-Host "[步骤1] 验证安装路径..." -ForegroundColor Yellow
Write-Host ""

if (Test-Path $JavaHome) {
    Write-Host "[✓] JDK 路径存在: $JavaHome" -ForegroundColor Green
} else {
    Write-Host "[✗] JDK 路径不存在: $JavaHome" -ForegroundColor Red
    exit 1
}

if (Test-Path $MavenHome) {
    Write-Host "[✓] Maven 路径存在: $MavenHome" -ForegroundColor Green
} else {
    Write-Host "[✗] Maven 路径不存在: $MavenHome" -ForegroundColor Red
    exit 1
}

Write-Host ""

# 配置 JAVA_HOME
Write-Host "[步骤2] 配置 JAVA_HOME..." -ForegroundColor Yellow
Write-Host ""

try {
    # 设置系统环境变量
    [Environment]::SetEnvironmentVariable("JAVA_HOME", $JavaHome, "Machine")
    Write-Host "[✓] JAVA_HOME 已设置为: $JavaHome" -ForegroundColor Green
} catch {
    Write-Host "[✗] 设置 JAVA_HOME 失败: $_" -ForegroundColor Red
    Write-Host "提示: 要以管理员权限运行此脚本" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# 配置 MAVEN_HOME
Write-Host "[步骤3] 配置 MAVEN_HOME..." -ForegroundColor Yellow
Write-Host ""

try {
    # 设置系统环境变量
    [Environment]::SetEnvironmentVariable("MAVEN_HOME", $MavenHome, "Machine")
    Write-Host "[✓] MAVEN_HOME 已设置为: $MavenHome" -ForegroundColor Green
} catch {
    Write-Host "[✗] 设置 MAVEN_HOME 失败: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""

# 配置 PATH
Write-Host "[步骤4] 配置 PATH..." -ForegroundColor Yellow
Write-Host ""

try {
    # 获取当前 PATH
    $currentPath = [Environment]::GetEnvironmentVariable("Path", "Machine")

    # Java bin 路径
    $javaBin = "$JavaHome\bin"
    $mavenBin = "$MavenHome\bin"

    # 检查是否已存在
    $pathArray = $currentPath -split ';'

    # 移除旧的 Java 和 Maven 路径
    $newPathArray = $pathArray | Where-Object {
        $_ -notlike "*Java\jdk*" -and
        $_ -notlike "*apache-maven*" -and
        $_ -ne ""
    }

    # 在最前面添加新路径
    $newPathArray = @($javaBin, $mavenBin) + $newPathArray

    # 合并路径
    $newPath = $newPathArray -join ';'

    # 设置新的 PATH
    [Environment]::SetEnvironmentVariable("Path", $newPath, "Machine")
    Write-Host "[✓] PATH 已更新" -ForegroundColor Green
    Write-Host "添加路径:" -ForegroundColor Green
    Write-Host "  - $javaBin" -ForegroundColor Green
    Write-Host "  - $mavenBin" -ForegroundColor Green

} catch {
    Write-Host "[✗] 设置 PATH 失败: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""

# 验证配置
Write-Host "[步骤5] 验证配置..." -ForegroundColor Yellow
Write-Host ""

# 刷新当前进程的环境变量
$env:JAVA_HOME = $JavaHome
$env:MAVEN_HOME = $MavenHome
$env:Path = "$javaBin;$mavenBin;$env:Path"

Write-Host "当前环境变量:" -ForegroundColor Cyan
Write-Host "JAVA_HOME = $env:JAVA_HOME" -ForegroundColor White
Write-Host "MAVEN_HOME = $env:MAVEN_HOME" -ForegroundColor White
Write-Host ""

# 测试 Java
Write-Host "测试 Java..." -ForegroundColor Yellow
$javaVersion = & "$javaBin\java.exe" -version 2>&1 | Select-String "version"
if ($javaVersion) {
    Write-Host "[✓] Java 版本: $javaVersion" -ForegroundColor Green
} else {
    Write-Host "[✗] Java 测试失败" -ForegroundColor Red
}

# 测试 Maven
Write-Host "测试 Maven..." -ForegroundColor Yellow
$mvnVersion = & "$mavenBin\mvn.cmd" --version 2>&1 | Select-String "Apache Maven"
if ($mvnVersion) {
    Write-Host "[✓] Maven 版本: $mvnVersion" -ForegroundColor Green
} else {
    Write-Host "[✗] Maven 测试失败" -ForegroundColor Red
}

Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "配置完成!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "重要提示:" -ForegroundColor Yellow
Write-Host "1. 关闭当前 PowerShell 窗口" -ForegroundColor White
Write-Host "2. 打开新的 PowerShell 或 CMD 窗口" -ForegroundColor White
Write-Host "3. 运行以下命令验证:" -ForegroundColor White
Write-Host "   java -version" -ForegroundColor White
Write-Host "   mvn --version" -ForegroundColor White
Write-Host ""

Write-Host "如果验证成功,运行以下命令启动应用:" -ForegroundColor Yellow
Write-Host "   scripts\start-all.bat" -ForegroundColor White
Write-Host ""