# 启动脚本说明

本目录包含AI辅助小说写作工具的启动和管理脚本。

## 脚本列表

| 脚本 | 功能 | 说明 |
|------|------|------|
| `start-all.bat` | 一键启动所有服务 | 启动数据库、后端、前端 |
| `stop-all.bat` | 停止所有服务 | 停止前端、后端、Docker容器 |
| `check-env.bat` | 环境检测 | 检查所有必需组件是否安装 |

---

## 使用方法

### 1. 首次使用

**步骤1: 检查环境**
```cmd
scripts\check-env.bat
```

确保所有环境组件已安装:
- Java 21 ✓
- Node.js v18+ ✓
- Maven 3.9+ ✓
- Docker ✓

**步骤2: 安装缺失组件**

如果检测失败,参考:
- [QUICK_SETUP.md](../QUICK_SETUP.md) - 快速配置指南
- [SETUP.md](../SETUP.md) - 详细配置指南

**步骤3: 一键启动**
```cmd
scripts\start-all.bat
```

### 2. 日常使用

**启动服务**:
```cmd
scripts\start-all.bat
```

**停止服务**:
```cmd
scripts\stop-all.bat
```

**检查状态**:
```cmd
scripts\check-env.bat
```

---

## start-all.bat 详细说明

### 执行步骤

1. **检查运行环境**
   - Java 21
   - Node.js
   - npm
   - Maven
   - Docker

2. **启动 Docker 服务**
   - PostgreSQL (端口 5433)
   - Redis (端口 6379)
   - 自动检测 Docker Desktop 是否运行
   - 自动启动容器

3. **初始化数据库**
   - 执行 `database/init.sql`
   - 创建表结构
   - 插入测试数据

4. **安装前端依赖**
   - 检查 `node_modules` 是否存在
   - 自动执行 `npm install`

5. **启动后端服务**
   - Spring Boot 应用 (端口 8080)
   - 自动等待启动完成

6. **启动前端服务**
   - React 开发服务器 (端口 3000)
   - 自动打开浏览器

### 启动后服务地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端应用 | http://localhost:3000 | 用户界面 |
| 后端API | http://localhost:8080 | REST API |
| PostgreSQL | localhost:5433 | 数据库 |
| Redis | localhost:6379 | 缓存 |

---

## check-env.bat 详细说明

### 检测项目

1. **Java 环境**
   - 版本检测
   - 环境变量检测
   - 建议 JDK 21

2. **Node.js 环境**
   - 版本检测
   - npm 版本检测
   - 建议 v18+

3. **Maven 环境**
   - 版本检测
   - 环境变量检测

4. **Docker 环境**
   - Docker Desktop 安装检测
   - Docker 服务运行检测
   - 容器状态检测

5. **数据库连接**
   - PostgreSQL 容器状态
   - 连接就绪检测

6. **Redis 连接**
   - Redis 容器状态
   - PING 响应检测

7. **前端依赖**
   - node_modules 存在检测

8. **后端配置**
   - pom.xml 存在检测
   - application.yml 配置检测
   - 数据库端口配置检测

9. **AI 服务配置**
   - OpenAI API Key 检测
   - Ollama 配置检测

10. **端口占用检测**
    - 3000 (前端)
    - 8080 (后端)
    - 5433 (PostgreSQL)
    - 6379 (Redis)

---

## 常见问题

### Q: Docker Desktop 未运行

**解决方案**:
1. 手动启动 Docker Desktop
2. 等待 Docker 完全启动 (鲸鱼图标稳定)
3. 重新运行 `start-all.bat`

### Q: 端口被占用

**解决方案**:
```cmd
# 查看端口占用
netstat -ano | findstr ":3000"
netstat -ano | findstr ":8080"

# 结束占用进程 (替换 PID)
taskkill /PID <进程ID> /F
```

### Q: Java 版本不正确

**解决方案**:
1. 检查 `JAVA_HOME` 环境变量
2. 确保 `%JAVA_HOME%\bin` 在 Path 最前面
3. 重启命令行窗口

### Q: npm install 失败

**解决方案**:
```cmd
cd frontend
npm cache clean --force
npm install
```

### Q: 后端启动失败

**解决方案**:
1. 检查数据库连接
2. 检查 Redis 连接
3. 查看后端日志

---

## 手动启动方式

如果脚本启动失败,可以手动启动:

### 1. 启动 Docker
```cmd
docker-compose up -d
```

### 2. 启动后端
```cmd
cd backend
mvn spring-boot:run
```

### 3. 启动前端
```cmd
cd frontend
npm install
npm run dev
```

---

## 开发模式

### 仅启动后端
```cmd
cd backend
mvn spring-boot:run
```

### 仅启动前端
```cmd
cd frontend
npm run dev
```

### 仅启动数据库
```cmd
docker-compose up -d postgres redis
```

---

## 生产部署

生产环境建议:
1. 使用独立的 PostgreSQL 和 Redis 服务
2. 构建前端静态文件: `npm run build`
3. 打包后端: `mvn clean package`
4. 使用反向代理 (Nginx)

---

## 日志查看

### Docker 日志
```cmd
docker logs ai_novel_writer_postgres
docker logs ai_novel_writer_redis
```

### 后端日志
查看后端启动窗口的输出

### 前端日志
查看前端启动窗口的输出

---

## 数据备份

### PostgreSQL 备份
```cmd
docker exec ai_novel_writer_postgres pg_dump -U postgres ai_novel_writer > backup.sql
```

### PostgreSQL 恢复
```cmd
docker exec -i ai_novel_writer_postgres psql -U postgres ai_novel_writer < backup.sql
```

---

## 重置环境

### 重置数据库
```cmd
docker-compose down -v
docker-compose up -d
```

### 重置前端依赖
```cmd
cd frontend
rmdir /s /q node_modules
npm install
```

---

## 更多帮助

参考文档:
- [README.md](../README.md) - 项目说明
- [QUICK_SETUP.md](../QUICK_SETUP.md) - 快速配置
- [SETUP.md](../SETUP.md) - 详细配置
- [AGENTS.md](../AGENTS.md) - AI代理配置