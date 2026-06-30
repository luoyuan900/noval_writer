# Tasks

## P0 阻塞修复

- [x] Task 1: 修复 AI 功能报错（DashScope 响应 Content-Type 问题）
  - [x] SubTask 1.1: 在 `backend/src/main/java/com/ai/novel/config/` 新增 `AiRestClientConfig.java`，配置自定义 RestClient.Builder，强制将响应 Content-Type 视为 `application/json`
  - [x] SubTask 1.2: 在 `SpringAIConfig.java` 中将自定义 RestClient 注入 OpenAiChatModel
  - 验证：调用 `/api/v1/ai/polish` 等端点不再抛 `RestClientException`

- [x] Task 2: 修复编辑器加载已写内容失败
  - [x] SubTask 2.1: 在 `frontend/src/pages/Editor.tsx` 修复章节切换逻辑：将 `chapters` 加入 useEffect 依赖数组
  - [x] SubTask 2.2: 确保首次进入编辑器时，若 chapters 已加载但 currentChapter 为 null，自动选中第一个章节
  - 验证：点击章节列表进入编辑器，能看到已保存的内容

## P1 详情页重构

- [x] Task 3: 重构详情页功能入口和章节列表
  - [x] SubTask 3.1: 在 `frontend/src/pages/NovelDetail.tsx` 移除"开始写作"和"章节管理"两个入口卡片
  - [x] SubTask 3.2: 将"最近章节"升级为完整章节列表管理面板，每行显示：序号、标题、字数、创建时间、修改时间、删除按钮
  - [x] SubTask 3.3: 章节列表上方添加"新建章节"按钮，点击弹出输入框
  - [x] SubTask 3.4: 删除章节时弹出 `Popconfirm` 确认
  - 验证：详情页显示 4 个功能入口 + 完整章节列表，支持新建和删除

## P2 功能完整性检查

- [x] Task 4: 检查人物卡片功能完整性
  - [x] SubTask 4.1: 确认 `CharacterManagement.tsx` CRUD 全流程可用（创建、列表、编辑、删除）
  - [x] SubTask 4.2: 确认表单字段与后端 DTO 对齐
  - 验证：创建人物卡片 → 列表显示 → 编辑 → 删除 全流程通

- [x] Task 5: 检查大纲功能完整性
  - [x] SubTask 5.1: 确认 `OutlineManagement.tsx` CRUD 全流程可用
  - [x] SubTask 5.2: 确认大纲支持多级结构（parent_id），父节点选择改为下拉选择
  - 验证：创建大纲节点 → 列表显示 → 编辑 → 删除 全流程通

## P3 样式修复

- [x] Task 6: 修复 AI 面板下拉菜单对比度
  - [x] SubTask 6.1: 在 `frontend/src/index.css` 添加 `.ant-select-dropdown` 深色主题样式，确保选项文字与背景对比度足够
  - [x] SubTask 6.2: 确认 AIPanel 中所有 Select 组件的下拉菜单可读
  - 验证：打开 AI 面板任意 Tab 的下拉菜单，选项文字清晰可读

# Task Dependencies
- Task 1, 2 可并行（分别修复后端 AI 和前端编辑器）
- Task 3 依赖 Task 2（编辑器修复后章节跳转才正常）
- Task 4, 5 可并行
- Task 6 独立
