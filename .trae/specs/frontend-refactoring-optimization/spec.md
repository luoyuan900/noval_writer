# 前端重构与优化 Spec

## Why

当前前端存在严重的可维护性、稳定性与可访问性问题：`Editor.tsx` 单文件 1578 行、承载 8+ 独立职责；`api.ts` 所有请求共用 1 小时超时，网络异常时用户体验差；全项目约 61 处 `catch (error: any)` 缺乏类型安全；inline style 散布、`!important` 滥用、子页面导航风格不统一；缺少 Error Boundary、键盘可访问性、`prefers-reduced-motion` 与字体 CDN 等基础设施。这些问题使后续功能开发风险高、回归频繁，需系统性重构以建立可持续演进的前端基线。

本规格基于 [frontend-refactoring-plan.md](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/.trae/documents/frontend-refactoring-plan.md) 的实施计划，将其转化为可验证的工程任务与验收标准。

## What Changes

- 拆分 `Editor.tsx` 巨型组件：抽取 `src/theme/colors.ts` 色板常量、`useAutoSave` / `useFocusMode` / `useAIAnalysis` 三个自定义 hook、`PinnedCardsPanel` 与 `AnalysisConfigModal` 两个组件，目标将 Editor.tsx 从 1578 行缩减至约 400-500 行
- API 超时分层：在 [api.ts](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/utils/api.ts) 创建 CRUD（15s）与 AI（120s）两个 axios 实例，共享拦截器；将 AI 调用点迁移至 `aiApi`
- `error: any` 类型收敛：新建 `src/utils/error.ts` 提供 `getErrorMessage` / `showError`，逐步替换全项目约 15 个文件中的 `catch (error: any)`
- 工具栏响应式：Editor 普通模式 Header 在窄屏下将次级按钮收入 Dropdown，并在 `max-width: 1024px` 下隐藏按钮文字仅保留图标
- 浮动字数统计交互修复：移除 `pointerEvents: 'none'`，改用纯 CSS 方案实现 hover 透明度过渡
- 提取 inline style 为 CSS 类：新增 `.page-layout` / `.page-header` / `.page-content` / `.card-base` 等组件级 class，逐步替换页面 inline style，并消除非必要的 `!important`
- 键盘可访问性：Dashboard 作品卡片与 NovelDetail 章节行补全 `tabIndex` / `role="button"` / `onKeyDown`（Enter/Space）
- 统一子页面导航：将 [WorldViewPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/WorldViewPage.tsx) 的 Sider+Menu 改为 ProtagonistPage 风格的 Select 方案
- 全局 Error Boundary：新建 `src/components/ErrorBoundary.tsx`，在 [App.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/App.tsx) `<Router>` 内层包裹
- `prefers-reduced-motion`：[FireworksEffect.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/FireworksEffect.tsx) 在 useEffect 开头检查并跳过 canvas 动画
- 字体 CDN：在 [index.html](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/index.html) 添加 Google Fonts preconnect 与 stylesheet 链接（Inter、Noto Sans SC）

**重要约束：**
- **不删除** `AIPanel.tsx` -- 它被 `AIAssistantModal.tsx` 第 3 行导入并包裹渲染，是有效组件
- 步骤 0 建立基准提交，步骤 1 完成后再提交一次，便于 git 追踪
- 拆分 Editor.tsx 时须保留所有现有功能（自动保存、专注模式、AI 分析、钉住卡片等）的行为不变

## Impact

- **Affected specs：**
  - [analyze-project-progress-and-plan](file:///c:/Users/luo/Documents/trae_projects/noval_writer/.trae/specs/analyze-project-progress-and-plan/spec.md) -- 本规格为其 P4 体验增强铺路，但范围不重叠
  - [enhance-focus-mode-and-ai-popups](file:///c:/Users/luo/Documents/trae_projects/noval_writer/.trae/specs/enhance-focus-mode-and-ai-popups/spec.md) -- 专注模式逻辑迁移至 `useFocusMode` hook 时须保留其增强行为
  - [ai-analysis-improvements-and-pinning](file:///c:/Users/luo/Documents/trae_projects/noval_writer/.trae/specs/ai-analysis-improvements-and-pinning/spec.md) -- AI 分析与钉住卡片逻辑迁移至 `useAIAnalysis` 与 `PinnedCardsPanel` 时须保留改进项分级与钉住卡片行为
  - [writing-assistant-panel-and-ai-analysis](file:///c:/Users/luo/Documents/trae_projects/noval_writer/.trae/specs/writing-assistant-panel-and-ai-analysis/spec.md) -- `AnalysisConfigModal` 抽取须保留其配置项
- **Affected code（前端）：**
  - 新建：`src/theme/colors.ts`、`src/hooks/useAutoSave.ts`、`src/hooks/useFocusMode.ts`、`src/hooks/useAIAnalysis.ts`、`src/components/PinnedCardsPanel.tsx`、`src/components/AnalysisConfigModal.tsx`、`src/utils/error.ts`、`src/components/ErrorBoundary.tsx`
  - 修改：[Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx)、[ReferencePanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/ReferencePanel.tsx)、[FontSettingsPanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/FontSettingsPanel.tsx)、[api.ts](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/utils/api.ts)、[AIPanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/AIPanel.tsx)、[AiConfigPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/AiConfigPage.tsx)、[CharacterManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/CharacterManagement.tsx)、[Dashboard.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Dashboard.tsx)、[NovelDetail.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/NovelDetail.tsx)、[WorldViewPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/WorldViewPage.tsx)、[App.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/App.tsx)、[FireworksEffect.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/FireworksEffect.tsx)、[index.css](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/index.css)、[index.html](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/index.html)

## ADDED Requirements

### Requirement: 统一色板常量来源
系统 SHALL 在 `src/theme/colors.ts` 集中定义 COLORS 常量，所有组件（Editor.tsx、ReferencePanel.tsx、FontSettingsPanel.tsx）SHALL 通过 `import { COLORS } from '../theme/colors'` 引用，禁止在组件内重复定义同名对象。

#### Scenario: 色板单一来源
- **WHEN** 开发者需要修改主题色
- **THEN** 仅需修改 `src/theme/colors.ts` 一处，所有引用组件自动生效

#### Scenario: 组件无重复定义
- **WHEN** 检查 Editor.tsx、ReferencePanel.tsx、FontSettingsPanel.tsx
- **THEN** 不再存在 COLORS 对象的本地定义

### Requirement: Editor.tsx 巨型组件拆分
系统 SHALL 将 `Editor.tsx` 拆分为多个职责单一的自定义 hook 与组件，使主文件行数从 1578 行缩减至约 400-500 行，且功能行为保持不变。

#### Scenario: 自动保存逻辑封装
- **WHEN** 调用 `useAutoSave` hook
- **THEN** 返回 `saving`、`saveStatus`、`lastSavedAt`、`dirty`、`wordCount`、`setDirty`、`setWordCount`、`saveChapter`、`skipSaveRef`、`formatLastSaved`、`updateChapterAndChapters`，封装 30 秒定时器与 beforeunload 监听

#### Scenario: 专注模式逻辑封装
- **WHEN** 调用 `useFocusMode` hook
- **THEN** 返回 `focusMode`、`effectsEnabled`、`sessionWordCount`、`fireworksTrigger`、`handleTextUpdate` 及对应 setter，封装 ESC 退出、localStorage 持久化、ref 同步、会话重置、烟花触发、渐变 mark 清理

#### Scenario: AI 分析逻辑封装并类型化
- **WHEN** 调用 `useAIAnalysis` hook
- **THEN** 返回 13 个分析相关状态与全部处理函数（`openAnalysisConfig`、`buildPreviousChaptersText`、`buildOutlineContextText`、`handleAnalyzeChapter`、`handleViewLastAnalysis`、`handleQuickAddCharacter`、`handleQuickAddSetting`、`handleQuickAddOutline`、`handlePinImprovement`），且分析结果使用 `AnalysisResult`、`OutlineItem` 接口替代 `any`

#### Scenario: 钉住卡片渲染去重
- **WHEN** Editor 在 focusMode 或 normalMode 渲染钉住卡片
- **THEN** 使用 `<PinnedCardsPanel mode="focus" | "normal" />`，不存在重复的钉住卡片 JSX 块

#### Scenario: 分析配置 Modal 单一渲染
- **WHEN** Editor 渲染分析配置弹窗
- **THEN** 使用 `<AnalysisConfigModal />`，不存在同一 Modal 被引用两次的反模式

### Requirement: API 超时分层
系统 SHALL 在 `src/utils/api.ts` 提供两个 axios 实例：`crudApi`（15 秒超时）与 `aiApi`（120 秒超时），二者共享 token 注入、401 处理与 new-token 续期拦截器。`crudApi` SHALL 作为默认导出保持向后兼容。

#### Scenario: CRUD 请求快速失败
- **WHEN** 调用 `api.get('/novels')` 或 `api.post('/chapters', ...)`
- **THEN** 请求在 15 秒内若未响应则超时失败

#### Scenario: AI 请求允许长等待
- **WHEN** 调用 `aiApi.post('/ai/polish', ...)`
- **THEN** 请求超时阈值为 120 秒，避免长时间 AI 推理被过早中断

#### Scenario: 拦截器共享
- **WHEN** 任一实例收到 401 响应
- **THEN** 触发 `useAuthStore.getState().logout()` 并跳转 `/login`

### Requirement: 错误处理类型安全
系统 SHALL 在 `src/utils/error.ts` 提供 `getErrorMessage(error: unknown, fallback: string)` 与 `showError(error: unknown, fallback: string)`，全项目 SHALL 移除 `catch (error: any)` 写法，改为 `catch (error)` 并调用上述工具函数。

#### Scenario: 后端响应错误提取
- **WHEN** catch 到带 `response.data.message` 的 axios 错误
- **THEN** `getErrorMessage` 返回后端 message

#### Scenario: 非标准错误回退
- **WHEN** catch 到非 axios 错误（如 TypeError）
- **THEN** `getErrorMessage` 返回 fallback 字符串

### Requirement: 工具栏响应式
Editor 普通模式 Header SHALL 在窄屏（`max-width: 1024px`）下仅显示按钮图标隐藏文字标签，并将次级按钮（世界观、大纲、人物、主角、AI 分析、上次分析、字体设置）收入 Dropdown。

#### Scenario: 宽屏显示全部
- **WHEN** 视口宽度 > 1024px
- **THEN** 核心按钮与次级按钮均显示图标 + 文字

#### Scenario: 窄屏收纳次级
- **WHEN** 视口宽度 ≤ 1024px
- **THEN** 核心按钮（返回、章节列表、标题、AI 辅助、保存、专注模式）保留文字，次级按钮收入 "更多" Dropdown，所有按钮仅显示图标

### Requirement: 浮动字数统计交互
专注模式浮动字数统计 SHALL 移除 `pointerEvents: 'none'`，改用纯 CSS 实现默认 `opacity: 0.5`、hover 时 `opacity: 1` 的过渡效果，并设置 `user-select: none; cursor: default` 防止误选。

#### Scenario: hover 触发
- **WHEN** 鼠标悬停在浮动字数统计上
- **THEN** 透明度从 0.5 过渡至 1

### Requirement: CSS 类提取与 !important 治理
系统 SHALL 在 `index.css` 新增组件级 CSS class（`.page-layout`、`.page-header`、`.page-content`、`.card-base`、`.text-primary`、`.text-secondary`），并 SHALL 逐步替换 Dashboard、NovelDetail、WorldViewPage 等页面的 inline style。非动画/滚动条场景的 `!important` SHALL 优先通过 Ant Design `ConfigProvider` 主题 token 覆盖替代。

#### Scenario: 页面布局类复用
- **WHEN** 多个页面需要相同的最小高度与背景
- **THEN** 使用 `.page-layout` 类，不在每个页面重复 inline style

### Requirement: 键盘可访问性
Dashboard 作品卡片与 NovelDetail 章节行 SHALL 添加 `tabIndex={0}`、`role="button"` 与 `onKeyDown` 处理器，使键盘用户能通过 Enter / Space 触发点击行为。

#### Scenario: 键盘激活
- **WHEN** 用户 Tab 聚焦到作品卡片并按 Enter 或 Space
- **THEN** 触发与鼠标点击相同的跳转行为

### Requirement: 子页面导航统一
WorldViewPage SHALL 移除 Sider + Menu 布局，改为在 Header 内使用 Select 切换世界观，创建/编辑/删除改为 Header 旁按钮 + Modal，与 ProtagonistPage 风格一致。

#### Scenario: 风格一致
- **WHEN** 用户在 WorldViewPage 与 ProtagonistPage 间切换
- **THEN** 两者切换实体的交互方式（Select 下拉）一致

### Requirement: 全局 Error Boundary
系统 SHALL 在 `src/components/ErrorBoundary.tsx` 实现全局错误边界，并在 `App.tsx` 的 `<Router>` 内层包裹，捕获子组件渲染异常并显示降级 UI。

#### Scenario: 渲染异常捕获
- **WHEN** 任意子组件抛出渲染错误
- **THEN** Error Boundary 捕获并显示降级 UI，不导致白屏

### Requirement: 动效偏好支持
FireworksEffect SHALL 在 useEffect 开头检查 `window.matchMedia('(prefers-reduced-motion: reduce)').matches`，匹配时跳过 canvas `requestAnimationFrame` 动画。

#### Scenario: 系统启用减少动效
- **WHEN** 用户的操作系统启用了"减少动效"偏好
- **THEN** 烟花动画不渲染，仅触发其他非动效反馈

### Requirement: 字体 CDN 加载
index.html SHALL 在 `<head>` 添加 Google Fonts preconnect 与 stylesheet 链接，加载 Inter 与 Noto Sans SC 字体，避免 Windows 默认 fallback 导致字体不一致。

#### Scenario: 字体加载
- **WHEN** 用户首次访问任意页面
- **THEN** 浏览器从 Google Fonts 加载 Inter 与 Noto Sans SC，CSS 中声明的字体族生效

## MODIFIED Requirements

### Requirement: Editor.tsx 主组件结构
Editor.tsx 主文件 SHALL 仅保留：路由参数解析、章节管理状态与加载逻辑、字体设置状态与 localStorage 持久化、参考面板状态、AI 助手弹窗状态、TipTap editor 实例（onUpdate 仅设置 wordCount/dirty）、对 `useAutoSave` / `useFocusMode` / `useAIAnalysis` 的调用、钉住卡片管理（`handlePinCard` / `handleUnpinCard`）、专注模式 JSX 与普通模式 JSX。

## REMOVED Requirements

无（本规格为重构与优化，不移除任何用户可见功能；AIPanel.tsx 经验证为有效组件，明确不删除）。
