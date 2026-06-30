# AI 分析改进点与结果持久化 Spec

## Why
当前 AI 章节分析仅返回评价/角色/设定/大纲四类信息，缺少可操作的"改进建议"，作者无法明确知道该改什么、按什么优先级改。分析结果只在内存中存在，关闭弹窗后即丢失，无法重复查看对照修改。改进建议需要常驻可见，作者才能边写边对照。

## What Changes

### A. AI 分析新增"改进建议"字段
- AI 章节分析返回结果新增 `improvements` 字段：改进建议数组
- 每条改进建议包含：`level`（优先级：必改/建议/可选）、`title`（标题）、`detail`（详细说明）
- 改进建议按优先级从高到低排列：必改 > 建议 > 可选
- 后端 analyze-chapter 提示词更新，要求 AI 输出 improvements 字段并按优先级排序

### B. AI 分析结果持久化
- 每次分析成功后，将分析结果保存到后端（按章节维度）
- 同一章节再次分析时覆盖旧结果
- 新增"查看上次分析"入口：用户可随时调出本章节最近一次分析结果
- 后端新增端点：保存分析结果、获取章节最近一次分析结果
- 数据模型：新增 `chapter_analysis` 表（或在 chapters 表新增字段），存储 analysisResult JSON

### C. 改进建议卡片钉住功能
- AI 分析结果弹窗中，每条改进建议旁有"钉住"按钮（pin 图标）
- 点击后，该改进建议作为卡片钉在编辑器右侧（与现有 ReferencePanel 钉住卡片样式一致）
- 钉住的改进建议卡片显示：优先级标签（颜色区分：必改红/建议橙/可选灰）、标题、详细说明
- 可同时钉住多条改进建议卡片
- 再次点击 pin 图标取消钉住
- 钉住状态在当前编辑会话内有效（与现有 pinnedCards 一致）

## Impact
- Affected specs: enhance-focus-mode-and-ai-popups（AI 分析结果弹窗需新增改进建议区块）、writing-assistant-panel-and-ai-analysis（钉住卡片机制复用）
- Affected code:
  - 后端：
    - `NovelAIController.java`：analyze-chapter 端点返回结果含 improvements
    - `NovelAIService.java`：更新 analyzeChapter 提示词，要求输出 improvements
    - 新增 `ChapterAnalysis` 实体 + Repository + Service（保存/获取分析结果）
    - 新增端点：`POST /api/v1/chapters/{chapterId}/analysis`（保存）、`GET /api/v1/chapters/{chapterId}/analysis`（获取最近一次）
  - 前端：
    - `AIAnalysisModal.tsx`：结算弹窗新增"改进建议"区块（含钉住按钮）
    - `Editor.tsx`：分析成功后调用保存端点；新增"查看上次分析"入口；pinnedCards 支持改进建议类型
    - `ReferencePanel.tsx` 或 pinnedCards 类型扩展：支持渲染改进建议卡片

## ADDED Requirements

### Requirement: AI 分析改进建议
系统 SHALL 在 AI 章节分析结果中包含改进建议列表，每条建议含优先级、标题、详细说明，并按优先级从高到低排列。

#### Scenario: 改进建议字段
- **WHEN** AI 分析完成并返回结果
- **THEN** 结果包含 `improvements` 数组
- **AND** 每项含 `level`（必改/建议/可选）、`title`、`detail`
- **AND** 数组按 必改 → 建议 → 可选 顺序排列

#### Scenario: 结算弹窗展示改进建议
- **WHEN** 分析结果返回并在结算弹窗展示
- **THEN** 弹窗中新增"改进建议"区块
- **AND** 每条建议显示优先级标签（必改=红色、建议=橙色、可选=灰色）
- **AND** 每条建议旁有"钉住"按钮

### Requirement: AI 分析结果持久化
系统 SHALL 将每次章节分析结果保存到后端，按章节维度存储，同一章节再次分析时覆盖。

#### Scenario: 保存分析结果
- **WHEN** AI 分析成功返回结果
- **THEN** 前端自动调用保存端点，将分析结果存入后端
- **AND** 同一章节已有分析结果时覆盖旧结果

#### Scenario: 查看上次分析
- **WHEN** 用户点击"查看上次分析"入口
- **THEN** 前端调用获取端点，取出本章节最近一次分析结果
- **AND** 若存在结果，直接打开结算弹窗展示（无需重新调用 AI）
- **AND** 若无历史结果，提示"暂无历史分析"

### Requirement: 改进建议卡片钉住
系统 SHALL 允许用户将改进建议作为卡片钉在编辑器右侧，与现有参考卡片样式一致。

#### Scenario: 钉住改进建议
- **WHEN** 用户在结算弹窗中点击某条改进建议的"钉住"按钮
- **THEN** 该改进建议作为卡片出现在编辑器右侧固定区域
- **AND** 卡片显示优先级标签、标题、详细说明
- **AND** 编辑区向左偏移留出空间

#### Scenario: 取消钉住
- **WHEN** 用户再次点击已钉住改进建议的 pin 图标
- **THEN** 卡片从固定区域消失
- **AND** 若无其他钉住卡片，编辑区恢复原位

#### Scenario: 多条钉住
- **WHEN** 用户钉住多条改进建议
- **THEN** 所有钉住的改进建议卡片与其他参考卡片一同在右侧区域排列

## MODIFIED Requirements

### Requirement: AI 分析结果结算弹窗
原结算弹窗两栏（左：评价+大纲；右：角色+设定），现 SHALL 新增第三个区块"改进建议"。布局可调整为：左栏（评价+大纲）、中栏（角色+设定）、右栏（改进建议），或保持两栏并在右栏底部追加改进建议列表。改进建议每条带钉住按钮。

### Requirement: 钉住卡片类型
原 pinnedCards 仅支持世界观/大纲/人物/主角参考卡片，现 SHALL 扩展支持"改进建议"类型卡片，渲染时显示优先级标签 + 标题 + 详细说明。
