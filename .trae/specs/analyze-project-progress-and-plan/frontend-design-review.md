# 前端设计审阅报告

> 基于 Web Interface Guidelines 规则集 + frontend-skill 设计原则审阅。
> 审阅日期：2026-06-22
> 审阅范围：12 个核心文件（Login/Register/Dashboard/Editor/WorldViewPage/ProtagonistPage/3 个管理页/AIPanel/App/index.css）

## 一、Web Interface Guidelines 合规性审阅

### index.css

```
index.css:1 - color-scheme: light 但无 dark mode 支持
index.css:16 - body 缺少 touch-action: manipulation
index.css:29 - .ProseMirror outline: none 但 :focus 也是 outline: none，编辑器无可见焦点环
index.css:缺 - 无 @media (prefers-reduced-motion: reduce) 支持
```

### App.tsx

```
App.tsx:16 - ConfigProvider 仅设 locale，未配置主题色 token（全站默认 Ant Design 蓝）
App.tsx:17 - Router 无 skip link（"跳到主内容"）
```

### Login.tsx

```
Login.tsx:38 - 用 <h2> 但页面无 <h1>，标题层级断裂
Login.tsx:41 - email Input 缺 type="email"、autocomplete="email"、inputMode="email"、spellCheck={false}
Login.tsx:41 - placeholder "邮箱" → 应 "邮箱…"
Login.tsx:44 - password Input 缺 autocomplete="current-password"
Login.tsx:44 - placeholder "密码" → "密码…"
Login.tsx:47 - submit Button 无 loading 状态
Login.tsx:25 - 错误用 message.error 全局提示，应 inline 显示
Login.tsx:缺 - message 提示容器缺 aria-live="polite"
```

### Register.tsx

```
Register.tsx:35 - <h2> 无 <h1>
Register.tsx:38 - username Input 缺 autocomplete="username"、spellCheck={false}
Register.tsx:41 - email Input 缺 type="email"、autocomplete="email"
Register.tsx:44 - password Input 缺 autocomplete="new-password"
Register.tsx:47 - submit 无 loading
```

### Dashboard.tsx

```
Dashboard.tsx:106 - Title level={3} 但无 h1，层级断裂
Dashboard.tsx:133 - Card hoverable + onClick 实为 div onClick，应用 button 语义
Dashboard.tsx:141 - new Date(novel.createdAt).toLocaleDateString() 硬编码 → 用 Intl.DateTimeFormat
Dashboard.tsx:140 - 数字列缺 font-variant-numeric: tabular-nums
Dashboard.tsx:175 - placeholder "请输入作品标题" → "作品标题，如《星辰变》…"
Dashboard.tsx:178 - placeholder "请输入作品描述（选填）" → "作品描述（选填）…"
Dashboard.tsx:163 - Modal 缺 overscroll-behavior: contain
Dashboard.tsx:117 - Sider 仅一个菜单项，浪费 200px 宽度
```

### Editor.tsx

```
Editor.tsx:149 - handleDeleteChapter 无确认弹窗
Editor.tsx:258 - EditorContent style outline:'none'，编辑器无可见焦点环
Editor.tsx:349 - "字数: {wordCount}" 半角冒号，中文环境应全角"字数："
Editor.tsx:缺 - dirty 状态下未监听 beforeunload
Editor.tsx:缺 - 自动保存触发时无"Saving…"状态提示
Editor.tsx:缺 - 章节列表 Drawer 内 Card 删除无确认
Editor.tsx:71 - useEffect 依赖 [chapters, chapterId, editor]，chapters 每次保存后 loadChapters 重建引用 → 触发 setContent → 闪烁
```

### WorldViewPage.tsx

```
WorldViewPage.tsx:162 - EditOutlined 在 Menu item 内用 onClick，icon button 缺 aria-label
WorldViewPage.tsx:163 - DeleteOutlined 缺 aria-label，且无确认弹窗
WorldViewPage.tsx:163 - color:'red' 内联硬编码
WorldViewPage.tsx:191 - Input 缺 placeholder
WorldViewPage.tsx:194 - TextArea 缺 placeholder
```

### CharacterManagement.tsx

```
CharacterManagement.tsx:22 - useParams() 未使用变量（死代码）
CharacterManagement.tsx:96 - return <Spin /> 无居中、无 tip
CharacterManagement.tsx:115 - EditOutlined actions 缺 aria-label
CharacterManagement.tsx:116 - DeleteOutlined 缺 aria-label、无确认
CharacterManagement.tsx:148 - TextArea 缺 placeholder
CharacterManagement.tsx:缺 - characters 空数组时无空状态 UI
```

### AIPanel.tsx

```
AIPanel.tsx:51 - genre: '玄幻' 硬编码
AIPanel.tsx:201 - 'balanced' 与中文选项混用，应"均衡"
AIPanel.tsx:228 - 'normal' 应"默认"
AIPanel.tsx:缺 - 六大功能共用一个 loading
```

### CustomCardManagement.tsx

```
CustomCardManagement.tsx:130 - return <Spin /> 无居中
CustomCardManagement.tsx:缺 - 空状态无 UI
CustomCardManagement.tsx:缺 - 删除无确认
```

---

## 二、设计感与体验改进建议

### 问题诊断：5 个核心设计缺陷

#### 1. 品牌识别度缺失
- 全站使用 Ant Design 默认蓝色，无品牌色定制
- 登录页紫色渐变与进入应用后的默认蓝白风格视觉断裂
- 无 Logo、无品牌字体、无品牌图形语言

#### 2. 布局空间利用率低
- Dashboard 侧边栏 200px 只放一个"我的作品"菜单项
- Editor 三栏 Sider 布局导致写作区被挤压
- 编辑器未占满视口高度

#### 3. 视觉层次单调
- 所有管理页都是"按钮 + 网格白卡片"统一模板
- 卡片只有标题 + 段落，无封面图、无色彩区分、无状态标签
- 全站背景色只有三档灰，无氛围

#### 4. 状态反馈粗糙
- Loading 全用 `<Spin />`，无骨架屏
- 空状态不统一
- 保存无"Saving…"渐进提示，自动保存闪烁
- 无动效过渡

#### 5. 写作沉浸感不足
- 编辑器外层是 Ant Design 灰白 Layout
- 专注模式只是隐藏 Header，未真正全屏
- 无字数目标、无写作进度、无舒适排版

---

### 改进方案（按优先级）

#### P0 - 品牌与主题统一
- 配置 ConfigProvider theme token，品牌色紫色系（与登录页呼应）
- 引入中文字体 Noto Sans SC

#### P1 - 编辑器沉浸式重构
- 移除双 Sider 结构，改为顶部工具栏 + 全屏写作区
- 章节列表改为左侧抽屉按需唤起
- AI 面板改为右侧抽屉
- 写作区 minHeight: 100vh
- 字体改为衬线体提升阅读舒适度

#### P2 - 卡片视觉升级
- 作品卡片：渐变封面色块、类型 Tag、字数进度条
- 角色/道具卡片：左侧色条区分类型、右侧 Tag、hover 微抬升
- 统一空状态组件

#### P3 - 状态反馈精细化
- 列表加载用 Skeleton 骨架屏
- 保存状态：右上角"保存中…/已保存"
- 删除操作统一 Modal.confirm

#### P4 - 动效与细节
- 页面切换淡入动效（honor prefers-reduced-motion）
- 卡片 hover transition（非 all）
- 数字 tabular-nums
- 日期 Intl.DateTimeFormat

---

## 三、修复优先级

| 优先级 | 任务 | 文件数 | 影响 |
|--------|------|--------|------|
| P0 | Task 26 编辑器占满屏 + Task 27 保存闪烁 | 1 | 阻塞使用 |
| P0 | 表单 loading + autocomplete + placeholder | 4 | 基础体验 |
| P1 | 全局主题 token 配置 | 1 | 全站视觉基线 |
| P1 | 编辑器布局重构 | 1 | 核心写作体验 |
| P2 | 卡片视觉升级 + 空状态统一 | 5 | 管理页质感 |
| P2 | 删除确认 + 骨架屏 | 6 | 操作安全 |
| P3 | icon aria-label + 日期 Intl + 焦点环 | 全部 | 无障碍合规 |
| P3 | 动效 + tabular-nums + 文案规范 | 全部 | 细节打磨 |
