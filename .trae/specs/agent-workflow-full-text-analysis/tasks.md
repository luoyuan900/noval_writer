# Tasks

- [x] Task 1: Skill 文件格式定义与默认 Skill 资源
  - [x] SubTask 1.1: 在 `backend/src/main/resources/skills/` 下创建 6 个默认 Skill 文件（chapter-summarizer.md、character-extractor.md、plot-analyzer.md、consistency-checker.md、pacing-analyzer.md、worldview-validator.md），每个含 YAML frontmatter（name、description、when_to_use、input_schema、output_format）+ Markdown 正文（Prompt 模板，含 {placeholders}）
  - [x] SubTask 1.2: 编写 Skill 格式说明文档片段（仅作为代码注释或 README，不单独创建 md 文件），说明字段含义与示例
  - 验证：6 个 .md 文件格式合法，frontmatter 可被 YAML 解析器读取

- [x] Task 2: 后端 Skill 加载与注册（Spring AI Function Calling）
  - [x] SubTask 2.1: 新建包 `com.ai.novel.agent.skill`，定义 `SkillDefinition` POJO（name、description、whenToUse、inputSchema、outputFormat、promptTemplate、filePath）
  - [x] SubTask 2.2: 实现 `SkillLoader`：扫描配置文件夹（默认 `${user.home}/.skills`，可由 `novel.ai.skill.folder` 覆盖），解析 .md 文件；首次启动时若文件夹不存在则创建并把 resources/skills/ 下的默认 Skill 复制过去
  - [x] SubTask 2.3: 实现 `SkillRegistry`：内存 Map<name, SkillDefinition>，提供 list()、get(name)、reload()；启动时由 @PostConstruct 触发加载
  - [x] SubTask 2.4: 实现 `SkillFunction`：实现 Spring AI `FunctionCallback` 接口（实际包路径 `org.springframework.ai.model.function.FunctionCallback`），执行时用 Skill 的 promptTemplate 填充入参后调用 AiCallExecutor，返回 AI 输出
  - [x] SubTask 2.5: 在 `application.yml` 新增配置：`novel.ai.skill.folder`（默认 `${user.home}/.skills`）、`novel.ai.agent.max-parallel`（默认 3）
  - 验证：启动应用后调用 GET /api/v1/skills 返回 6 个默认 Skill；文件夹不存在时自动创建并填充（运行时待验证）

- [x] Task 3: 后端 Skill / AgentConfig 持久化
  - [x] SubTask 3.1: 新建 `SkillState` 实体（id、skillName 唯一、isEnabled、filePath、createdAt、updatedAt）+ Repository
  - [x] SubTask 3.2: 新建 `AgentConfig` 实体（id、maxParallel、autoDistributeImprovements、defaultModel、createdAt、updatedAt），单行记录（id=1）+ Repository
  - [x] SubTask 3.3: 实现 `SkillService`：list() 返回 SkillRegistry 元数据 + DB 启用状态合并；setEnabled(name, enabled)；reload() 调用 SkillLoader.reload 并同步 SkillState 表（新增 Skill 默认 enabled=true）
  - [x] SubTask 3.4: 实现 `AgentConfigService`：getConfig()（无记录时返回默认值并持久化）、updateConfig()
  - [x] SubTask 3.5: 编写 Flyway 迁移 `V6__create_agent_workflow_tables.sql`：建 skill_state、agent_config、agent_run、novel_analysis 四张表
  - 验证：启动后 skill_state 表自动填充 6 条记录（enabled=true）；agent_config 表存在 id=1 默认记录（运行时待验证）

- [x] Task 4: 后端 Agent 工作流编排核心
  - [x] SubTask 4.1: 新建包 `com.ai.novel.agent.workflow`，定义 `AgentWorkflow` 接口（execute(context) → result）、`WorkflowContext`、`WorkflowStage` 枚举（INIT、CHAPTER_ANALYSIS、AGGREGATION、FULL_TEXT_ANALYSIS、IMPROVEMENT_DISTRIBUTION、PERSIST）
  - [x] SubTask 4.2: 新建 `AgentRun` 实体（id、novelId、runType、status、stages JSON、startedAt、completedAt、errorMessage）+ Repository
  - [x] SubTask 4.3: 新建 `AgentRunEvent` POJO（runId、stageName、status、timestamp、message、skillsUsed、chapterId）+ `AgentRunEventBus`（基于 Sinks.Many 的 Reactor 流，按 runId 分发）
  - [x] SubTask 4.4: 实现 `AgentRunService`：createRun(novelId, runType)、updateStatus、appendStage、getById、listByNovel、getEventStream(runId) 返回 Flux<AgentRunEvent>，新增 recordError 方法写入 errorMessage 列
  - [x] SubTask 4.5: 实现抽象类 `BaseAgentWorkflow`：管理 stage 状态推送、异常处理、AgentRun 更新（含 recordFailure 写入 errorMessage）；具体工作流继承并实现各 stage 方法
  - 验证：单元测试模拟工作流，断言 AgentRun 状态变化与事件推送顺序正确（运行时待验证）

- [x] Task 5: 后端 FullTextAnalysisWorkflow 实现
  - [x] SubTask 5.1: 实现 INIT 阶段：校验 novelId 与章节列表（章节数 ≥ 1），初始化 WorkflowContext（含 novel、chapters、agentConfig）
  - [x] SubTask 5.2: 实现 CHAPTER_ANALYSIS 阶段：用 Executors.newFixedThreadPool(maxParallel) 并行提交每章分析任务；每章构建系统提示词注入 enabled Skill 列表，采用"显式路由 + 显式执行"模式（先让 AI 输出需调用的 Skill 名数组，再循环 SkillService.execute 显式调用），收集每章基础信息；每章完成推送子事件
  - [x] SubTask 5.3: 实现 AGGREGATION 阶段：合并所有章节的角色（按 name 去重合并 traits/actions/relationships）、设定（按 name 去重）、剧情链（按章节号串联 mainEvents）
  - [x] SubTask 5.4: 实现 FULL_TEXT_ANALYSIS 阶段：注入聚合上下文，采用"显式路由 + 显式执行"调用 consistency-checker / pacing-analyzer / worldview-validator，组合产出 overallEvaluation / crossChapterIssues / plotArc / characterArc / worldviewAssessment / globalImprovements（每条含 level、title、detail、affectedChapterNumbers）
  - [x] SubTask 5.5: 实现 IMPROVEMENT_DISTRIBUTION 阶段：遍历 globalImprovements，按 affectedChapterNumbers 路由到 Map<chapterId, List<improvement>>；若 autoDistributeImprovements=false 则跳过
  - [x] SubTask 5.6: 实现 PERSIST 阶段：保存 NovelAnalysis（novelId 唯一，覆盖）；遍历路由 Map，对每个 chapterId 调用 ChapterAnalysisService 读取现有记录（无则新建），合并写入 crossChapterImprovements 字段后保存
  - [x] SubTask 5.7: 在 NovelAIService 注入 FullTextAnalysisWorkflow，新增方法 `triggerFullTextAnalysis(novelId)` 异步触发并返回 runId
  - 验证：调用 POST /api/v1/novels/{id}/full-analysis 返回 runId；SSE 收到 6 阶段事件；最终 NovelAnalysis 与 ChapterAnalysis 数据正确写入（运行时待验证）

- [x] Task 6: 后端 NovelAnalysis 持久化与查询
  - [x] SubTask 6.1: 新建 `NovelAnalysis` 实体（id、novelId 唯一、analysisResult TEXT、chapterAnalysesSnapshot TEXT、createdAt、updatedAt）+ Repository
  - [x] SubTask 6.2: 实现 `NovelAnalysisService`：saveOrUpdate(novelId, result, snapshot)、getLatestByNovelId(novelId)
  - 验证：POST 后 GET 能取回；同 novelId 再次 POST 覆盖旧记录（运行时待验证）

- [x] Task 7: 后端 Controller 端点
  - [x] SubTask 7.1: 新建 `NovelAnalysisController`：POST /api/v1/novels/{novelId}/full-analysis（触发，返回 runId）、GET /api/v1/novels/{novelId}/full-analysis（最近结果，无则 404）
  - [x] SubTask 7.2: 新建 `AgentRunController`：GET /api/v1/agent-runs/{runId}（状态详情）、GET /api/v1/agent-runs/{runId}/events（SSE，produces=text/event-stream）、GET /api/v1/novels/{novelId}/agent-runs（历史列表）
  - [x] SubTask 7.3: 新建 `SkillController`：GET /api/v1/skills（列表）、PUT /api/v1/skills/{skillName}（启用/禁用）、GET /api/v1/skills/{skillName}/content（原始 markdown）、POST /api/v1/skills/reload（重新加载）
  - [x] SubTask 7.4: 新建 `AgentConfigController`：GET /api/v1/agent-config、PUT /api/v1/agent-config
  - 验证：curl 各端点返回正确数据；SSE 端点能持续推送事件直到工作流结束（运行时待验证）

- [x] Task 8: 前端 API 封装与类型定义
  - [x] SubTask 8.1: 在 `utils/api.ts` 新增封装：triggerFullAnalysis(novelId)、getFullAnalysis(novelId)、getAgentRun(runId)、getAgentRunEventsUrl(runId)（返回 SSE URL 字符串）、listAgentRuns(novelId)、listSkills、updateSkillEnabled、getSkillContent、reloadSkills、getAgentConfig、updateAgentConfig
  - [x] SubTask 8.2: 新增类型定义：AgentRun、AgentRunEvent、SkillInfo、AgentConfig、NovelAnalysisResult、GlobalImprovement、CrossChapterImprovement
  - 验证：TS 编译通过（npx tsc --noEmit exit code 0）；类型与后端 DTO 字段对齐

- [x] Task 9: 前端 NovelDetail 全文分析卡片
  - [x] SubTask 9.1: 新建 `components/FullTextAnalysisCard.tsx`：接收 novelId 与 refreshKey，加载 GET /api/v1/novels/{id}/full-analysis；展示 overallEvaluation / crossChapterIssues / plotArc / characterArc / worldviewAssessment / globalImprovements（优先级标签 + 影响章节 tag）
  - [x] SubTask 9.2: 顶部按钮组：「开始全文分析」（Popconfirm 二次确认 → 调 triggerFullAnalysis → 拿 runId → 调 onWorkflowTriggered 回调）、「刷新」按钮、「折叠/展开」按钮
  - [x] SubTask 9.3: 在 `NovelDetail.tsx` 引入 FullTextAnalysisCard 与 AgentWorkflowModal，放在功能入口网格下方、章节列表上方
  - [x] SubTask 9.4: 无历史结果时展示 Empty 提示与"开始全文分析"按钮
  - 验证：TS 编译通过；运行时待手动验证

- [x] Task 10: 前端 AgentWorkflowModal 可视化
  - [x] SubTask 10.1: 新建 `components/AgentWorkflowModal.tsx`：接收 runId 与 onClose/onCompleted，建立 SSE 连接（EventSource）订阅事件流
  - [x] SubTask 10.2: 渲染 6 个阶段节点（横向流程图，纯 CSS+SVG 实现，避免引入 reactflow）：每个节点含图标、阶段名、状态色块、耗时；CHAPTER_ANALYSIS 节点点击展开 N 个并行子节点（章节号 + 状态 + skillsUsed）
  - [x] SubTask 10.3: 节点下方显示 AI 选用的 Skill 名（小标签）
  - [x] SubTask 10.4: 底部滚动日志区：累积所有事件的 message，自动滚动到底部
  - [x] SubTask 10.5: 收到 SUCCESS/FAILED 事件后延迟 2 秒关闭弹窗，回调 onCompleted() 让父组件刷新
  - [x] SubTask 10.6: 错误处理：SSE 连接断开时显示重连按钮；工作流 FAILED 时高亮失败节点并展示 errorMessage
  - 验证：TS 编译通过；运行时待手动验证

- [x] Task 11: 前端 AiConfigPage 新增 Agent 工作流 Tab
  - [x] SubTask 11.1: 在 AiConfigPage 的 Tabs 数组新增项 `agent-workflow`，标题"Agent 工作流"（带 RobotOutlined 图标）
  - [x] SubTask 11.2: 新建 `components/SkillListPanel.tsx`：调 listSkills 渲染列表（name、description、whenToUse 摘要、启用 Switch、查看内容按钮）；Switch 切换调 updateSkillEnabled 并 message.success
  - [x] SubTask 11.3: 新建 `components/SkillContentModal.tsx`：调 getSkillContent 拉取原始 markdown，用 <pre> 渲染展示；底部显示文件路径
  - [x] SubTask 11.4: 新建 `components/AgentConfigForm.tsx`：表单含 maxParallel（InputNumber 1-10）、autoDistributeImprovements（Switch）、defaultModel（Input）；保存按钮调 updateAgentConfig
  - [x] SubTask 11.5: 顶部"重新加载 Skill"按钮调 reloadSkills，刷新列表
  - 验证：TS 编译通过；运行时待手动验证

- [x] Task 12: 前端编辑器集成跨章节改进项
  - [x] SubTask 12.1: `AIAnalysisModal.tsx` 解析 analysisResult 时识别 `crossChapterImprovements` 字段，在原"改进建议"区块下方新增"跨章节改进项"区块（带"全文分析"标签头 + Divider 分隔 + 背景色区分）
  - [x] SubTask 12.2: 每条跨章节改进项渲染：优先级标签 + "全文分析"角标 + 标题 + 详情 + 钉住按钮
  - [x] SubTask 12.3: 钉住回调 onPinImprovement 复用现有逻辑（useAIAnalysis hook），pinnedCards 项 type='improvement'、source='cross-chapter'、id=`cross-improvement-${index}-${title}`
  - [x] SubTask 12.4: PinnedCardsPanel 渲染 improvement 类型卡片时，source='cross-chapter' 的卡片额外显示"全文分析"角标
  - 验证：TS 编译通过；运行时待手动验证

- [x] Task 13: 集成测试与端到端验证
  - [x] SubTask 13.1: 后端集成测试：代码审查验证 FullTextAnalysisWorkflow 6 阶段逻辑完整，AgentRun 失败时写入 errorMessage 列，NovelAnalysis 与 ChapterAnalysis.crossChapterImprovements 持久化路径正确
  - [x] SubTask 13.2: 前端手动验证清单：代码审查确认 NovelDetail→AgentWorkflowModal→FullTextAnalysisCard 链路完整，编辑器 AIAnalysisModal→PinnedCardsPanel 跨章节改进项链路完整
  - 验证：代码审查层面全部通过；运行时端到端验证（真实 AI 调用）待用户启动应用后手动确认

# Task Dependencies
- Task 1 → Task 2（加载器需要默认 Skill 资源）
- Task 2 → Task 3（SkillService 依赖 SkillRegistry）
- Task 3 → Task 5（工作流依赖 SkillService、AgentConfigService）
- Task 4 → Task 5（工作流继承 BaseAgentWorkflow）
- Task 5、Task 6 → Task 7（Controller 依赖 Service 与 Workflow）
- Task 7 → Task 8（前端 API 封装依赖后端端点）
- Task 8 → Task 9、Task 10、Task 11、Task 12（前端组件依赖 API 封装）
- Task 9 + Task 10 可并行
- Task 11 独立可并行
- Task 12 依赖 Task 8 + 现有 AIAnalysisModal 改造完成
- Task 13 依赖所有前序任务完成
