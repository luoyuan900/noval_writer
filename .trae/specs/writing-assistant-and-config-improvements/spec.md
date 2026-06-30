# 写作辅助与配置界面改进 Spec

## Why
上一轮实现了写作辅助参考面板、AI 章节分析等功能，但存在若干遗漏和体验问题：参考面板缺少主角卡片和背包（道具）展示；专注模式辅助入口不完整；章节列表缺少创建时间；编辑器缺少字体/间距/行距设置；AI 配置页面的模型列表 Tab 无响应、提示词列表溢出；AI 章节分析缺少系统提示词配置和模型选择。

## What Changes

### 1. 参考面板补全
- 参考面板新增"主角"类型，展示主角卡片信息
- 主角卡片中增加"背包"区域，展示该主角拥有的道具（Item）列表
- 专注模式辅助入口补全：除世界观外，增加大纲、人物、主角入口

### 2. 章节列表显示创建时间
- 章节列表（NovelDetail 页面）每行显示创建时间

### 3. 编辑器字体设置
- 编辑器顶部新增"字体设置"入口（按钮或图标）
- 可选字体：系统默认 + 可下载字体（提供几个内置中文字体选项）
- 可设置字号
- 可设置行距
- 可设置字间距
- 设置持久化到 localStorage（按用户/作品维度）

### 4. AI 配置页面修复
- 修复模型列表 Tab 打开后无响应、无法点击切换的问题
- 修复提示词配置页面列表显示超出背景范围的问题（滚动容器）

### 5. AI 章节分析增强
- AI 章节分析新增系统提示词配置（在提示词管理中可编辑，type=analyze）
- AI 章节分析界面新增模型选择下拉框（复用已有模型列表）
- 分析请求支持传入用户选择的模型

## Impact
- Affected specs: writing-assistant-panel-and-ai-analysis, ai-config-and-prompt-management
- Affected code:
  - 前端：`ReferencePanel.tsx`、`Editor.tsx`、`NovelDetail.tsx`、`AiConfigPage.tsx`、新建字体设置组件
  - 后端：`NovelAIService.java`（analyzeChapter 已支持 model 参数）、`PromptTemplate` 初始化（analyze 类型默认提示词）

## ADDED Requirements

### Requirement: 主角参考面板
系统 SHALL 在参考面板中提供"主角"类型，展示主角卡片及其背包道具。

#### Scenario: 查看主角卡片
- **WHEN** 用户在参考面板选择"主角"类型
- **THEN** 显示主角列表卡片，每张卡片包含主角基本信息和背包道具列表

### Requirement: 编辑器字体设置
系统 SHALL 提供编辑器字体、字号、行距、字间距设置，并持久化保存。

#### Scenario: 修改字体设置
- **WHEN** 用户打开字体设置并调整字号/行距/字间距
- **THEN** 编辑器实时应用新样式
- **AND** 设置保存到 localStorage，下次进入编辑器时恢复

### Requirement: AI 章节分析模型选择
系统 SHALL 在 AI 章节分析界面提供模型选择下拉框，用户可选择使用的模型。

#### Scenario: 选择模型分析
- **WHEN** 用户在分析界面选择模型并点击分析
- **THEN** 使用所选模型调用 AI 分析

## MODIFIED Requirements

### Requirement: 专注模式辅助入口
专注模式 SHALL 提供世界观、大纲、人物、主角四种辅助参考入口，而非仅世界观。

### Requirement: AI 配置页面
AI 配置页面 SHALL 修复模型列表 Tab 无响应和提示词列表溢出问题，确保所有 Tab 可正常切换和滚动。

### Requirement: AI 章节分析提示词
AI 章节分析 SHALL 使用可配置的系统提示词（type=analyze），用户可在提示词管理页面编辑。
