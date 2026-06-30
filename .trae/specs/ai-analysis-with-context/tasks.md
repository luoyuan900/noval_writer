# Tasks

- [x] Task 1: 后端 analyzeChapter 新增上下文参数与提示词占位符
  - [x] SubTask 1.1: `NovelAIService.analyzeChapter` 方法签名新增 `String previousChapters` 与 `String outlineContext` 参数（置于 model 之前）
  - [x] SubTask 1.2: `FALLBACK_ANALYZE` 提示词模板新增 `{previousChapters}` 与 `{outlineContext}` 占位符：
    - 在"章节内容"前插入"前置章节（用于理解剧情衔接）:\n{previousChapters}"区块
    - 在"章节内容"前插入"大纲规划（用于校验走向符合度）:\n{outlineContext}"区块
    - 空值替换为"无"
  - [x] SubTask 1.3: `analyzeChapter` 方法体中执行 `.replace("{previousChapters}", previousChapters == null || previousChapters.isEmpty() ? "无" : previousChapters)` 与同理 outlineContext
  - [x] SubTask 1.4: `NovelAIController.analyzeChapter` 端点从 request 读取 `previousChapters`、`outlineContext`（可选），透传给 service
  - 验证：`mvn compile` 通过

- [x] Task 2: 前端分析配置弹窗状态与组件
  - [x] SubTask 2.1: Editor.tsx 新增状态：`analysisConfigOpen: boolean`、`selectedChapterIds: number[]`、`includeOutline: boolean`、`outlineAvailable: boolean`
  - [x] SubTask 2.2: 新增 `openAnalysisConfig` 函数：点击"AI 分析"按钮时调用，先查询 `/outlines/novel/{novelId}` 判断大纲可用性（设 `outlineAvailable`），重置选择状态（selectedChapterIds=[]、includeOutline=outlineAvailable），打开配置弹窗
  - [x] SubTask 2.3: 新增分析配置弹窗 JSX（antd Modal，宽 600）：
    - 标题"AI 章节分析配置"
    - 前置章节多选：用 antd Select mode="multiple"，options 为当前章节之前的所有章节（按 chapterNumber 升序），label="第N章 标题"，value=chapterId
    - 大纲勾选：Checkbox，checked=includeOutline，disabled=!outlineAvailable，disabled 时显示"该小说暂无大纲"
    - 自定义要求：TextArea（复用现有 analysisCustomRequirement 状态；当前为 const，需改为 useState 可编辑）
    - "开始分析"按钮：调用 handleAnalyzeChapter
  - [x] SubTask 2.4: 将原 `analysisCustomRequirement` 与 `analysisModel` 从 const 改为可编辑 state（移入配置弹窗编辑）
  - [x] SubTask 2.5: 专注模式与普通模式的"AI 分析"按钮 onClick 从 `handleAnalyzeChapter` 改为 `openAnalysisConfig`
  - 验证：点击"AI 分析"弹出配置弹窗，前置章节列表正确，大纲勾选状态正确

- [x] Task 3: 前端上下文文本组装与分析请求改造
  - [x] SubTask 3.1: `handleAnalyzeChapter` 改造：不再从 editor 直接取 text 后立即请求，而是先根据 `selectedChapterIds` 与 `includeOutline` 组装上下文
  - [x] SubTask 3.2: 新增 `buildPreviousChaptersText` 辅助函数：
    - 遍历 chapters，过滤出 id 在 selectedChapterIds 中且 chapterNumber < 当前章节的项
    - 按 chapterNumber 升序排序
    - 每章拼接 `【第{chapterNumber}章 {title}】\n{content}`
    - 不做截断，保留完整正文
    - 返回拼接字符串
  - [x] SubTask 3.3: 新增 `buildOutlineContextText` 辅助函数：拉取 `/outlines/novel/{novelId}`，遍历拼接 `【第{arcNumber}卷 {arcTitle}】\n摘要: {summary}\n剧情节点: {plotPoints}`；includeOutline=false 或无大纲时返回空字符串
  - [x] SubTask 3.4: `handleAnalyzeChapter` 在调用 `/ai/analyze-chapter` 时传入 `previousChapters` 与 `outlineContext` 字段
  - [x] SubTask 3.5: 分析开始时关闭配置弹窗（setAnalysisConfigOpen(false)），打开 AIAnalysisModal loading
  - 验证：选择前置章节+大纲后分析，后端日志/结果体现上下文生效；不选择时分析与之前一致

- [x] Task 4: 配置弹窗上下文长度实时提示
  - [x] SubTask 4.1: 前置章节多选区下方显示"已选 N 章，约 X 字"（N=selectedChapterIds.length，X=所选章节 content 长度之和）
  - [x] SubTask 4.2: 大纲勾选区显示大纲字数（若勾选且大纲可用）；用 useMemo 缓存大纲总字数
  - [x] SubTask 4.3: 弹窗底部总计行显示"上下文总长度约 X 字（不含当前章节）"（前置章节字数 + 大纲字数）
  - [x] SubTask 4.4: 长度仅作提示，不阻止用户提交（不截断、不设上限）
  - 验证：选择/取消章节时字数实时变化；勾选/取消大纲时总长度更新

- [x] Task 5: 数据库迁移—更新 analyze prompt 模板（含上下文占位符）
  - [x] SubTask 5.1: 新建 Flyway 迁移脚本 `V5__update_analyze_prompt_with_context.sql`：UPDATE prompt_template 中 type='analyze' 的 content，新增 `{previousChapters}` 与 `{outlineContext}` 占位符区块（与 FALLBACK_ANALYZE 保持一致），使用 dollar-quoting
  - [x] SubTask 5.2: 启动后端确认 V5 执行成功，DB 模板含新占位符
  - 验证：flyway_schema_history 含 V5 success 记录；DB 中 analyze 模板含 previousChapters/outlineContext 占位符

# Task Dependencies
- Task 2、Task 3 可与 Task 1 并行（前端后端独立改动）
- Task 4 依赖 Task 2（需要配置弹窗的状态）
- Task 5 依赖 Task 1（提示词占位符定义确定后才能写迁移脚本）
- Task 3 依赖 Task 2（需要配置弹窗的状态）
