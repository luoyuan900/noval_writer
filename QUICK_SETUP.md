# 环境快速配置指南

## 1. JDK 21 安装配置

### 下载地址

**推荐: Oracle JDK 21**
- 官网: https://www.oracle.com/java/technologies/downloads/#java21
- 选择 **Windows x64 Installer** (jdk-21_windows-x64_bin.exe)

### 安装步骤

1. **下载并安装**:
   - 双击运行 `jdk-21_windows-x64_bin.exe`
   - 安装路径建议: `C:\Program Files\Java\jdk-21`

2. **配置环境变量** (手动方式):
   
   打开: **控制面板** → **系统** → **高级系统设置** → **环境变量**
   
   - **新建系统变量**:
     ```
     变量名: JAVA_HOME
     变量值: C:\Program Files\Java\jdk-21
     ```
   
   - **编辑 Path 变量** (添加在最前面):
     ```
     %JAVA_HOME%\bin
     ```

3. **验证安装**:
   ```cmd
   java -version
   ```
   应显示: `java version "21"`

---

## 2. Redis 安装配置

### Windows 版本下载

**推荐: Memurai** (Redis Windows原生实现)
- 官网: https://www.memurai.com/get-memurai
- 下载 Memurai Developer Edition (免费)

**或使用: Redis Windows移植版**
- GitHub: https://github.com/tporadowski/redis/releases
- 下载最新的 `Redis-x64-*.zip`

### 安装步骤 (Memurai)

1. 运行安装程序
2. Memurai 会自动启动并注册为服务
3. 默认端口: 6379

### 安装步骤 (Redis Windows移植版)

1. 解压到: `C:\Program Files\Redis`
2. 启动服务:
   ```cmd
   cd C:\Program Files\Redis
   redis-server.exe redis.windows.conf
   ```

3. **验证**:
   ```cmd
   redis-cli ping
   ```
   应返回: `PONG`

---

## 3. Node.js 安装 (前端必需)

### 下载地址
- 官网: https://nodejs.org/
- 选择 **LTS 版本** (v18.x 或更高)

### 安装
- 运行 `.msi` 安装程序
- 确保勾选 "Add to PATH"

### 验证
```cmd
node --version
npm --version
```

---

## 4. Maven 安装 (后端构建)

### 下载地址
- 官网: https://maven.apache.org/download.cgi
- 下载: `apache-maven-3.9.x-bin.zip`

### 安装
1. 解压到: `C:\Program Files\Apache\maven`
2. 配置环境变量:
   ```
   MAVEN_HOME=C:\Program Files\Apache\maven
   Path添加: %MAVEN_HOME%\bin
   ```

### 验证
```cmd
mvn --version
```

---

## 5. Docker PostgreSQL 配置

由于已有数据库运行在5432端口,我们将使用 **5433端口** 启动新的数据库。

### 使用 Docker Compose

项目已包含 `docker-compose.yml`,修改端口配置:

```yaml
services:
  postgres:
    image: postgres:15-alpine
    container_name: ai_novel_writer_postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: ai_novel_writer
    ports:
      - "5433:5432"  # 使用5433端口
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    container_name: ai_novel_writer_redis
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    restart: unless-stopped
```

### 启动 Docker 服务

```cmd
docker-compose up -d
```

---

## 快速验证

运行环境检测脚本:
```cmd
scripts\check-env.bat
```

---

## 下一步

环境配置完成后:
1. 运行一键启动脚本: `scripts\start-all.bat`
2. 访问应用: http://localhost:3000

详见: [一键启动脚本说明](./scripts/README.md)