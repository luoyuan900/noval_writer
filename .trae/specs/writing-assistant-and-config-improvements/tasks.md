# Tasks

- [x] Task 1: 参考面板新增主角类型（含背包道具）
  - [x] SubTask 1.1: `ReferencePanel.tsx` 的 type 联合类型增加 `'protagonist'`
  - [x] SubTask 1.2: 加载主角数据：`GET /protagonists/world-view/{worldViewId}`（先获取世界观）
  - [x] SubTask 1.3: 主角卡片展示基本信息（name/gender/age/background/personality/goals）
  - [x] SubTask 1.4: 主角卡片内增加"背包"区域，加载道具：`GET /items/world-view/{worldViewId}`
  - [x] SubTask 1.5: Editor.tsx 工具栏新增"主角"按钮，切换到 protagonist 类型

- [x] Task 2: 专注模式辅助入口补全
  - [x] SubTask 2.1: Editor.tsx 专注模式浮动工具栏增加大纲、人物、主角入口
  - [x] SubTask 2.2: 每个入口点击后打开对应类型的 ReferencePanel

- [x] Task 3: 章节列表显示创建时间
  - [x] SubTask 3.1: NovelDetail.tsx 章节列表已有创建时间列
  - [x] SubTask 3.2: 格式化为 YYYY-MM-DD HH:mm

- [x] Task 4: 编辑器字体设置
  - [x] SubTask 4.1: 新建 `FontSettingsPanel.tsx` 组件（Popover）
  - [x] SubTask 4.2: 提供字体选择（系统默认 + 7 种中文字体）
  - [x] SubTask 4.3: 提供字号滑块（12-24px）
  - [x] SubTask 4.4: 提供行距滑块（1.2-2.5）
  - [x] SubTask 4.5: 提供字间距滑块（-2 到 8px）
  - [x] SubTask 4.6: 设置持久化到 localStorage（key: editor-font-settings）
  - [x] SubTask 4.7: Editor.tsx 应用字体设置到 ProseMirror 编辑区
  - [x] SubTask 4.8: Editor.tsx 工具栏新增"字体设置"按钮（普通+专注模式）

- [x] Task 5: 修复 AI 配置页面模型列表 Tab 无响应
  - [x] SubTask 5.1: Tabs 添加 destroyInactiveTabPane 避免多 Tab 同时挂载
  - [x] SubTask 5.2: ModelsTab loading 初始值改为 false
  - [x] SubTask 5.3: loadModels 添加数组校验防止渲染崩溃

- [x] Task 6: 修复提示词配置页面列表溢出
  - [x] SubTask 6.1: 提示词 Tab 列表容器增加 maxHeight + overflowY: auto
  - [x] SubTask 6.2: 滚动条深色主题样式

- [x] Task 7: AI 章节分析增加系统提示词配置和模型选择
  - [x] SubTask 7.1: 后端 application.yml + PromptTemplateService 增加 analyze 类型默认提示词
  - [x] SubTask 7.2: 前端 AI 分析 Drawer 增加模型选择下拉框
  - [x] SubTask 7.3: 前端 AI 分析 Drawer 增加自定义要求输入框
  - [x] SubTask 7.4: 分析请求传入所选模型和自定义要求

# Task Dependencies
- Task 2 depends on Task 1
- Task 7 可独立
- Task 4, 5, 6 可并行
- Task 3 可独立
