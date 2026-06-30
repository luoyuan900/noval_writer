# AI 配置数据库化与多提供商支持 Spec

## Why
当前 AI 配置和提示词模板仍依赖 application.yml 作为数据源，每次启动会覆盖数据库配置，用户无法真正自主管理。同时系统只支持单一 AI 提供商，无法切换。模型列表 Tab 仍有交互问题需要彻底修复。

## What Changes

### 1. 提示词模板完全数据库化
- 从 application.yml 移除所有 `novel.ai.templates.*` 配置项
- PromptTemplateService 的默认提示词改为 Java 代码中的常量（FALLBACK 常量）
- 初始化逻辑：数据库为空时用 Java 常量创建默认模板，之后完全由用户管理
- **BREAKING**：application.yml 不再包含提示词模板配置

### 2. AI 配置完全数据库化
- 从 application.yml 移除 `spring.ai.openai.*` 和 `novel.ai.default-provider` 配置项
- AiConfigService 不再从 @Value 读取配置，移除 initDefaultConfig 中的 yml 同步逻辑
- 首次启动时若数据库无配置，使用 Java 常量创建一条默认配置
- **BREAKING**：application.yml 不再包含 AI 相关配置

### 3. 多 AI 提供商支持
- AiConfig 实体新增 `isDefault` 字段（Boolean），标记默认提供商
- AiConfigService 新增 `getAllConfigs()` 方法，返回所有提供商配置
- AiConfigService 新增 `setDefaultConfig(Long id)` 方法，设置默认提供商
- AiConfigController 新增端点：`GET /ai/configs`（列表）、`PUT /ai/configs/{id}/default`（设默认）
- 前端 AI 配置页面支持多提供商：列表展示、新增、编辑、删除、设为默认
- AI 调用时使用 isDefault=true 的配置

### 4. 修复模型列表 Tab 交互问题
- 彻底修复切换到模型列表 Tab 后无法切换到其他 Tab 的问题
- 排查并修复根因（可能是后端 /ai/models 接口阻塞、前端渲染异常、或 CSS 布局问题）

## Impact
- Affected specs: ai-config-and-prompt-management, writing-assistant-and-config-improvements
- Affected code:
  - 后端：`application.yml`、`AiConfig.java`、`AiConfigService.java`、`PromptTemplateService.java`、`AiConfigController.java`、`AiCallExecutor.java`
  - 前端：`AiConfigPage.tsx`

## ADDED Requirements

### Requirement: 多 AI 提供商配置
系统 SHALL 支持配置多个 AI 提供商，用户可设置其中一个为默认。

#### Scenario: 添加新提供商
- **WHEN** 用户在 AI 配置页面点击"添加提供商"
- **THEN** 弹出表单，填写提供商名称、API Key、Base URL、默认模型等
- **AND** 保存后出现在提供商列表中

#### Scenario: 设置默认提供商
- **WHEN** 用户点击某个提供商的"设为默认"按钮
- **THEN** 该提供商标记为默认，其他提供商取消默认标记
- **AND** 后续 AI 调用使用该提供商的配置

#### Scenario: 删除提供商
- **WHEN** 用户删除一个非默认提供商
- **THEN** 该提供商配置从列表移除
- **AND** 若删除的是默认提供商，提示用户先选择其他默认

### Requirement: 模型列表 Tab 正常交互
系统 SHALL 确保模型列表 Tab 可正常切换、加载模型、设置默认模型，不影响其他 Tab 操作。

#### Scenario: 切换 Tab
- **WHEN** 用户切换到模型列表 Tab 再切换回其他 Tab
- **THEN** Tab 切换正常，无卡死或无响应

## MODIFIED Requirements

### Requirement: AI 配置存储
AI 配置（apiKey/baseUrl/model/temperature/maxTokens）SHALL 完全存储在数据库中，不再从 application.yml 读取或同步。首次启动时使用 Java 常量初始化默认配置。

### Requirement: 提示词模板存储
提示词模板 SHALL 完全存储在数据库中，默认值由 Java 常量提供，不再从 application.yml 读取。用户可在提示词管理页面编辑所有模板。

## REMOVED Requirements

### Requirement: application.yml AI 配置
**Reason**: 配置完全数据库化，用户自主管理
**Migration**: 首次启动时 Java 常量自动初始化默认配置到数据库
