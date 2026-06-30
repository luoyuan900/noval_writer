# 环境配置指南

本文档提供AI辅助小说写作工具的环境配置指南。

## 系统要求

- **操作系统**: Windows 10/11
- **Java**: JDK 21
- **数据库**: PostgreSQL 15+
- **缓存**: Redis 7+
- **Node.js**: v18+ (前端开发)

---

## 1. JDK 21 安装

### 下载地址

**推荐使用 Oracle JDK 21**:
- 官网: https://www.oracle.com/java/technologies/downloads/#java21
- 选择 Windows x64 Installer

**或使用 OpenJDK 21**:
- 官网: https://jdk.java.net/21/
- 选择 Windows/x64 zip 压缩包

### 安装步骤

#### 方式一: Oracle JDK 安装器

1. 下载 `jdk-21_windows-x64_bin.exe`
2. 双击运行安装程序
3. 选择安装路径(建议: `C:\Program Files\Java\jdk-21`)
4. 完成安装

#### 方式二: OpenJDK 手动安装

1. 下载 `openjdk-21_windows-x64_bin.zip`
2. 解压到指定目录(建议: `C:\Program Files\Java\jdk-21`)
3. 配置环境变量

### 配置环境变量

#### 步骤:

1. 打开 **系统属性** → **高级** → **环境变量**

2. **新建系统变量**:
   - 变量名: `JAVA_HOME`
   - 变量值: `C:\Program Files\Java\jdk-21`

3. **编辑 Path 变量**:
   - 添加: `%JAVA_HOME%\bin`

4. **验证安装**:
   ```cmd
   java -version
   javac -version
   ```

   应显示:
   ```
   java version "21" 2023-09-19 LTS
   Java(TM) SE Runtime Environment (build 21+35-2513)
   Java HotSpot(TM) 64-Bit Server VM (build 21+35-2513, mixed mode, sharing)
   ```

---

## 2. PostgreSQL 安装

### 下载地址

- 官网: https://www.postgresql.org/download/windows/
- 选择 PostgreSQL 15 或更高版本
- 下载 Windows x86-64 安装程序

### 安装步骤

1. 运行安装程序 `postgresql-15.x-windows-x64.exe`

2. **安装路径**: 默认 `C:\Program Files\PostgreSQL\15`

3. **数据目录**: 默认 `C:\Program Files\PostgreSQL\15\data`

4. **设置密码**: 
   - 为超级用户 postgres 设置密码
   - **建议密码**: `postgres` (便于开发)

5. **端口**: 默认 `5432`

6. **Locale**: 默认

7. **完成安装**

### 配置环境变量

1. **新建系统变量**:
   - 变量名: `PG_HOME`
   - 变量值: `C:\Program Files\PostgreSQL\15`

2. **编辑 Path 变量**:
   - 添加: `%PG_HOME%\bin`

3. **验证安装**:
   ```cmd
   psql --version
   ```

   应显示:
   ```
   psql (PostgreSQL) 15.x
   ```

### 创建数据库

```cmd
# 连接到 PostgreSQL
psql -U postgres

# 创建数据库
CREATE DATABASE ai_novel_writer;

# 退出
\q
```

---

## 3. Redis 安装

### Windows 版本下载

Redis 官方不提供 Windows 版本,推荐使用:

**方式一: 使用 Memurai (推荐)**
- 官网: https://www.memurai.com/
- Memurai 是 Redis 的 Windows 原生实现
- 下载 Memurai Developer Edition

**方式二: 使用 Redis Windows 移植版**
- GitHub: https://github.com/tporadowski/redis/releases
- 下载最新的 `Redis-x64-*.zip`

### 安装步骤

#### Memurai 安装:

1. 下载 Memurai 安装程序
2. 运行安装程序
3. 选择安装路径
4. 完成安装后,Memurai 会自动启动

#### Redis Windows 移植版安装:

1. 解压 `Redis-x64-*.zip` 到指定目录
   - 建议: `C:\Program Files\Redis`

2. **配置环境变量**:
   - 新建系统变量: `REDIS_HOME`
   - 变量值: `C:\Program Files\Redis`
   - 编辑 Path: `%REDIS_HOME%`

3. **启动 Redis**:
   ```cmd
   redis-server.exe redis.windows.conf
   ```

4. **验证安装**:
   ```cmd
   redis-cli ping
   ```

   应返回: `PONG`

### 配置 Redis 服务

#### 注册为 Windows 服务:

```cmd
# 进入 Redis 目录
cd C:\Program Files\Redis

# 注册服务
redis-server.exe --service-install redis.windows.conf --loglevel verbose

# 启动服务
redis-server.exe --service-start

# 停止服务
redis-server.exe --service-stop

# 卸载服务
redis-server.exe --service-uninstall
```

---

## 4. Node.js 安装 (前端)

### 下载地址

- 官网: https://nodejs.org/
- 选择 LTS 版本 (v18.x 或更高)
- 下载 Windows Installer (.msi)

### 安装步骤

1. 运行安装程序
2. 选择安装路径
3. 确保勾选 "Add to PATH"
4. 完成安装

### 验证安装

```cmd
node --version
npm --version
```

应显示:
```
v18.x.x
9.x.x
```

---

## 5. Maven 安装 (后端构建)

### 下载地址

- 官网: https://maven.apache.org/download.cgi
- 下载 Binary zip archive: `apache-maven-3.9.x-bin.zip`

### 安装步骤

1. 解压到指定目录
   - 建议: `C:\Program Files\Apache\maven`

2. **配置环境变量**:
   - 新建系统变量: `MAVEN_HOME`
   - 变量值: `C:\Program Files\Apache\maven`
   - 编辑 Path: `%MAVEN_HOME%\bin`

3. **验证安装**:
   ```cmd
   mvn --version
   ```

---

## 6. 环境验证清单

完成安装后,请验证以下命令:

| 命令 | 预期输出 | 状态 |
|------|----------|------|
| `java -version` | version "21" | ✅/❌ |
| `javac -version` | javac 21 | ✅/❌ |
| `psql --version` | psql (PostgreSQL) 15.x | ✅/❌ |
| `redis-cli ping` | PONG | ✅/❌ |
| `node --version` | v18.x.x | ✅/❌ |
| `npm --version` | 9.x.x | ✅/❌ |
| `mvn --version` | Apache Maven 3.9.x | ✅/❌ |

---

## 7. 常见问题

### Java 环境变量问题

**症状**: `java -version` 显示旧版本

**解决方案**:
1. 检查 `JAVA_HOME` 是否正确指向 JDK 21
2. 确保 `%JAVA_HOME%\bin` 在 Path 变量的最前面
3. 重启命令行窗口或重启电脑

### PostgreSQL 连接问题

**症状**: 无法连接到数据库

**解决方案**:
1. 检查 PostgreSQL 服务是否运行
2. 检查端口 5432 是否被占用
3. 验证密码是否正确

### Redis 启动问题

**症状**: Redis 无法启动

**解决方案**:
1. 检查端口 6379 是否被占用
2. 检查配置文件路径是否正确
3. 查看 Redis 日志文件

---

## 8. 快速验证脚本

创建 `verify-env.bat` 文件:

```batch
@echo off
echo ========================================
echo 环境验证脚本
echo ========================================
echo.

echo [1] 检查 Java...
java -version
echo.

echo [2] 检查 PostgreSQL...
psql --version
echo.

echo [3] 检查 Redis...
redis-cli ping
echo.

echo [4] 检查 Node.js...
node --version
npm --version
echo.

echo [5] 检查 Maven...
mvn --version
echo.

echo ========================================
echo 验证完成
echo ========================================
pause
```

运行:
```cmd
verify-env.bat
```

---

## 9. 下一步

环境配置完成后,请:

1. 运行 `verify-env.bat` 验证环境
2. 使用 `start-all.bat` 启动所有服务
3. 运行 `init-db.sql` 初始化数据库
4. 启动应用

详见 [README.md](./README.md) 的快速启动章节。