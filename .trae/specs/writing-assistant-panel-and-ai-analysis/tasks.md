# Tasks

- [x] Task 1: 创建写作辅助参考面板组件
  - [x] SubTask 1.1: 创建 `ReferencePanel` 组件，支持三种类型（世界观/大纲/人物卡片）
  - [x] SubTask 1.2: 实现卡片列表展示，每张卡片显示标题+内容摘要
  - [x] SubTask 1.3: 实现搜索框，实时过滤卡片标题和内容
  - [x] SubTask 1.4: 实现卡片 pin 功能（钉住/取消钉住）
  - [x] SubTask 1.5: 钉住卡片样式：轻微倾斜、阴影、固定大小、内容滚动条
  - [x] SubTask 1.6: 当有钉住卡片时，编辑器内容区域向左偏移留出空间

- [x] Task 2: 集成辅助面板到编辑器
  - [x] SubTask 2.1: 在编辑器顶部工具栏"AI 辅助"按钮旁新增"世界观""大纲""人物"三个按钮
  - [x] SubTask 2.2: 点击按钮切换右侧面板显示对应类型卡片
  - [x] SubTask 2.3: 专注模式下同样支持辅助面板和钉住功能
  - [x] SubTask 2.4: 加载对应作品的世界观/大纲/人物卡片数据

- [x] Task 3: 后端 AI 章节分析端点
  - [x] SubTask 3.1: 在 `NovelAIService` 新增 `analyzeChapter` 方法
  - [x] SubTask 3.2: 设计分析 Prompt，要求 AI 返回固定 JSON 格式（chapterSummary/characters/settings/outline）
  - [x] SubTask 3.3: 在 `NovelAIController` 新增 `POST /api/v1/ai/analyze-chapter` 端点
  - [x] SubTask 3.4: 解析 AI 返回的 JSON，封装为结构化响应对象

- [x] Task 4: 前端 AI 章节分析界面
  - [x] SubTask 4.1: 在编辑器顶部新增"AI 分析"按钮
  - [x] SubTask 4.2: 调用分析端点，loading 状态展示
  - [x] SubTask 4.3: 以卡片形式展示分析结果（章节评价、角色列表、设定列表、大纲）
  - [x] SubTask 4.4: 角色卡片旁"快速添加/更新"按钮：同名更新，否则新建
  - [x] SubTask 4.5: 设定卡片旁"快速添加"按钮：添加到世界观设定
  - [x] SubTask 4.6: 大纲区域"一键添加大纲"按钮

- [x] Task 5: 删除二次确认
  - [x] SubTask 5.1: 章节删除（`NovelDetail.tsx`）使用 `Popconfirm`
  - [x] SubTask 5.2: 作品删除（`Dashboard.tsx`）新增 `Popconfirm` + 后端 DELETE 端点
  - [x] SubTask 5.3: 世界观删除使用 `Popconfirm`
  - [x] SubTask 5.4: 人物卡片删除使用 `Popconfirm`
  - [x] SubTask 5.5: 道具删除使用 `Popconfirm`
  - [x] SubTask 5.6: 组织/设定/大纲/主角/自定义卡片删除均使用 `Popconfirm`

- [x] Task 6: Bug 修复 - 主角属性 JSON 序列化（保持 JSON 格式）
  - [x] SubTask 6.1: 检查主角实体类 `attributes` 字段类型和 JPA 映射
  - [x] SubTask 6.2: 添加 `@JdbcTypeCode(SqlTypes.JSON)` 注解，确保 JSON 对象正确序列化存储
  - [x] SubTask 6.3: 保持 JSON 格式不变

- [x] Task 7: Bug 修复 - 人物卡片移除主角
  - [x] SubTask 7.1: 后端 CharacterRepository 新增 `findByWorldViewIdAndRoleNot` 方法
  - [x] SubTask 7.2: CharacterService 查询时排除 role="主角" 的角色

- [x] Task 8: 表单格式优化 - JSON 改文本（仅组织/设定/大纲，人物属性保持 JSON）
  - [x] SubTask 8.1: 组织创建表单：label 和 placeholder 从 JSON 改为文本提示
  - [x] SubTask 8.2: 设定创建表单：label 和 placeholder 从 JSON 改为文本提示
  - [x] SubTask 8.3: 大纲创建表单：label 和 placeholder 从 JSON 改为文本提示
  - [x] SubTask 8.4: 后端 Organization/Setting/Outline 字段从 jsonb 改为 TEXT
  - [x] SubTask 8.5: 主角和人物属性表单保持 JSON 格式不变

# Task Dependencies
- Task 2 depends on Task 1
- Task 4 depends on Task 3
- Task 6, 7, 8 可并行
- Task 5 可独立并行
