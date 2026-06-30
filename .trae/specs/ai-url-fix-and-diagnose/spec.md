# AI URL 修复与诊断工具 Spec

## Why
AI 调用持续返回 404，即使 fallback 到默认模型 `qwen-plus` 也失败。根因是 Spring AI 的 `OpenAiApi` 会自动拼接 `/v1/chat/completions` 到 base-url，而当前 base-url 配置为 `https://dashscope.aliyuncs.com/compatible-mode/v1`（已包含 `/v1`），导致最终请求 URL 变成 `https://dashscope.aliyuncs.com/compatible-mode/v1/v1/chat/completions`（双重 `/v1`），DashScope 返回 404。

此外，后端日志在 Windows 控制台显示乱码（GBK/UTF-8 不匹配），且诊断端点 `/api/v1/ai/diagnose` 因 Spring Security 要求认证而无法从浏览器直接访问，导致难以排查问题。

## What Changes
- **修复 base-url 配置**：将 `application.yml` 和数据库默认配置中的 base-url 从 `https://dashscope.aliyuncs.com/compatible-mode/v1` 改为 `https://dashscope.aliyuncs.com/compatible-mode`（移除末尾 `/v1`，由 Spring AI 自动拼接）
- **新增日志文件输出**：在 `application.yml` 中配置 `logging.file.name`，将日志同时输出到文件（UTF-8 编码），解决控制台乱码问题
- **新增前端诊断功能**：在 AI 配置页面增加"诊断"按钮，调用后端诊断接口，展示 DashScope 返回的原始响应（URL、HTTP 状态码、响应体），帮助用户排查配置问题
- **修复诊断端点可访问性**：诊断端点需要 JWT 认证（通过前端 api 实例携带 token 调用），不再从浏览器直接访问
- **增强诊断接口**：诊断接口返回实际请求的完整 URL、请求体、响应状态码、响应头、响应体，便于定位 URL 拼接问题
- **调整写作页面编辑区域宽度**：将编辑器区域宽度改为当前窗口宽度的 80% 左右（动态自适应），当前太窄

## Impact
- Affected specs: ai-config-and-prompt-management（base-url 默认值变更）
- Affected code:
  - 后端修改：`application.yml`（base-url、日志文件配置）、`AiConfigService.java`（默认 base-url 值）、`AiConfigController.java`（增强诊断接口）
  - 前端修改：`AiConfigPage.tsx`（新增诊断按钮和结果展示）、`Editor.tsx`（编辑区域宽度调整为 80% 动态宽度）
  - 数据库：`ai_config` 表中的 `base_url` 字段需要更新（启动时自动同步）

## ADDED Requirements

### Requirement: 日志文件输出
系统 SHALL 将日志同时输出到控制台和文件，文件编码为 UTF-8。
- **WHEN** 应用启动
- **THEN** 日志写入到 `logs/ai-novel-writer.log` 文件，文件编码为 UTF-8
- **AND** 控制台输出保持不变（乱码无所谓，文件可读即可）
- **AND** 日志文件按天滚动，保留最近 7 天

### Requirement: AI 诊断功能
系统 SHALL 在 AI 配置页面提供诊断按钮，允许用户测试 AI 配置是否正确。
- **WHEN** 用户在 AI 配置页面点击"诊断"按钮
- **THEN** 前端调用 `GET /api/v1/ai/diagnose?model={model}` 接口（携带 JWT）
- **AND** 后端使用当前数据库配置直接调用 DashScope `/chat/completions` 接口
- **AND** 返回完整诊断信息：实际请求 URL、HTTP 状态码、响应 Content-Type、响应体原文
- **AND** 前端展示诊断结果，包括成功/失败状态、URL、响应详情

### Requirement: 诊断接口认证
系统 SHALL 要求诊断接口通过 JWT 认证访问，防止未授权调用。
- **WHEN** 未认证用户访问 `/api/v1/ai/diagnose`
- **THEN** 返回 401 Unauthorized
- **WHEN** 认证用户通过前端 api 实例调用
- **THEN** 正常执行诊断

## MODIFIED Requirements

### Requirement: AI 配置默认 base-url
系统 SHALL 使用 `https://dashscope.aliyuncs.com/compatible-mode` 作为默认 base-url（不含 `/v1` 后缀，由 Spring AI OpenAiApi 自动拼接 `/v1/chat/completions`）。
- **WHEN** 应用启动且数据库无配置
- **THEN** 初始化 base-url 为 `https://dashscope.aliyuncs.com/compatible-mode`
- **WHEN** 应用启动且数据库已有配置，但 base-url 仍为旧值 `https://dashscope.aliyuncs.com/compatible-mode/v1`
- **THEN** 自动同步为 `https://dashscope.aliyuncs.com/compatible-mode` 并记录日志

### Requirement: 诊断接口增强
诊断接口 SHALL 返回详细的请求和响应信息，便于排查 URL 拼接问题。
- **WHEN** 调用 `GET /api/v1/ai/diagnose?model={model}`
- **THEN** 返回 JSON 包含：`requestUrl`（完整请求 URL）、`requestBody`（请求体）、`httpStatus`（响应状态码）、`contentType`（响应 Content-Type）、`rawBody`（响应体原文）、`model`（测试的模型名）
- **AND** 后端日志记录完整请求 URL，便于服务端排查

### Requirement: 写作页面编辑区域宽度
系统 SHALL 将写作页面的编辑区域宽度设置为当前窗口宽度的 80% 左右，并随窗口大小动态自适应。
- **WHEN** 用户打开写作页面
- **THEN** 编辑器容器宽度为窗口宽度的 80%（居中显示）
- **WHEN** 用户调整浏览器窗口大小
- **THEN** 编辑器宽度自动调整为窗口宽度的 80%
- **AND** 编辑器两侧留有合理边距，内容居中显示
- **AND** 在小屏幕（< 768px）上，编辑器宽度至少占窗口的 95%，避免过窄
