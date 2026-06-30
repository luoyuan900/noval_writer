# 环境依赖安装指南

## 当前环境检测结果

| 组件 | 状态 | 说明 |
|------|------|------|
| **Java** | ❌ 版本14 | 需升级到 JDK 21 |
| **Maven** | ❌ 未安装 | 需安装 Maven 3.9+ |
| **Node.js** | ✅ v24.11.1 | 已安装,版本满足要求 |
| **Docker** | ✅ 29.1.3 | 已安装并运行 |
| **PostgreSQL** | ✅ 端口5432 | Docker容器运行中 |

---

## 快速安装步骤

### 方式一: 使用辅助脚本

**步骤1: 下载依赖**
```cmd
scripts\download-deps.bat
```

脚本会自动打开下载页面,请将文件保存到:
- `%USERPROFILE%\Downloads\ai-novel-writer-deps\`

**步骤2: 安装依赖**
```cmd
scripts\install-deps.bat
```

脚本会自动:
- 安装 JDK 21
- 解压 Maven
- 配置环境变量

**步骤3: 验证安装**
```cmd
# 关闭当前命令行窗口,打开新窗口
java -version
mvn --version
```

---

### 方式二: 手动安装

#### 1. JDK 21 安装

**下载地址**:
- Oracle JDK: https://www.oracle.com/java/technologies/downloads/#java21
- OpenJDK: https://jdk.java.net/21/

**安装步骤**:

**Oracle JDK (.exe)**:
1. 下载 `jdk-21_windows-x64_bin.exe`
2. 双击运行安装程序
3. 安装路径: `C:\Program Files\Java\jdk-21`

**OpenJDK (.zip)**:
1. 下载 `openjdk-21_windows-x64_bin.zip`
2. 解压到: `C:\Program Files\Java\jdk-21`

**配置环境变量**:
1. 打开: **控制面板** → **系统** → **高级系统设置** → **环境变量**
2. 新建系统变量:
   ```
   变量名: JAVA_HOME
   变量值: C:\Program Files\Java\jdk-21
   ```
3. 编辑 **Path** 变量,添加:
   ```
   %JAVA_HOME%\bin
   ```
   (放在最前面)

**验证**:
```cmd
java -version
```
应显示: `java version "21"`

---

#### 2. Maven 安装

**下载地址**:
https://maven.apache.org/download.cgi

**安装步骤**:
1. 下载 `apache-maven-3.9.9-bin.zip`
2. 解压到: `C:\Program Files\Apache\maven`
3. 实际路径: `C:\Program Files\Apache\maven\apache-maven-3.9.9`

**配置环境变量**:
1. 新建系统变量:
   ```
   变量名: MAVEN_HOME
   变量值: C:\Program Files\Apache\maven\apache-maven-3.9.9
   ```
2. 编辑 **Path** 变量,添加:
   ```
   %MAVEN_HOME%\bin
   ```

**验证**:
```cmd
mvn --version
```

---

## 环境变量配置详解

### Windows 系统环境变量配置

**打开方式**:
1. Win + R → 输入 `sysdm.cpl` → 高级 → 环境变量
2. 或: 控制面板 → 系统 → 高级系统设置 → 环境变量

**需要配置的变量**:

| 变量名 | 变量值 | 说明 |
|--------|--------|------|
| JAVA_HOME | C:\Program Files\Java\jdk-21 | JDK安装目录 |
| MAVEN_HOME | C:\Program Files\Apache\maven\apache-maven-3.9.9 | Maven安装目录 |
| Path | 添加 %JAVA_HOME%\bin 和 %MAVEN_HOME%\bin | 可执行文件路径 |

**Path 配置顺序** (重要):
```
%JAVA_HOME%\bin
%MAVEN_HOME%\bin
...其他路径...
```

---

## 常见问题

### Q1: 环境变量配置后不生效

**解决方案**:
1. **重启命令行窗口**: 环境变量只在新窗口生效
2. **重启电脑**: 如果重启命令行仍不生效
3. **检查配置**: 确保变量值正确,Path在最前面

### Q2: java -version 显示旧版本

**解决方案**:
1. 检查 Path 中 `%JAVA_HOME%\bin` 是否在最前面
2. 删除旧版本 Java 的 Path 配置
3. 重启命令行窗口

### Q3: mvn 命令找不到

**解决方案**:
1. 检查 MAVEN_HOME 是否正确
2. 检查 Path 是否包含 `%MAVEN_HOME%\bin`
3. 确保 Maven 解压路径正确

---

## 安装后验证

运行完整环境检测:
```cmd
scripts\check-env.bat
```

确保所有检测项通过后,运行:
```cmd
scripts\start-all.bat
```

---

## 下载文件清单

请确保下载以下文件:

| 文件 | 大小 | 保存位置 |
|------|------|----------|
| jdk-21_windows-x64_bin.exe | ~170MB | Downloads\ai-novel-writer-deps\ |
| apache-maven-3.9.9-bin.zip | ~9MB | Downloads\ai-novel-writer-deps\ |

---

## 安装时间估算

| 步骤 | 时间 |
|------|------|
| 下载 JDK 21 | 5-10分钟 |
| 安装 JDK 21 | 2-3分钟 |
| 下载 Maven | 1-2分钟 |
| 解压 Maven | 1分钟 |
| 配置环境变量 | 2分钟 |
| **总计** | **10-20分钟** |

---

## 下一步

环境安装完成后:
1. 运行 `scripts\check-env.bat` 验证
2. 运行 `scripts\start-all.bat` 启动应用
3. 访问 http://localhost:3000