# AI辅助小说写作工具

基于设计文档实现的AI辅助小说写作工具，采用前后端分离架构。

## 项目定位

本工具的定位是**AI辅助型小说创作平台**，而非AI代写工具。核心设计理念是：AI只提供辅助，创作的主导权始终掌握在作者手中。

## 项目结构

```
noval_writer/
├── frontend/          # React前端项目
├── backend/           # Spring Boot后端项目
├── database/          # 数据库初始化脚本
├── docker-compose.yml # Docker配置文件
└── ai-novel-writing-design/ # 设计文档
```

## 技术栈

### 前端
- React 18 + TypeScript
- Vite (构建工具)
- Zustand (状态管理)
- Ant Design 5.x (UI组件库)
- TipTap (富文本编辑器)
- React Router (路由)

### 后端
- Spring Boot 3.x
- Spring Security + JWT
- Spring Data JPA
- PostgreSQL 15
- Redis 7
- **Spring AI 1.0.0-M4** (官方AI集成框架)
  - 支持阿里云 DashScope (通义千问 qwen3-max-2026-01-23)
  - 支持 Ollama (本地模型,如Llama3)

## 安全配置（重要）

> **生产环境部署前，务必修改以下默认凭据！**

### 数据库 (PostgreSQL)

默认凭据配置在 `docker-compose.yml` 和 `backend/src/main/resources/application.yml` 中：

```yaml
# docker-compose.yml
environment:
  POSTGRES_USER: postgres      # 改为你自己的用户名
  POSTGRES_PASSWORD: postgres  # 改为你自己的强密码
  POSTGRES_DB: ai_novel_writer
```

```yaml
# application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5433/ai_novel_writer
    username: postgres  # 改为你自己的用户名
    password: postgres  # 改为你自己的密码
```

### JWT 密钥

```yaml
# application.yml
jwt:
  secret: ${JWT_SECRET:your-secret-key-change-this-in-production}
```

通过环境变量设置：
```bash
export JWT_SECRET=your-random-32-plus-char-string
```

### Redis

```yaml
# application.yml
spring:
  redis:
    password:   # 生产环境必须设置密码
```

### AI API Key

```bash
export DASHSCOPE_API_KEY=your-dashscope-api-key
```

---

## 快速启动

### 1. 启动数据库和Redis

```bash
docker-compose up -d
```

### 2. 配置AI服务

本项目使用 **Spring AI** 框架集成AI模型,支持云端API和本地模型两种方式:

#### 方式一: 使用阿里云DashScope (通义千问)

在`application.yml`中配置:

```yaml
spring:
  ai:
    openai:
      api-key: ${DASHSCOPE_API_KEY}
      base-url: https://dashscope.aliyuncs.com/compatible-mode/v1
      chat:
        options:
          model: qwen3-max-2026-01-23
          temperature: 0.7
          max-tokens: 4096
```

或通过环境变量:
```bash
export DASHSCOPE_API_KEY=your-dashscope-api-key
```

**获取 API Key**:
1. 访问 https://dashscope.console.aliyun.com/
2. 开通 DashScope 服务
3. 创建 API Key

#### 方式二: 使用Ollama本地模型

1. 安装Ollama: https://ollama.ai
2. 下载模型: `ollama pull llama3`
3. 启动Ollama服务: `ollama serve`

配置`application.yml`:
```yaml
spring:
  ai:
    ollama:
      base-url: http://localhost:11434
      chat:
        options:
          model: llama3
          temperature: 0.7

novel:
  ai:
    default-provider: ollama  # 使用本地模型
```

#### 切换AI提供商

修改配置:
```yaml
novel:
  ai:
    default-provider: openai  # 或 ollama
```

#### 其他必需环境变量

除 AI API Key 外,后端启动还需要以下环境变量(详见 [CONFIGURE_ENV.md](./CONFIGURE_ENV.md)):

```bash
# JWT 密钥(必填,生产环境务必修改)
export JWT_SECRET=your-jwt-secret-key

# CORS 允许的前端来源(默认 http://localhost:3000,多个来源用逗号分隔)
export NOVEL_CORS_ALLOWED_ORIGINS=http://localhost:3000
```

### 3. 启动后端

```bash
cd backend
mvn spring-boot:run
```

### 4. 启动前端

```bash
cd frontend
npm install
npm run dev
```

访问 http://localhost:3000

## 已实现功能

### MVP 1: 基础写作编辑器 ✅
- ✅ 用户注册/登录
- ✅ 作品管理
- ✅ 章节管理
- ✅ 富文本编辑器(TipTap)
- ✅ 实时字数统计
- ✅ 专注模式
- ✅ 自动保存(每30秒)
- ✅ 分屏预览

### MVP 2: 世界观管理 ✅
- ✅ 世界观创建与管理
- ✅ 角色管理(主角/配角/反派/路人)
- ✅ 组织管理(门派/公司/国家等)
- ✅ 世界观设定管理(基础设定/规则设定/职业设定)
- ✅ 大纲管理(多级大纲结构)
- ✅ 卡片式设计,支持拖拽排序

### MVP 3: 主角属性管理 ✅
- ✅ 主角属性系统(等级、属性、技能)
- ✅ 道具系统(武器/防具/消耗品/材料)
- ✅ 自定义卡片系统(技能树/人际关系/任务日志等)
- ✅ 属性可视化展示

### MVP 4: AI辅助功能 ✅
- ✅ 句子润色(多种风格)
- ✅ 单句扩写(保持风格)
- ✅ 描写辅助(五感描写)
- ✅ 词汇建议(同义词/近义词)
- ✅ 剧情构思(卡文助手)
- ✅ 落笔点建议(开头/过渡/结尾)
- ✅ **Spring AI框架集成**
- ✅ 支持OpenAI云端API
- ✅ 支持Ollama本地模型
- ✅ Prompt模板引擎
- ✅ Redis缓存优化

## API接口

### 认证接口
- POST `/api/v1/auth/register` - 用户注册
- POST `/api/v1/auth/login` - 用户登录

### 作品接口
- GET `/api/v1/novels` - 获取用户作品列表
- POST `/api/v1/novels` - 创建新作品
- GET `/api/v1/novels/{id}/chapters` - 获取章节列表
- POST `/api/v1/novels/{id}/chapters` - 创建新章节
- PUT `/api/v1/chapters/{id}` - 更新章节内容
- DELETE `/api/v1/chapters/{id}` - 删除章节

### 世界观接口
- GET `/api/v1/world-views/novel/{novelId}` - 获取世界观列表
- POST `/api/v1/world-views` - 创建世界观
- GET `/api/v1/characters/world-view/{worldViewId}` - 获取角色列表
- POST `/api/v1/characters` - 创建角色
- GET `/api/v1/organizations/world-view/{worldViewId}` - 获取组织列表
- POST `/api/v1/organizations` - 创建组织
- GET `/api/v1/settings/world-view/{worldViewId}` - 获取设定列表
- POST `/api/v1/settings` - 创建设定
- GET `/api/v1/outlines/novel/{novelId}` - 获取大纲列表
- POST `/api/v1/outlines` - 创建大纲

### 主角属性接口
- GET `/api/v1/protagonists/world-view/{worldViewId}` - 获取主角列表
- POST `/api/v1/protagonists` - 创建主角
- GET `/api/v1/items/world-view/{worldViewId}` - 获取道具列表
- POST `/api/v1/items` - 创建道具
- GET `/api/v1/custom-cards/world-view/{worldViewId}` - 获取自定义卡片列表
- POST `/api/v1/custom-cards` - 创建自定义卡片

### AI辅助接口
- GET `/api/v1/ai/providers` - 获取可用AI提供商状态
- POST `/api/v1/ai/polish` - 内容润色
- POST `/api/v1/ai/expand` - 单句扩写
- POST `/api/v1/ai/describe` - 描写辅助
- POST `/api/v1/ai/vocabulary` - 词汇建议
- POST `/api/v1/ai/plot` - 剧情构思
- POST `/api/v1/ai/hook` - 落笔点建议
- POST `/api/v1/ai/custom` - 自定义Prompt

## 核心设计原则

1. **AI是助手,不是作者** - 所有AI输出都作为建议呈现,作者拥有最终决策权
2. **卡片式管理** - 世界观、角色、道具等内容以卡片形式呈现,直观易用
3. **沉浸式写作** - 专注模式、实时统计、自动保存,让创作更流畅
4. **精准AI辅助** - 润色、扩写、描写等功能均不替代作者创作

## 数据库设计

使用PostgreSQL数据库,支持JSONB类型存储灵活的世界观数据。

主要表:
- users - 用户表
- novels - 作品表
- chapters - 章节表
- world_views - 世界观表
- characters - 角色表
- organizations - 组织表
- settings - 设定表
- outlines - 大纲表
- protagonists - 主角表
- items - 道具表
- custom_cards - 自定义卡片表

## 开发进度

- ✅ MVP 1: 基础写作编辑器 + 实时字数统计 + 章节管理 (已完成)
- ✅ MVP 2: 世界观管理(角色、组织、设定卡片) + 大纲管理 (已完成)
- ✅ MVP 3: 主角属性管理 + 道具系统 + 自定义卡片 (已完成)
- ✅ MVP 4: AI辅助功能(润色、扩写、描写、词汇、构思、落笔点) (已完成)
- ✅ 优化期: 性能优化、UI打磨、Bug修复 (已完成)

## 未来规划

- 协同编辑功能
- 移动端适配
- 导出功能(支持多种格式)
- 版本历史管理
- 更多AI模型支持
- 用户限流与成本控制

## 许可证

MIT License