# 多 Agent 全文分析与 Skill 工作流 Spec

## Why
当前章节级 AI 分析只能逐章手动触发，缺少对整部作品的"全局视角"——跨章节的人设一致性、伏笔回收、节奏把控、世界观冲突等问题无法被发现。同时现有 AI 调用是单次 Prompt 模式，无法让 AI 自主选择工具（Skill）完成复杂多步任务。需要引入：
1. 一次性全文分析：并行分析所有章节获取基础信息，再汇总做全文分析，并将发现的章节级改进项自动回填到对应章节的"上次分析"中
2. 基于 Spring AI 的 Skill 工作流：Skill 从指定文件夹加载，AI 自主选择使用哪个 Skill（业界成熟的 tool-use 模式）
3. UI 可视化：展示 Agent 工作流执行过程，并提供可视化配置入口

## What Changes

### A. Skill 系统接入 Spring AI（Function Calling）
- 新增 Skill 文件格式：Markdown + YAML frontmatter（含 `name`、`description`、`when_to_use`、`input_schema`、`output_format`），正文为 Prompt 模板
- 新增 Skill 加载器：启动时扫描 `${user.home}/.skills`（可在 `application.yml` 配置覆盖），解析所有 `.md` 文件
- 新增 SkillRegistry：内存维护已加载的 Skill 元数据；DB 表 `skill_state` 维护 enable/disable 状态
- 每个 Skill 注册为 Spring AI 的 `FunctionCallback`（工具回调），实际执行时用 Skill 的 prompt 模板调用 ChatClient
- Agent 系统提示词中注入"可用 Skill 列表"（name + description + when_to_use），由 AI 通过 function calling 自主选择调用
- 默认随项目附带 6 个示例 Skill（复制到用户目录作为模板）：`chapter-summarizer`、`character-extractor`、`plot-analyzer`、`consistency-checker`、`pacing-analyzer`、`worldview-validator`

### B. Agent 工作流编排（状态机 + 异步执行）
- 新增 `AgentWorkflow` 接口与 `AgentRun` 实体：跟踪每次工作流执行（status: PENDING/RUNNING/SUCCESS/FAILED，stages JSON，errorMessage）
- 新增 `AgentRunEvent` SSE 推送：每个阶段开始/完成/失败时推送事件，前端实时可见
- 新增 `FullTextAnalysisWorkflow` 实现，6 个阶段：
  1. **INIT**：校验小说与章节列表，初始化 AgentRun
  2. **CHAPTER_ANALYSIS**（并行）：对每个章节并行调用 AI，使用 chapter-summarizer / character-extractor / plot-analyzer 等 Skill 提取基础信息（受 `maxParallel` 限制，默认 3）
  3. **AGGREGATION**：合并所有章节的基础信息（角色去重、设定合并、剧情链）
  4. **FULL_TEXT_ANALYSIS**：将汇总上下文发给 AI，使用 consistency-checker / pacing-analyzer / worldview-validator 等 Skill 输出全文评价、全局改进项
  5. **IMPROVEMENT_DISTRIBUTION**：将全文改进项按"影响章节"路由到对应章节
  6. **PERSIST**：保存 NovelAnalysis，并把跨章节改进项追加到对应章节的 ChapterAnalysis.improvements
- 新增 `AgentConfig`：可配置 maxParallel、是否自动分发改进项、默认 model 覆盖、启用的 Skill 列表

### C. 全文分析数据持久化
- 新增 `NovelAnalysis` 实体：novelId 唯一，analysisResult JSON（含 overallEvaluation / crossChapterIssues / plotArc / characterArc / worldviewAssessment / globalImprovements / affectedChapters），createdAt/updatedAt
- 新增 `AgentRun` 实体：novelId, runType, status, stages（JSON）, startedAt, completedAt, errorMessage
- 新增 `SkillState` 实体：skillName 唯一, isEnabled, filePath
- 新增 `AgentConfig` 实体：单行配置（maxParallel, autoDistributeImprovements, defaultModel, enabledSkills）
- Flyway 迁移脚本 V6：建上述 4 张表

### D. 全文分析结果在作品详情展示
- NovelDetail 页面新增"全文分析"卡片区域：
  - 顶部：触发按钮"开始全文分析" + "查看上次全文分析"
  - 结果展示：总体评价 / 跨章节问题 / 剧情弧线 / 角色弧线 / 世界观评估 / 全局改进项列表（优先级标签 + 影响章节 tag）
- 触发后弹出"Agent 工作流可视化"弹窗，实时展示进度

### E. Agent 工作流可视化（前端）
- 新增 `AgentWorkflowModal`：触发全文分析时弹出
- 阶段流可视化：6 个阶段节点串联，CHAPTER_ANALYSIS 节点展开为 N 个并行子节点
- 每个节点显示：状态（pending/running/success/failed）、耗时、AI 选用的 Skill 名（带图标）
- 底部：实时日志流（来自 SSE）
- 完成后自动关闭弹窗并刷新 NovelDetail 的全文分析卡片

### F. Agent 配置可视化（前端）
- AiConfigPage 新增 Tab："Agent 工作流"
- Skill 列表：每项显示 name、description、when_to_use、启用开关、"查看内容"按钮（预览 markdown）
- 工作流参数：maxParallel（1-10）、autoDistributeImprovements（开关）、defaultModel（输入或下拉）
- "重新加载 Skill"按钮：调用后端重新扫描文件夹
- "测试 Skill"按钮：选中一个 Skill，输入测试参数，调用后端 dry-run 端点验证

### G. 编辑器集成：跨章节改进项自动回填
- 章节的 ChapterAnalysis.analysisResult JSON 新增可选字段 `crossChapterImprovements`：来自全文分析的全局改进项（已按章节路由）
- Editor.tsx 的"查看上次分析"功能：解析结果时同时展示原章节改进项 + 跨章节改进项（后者带特殊标签"全文分析"）
- 跨章节改进项也可钉住到 PinnedCardsPanel（复用现有钉住机制，type='improvement' + source='cross-chapter'）

## Impact
- Affected specs:
  - `ai-analysis-improvements-and-pinning`：ChapterAnalysis JSON 结构扩展 `crossChapterImprovements` 字段（向后兼容）
  - `ai-config-and-prompt-management`：AiConfigPage 新增 Tab，复用 Tab 容器
  - `ai-analysis-with-context`：章节分析上下文注入机制复用
- Affected code:
  - 后端：
    - 新增包 `com.ai.novel.agent`：`workflow/`（AgentWorkflow 接口、FullTextAnalysisWorkflow）、`skill/`（SkillLoader、SkillRegistry、SkillFunction）、`event/`（AgentRunEvent、SSE 推送）
    - `NovelAIService.java`：保留现有章节级分析逻辑，全文分析委托给 FullTextAnalysisWorkflow
    - 新增 Controller：`AgentRunController`、`SkillController`、`NovelAnalysisController`
    - 新增 Entity：`NovelAnalysis`、`AgentRun`、`SkillState`、`AgentConfig`
    - 新增 Service：`NovelAnalysisService`、`AgentRunService`、`SkillService`、`AgentConfigService`
    - 新增 Flyway 脚本：`V6__create_agent_workflow_tables.sql`
    - `application.yml`：新增 `novel.ai.skill.folder`、`novel.ai.agent.max-parallel` 等配置项
  - 前端：
    - `NovelDetail.tsx`：新增"全文分析"卡片区域 + 触发按钮
    - 新增 `AgentWorkflowModal.tsx`：工作流可视化弹窗（SSE 实时更新）
    - 新增 `FullTextAnalysisCard.tsx`：全文分析结果展示组件
    - `AiConfigPage.tsx`：新增 "Agent 工作流" Tab，含 Skill 管理与配置
    - 新增 `SkillListPanel.tsx`、`SkillContentModal.tsx`、`AgentConfigForm.tsx`
    - `Editor.tsx`：handleViewLastAnalysis 解析 crossChapterImprovements 字段，AIAnalysisModal 渲染跨章节改进区块
    - `AIAnalysisModal.tsx`：新增"跨章节改进项"区块，复用钉住机制
    - `utils/api.ts`：新增 agentRun / skill / novelAnalysis 相关 API 封装
    - `package.json`：可能需引入 `reactflow` 或类似库做工作流图（亦可纯 CSS/SVG 简化实现）

## ADDED Requirements

### Requirement: Skill 系统（Spring AI Function Calling）
系统 SHALL 从指定文件夹（默认 `${user.home}/.skills`）加载 Markdown 格式的 Skill 定义文件，将每个 Skill 注册为 Spring AI 的 FunctionCallback，使 AI 在执行 Agent 任务时能通过 function calling 自主选择并调用 Skill。

#### Scenario: Skill 文件加载
- **WHEN** 应用启动或用户点击"重新加载 Skill"
- **THEN** 系统扫描配置的 Skill 文件夹
- **AND** 解析所有 `.md` 文件（YAML frontmatter + 正文）
- **AND** 校验必填字段：name、description、when_to_use
- **AND** 将 Skill 元数据存入 SkillRegistry，并同步到 `skill_state` 表（首次加载默认 enabled=true）
- **AND** 若文件格式错误，记录警告日志但跳过该文件，不阻塞其他 Skill 加载

#### Scenario: AI 自主选择 Skill
- **WHEN** Agent 执行阶段任务时
- **THEN** 系统将所有 enabled 的 Skill 列表（name + description + when_to_use）注入系统提示词
- **AND** 注册对应 FunctionCallback 到 ChatClient
- **AND** AI 通过 function calling 选择 0 个或多个 Skill 调用
- **AND** 每个 Skill 调用使用其 prompt 模板执行，返回结构化结果给 Agent

#### Scenario: Skill 启用/禁用
- **WHEN** 用户在 Agent 配置页切换 Skill 的启用状态
- **THEN** 系统更新 `skill_state` 表
- **AND** 下次 Agent 执行时仅注入 enabled 的 Skill
- **AND** 禁用的 Skill 对应 FunctionCallback 不注册

### Requirement: Agent 工作流编排
系统 SHALL 提供 AgentWorkflow 抽象，支持多阶段异步执行，每阶段产出可观测事件（SSE 推送），整个工作流状态持久化到 `agent_run` 表。

#### Scenario: 工作流触发
- **WHEN** 用户调用 `POST /api/v1/novels/{novelId}/full-analysis`
- **THEN** 系统创建 AgentRun 记录（status=PENDING）
- **AND** 异步启动 FullTextAnalysisWorkflow
- **AND** 立即返回 runId 给调用方

#### Scenario: 阶段事件推送
- **WHEN** 工作流任一阶段状态变化（开始/成功/失败）
- **THEN** 系统通过 SSE 端点 `GET /api/v1/agent-runs/{runId}/events` 推送事件
- **AND** 事件包含：stageName、status、timestamp、可选 message、可选 skillsUsed（AI 选用的 Skill 名数组）、可选 chapterId（章节并行任务）
- **AND** AgentRun.stages JSON 字段同步更新

#### Scenario: 工作流失败处理
- **WHEN** 任一阶段抛出异常
- **THEN** AgentRun.status 置为 FAILED，errorMessage 记录原因
- **AND** 推送 FAILED 事件
- **AND** 已完成的阶段结果保留在 stages JSON 中便于排查
- **AND** 不写入 NovelAnalysis（避免覆盖已有有效结果）

### Requirement: 全文分析工作流
系统 SHALL 实现 FullTextAnalysisWorkflow，按 INIT → CHAPTER_ANALYSIS（并行）→ AGGREGATION → FULL_TEXT_ANALYSIS → IMPROVEMENT_DISTRIBUTION → PERSIST 顺序执行，产出全文分析结果并自动回填跨章节改进项到对应章节。

#### Scenario: 章节并行分析
- **WHEN** 进入 CHAPTER_ANALYSIS 阶段
- **THEN** 系统获取小说全部章节
- **AND** 按 maxParallel（默认 3）并发执行每章分析
- **AND** 每章分析由 AI 自主选择 Skill（如 chapter-summarizer、character-extractor、plot-analyzer）
- **AND** 每章分析完成时推送子事件（含 chapterId）
- **AND** 所有章节完成后进入 AGGREGATION 阶段

#### Scenario: 全文分析与改进项产出
- **WHEN** 进入 FULL_TEXT_ANALYSIS 阶段
- **THEN** 系统将聚合后的上下文（角色合集、设定合集、剧情链）注入提示词
- **AND** AI 使用 consistency-checker / pacing-analyzer / worldview-validator 等 Skill
- **AND** 输出含：overallEvaluation、crossChapterIssues、plotArc、characterArc、worldviewAssessment、globalImprovements
- **AND** 每条 globalImprovement 含 level、title、detail、affectedChapterNumbers（影响的章节号数组）

#### Scenario: 改进项自动回填章节
- **WHEN** 进入 IMPROVEMENT_DISTRIBUTION 阶段且 AgentConfig.autoDistributeImprovements=true
- **THEN** 系统遍历 globalImprovements
- **AND** 按 affectedChapterNumbers 路由到对应章节
- **AND** 进入 PERSIST 阶段时，把路由后的改进项写入对应章节的 ChapterAnalysis.analysisResult.crossChapterImprovements 字段
- **AND** 若章节尚无 ChapterAnalysis 记录，则创建新记录（仅含 crossChapterImprovements，其他字段为空）
- **AND** 若 autoDistributeImprovements=false，跳过此写入但仍保存 NovelAnalysis

#### Scenario: 全文分析结果持久化
- **WHEN** 进入 PERSIST 阶段
- **THEN** 系统将完整分析结果保存到 `novel_analysis` 表（novelId 唯一，覆盖旧记录）
- **AND** AgentRun.status 置为 SUCCESS，completedAt 记录
- **AND** 推送 SUCCESS 事件

### Requirement: 全文分析结果查询
系统 SHALL 提供查询指定小说最近一次全文分析结果的端点。

#### Scenario: 查询最近全文分析
- **WHEN** 用户调用 `GET /api/v1/novels/{novelId}/full-analysis`
- **THEN** 返回 `novel_analysis` 表中该 novelId 的最近一条记录
- **AND** 若无记录返回 404

#### Scenario: 查询工作流执行历史
- **WHEN** 用户调用 `GET /api/v1/novels/{novelId}/agent-runs`
- **THEN** 返回该小说最近 N（默认 20）条 AgentRun 记录
- **AND** 按开始时间倒序

### Requirement: Agent 工作流可视化（前端）
前端 SHALL 提供工作流可视化弹窗，触发全文分析时弹出，实时展示各阶段状态、AI 选用的 Skill、并行章节分析进度。

#### Scenario: 工作流弹窗展示
- **WHEN** 用户点击"开始全文分析"并确认
- **THEN** 弹出 AgentWorkflowModal
- **AND** 通过 SSE 连接 `GET /api/v1/agent-runs/{runId}/events`
- **AND** 渲染 6 个阶段节点（CHAPTER_ANALYSIS 节点可展开显示 N 个并行子节点）
- **AND** 每个节点状态实时更新（pending 灰 / running 蓝带 spin / success 绿 / failed 红）
- **AND** 节点下方显示 AI 选用的 Skill 名（带图标）
- **AND** 底部滚动日志区展示事件 message

#### Scenario: 工作流完成自动关闭
- **WHEN** 收到 SUCCESS 或 FAILED 事件
- **THEN** 弹窗显示"完成"或"失败"状态 2 秒
- **AND** 自动关闭弹窗
- **AND** 触发 NovelDetail 刷新全文分析卡片

### Requirement: Agent 配置可视化（前端）
前端 SHALL 在 AiConfigPage 提供"Agent 工作流" Tab，展示 Skill 列表、支持启用/禁用、查看 Skill 内容、配置工作流参数。

#### Scenario: Skill 列表展示
- **WHEN** 用户进入 Agent 工作流 Tab
- **THEN** 调用 `GET /api/v1/skills` 获取 Skill 列表
- **AND** 每项展示：name、description、when_to_use 摘要、启用状态 Switch、查看内容按钮
- **AND** 切换 Switch 调用 `PUT /api/v1/skills/{skillName}` 更新启用状态

#### Scenario: Skill 内容预览
- **WHEN** 用户点击"查看内容"
- **THEN** 弹出 Modal 展示 Skill 的原始 Markdown 内容
- **AND** 提供"在文件管理器中打开"提示（显示文件路径，因浏览器限制不直接打开）

#### Scenario: 工作流参数配置
- **WHEN** 用户修改 maxParallel / autoDistributeImprovements / defaultModel
- **THEN** 点击保存调用 `PUT /api/v1/agent-config`
- **AND** 保存成功后立即生效（下次工作流执行使用新配置）

#### Scenario: 重新加载 Skill
- **WHEN** 用户在 Skill 文件夹新增/修改 .md 文件后点击"重新加载"
- **THEN** 调用 `POST /api/v1/skills/reload`
- **AND** 后端重新扫描文件夹，更新 SkillRegistry
- **AND** 列表刷新展示最新 Skill

### Requirement: 编辑器集成跨章节改进项
前端 SHALL 在章节"查看上次分析"中展示来自全文分析的跨章节改进项，支持钉住到编辑器右侧。

#### Scenario: 跨章节改进项展示
- **WHEN** 用户点击"上次分析"
- **THEN** 解析 ChapterAnalysis.analysisResult
- **AND** 若含 `crossChapterImprovements` 字段，在 AIAnalysisModal 中新增"跨章节改进项"区块
- **AND** 每条带"全文分析"标签 + 优先级标签 + 标题 + 详情
- **AND** 与原章节改进项区块视觉区分（不同背景色或分隔线）

#### Scenario: 跨章节改进项钉住
- **WHEN** 用户点击跨章节改进项的钉住按钮
- **THEN** 卡片加入 pinnedCards，type='improvement'，source='cross-chapter'
- **AND** 钉住卡片显示"全文分析"角标，区分于章节级改进项

## MODIFIED Requirements

### Requirement: AiConfigPage Tab 结构
原 AiConfigPage 含 AI 配置、模型管理、Prompt 模板、诊断等 Tab，现 SHALL 新增"Agent 工作流" Tab，作为 Skill 管理与工作流参数配置的统一入口。

### Requirement: ChapterAnalysis.analysisResult JSON 结构
原 JSON 含 chapterSummary / characters / settings / outline / improvements，现 SHALL 新增可选字段 `crossChapterImprovements`：来自全文分析的全局改进项数组，每项含 level / title / detail / source。前端解析时若该字段缺失则不渲染对应区块（向后兼容）。

## REMOVED Requirements
（无移除项）
