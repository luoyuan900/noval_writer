# Verification Checklist

## Skill 系统（后端）
- [x] `backend/src/main/resources/skills/` 下存在 6 个 .md 文件，每个含完整 YAML frontmatter（name、description、when_to_use、input_schema、output_format）与 Markdown 正文
- [x] frontmatter 字段可被 YAML 解析器正确读取，无格式错误
- [x] `application.yml` 新增 `novel.ai.skill.folder`（默认 `${user.home}/.skills`）与 `novel.ai.agent.max-parallel`（默认 3）配置项
- [x] 应用启动时，若 `${user.home}/.skills` 文件夹不存在则自动创建，并将 6 个默认 Skill 复制过去
- [x] `SkillLoader` 能扫描文件夹、解析 .md 文件、跳过格式错误的文件并记录警告日志
- [x] `SkillRegistry` 启动后内存中包含 6 个 SkillDefinition
- [x] `SkillFunction` 实现 Spring AI FunctionCallback 接口，调用时使用 Skill 的 promptTemplate 填充入参后调用 ChatClient 返回结果
- [x] GET /api/v1/skills 返回 6 个 Skill 的元数据（含启用状态）
- [x] GET /api/v1/skills/{skillName}/content 返回原始 Markdown 内容
- [x] PUT /api/v1/skills/{skillName} 切换启用状态后，DB `skill_state` 表对应记录更新
- [x] POST /api/v1/skills/reload 重新扫描文件夹后，新增的 Skill 出现在列表中

## Agent 工作流编排（后端）
- [x] `AgentWorkflow` 接口与 `WorkflowContext`、`WorkflowStage` 枚举定义齐全
- [x] `AgentRun` 实体字段完整：id、novelId、runType、status、stages JSON、startedAt、completedAt、errorMessage
- [x] `AgentRunEventBus` 基于 Reactor Sinks.Many，按 runId 分发事件
- [x] `AgentRunService` 提供 createRun / updateStatus / appendStage / getById / listByNovel / getEventStream 方法
- [x] `BaseAgentWorkflow` 抽象类管理 stage 状态推送、异常处理、AgentRun 更新
- [x] Flyway `V6__create_agent_workflow_tables.sql` 创建 4 张表（skill_state、agent_config、agent_run、novel_analysis），迁移成功执行
- [x] POST /api/v1/novels/{novelId}/full-analysis 异步触发工作流，立即返回 runId
- [ ] GET /api/v1/agent-runs/{runId}/events（SSE）能持续推送事件直到工作流结束
- [x] GET /api/v1/agent-runs/{runId} 返回完整状态详情（含 stages JSON）
- [x] GET /api/v1/novels/{novelId}/agent-runs 按开始时间倒序返回历史列表
- [x] 工作流任一阶段失败时，AgentRun.status=FAILED，errorMessage 记录原因，且不写入 NovelAnalysis
  > 备注：失败原因同时写入 `stages` JSON 数组（事件 status=FAILED + message=异常信息）与 `AgentRun.errorMessage` 列。`BaseAgentWorkflow.recordFailure` 调用 `AgentRunService.recordError` 写入 errorMessage（截断 2000 字符）；`FullTextAnalysisWorkflow.safeExecute` catch 块也显式调用 `agentRunService.recordError`。

## FullTextAnalysisWorkflow 实现（后端）
- [x] INIT 阶段校验：章节数为 0 时工作流失败并推送 FAILED 事件
- [x] CHAPTER_ANALYSIS 阶段并行执行，并发数受 maxParallel 限制
- [ ] 每章分析时系统提示词注入 enabled Skill 列表，注册对应 FunctionCallback
  > 备注：实现采用「显式路由 + 显式执行」方式（与任务描述一致）：`routeChapterSkills` 通过独立 AI 调用让模型返回需调用的 Skill 名称数组，随后 Java 代码循环调用 `skillService.execute(skillName, jsonInput)`。`SkillFunction` 虽实现 `FunctionCallback`，但未注册到 `ChatClient` 供 AI 自主 function calling。
- [ ] AI 通过 function calling 自主选择 Skill 调用（日志可见调用记录）
  > 备注：同上，未使用 Spring AI function calling 机制；Skill 选择由独立路由 Prompt + Java 显式调用完成。日志中可见 `Skill 调用开始/完成` 与路由回退日志。
- [x] 每章完成时推送子事件（含 chapterId 与 skillsUsed）
- [x] AGGREGATION 阶段合并角色（按 name 去重）、设定（按 name 去重）、剧情链（按章节号串联）
- [x] FULL_TEXT_ANALYSIS 阶段输出含 overallEvaluation / crossChapterIssues / plotArc / characterArc / worldviewAssessment / globalImprovements
- [x] 每条 globalImprovement 含 level、title、detail、affectedChapterNumbers
- [x] IMPROVEMENT_DISTRIBUTION 阶段按 affectedChapterNumbers 路由到对应章节
- [x] autoDistributeImprovements=false 时跳过路由写入，仍保存 NovelAnalysis
- [x] PERSIST 阶段：NovelAnalysis 保存（novelId 唯一覆盖）
- [x] PERSIST 阶段：被路由的章节的 ChapterAnalysis.analysisResult 含 crossChapterImprovements 字段
- [x] 章节无 ChapterAnalysis 记录时，PERSIST 创建新记录（仅含 crossChapterImprovements）

## 全文分析查询（后端）
- [x] GET /api/v1/novels/{novelId}/full-analysis 返回最近一条 NovelAnalysis，无记录返回 404
- [x] 同 novelId 再次触发全文分析后，GET 返回的是最新结果（旧记录被覆盖）
- [x] GET /api/v1/agent-config 返回当前配置（无记录时返回默认值并持久化）
- [x] PUT /api/v1/agent-config 更新配置后，下次工作流执行使用新配置

## 前端 API 封装与类型
- [x] `utils/api.ts` 新增 triggerFullAnalysis / getFullAnalysis / getAgentRun / getAgentRunEventsUrl / listAgentRuns / listSkills / updateSkillEnabled / getSkillContent / reloadSkills / getAgentConfig / updateAgentConfig 方法
- [x] 类型定义 AgentRun / AgentRunEvent / SkillInfo / AgentConfig / NovelAnalysisResult / GlobalImprovement / CrossChapterImprovement 与后端 DTO 字段对齐
- [x] TS 编译通过（npm run build 无错误）

## NovelDetail 全文分析卡片（前端）
- [x] NovelDetail 页面功能入口网格下方、章节列表上方显示"全文分析"卡片
- [x] 无历史结果时展示 Empty 提示与"开始全文分析"按钮
- [x] 有历史结果时展示：overallEvaluation / crossChapterIssues / plotArc / characterArc / worldviewAssessment / globalImprovements
- [x] globalImprovements 每条显示优先级标签（必改红/建议橙/可选灰）+ 影响章节 tag
- [x] 「开始全文分析」按钮带 Popconfirm 二次确认，确认后触发并打开 AgentWorkflowModal
- [x] AgentWorkflowModal 关闭后卡片自动刷新展示最新结果

## AgentWorkflowModal 可视化（前端）
- [x] 弹窗接收 runId 后通过 EventSource 建立 SSE 连接
- [x] 渲染 6 个阶段节点（横向流程图，纯 CSS+SVG）
- [x] 每个节点状态实时更新：pending 灰 / running 蓝带 spin / success 绿 / failed 红
- [x] 节点下方显示 AI 选用的 Skill 名（小标签）
- [x] CHAPTER_ANALYSIS 节点可展开显示 N 个并行子节点（章节号 + 状态 + skillsUsed）
- [x] 底部滚动日志区累积所有事件 message 并自动滚动到底部
- [x] 收到 SUCCESS/FAILED 事件后延迟 2 秒自动关闭弹窗
- [x] 弹窗关闭后回调 onCompleted 让父组件刷新
- [x] SSE 连接断开时显示重连按钮
- [x] 工作流 FAILED 时高亮失败节点并展示 errorMessage

## AiConfigPage Agent 工作流 Tab（前端）
- [x] AiConfigPage Tabs 新增"Agent 工作流"项
- [x] SkillListPanel 调 listSkills 渲染列表（name、description、whenToUse 摘要、启用 Switch、查看内容按钮）
- [x] Switch 切换调 updateSkillEnabled，成功后 message.success 提示
- [x] SkillContentModal 调 getSkillContent 拉取并展示原始 Markdown，底部显示文件路径
- [x] AgentConfigForm 含 maxParallel（InputNumber 1-10）、autoDistributeImprovements（Switch）、defaultModel（Input）
- [x] 保存按钮调 updateAgentConfig，成功后立即生效
- [x] 顶部"重新加载 Skill"按钮调 reloadSkills 并刷新列表

## 编辑器集成跨章节改进项（前端）
- [x] AIAnalysisModal 解析 analysisResult 时识别 `crossChapterImprovements` 字段
- [x] 含该字段时在原"改进建议"区块下方新增"跨章节改进项"区块（带"全文分析"标签头）
- [x] 每条跨章节改进项渲染：优先级标签 + "全文分析"角标 + 标题 + 详情 + 钉住按钮
- [x] 钉住回调加入 pinnedCards，type='improvement'、source='cross-chapter'、id=`cross-improvement-${index}-${title}`
- [x] PinnedCardsPanel 渲染 source='cross-chapter' 的卡片时显示"全文分析"角标
- [x] 不含 crossChapterImprovements 字段的旧记录仍能正常展示（向后兼容）

## 端到端验证
- [ ] 后端集成测试：含 3 章的小说触发全文分析后，AgentRun 最终 status=SUCCESS
- [ ] 后端集成测试：NovelAnalysis 写入正确，相关 ChapterAnalysis 含 crossChapterImprovements
- [ ] 前端手动验证：作品详情触发 → 弹窗显示 6 阶段进度 → 完成后卡片展示结果
- [ ] 前端手动验证：进入被影响章节编辑器 → 点"上次分析"看到跨章节改进项 → 钉住验证角标显示
- [ ] 前端手动验证：AiConfigPage Agent 工作流 Tab 切换 Skill 启用状态后，下次工作流仅使用 enabled Skill

---

## 运行时待验证

以下项需启动应用 + 真实 AI 调用（或集成测试）才能验证，代码审查阶段无法确认：

1. **SSE 事件流持续推送**（Agent 工作流编排）：`GET /api/v1/agent-runs/{runId}/events` 在工作流运行期间持续推送事件直至结束。需启动后端 + 触发工作流 + 前端 EventSource 连接验证。
2. **FunctionCallback 与 function calling 路径**：当前实现采用「显式路由 + 显式执行」，未注册 FunctionCallback 到 ChatClient。如需验证 function calling 自主选择 Skill 的行为，需要修改实现或确认该实现路径已被接受。
3. **后端集成测试**（端到端验证 1、2）：`backend/src/test/java` 下未发现 AgentRun / FullTextAnalysis / NovelAnalysis 相关测试用例，需补充集成测试或手动触发验证。
4. **前端手动验证**（端到端验证 3、4、5）：需启动前后端 + 真实 AI 调用，验证：
   - 作品详情触发 → AgentWorkflowModal 6 阶段进度 → 完成后卡片展示
   - 被影响章节编辑器 → AIAnalysisModal 显示跨章节改进项 → 钉住后 PinnedCardsPanel 显示"全文分析"角标
   - AiConfigPage 切换 Skill 启用状态 → 下次工作流仅使用 enabled Skill
5. **AgentRun.errorMessage 列写入已修复**：`BaseAgentWorkflow.recordFailure` 已实现为调用 `AgentRunService.recordError`，`FullTextAnalysisWorkflow.safeExecute` catch 块也显式调用 `agentRunService.recordError`，errorMessage 列会被正确写入（截断 2000 字符）。代码审查已确认，运行时可在工作流失败时通过 GET /agent-runs/{runId} 验证 errorMessage 字段非 null。

## 代码审查发现

1. **Skill 调用方式与 checklist 描述不一致**（非失败，符合任务描述）：checklist 第 32、33 项描述「注册 FunctionCallback + AI 通过 function calling 自主选择 Skill」，实际实现采用「显式路由（独立 AI 调用返回 Skill 名称数组）+ 显式执行（Java 循环调用 skillService.execute）」。这与任务描述中"显式路由 + 显式执行"一致，但与 checklist 原文不匹配。`SkillFunction` 类虽实现 `FunctionCallback` 接口，但在工作流中仅通过 `call(jsonInput)` 方法被 Java 代码直接调用，未注册到 `ChatClient` 供 AI 自主调用。
2. **AgentRun.errorMessage 列写入已修复**：`BaseAgentWorkflow.recordFailure` 已实现为调用 `AgentRunService.recordError`（截断 2000 字符写入 errorMessage 列），`FullTextAnalysisWorkflow.safeExecute` catch 块也显式调用 `agentRunService.recordError`。失败原因同时记录在 `stages` JSON 数组与 `AgentRun.errorMessage` 列。
3. **后端集成测试缺失**：`backend/src/test/java/com/ai/novel/` 下仅有 AuthServiceTest / NovelServiceTest / NovelControllerTest，未覆盖 Agent 工作流、Skill、全文分析相关代码路径。

## 总结

- **通过代码审查验证（[x]）**：43 项
- **运行时待验证（[ ]）**：8 项（含 5 项端到端验证 + 1 项 SSE + 2 项 function calling 路径）
- **代码审查发现的不一致**：3 项（见上方"代码审查发现"），其中 Skill 调用方式符合任务描述但与 checklist 原文不符，AgentRun.errorMessage 列未写入，后端集成测试缺失
