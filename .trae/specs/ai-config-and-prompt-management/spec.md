# AI 配置与提示词管理 Spec

## Why
当前 AI 配置（API Key、base-url、模型名）硬编码在 application.yml，模型名 `qwen3-max-2026-01-23` 在 DashScope 上不存在导致 404 报错；提示词模板也硬编码在配置文件中，用户无法在线修改。用户需要在网页上管理 AI 配置和提示词，并能获取可用模型列表选择合适模型。

## What Changes
- 新增 `ai_config` 表存储 AI 配置（provider、api-key、base-url、默认模型、temperature、max-tokens）
- 新增 `ai_model` 表缓存可用模型列表（provider、model_id、model_name、is_default）
- 新增 `prompt_template` 表存储提示词模板（类型、名称、内容、是否启用、创建者）
- 新增后端 CRUD 端点：AI 配置、模型列表、提示词模板
- 新增后端端点：从提供商 API 主动获取模型列表（`GET /ai/models?provider=openai`）
- 新增前端页面：AI 配置管理页（配置 + 模型列表 + 提示词管理）
- 修改 NovelAIService：从数据库读取配置和提示词，支持用户额外输入的自定义要求
- 修改 AIPanel：六大功能支持用户输入额外要求，支持选择模型
- **BREAKING**：移除 application.yml 中的 `novel.ai.templates.*` 配置，改为数据库存储

## Impact
- Affected specs: improve-page-features（AI 相关部分）
- Affected code:
  - 后端新增：`AiConfig` 实体、`AiModel` 实体、`PromptTemplate` 实体、对应 Repository/Service/Controller
  - 后端修改：`NovelAIService`（从数据库读取配置和提示词）、`SpringAIConfig`（改为从数据库读取配置动态创建 ChatModel）
  - 前端新增：`AiConfigPage.tsx`（AI 配置管理页）
  - 前端修改：`AIPanel.tsx`（支持额外要求输入、模型选择）、`Dashboard.tsx` 或 `App.tsx`（新增配置入口）
  - 数据库：新增 3 张表

## ADDED Requirements

### Requirement: AI 配置数据库存储
系统 SHALL 将 AI 配置（provider、api-key、base-url、默认模型、temperature、max-tokens）存储在数据库 `ai_config` 表中，而非 application.yml。
- **WHEN** 用户在 AI 配置页面修改配置并保存
- **THEN** 配置写入数据库，下次 AI 调用时生效
- **WHEN** 系统首次启动且数据库无配置
- **THEN** 自动从 application.yml 读取初始配置作为默认值写入数据库

### Requirement: 模型列表获取与选择
系统 SHALL 支持从 AI 提供商 API 主动获取可用模型列表，并缓存到数据库 `ai_model` 表。
- **WHEN** 用户在 AI 配置页面点击"获取模型列表"按钮
- **THEN** 系统调用提供商的 `/v1/models` 端点获取模型列表，更新数据库缓存
- **WHEN** 获取成功
- **THEN** 显示所有可用模型，用户可设置其中一个为默认模型
- **WHEN** 获取失败（API Key 无效或网络错误）
- **THEN** 显示错误提示，保留原有缓存数据

### Requirement: 提示词模板管理
系统 SHALL 提供提示词模板管理功能，支持创建、编辑、删除、启用/禁用提示词模板。
- **WHEN** 用户在提示词管理页面创建新模板
- **THEN** 模板保存到 `prompt_template` 表，类型包括：polish/expand/describe/vocabulary/plot/hook/custom
- **WHEN** 用户编辑现有模板
- **THEN** 修改保存到数据库，下次 AI 调用使用新模板
- **WHEN** 用户删除模板
- **THEN** 弹出确认弹窗，确认后从数据库删除
- **WHEN** 用户启用/禁用模板
- **THEN** 每种类型只能有一个启用的模板，禁用的模板不被使用

### Requirement: AI 调用支持自定义要求
系统 SHALL 在 AI 调用时支持用户输入额外的自定义要求，与默认提示词组合使用。
- **WHEN** 用户在 AIPanel 中输入自定义要求并点击调用
- **THEN** 系统将默认提示词 + 用户自定义要求组合后发送给 AI 模型
- **WHEN** 用户未输入自定义要求
- **THEN** 仅使用默认提示词

### Requirement: AI 调用支持模型选择
系统 SHALL 在 AIPanel 中支持用户选择使用的模型（从数据库缓存的模型列表）。
- **WHEN** 用户在 AIPanel 顶部选择模型
- **THEN** 本次 AI 调用使用所选模型
- **WHEN** 用户未选择模型
- **THEN** 使用数据库中配置的默认模型

### Requirement: AI 配置管理页面
系统 SHALL 提供独立的 AI 配置管理页面，包含三个 Tab：AI 配置、模型列表、提示词管理。
- **WHEN** 用户从 Dashboard 进入 AI 配置页面
- **THEN** 显示三个 Tab，可切换管理不同配置
- **WHEN** 用户修改 AI 配置并保存
- **THEN** 显示成功提示，配置立即生效

## MODIFIED Requirements

### Requirement: NovelAIService 配置读取
NovelAIService SHALL 从数据库读取 AI 配置和提示词模板，而非从 application.yml 的 `@Value` 注入。
- **WHEN** 调用 AI 功能
- **THEN** 从 `ai_config` 表读取配置，从 `prompt_template` 表读取对应类型的已启用模板
- **WHEN** 数据库无配置
- **THEN** 回退到 application.yml 的默认值

### Requirement: SpringAIConfig 动态配置
SpringAIConfig SHALL 支持从数据库读取配置动态创建 ChatModel，而非启动时固定创建。
- **WHEN** AI 配置被修改
- **THEN** 下次调用 AI 功能时使用新配置创建 ChatModel
- **WHEN** 配置无效（API Key 错误等）
- **THEN** 返回明确的错误信息，不影响应用运行

## REMOVED Requirements
### Requirement: application.yml 中的提示词模板配置
**Reason**: 提示词模板改为数据库存储，支持在线修改
**Migration**: 系统首次启动时自动将 application.yml 中的模板作为默认值写入数据库
