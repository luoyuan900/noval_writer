# 快速安装指南 - 直接下载链接

## 环境检测结果

| 组件 | 当前状态 | 需求 | 操作 |
|------|----------|------|------|
| **Java** | 版本 14 ❌ | JDK 21 | 需下载安装 |
| **Maven** | 未安装 ❌ | 3.9+ | 需下载安装 |
| **Node.js** | v24.11.1 ✅ | v18+ | 已满足 |
| **Docker** | 29.1.3 ✅ | 最新版 | 已满足 |

---

## 直接下载链接

### 1. JDK 21 (Oracle JDK)

**下载链接**:
```
https://download.oracle.com/java/21/archive/jdk-21.0.10_windows-x64_bin.exe
```

**文件信息**:
- 文件名: `jdk-21.0.10_windows-x64_bin.exe`
- 文件大小: 165.68 MB
- 版本: JDK 21.0.10 (LTS)

**下载步骤**:
1. 点击上方链接或复制到浏览器
2. 如需登录Oracle账号,请登录或注册
3. 下载完成后保存到任意位置

---

### 2. Apache Maven 3.9.16

**下载链接**:
```
https://dlcdn.apache.org/maven/maven-3/3.9.16/binaries/apache-maven-3.9.16-bin.zip
```

**文件信息**:
- 文件名: `apache-maven-3.9.16-bin.zip`
- 文件大小: ~9 MB
- 版本: Maven 3.9.16 (最新稳定版)

**下载步骤**:
1. 点击上方链接直接下载
2. 下载完成后保存到任意位置

---

## 安装步骤

### JDK 21 安装

**步骤1**: 运行安装程序
```
双击 jdk-21.0.10_windows-x64_bin.exe
```

**步骤2**: 选择安装路径
```
推荐路径: C:\Program Files\Java\jdk-21
```

**步骤3**: 完成安装
```
等待安装完成,约2-3分钟
```

---

### Maven 安装

**步骤1**: 解压文件
```
解压 apache-maven-3.9.16-bin.zip 到:
C:\Program Files\Apache\maven
```

**步骤2**: 最终路径
```
C:\Program Files\Apache\maven\apache-maven-3.9.16
```

---

## 环境变量配置

### 方式一: 自动配置 (推荐)

运行安装脚本:
```cmd
scripts\install-deps.bat
```

脚本会自动配置环境变量。

### 方式二: 手动配置

#### 配置 JAVA_HOME

1. 打开: **控制面板** → **系统** → **高级系统设置** → **环境变量**
2. 新建系统变量:
   ```
   变量名: JAVA_HOME
   变量值: C:\Program Files\Java\jdk-21
   ```
3. 编辑 **Path** 变量,在最前面添加:
   ```
   %JAVA_HOME%\bin
   ```

#### 配置 MAVEN_HOME

1. 新建系统变量:
   ```
   变量名: MAVEN_HOME
   变量值: C:\Program Files\Apache\maven\apache-maven-3.9.16
   ```
2. 编辑 **Path** 变量,添加:
   ```
   %MAVEN_HOME%\bin
   ```

---

## 验证安装

**关闭当前命令行窗口,打开新窗口**,然后运行:

```cmd
java -version
mvn --version
```

预期输出:
```
java version "21.0.10"
Apache Maven 3.9.16
```

---

## 一键启动应用

环境配置完成后:

```cmd
scripts\start-all.bat
```

---

## 时间估算

| 步骤 | 时间 |
|------|------|
| 下载 JDK 21 | 5-10分钟 |
| 安装 JDK 21 | 2-3分钟 |
| 下载 Maven | 1-2分钟 |
| 解压 Maven | 1分钟 |
| 配置环境变量 | 2分钟 |
| **总计** | **10-15分钟** |

---

## 常见问题

### Q: Oracle下载需要登录?

**解决方案**: 注册Oracle账号(免费)或使用OpenJDK
```
OpenJDK下载: https://jdk.java.net/21/
```

### Q: 环境变量不生效?

**解决方案**:
1. 重启命令行窗口
2. 重启电脑
3. 检查Path顺序,确保Java在最前面

---

## Sources

- [Java SE 21 Archive Downloads](https://www.oracle.com/java/technologies/javase/jdk21-archive-downloads.html)
- [Apache Maven Download](https://maven.apache.org/download.cgi)