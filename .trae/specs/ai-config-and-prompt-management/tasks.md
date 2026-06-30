# Tasks

## P0 修复 AI 404 报错

- [x] Task 1: 修复 AI 调用 404 报错（模型名错误）
  - [x] SubTask 1.1: 确认 DashScope 实际可用的模型名（通过 API 调用 `/v1/models` 验证）
  - [x] SubTask 1.2: 修改 application.yml 中默认模型名为实际可用的模型（qwen-plus）
  - 验证：调用 AI 功能不再返回 404

## P1 后端数据模型与 API

- [x] Task 2: 创建 AI 配置相关实体和 Repository
  - [x] SubTask 2.1: 创建 `AiConfig` 实体（id, provider, apiKey, baseUrl, defaultModel, temperature, maxTokens, updatedAt）
  - [x] SubTask 2.2: 创建 `AiModel` 实体（id, provider, modelId, modelName, isDefault, fetchedAt）
  - [x] SubTask 2.3: 创建 `PromptTemplate` 实体（id, type, name, content, isEnabled, userId, createdAt, updatedAt）
  - [x] SubTask 2.4: 创建对应 Repository 接口
  - 验证：JPA 实体扫描能识别新实体，启动时自动建表

- [x] Task 3: 创建 AI 配置 Service 和 Controller
  - [x] SubTask 3.1: 创建 `AiConfigService`（getConfig、saveConfig、initDefaultConfig）
  - [x] SubTask 3.2: 创建 `AiConfigController`（`GET /api/v1/ai/config`、`PUT /api/v1/ai/config`）
  - [x] SubTask 3.3: 创建模型获取端点 `GET /api/v1/ai/models?provider=openai`，调用提供商 `/v1/models` API
  - [x] SubTask 3.4: 创建模型管理端点 `PUT /api/v1/ai/models/{id}/default`（设置默认模型）
  - 验证：前端可调用端点获取和修改配置

- [x] Task 4: 创建提示词模板 Service 和 Controller
  - [x] SubTask 4.1: 创建 `PromptTemplateService`（CRUD + 按类型查询已启用模板 + 初始化默认模板）
  - [x] SubTask 4.2: 创建 `PromptTemplateController`（`GET /api/v1/ai/prompts`、`POST /api/v1/ai/prompts`、`PUT /api/v1/ai/prompts/{id}`、`DELETE /api/v1/ai/prompts/{id}`、`PUT /api/v1/ai/prompts/{id}/enable`）
  - [x] SubTask 4.3: 系统启动时若数据库无模板，自动从 application.yml 初始化默认模板
  - 验证：CRUD 端点可用，启动时自动初始化默认模板

## P2 后端 AI 调用改造

- [x] Task 5: 改造 NovelAIService 从数据库读取配置和提示词
  - [x] SubTask 5.1: 移除 `@Value` 注入的提示词模板，改为从 `PromptTemplateService` 读取
  - [x] SubTask 5.2: AI 调用方法增加 `customRequirement` 参数，与默认提示词组合
  - [x] SubTask 5.3: AI 调用方法增加 `model` 参数，支持指定模型
  - [x] SubTask 5.4: 从 `AiConfigService` 读取配置动态创建 ChatModel（带签名缓存）
  - 验证：AI 调用使用数据库配置和提示词，支持自定义要求

- [x] Task 6: 改造 NovelAIController 支持新参数
  - [x] SubTask 6.1: 所有 AI 端点（polish/expand/describe/vocabulary/plot/hook）增加可选参数 `customRequirement` 和 `model`
  - [x] SubTask 6.2: 传递给 NovelAIService 对应方法
  - 验证：前端可传递自定义要求和模型选择

## P3 前端 AI 配置管理页面

- [x] Task 7: 创建 AI 配置管理页面
  - [x] SubTask 7.1: 创建 `frontend/src/pages/AiConfigPage.tsx`，含三个 Tab：AI 配置、模型列表、提示词管理
  - [x] SubTask 7.2: AI 配置 Tab：表单显示 provider/apiKey/baseUrl/defaultModel/temperature/maxTokens，保存调用 `PUT /ai/config`
  - [x] SubTask 7.3: 模型列表 Tab：显示数据库缓存的模型列表，"获取模型列表"按钮调用 `GET /ai/models`，可设置默认模型
  - [x] SubTask 7.4: 提示词管理 Tab：列表显示所有模板，支持创建/编辑/删除/启用切换
  - [x] SubTask 7.5: 在 App.tsx 添加路由 `/ai-config`，在 Dashboard Header 添加入口按钮
  - 验证：可进入 AI 配置页面，三个 Tab 功能完整

## P4 前端 AIPanel 改造

- [x] Task 8: 改造 AIPanel 支持自定义要求和模型选择
  - [x] SubTask 8.1: AIPanel 顶部添加模型选择 Select（从 `GET /ai/models` 加载选项）
  - [x] SubTask 8.2: 每个 AI 功能 Tab 添加"自定义要求"文本输入框（可选）
  - [x] SubTask 8.3: 调用 AI 端点时传递 `customRequirement` 和 `model` 参数
  - 验证：用户可选择模型、输入自定义要求，AI 调用正确传递参数

# Task Dependencies
- Task 1 独立（先修复 404）
- Task 2 → Task 3, 4（实体先于 Service/Controller）
- Task 3, 4 可并行
- Task 5 依赖 Task 3, 4（Service 改造依赖配置和提示词 Service）
- Task 6 依赖 Task 5（Controller 改造依赖 Service）
- Task 7 依赖 Task 3, 4（前端页面依赖后端 API）
- Task 8 依赖 Task 6, 7（AIPanel 改造依赖后端新参数和模型列表 API）
