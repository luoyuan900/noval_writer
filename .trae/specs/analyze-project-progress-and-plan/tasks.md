# Tasks

> 说明：本任务清单基于 [spec.md](./spec.md) 的现状分析，按优先级 P0 → P4 推进。每个任务均为可独立验证的小颗粒工作项。建议按阶段串行执行，阶段内部无依赖项可并行。

## P0 阻塞修复（让主流程跑通）

- [x] Task 1: 实现创建作品入口
  - [x] SubTask 1.1: 在 [Dashboard.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Dashboard.tsx) 将 `handleCreateNovel` 的 TODO 替换为弹出 Modal（标题、描述、类型）
  - [x] SubTask 1.2: Modal 提交时调用 `POST /api/v1/novels`，成功后刷新作品列表
  - [x] SubTask 1.3: 作品卡片点击后跳转编辑器前，若该作品无章节，自动创建第一章
  - 验证：登录 → 点"创建新作品" → 填表 → 列表出现新作品 → 点击进入编辑器可写作

- [x] Task 2: 修复 Editor 自动保存逻辑
  - [x] SubTask 2.1: 在 [Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx) 增加 `dirty` 标记，`onUpdate` 时置 true，保存成功后置 false
  - [x] SubTask 2.2: 自动保存定时器仅在 `dirty && currentChapter` 时触发
  - [x] SubTask 2.3: 章节未加载（currentChapter 为 null）时跳过保存
  - 验证：打开章节不编辑，30s 内无网络请求；编辑后 30s 自动保存一次

- [x] Task 3: 修复 ProtagonistPage 路由参数
  - [x] SubTask 3.1: [App.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/App.tsx) 路由 `/protagonist/:novelId` 改为 `/protagonist/:novelId/:worldViewId`，或在 ProtagonistPage 内根据 novelId 先加载 worldView
  - [x] SubTask 3.2: [ProtagonistPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ProtagonistPage.tsx) 用 worldViewId 调用后端
  - 验证：从 Dashboard 进入主角页，能看到主角列表（若有数据）

## P1 前后端契约对齐（让管理页可用）

- [x] Task 4: 统一角色/组织/设定 API 路径
  - [x] SubTask 4.1: 在 [CharacterManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/CharacterManagement.tsx)、[OrganizationManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/OrganizationManagement.tsx)、[SettingManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/SettingManagement.tsx) 将 `GET /world-views/{id}/xxx` 改为 `GET /xxx/world-view/{id}`
  - [x] SubTask 4.2: 创建时改为 `POST /xxx`，body 中带 `worldViewId`
  - 验证：世界观页四个 Tab 均能加载、创建、编辑、删除

- [x] Task 5: 修复 Protagonist 数据模型与 API
  - [x] SubTask 5.1: [protagonistStore.ts](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/stores/protagonistStore.ts) Protagonist 接口字段改为后端字段（worldViewId, gender, age, attributes, background, personality, goals, avatarUrl）
  - [x] SubTask 5.2: [ProtagonistManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ProtagonistManagement.tsx) 表单字段对齐后端，移除 level/stats
  - [x] SubTask 5.3: API 调用改为 `/protagonists/world-view/{worldViewId}`，创建 body 带 `worldViewId`
  - 验证：创建主角 → 列表显示 → 编辑 → 删除 全流程通

- [x] Task 6: 修复 Item 数据模型与 API
  - [x] SubTask 6.1: [protagonistStore.ts](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/stores/protagonistStore.ts) Item 接口改为后端字段（worldViewId, type, rarity, attributes, description, effects, imageUrl）
  - [x] SubTask 6.2: [ItemManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ItemManagement.tsx) 表单对齐，分类改为 type，稀有度改为 rarity
  - [x] SubTask 6.3: API 改为 `/items/world-view/{worldViewId}`，创建 body 带 `worldViewId`
  - 验证：道具 CRUD 全流程通

- [x] Task 7: 修复 CustomCard 数据模型与 API
  - [x] SubTask 7.1: [protagonistStore.ts](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/stores/protagonistStore.ts) CustomCard 接口改为后端字段
  - [x] SubTask 7.2: [CustomCardManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/CustomCardManagement.tsx) 表单对齐
  - [x] SubTask 7.3: API 改为 `/custom-cards/world-view/{worldViewId}`
  - 验证：自定义卡片 CRUD 全流程通

- [x] Task 8: ProtagonistPage/ItemManagement/CustomCardManagement 改用 worldViewId
  - [x] SubTask 8.1: 在 ProtagonistPage 顶部根据 novelId 加载 worldView 列表并选中第一个，将 worldViewId 透传给子组件
  - [x] SubTask 8.2: ItemManagement/CustomCardManagement 从 `currentProtagonist.id` 改为 `currentWorldView.id`
  - 验证：主角页三个 Tab 数据来源统一为 worldViewId

## P2 AI 辅助面板打通

- [x] Task 9: AIPanel 改用专用端点
  - [x] SubTask 9.1: [AIPanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/AIPanel.tsx) 词汇建议从 `/ai/custom` 改为 `POST /ai/vocabulary` body `{word}`
  - [x] SubTask 9.2: 落笔点建议从 `/ai/custom` 改为 `POST /ai/hook` body `{position}`
  - [x] SubTask 9.3: 润色改用 `/ai/polish` body `{text, style, genre}`，扩写改用 `/ai/expand` body `{text, style, targetWords}`，描写改用 `/ai/describe` body `{object}`，剧情改用 `/ai/plot` body `{context, outline}`
  - 验证：六大功能各自调用对应端点，返回内容正确展示

- [x] Task 10: AIPanel 增加风格/参数选择
  - [x] SubTask 10.1: 润色 Tab 增加 style 下拉（简洁/华丽/紧张/温馨/幽默/balanced）
  - [x] SubTask 10.2: 扩写 Tab 增加 targetWords 输入
  - [x] SubTask 10.3: 落笔点 Tab 增加 position 下拉（开头/过渡/结尾）
  - 验证：参数能正确传给后端

- [x] Task 11: AI 调用上下文注入
  - [x] SubTask 11.1: 剧情构思时自动取当前章节前 2000 字作为 context 传入
  - [x] SubTask 11.2: 落笔点建议根据当前章节在 chapters 列表中的位置自动判断 position
  - 验证：在编辑器选中不同章节时，AI 上下文随之变化

## P3 安全与质量

- [x] Task 12: 后端数据所有权校验
  - [x] SubTask 12.1: 在 [NovelService.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/service/NovelService.java) 所有按 novelId 查询的方法增加 userId 校验（novel.userId == 当前用户）
  - [x] SubTask 12.2: WorldView/Character Service 间接通过 novel/worldView 校验归属（Organization/Setting/Outline/Protagonist/Item/CustomCard 标注为后续工作，复用 WorldViewService.checkWorldViewOwnership）
    - [x] NovelService + NovelController（章节 4 个方法）
    - [x] WorldViewService + WorldViewController（CRUD 校验，新增 `checkWorldViewOwnership` 供其他 Service 调用）
    - [x] CharacterService + CharacterController（CRUD 校验 worldView 归属）
    - [ ] OrganizationService + OrganizationController（后续工作）
    - [ ] SettingService + SettingController（后续工作）
    - [ ] OutlineService + OutlineController（后续工作，按 novelId 校验）
    - [ ] ProtagonistService + ProtagonistController（后续工作）
    - [ ] ItemService + ItemController（后续工作）
    - [ ] CustomCardService + CustomCardController（后续工作）
  - [x] SubTask 12.3: 不属于当前用户时抛 403（新增 `OwnershipException`，由 `GlobalExceptionHandler` 映射为 HTTP 403）
  - 验证：用 A 用户 token 访问 B 用户的 novel 返回 403

- [x] Task 13: 密钥外置
  - [x] SubTask 13.1: [application.yml](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/resources/application.yml) 将 `spring.ai.openai.api-key` 与 `jwt.secret` 改为 `${ENV_VAR}`
  - [x] SubTask 13.2: 在 [CONFIGURE_ENV.md](file:///c:/Users/luo/Documents/trae_projects/noval_writer/CONFIGURE_ENV.md) 补充环境变量说明
  - 验证：无环境变量时启动失败并提示

- [x] Task 14: CORS 可配置
  - [x] SubTask 14.1: [SecurityConfig.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/config/SecurityConfig.java) 将 allowedOrigins 改为从 `novel.cors.allowed-origins` 配置读取
  - [x] SubTask 14.2: application.yml 默认值 `http://localhost:3000`
  - 验证：修改配置后可允许多个来源

- [x] Task 15: 关键路径测试
  - [x] SubTask 15.1: 后端为 AuthService、NovelService 增加单元测试
  - [x] SubTask 15.2: 后端为 NovelService 增加单元测试（含归属校验 OwnershipException 场景）
  - [x] SubTask 15.3: 前端为 api.ts 拦截器增加测试（vitest + axios-mock-adapter）
  - 验证：`mvn test` 与 `npm run test` 通过

## P4 体验增强（设计文档功能补全）

- [ ] Task 16: 编辑器浮动工具栏
  - [ ] SubTask 16.1: 在 Editor 中监听选区变化，选中文本时在选区上方浮出工具栏（润色/扩写/描写/词汇）
  - [ ] SubTask 16.2: 点击按钮触发对应 AI 功能并展开右侧 AIPanel
  - 验证：选中文本即出现工具栏，点击触发 AI

- [ ] Task 17: @ 引用功能
  - [ ] SubTask 17.1: TipTap 增加 Mention 扩展，输入 @ 弹出角色/设定/道具列表
  - [ ] SubTask 17.2: 列表数据从当前 novel 的 worldView 加载
  - 验证：输入 @ 能搜索并插入引用

- [ ] Task 18: 写作目标与进度
  - [ ] SubTask 18.1: Novel 实体增加 `dailyGoal` 字段
  - [ ] SubTask 18.2: Dashboard 作品卡片显示今日字数与目标进度
  - [ ] SubTask 18.3: Editor 底部状态栏显示今日字数
  - 验证：设置目标后进度条正确显示

- [ ] Task 19: 章节历史版本
  - [ ] SubTask 19.1: 新增 `chapter_versions` 表（chapterId, content, wordCount, savedAt）
  - [ ] SubTask 19.2: 每次保存章节时插入一条版本记录
  - [ ] SubTask 19.3: Editor 增加历史版本抽屉，支持查看与回滚
  - 验证：保存多次后能查看历史并回滚

- [ ] Task 20: AI 流式响应
  - [ ] SubTask 20.1: [NovelAIController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/NovelAIController.java) 增加 `/ai/polish/stream` 等流式端点，返回 `Flux<String>`
  - [ ] SubTask 20.2: AIPanel 改用 SSE/EventSource 接收流式结果，逐字渲染
  - 验证：AI 结果逐字出现

- [ ] Task 21: 角色关系图谱
  - [ ] SubTask 21.1: 新增 `character_relations` 表（fromId, toId, relation）
  - [ ] SubTask 21.2: CharacterManagement 增加关系编辑入口
  - [ ] SubTask 21.3: 使用 ECharts/G6 可视化关系图
  - 验证：能添加关系并在图谱中显示

- [ ] Task 22: 用户级限流
  - [ ] SubTask 22.1: 新增 `ai_usage` 表（userId, date, count）
  - [ ] SubTask 22.2: NovelAIService 调用前检查并累加次数
  - [ ] SubTask 22.3: 超限时返回 429
  - 验证：超过 50 次返回 429

# Task Dependencies

- Task 1 → Task 2,3（先有作品才能进编辑器/主角页）
- Task 3 → Task 5,8（主角页路由修复后才能对齐主角数据模型）
- Task 4,5,6,7 可并行（均为契约对齐，互不依赖）
- Task 8 依赖 Task 5,6,7
- Task 9 依赖 Task 4-8 完成（AI 上下文需要正确的 worldViewId）
- Task 11 依赖 Task 9
- Task 12 可与 P1/P2 并行（纯后端）
- Task 15 依赖 Task 12,13,14
- Task 16-22 依赖 P0-P3 全部完成

## P3 补充修复（checklist 验证发现）

- [x] Task 23: 补充 NovelController 单元测试
  - [x] SubTask 23.1: 在 `backend/src/test/java/com/ai/novel/controller/NovelControllerTest.java` 中新增测试，使用 MockMvc + Mockito 覆盖 6 个端点（GET/POST /novels、GET/POST /novels/{id}/chapters、PUT/DELETE /chapters/{id}）
  - [x] SubTask 23.2: 覆盖归属校验场景：A 用户 token 访问 B 用户的 novel 返回 403
  - 验证：`mvn test` 通过，且测试覆盖 NovelController（7 个测试全部通过）
  - 关联 checklist 项：后端覆盖 AuthService、NovelService、NovelController 的测试

- [x] Task 24: 补充 authStore 单元测试
  - [x] SubTask 24.1: 在 `frontend/src/stores/authStore.test.ts` 中新增测试，覆盖 login/logout/setUser/token 持久化（zustand persist）等关键逻辑
  - 验证：`npm run test` 通过，且测试覆盖 authStore（7 个测试全部通过）
  - 关联 checklist 项：前端覆盖 api.ts 拦截器、authStore 的测试

- [x] Task 25: 修正 README.md 中 AI 配置示例
  - [x] SubTask 25.1: 将 README.md "配置AI服务" 章节中的 `OPENAI_API_KEY` 改为 `DASHSCOPE_API_KEY`，模型 `gpt-4o-mini` 改为 `qwen3-max-2026-01-23`，base-url 改为 `https://dashscope.aliyuncs.com/compatible-mode/v1`，与 application.yml 实际配置一致
  - [x] SubTask 25.2: 补充说明 `JWT_SECRET` 与 `NOVEL_CORS_ALLOWED_ORIGINS` 环境变量配置（可引用 CONFIGURE_ENV.md）
  - [x] SubTask 25.3: 修正 API 路径示例（protagonists/items/custom-cards 改为 world-view 路径）
  - 验证：按 README 步骤配置环境变量后，后端可正常启动
  - 关联 checklist 项：README.md 启动步骤可跑通

## 前端待修复问题（用户反馈 - 待实施）

- [x] Task 26: 编辑器页面未占满屏幕
  - 问题描述：文本编辑页面只占据页面上半部分，视觉上不舒服；专注模式同样未占满页面
  - [x] SubTask 26.1: 排查 Editor.tsx 布局（Layout/Content 高度、minHeight 设置），确保编辑区域填满视口
  - [x] SubTask 26.2: 专注模式下编辑区域应占满整个视口高度
  - 验证：编辑页面在普通模式和专注模式下都填满浏览器视口

- [x] Task 27: 保存时页面闪烁
  - 问题描述：手动保存和自动保存（30 秒定时）时页面会闪烁
  - 根因分析：saveChapter 中调用 `loadChapters()` 重新拉取章节列表，导致 currentChapter 引用变化，触发 useEffect 重新 setContent，引起编辑器重渲染闪烁
  - [x] SubTask 27.1: 保存成功后不重新加载整个章节列表，仅更新当前章节的 wordCount/updatedAt
  - [x] SubTask 27.2: 章节切换 useEffect 改为仅依赖 chapterId，避免 chapters 引用变化触发 setContent
  - 验证：手动保存和自动保存时页面无闪烁，编辑器光标位置保持不变
