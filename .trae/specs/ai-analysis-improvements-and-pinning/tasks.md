# Tasks

- [x] Task 1: 后端 AI 分析提示词与返回结构新增 improvements 字段
  - [x] SubTask 1.1: 定位 `NovelAIService.java` 中 analyzeChapter 的提示词模板，在要求的 JSON 输出结构中新增 `improvements` 字段
  - [x] SubTask 1.2: 提示词明确要求：improvements 为数组，每项含 `level`（必改/建议/可选）、`title`、`detail`，按 必改→建议→可选 排序
  - [x] SubTask 1.3: 确认 analyze-chapter 端点返回的 analysisResult JSON 字符串中包含 improvements（无需改 Controller，仅提示词变化即可）
  - 验证：调用 analyze-chapter，返回结果含 improvements 数组且按优先级排序

- [x] Task 2: 后端新增章节分析结果持久化
  - [x] SubTask 2.1: 新建 `ChapterAnalysis` 实体（id, chapterId, analysisResult[TEXT/JSON], createdAt, updatedAt），chapterId 建唯一约束
  - [x] SubTask 2.2: 新建 `ChapterAnalysisRepository`，提供 findByChapterId
  - [x] SubTask 2.3: 新建 `ChapterAnalysisService`，提供 saveOrUpdate(chapterId, result) 和 getLatestByChapterId(chapterId)
  - [x] SubTask 2.4: 新建 `ChapterAnalysisController`，端点：
    - `POST /api/v1/chapters/{chapterId}/analysis`（body: { analysisResult: string }，保存或更新）
    - `GET /api/v1/chapters/{chapterId}/analysis`（返回最近一条或 404）
  - [x] SubTask 2.5: 配置 JPA 实体扫描路径（若新建包需确保被扫描）
  - 验证：POST 保存后 GET 能取回；同 chapterId 再次 POST 覆盖旧记录

- [x] Task 3: 前端分析成功后保存结果 + 查看上次分析入口
  - [x] SubTask 3.1: Editor.tsx 中 `handleAnalyzeChapter` 成功解析结果后，调用 `POST /chapters/{chapterId}/analysis` 保存（失败不阻塞，仅 console.warn）
  - [x] SubTask 3.2: 新增 `handleViewLastAnalysis` 函数：调用 `GET /chapters/{chapterId}/analysis`，成功则 setAnalysisResult + 打开 AIAnalysisModal（loading=false）；404 则 message.info("暂无历史分析")
  - [x] SubTask 3.3: Editor.tsx 工具栏新增"上次分析"按钮（普通模式 + 专注模式均显示），点击调用 handleViewLastAnalysis
  - 验证：分析后刷新页面，点"上次分析"能调出结果；未分析过的章节提示无历史

- [x] Task 4: AIAnalysisModal 新增改进建议区块
  - [x] SubTask 4.1: AIAnalysisModal.tsx 的 result 分支新增"改进建议"区块，遍历 result.improvements
  - [x] SubTask 4.2: 每条建议渲染：优先级标签（必改=红 Tag、建议=橙 Tag、可选=灰 Tag）+ 标题 + 详细说明
  - [x] 4.3: 每条建议旁新增"钉住"按钮（PushpinFilled/PushpinOutlined 图标），点击调用 onPinImprovement(improvement) 回调
  - [x] SubTask 4.4: 布局调整：保持两栏，右栏底部追加"改进建议"列表；或新增第三栏。选择不破坏现有两栏结构的方案（右栏底部追加）
  - [x] SubTask 4.5: Editor.tsx 渲染 AIAnalysisModal 时传入 onPinImprovement 回调，将改进建议加入 pinnedCards
  - 验证：分析结果弹窗显示改进建议；优先级标签颜色正确；钉住按钮可点击

- [x] Task 5: pinnedCards 支持改进建议类型
  - [x] SubTask 5.1: 扩展 PinnedCard 类型，新增可选字段：`type?: 'reference' | 'improvement'`、`level?: string`（优先级）、`detail?: string`
  - [x] SubTask 5.2: 钉住卡片渲染区（Editor.tsx 专注模式 + 普通模式）根据 type 区分渲染：
    - reference 类型：保持原渲染（标题 + 内容）
    - improvement 类型：顶部优先级标签（颜色区分）+ 标题 + 详细说明
  - [x] SubTask 5.3: 改进建议卡片的 pin 图标点击取消钉住，复用现有 handleUnpinCard
  - [x] SubTask 5.4: 钉住改进建议时生成唯一 id（如 `improvement-${index}-${title}`），避免与参考卡片冲突
  - 验证：钉住的改进建议卡片在右侧正确显示；可取消钉住；不影响原参考卡片渲染

# Task Dependencies
- Task 2 可与 Task 1 并行
- Task 3 依赖 Task 2（需要后端保存/获取端点）
- Task 4 依赖 Task 1（需要 improvements 字段）
- Task 5 可与 Task 4 并行，但 Editor.tsx 集成时需 Task 4 + Task 5 都完成
