# 页面功能改进 Spec

## Why
当前作品详情页功能入口冗余（"开始写作"和"章节管理"重复跳转编辑器），章节管理功能分散；编辑器加载已写内容失败；AI 辅助功能因 DashScope 响应头 `Content-Type: application/octet-stream` 导致 Spring AI 反序列化失败无法使用；AI 面板下拉菜单在深色主题下对比度不足。

## What Changes
- 详情页移除"开始写作"和"章节管理"两个入口卡片，改为在章节列表上方直接显示"新建章节"按钮
- 章节列表升级为完整管理面板：显示字数、创建时间、修改时间，支持删除操作
- 修复编辑器加载已写内容失败问题（章节切换 useEffect 依赖与初始化时序问题）
- 修复 AI 功能报错：DashScope 返回 `application/octet-stream` 导致 Spring AI `OpenAiApi` 反序列化失败，需自定义 RestClient 配置强制按 JSON 解析
- 修复 AI 面板下拉菜单对比度问题（Select 组件深色主题样式）
- 检查人物卡片功能完整性
- 检查大纲功能完整性

## Impact
- Affected code:
  - 前端：`NovelDetail.tsx`、`Editor.tsx`、`AIPanel.tsx`、`index.css`
  - 后端：`SpringAIConfig.java`（或新增 RestClient 配置）、`application.yml`
- 数据模型：无变更
- API 契约：无变更

## ADDED Requirements

### Requirement: 章节列表管理面板
详情页 SHALL 显示完整章节列表，每行包含：章节序号、标题、字数、创建时间、修改时间、删除按钮。
- **WHEN** 用户点击"新建章节"按钮
- **THEN** 弹出输入框，创建后列表刷新
- **WHEN** 用户点击某章节
- **THEN** 跳转到该章节的编辑器
- **WHEN** 用户点击删除按钮
- **THEN** 弹出确认弹窗，确认后删除并刷新列表

### Requirement: AI 响应强制 JSON 解析
后端 SHALL 配置自定义 RestClient，强制将 DashScope 响应按 `application/json` 解析，避免 `application/octet-stream` 导致反序列化失败。
- **WHEN** 调用任何 AI 端点
- **THEN** 后端正常返回 AI 生成内容，不抛 `RestClientException`

### Requirement: AI 面板下拉菜单对比度
AIPanel 中的所有 Select 组件 SHALL 在深色主题下保持足够对比度（文字与背景色差异 ≥ 4.5:1）。
- **WHEN** 用户打开任意 AI 功能 Tab 的下拉菜单
- **THEN** 选项文字清晰可读

## MODIFIED Requirements

### Requirement: 编辑器加载章节内容
编辑器 SHALL 在章节切换时正确加载已保存的内容。
- **WHEN** 用户从章节列表点击进入编辑器
- **THEN** 编辑器显示该章节已保存的完整内容
- **WHEN** 章节内容为空
- **THEN** 显示 placeholder "开始写作…"

### Requirement: 详情页功能入口
详情页 SHALL 移除"开始写作"和"章节管理"两个冗余入口，保留：世界设定、人物卡片、主角卡片、大纲管理。
- **WHEN** 用户进入详情页
- **THEN** 看到 4 个功能入口卡片 + 章节列表管理面板

## REMOVED Requirements
### Requirement: "开始写作"入口卡片
**Reason**: 与章节列表功能重复，点击后跳转编辑器但不知具体章节
**Migration**: 用户直接点击章节列表中的章节进入编辑器

### Requirement: "章节管理"入口卡片
**Reason**: 与章节列表功能重复
**Migration**: 章节管理功能直接内嵌在详情页的章节列表中
