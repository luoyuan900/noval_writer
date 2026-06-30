# AI 章节分析支持上下文 Spec

## Why
当前 AI 章节分析仅基于当前章节正文，缺少前置章节的剧情铺垫与整体大纲的规划信息，导致分析结果可能误判（如把前置章节已埋伏笔的情节当作"无来源"硬伤，或忽略大纲既定走向）。让用户在分析时可选择传入前置章节和/或大纲作为上下文，可显著提升分析准确性。

## What Changes

### A. 后端：analyzeChapter 新增上下文参数
- `NovelAIService.analyzeChapter` 方法签名新增两个可选参数：`previousChapters`（前置章节文本）、`outlineContext`（大纲文本）
- `FALLBACK_ANALYZE` 提示词模板新增两个占位符 `{previousChapters}` 和 `{outlineContext}`，并在提示词中说明：当存在前置章节时用于理解上下文衔接，当存在大纲时用于校验本章节是否符合规划走向；两者为空时模板需正常工作（占位符被替换为"无"或空字符串）
- `NovelAIController` 的 `/analyze-chapter` 端点从请求体读取 `previousChapters`、`outlineContext`（可选），透传给 service

### B. 前端：分析前上下文选择
- 在 `Editor.tsx` 新增分析上下文配置状态：`analysisContext`（含 `selectedChapterIds: number[]` 与 `includeOutline: boolean`）
- 触发 AI 分析时（点击"AI 分析"按钮）：不直接调用 `handleAnalyzeChapter`，而是先弹出**分析配置弹窗**（antd Modal），让用户选择：
  - **前置章节**：多选（Checkbox/Tree/Select），列出当前章节之前的所有章节（按章节序号倒序，默认不选）；每项显示"第N章 标题"，可选"全部前置章节"快捷选项
  - **大纲**：勾选框"作为上下文传入"，默认勾选（若该小说有大纲）；若小说无大纲则禁用并提示"该小说暂无大纲"
- 用户在配置弹窗点击"开始分析"后：根据选择拉取前置章节正文 + 大纲文本，组装后调用后端 `analyze-chapter`（传入 `previousChapters`、`outlineContext`）
- 配置弹窗保留"模型"与"自定义要求"输入（移入此弹窗，与上下文选择合并，统一一处配置）

### C. 前端：上下文文本组装
- **前置章节文本组装**：将所选章节按章节序号升序拼接，格式：
  ```
  【第1章 章节标题】
  章节正文内容...
  
  【第2章 章节标题】
  章节正文内容...
  ```
  不做截断，保留完整正文（用户自负责任于 token 消耗）
- **大纲文本组装**：将大纲条目拼接为：
  ```
  【第N卷 卷标题】
  摘要...
  剧情节点...
  ```

### D. 前端：上下文长度提示
- 在分析配置弹窗中实时显示当前已选上下文的预估长度：
  - 前置章节多选区下方显示"已选 N 章，约 X 字"
  - 大纲勾选区显示大纲字数（若勾选）
  - 总计行显示"上下文总长度约 X 字（不含当前章节）"
  - 长度仅作提示，不阻止用户提交（不截断、不强制上限）

## Impact
- Affected specs: `ai-analysis-improvements-and-pinning`（AI 分析弹窗的触发流程变化，需先经过上下文配置弹窗）
- Affected code:
  - 后端：
    - `NovelAIService.java`：`analyzeChapter` 签名扩展 + `FALLBACK_ANALYZE` 提示词更新
    - `NovelAIController.java`：`/analyze-chapter` 端点读取新参数
  - 前端：
    - `Editor.tsx`：新增分析配置弹窗状态与组件、`handleAnalyzeChapter` 改造为接收上下文参数、前置章节/大纲数据拉取
    - 可选新建 `AnalysisConfigModal.tsx` 组件（若 Editor.tsx 过长则拆分）

## ADDED Requirements

### Requirement: AI 分析上下文配置
系统 SHALL 在用户触发 AI 章节分析时，提供上下文配置弹窗，允许用户选择是否传入前置章节和/或大纲作为分析上下文。

#### Scenario: 打开分析配置弹窗
- **WHEN** 用户点击"AI 分析"按钮
- **THEN** 弹出分析配置弹窗
- **AND** 弹窗包含：前置章节多选区、大纲勾选框、模型输入、自定义要求输入、"开始分析"按钮

#### Scenario: 选择前置章节
- **WHEN** 用户在前置章节多选区选择若干章节
- **THEN** 所选章节 ID 记录待用
- **AND** 默认不选择任何前置章节（用户主动勾选）

#### Scenario: 大纲上下文
- **WHEN** 当前小说已有大纲
- **THEN** 大纲勾选框默认勾选且可取消
- **WHEN** 当前小说无大纲
- **THEN** 大纲勾选框禁用并显示"该小说暂无大纲"

#### Scenario: 提交分析
- **WHEN** 用户在配置弹窗点击"开始分析"
- **THEN** 关闭配置弹窗，打开 AIAnalysisModal（loading 状态）
- **AND** 根据选择拉取前置章节正文与大纲文本
- **AND** 调用 `/ai/analyze-chapter` 传入 `previousChapters` 与 `outlineContext`

### Requirement: 后端上下文参数处理
系统 SHALL 在 analyze-chapter 端点接收可选的 `previousChapters` 与 `outlineContext` 参数，并注入到 AI 提示词中。

#### Scenario: 传入上下文
- **WHEN** 请求包含 `previousChapters` 和/或 `outlineContext`
- **THEN** 提示词对应占位符被替换为传入内容
- **AND** AI 分析结果基于更完整的上下文

#### Scenario: 不传上下文
- **WHEN** 请求未包含 `previousChapters` 和 `outlineContext`（或为空字符串）
- **THEN** 提示词占位符替换为"无"
- **AND** 分析行为与改造前一致（向后兼容）

## MODIFIED Requirements

### Requirement: AI 章节分析触发流程
原点击"AI 分析"按钮直接调用后端分析，现 SHALL 改为先弹出分析配置弹窗（选择前置章节/大纲/模型/自定义要求），用户确认后再调用后端。"上次分析"入口（查看历史结果）不受影响，仍直接调出历史结果。

### Requirement: analyzeChapter 提示词模板
`FALLBACK_ANALYZE` 模板 SHALL 新增 `{previousChapters}` 与 `{outlineContext}` 占位符，并在说明文字中告知 AI：前置章节用于理解剧情衔接，大纲用于校验走向符合度。占位符为空时替换为"无"，不影响其余部分。
