# Checklist

## P0 修复 AI 404 报错
- [x] AI 调用不再返回 404，能正常获取 AI 响应
- [x] application.yml 中默认模型名为 DashScope 实际可用的模型（qwen-plus）

## P1 后端数据模型与 API
- [x] `ai_config` 表自动创建，字段完整
- [x] `ai_model` 表自动创建，字段完整
- [x] `prompt_template` 表自动创建，字段完整
- [x] `GET /api/v1/ai/config` 返回当前 AI 配置
- [x] `PUT /api/v1/ai/config` 可保存配置修改
- [x] `GET /api/v1/ai/models?provider=openai` 可从提供商获取模型列表
- [x] `PUT /api/v1/ai/models/{id}/default` 可设置默认模型
- [x] `GET /api/v1/ai/prompts` 返回提示词模板列表
- [x] `POST /api/v1/ai/prompts` 可创建新模板
- [x] `PUT /api/v1/ai/prompts/{id}` 可编辑模板
- [x] `DELETE /api/v1/ai/prompts/{id}` 可删除模板
- [x] `PUT /api/v1/ai/prompts/{id}/enable` 可启用/禁用模板
- [x] 系统首次启动时自动初始化默认提示词模板

## P2 后端 AI 调用改造
- [x] NovelAIService 从数据库读取提示词模板（不再从 @Value 注入）
- [x] NovelAIService 从数据库读取 AI 配置
- [x] AI 调用方法支持 `customRequirement` 参数
- [x] AI 调用方法支持 `model` 参数
- [x] NovelAIController 所有端点支持 `customRequirement` 和 `model` 可选参数

## P3 前端 AI 配置管理页面
- [x] AI 配置页面可从 Dashboard 进入
- [x] AI 配置 Tab 显示并可保存 provider/apiKey/baseUrl/defaultModel/temperature/maxTokens
- [x] 模型列表 Tab 显示缓存模型，可点击"获取模型列表"刷新
- [x] 模型列表 Tab 可设置默认模型
- [x] 提示词管理 Tab 显示所有模板
- [x] 提示词管理 Tab 支持创建新模板
- [x] 提示词管理 Tab 支持编辑模板
- [x] 提示词管理 Tab 支持删除模板（带确认弹窗）
- [x] 提示词管理 Tab 支持启用/禁用切换

## P4 前端 AIPanel 改造
- [x] AIPanel 顶部有模型选择 Select
- [x] 每个 AI 功能 Tab 有"自定义要求"文本输入框
- [x] 调用 AI 端点时传递 `customRequirement` 参数
- [x] 调用 AI 端点时传递 `model` 参数
- [x] 未输入自定义要求时仅使用默认提示词
- [x] 未选择模型时使用默认模型
