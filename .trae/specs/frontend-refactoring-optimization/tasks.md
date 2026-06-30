# Tasks

> 说明：本任务清单基于 [spec.md](./spec.md) 与 [frontend-refactoring-plan.md](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/.trae/documents/frontend-refactoring-plan.md)，按优先级 P0 → P3 推进。每个任务均为可独立验证的小颗粒工作项。关键路径：Task 1 → Task 2 → Task 5/6/7。Task 3、Task 4 可与 Task 2 并行。Task 8-12 互相独立。

## P0 前置与核心拆分

- [x] Task 1: Git 基准提交
  - [x] SubTask 1.1: 在项目根目录执行 `git add -A && git commit -m "chore: 基准代码提交 - 重构前快照"`，建立可回滚锚点（commit 3cda664）
  - 验证：`git log -1` 显示基准提交，工作区干净

- [x] Task 2: 拆分 Editor.tsx 巨型组件（核心，最大粒度任务）
  - [x] SubTask 2.1: 新建 `src/theme/colors.ts`，从 [Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx) 第 38-47 行提取 COLORS 对象并 `export const COLORS = {...} as const`；修改 Editor.tsx、[ReferencePanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/ReferencePanel.tsx)（第 53-61 行删除）、[FontSettingsPanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/FontSettingsPanel.tsx)（第 40-46 行删除）改为 `import { COLORS } from '../theme/colors'`
  - [x] SubTask 2.2: 新建 `src/hooks/useAutoSave.ts`，按 spec 接口封装 `saving`、`saveStatus`、`lastSavedAt`、`dirty`、`wordCount`、`skipSaveOnContentChange` ref、`saveChapter` 函数、30 秒自动保存定时器 useEffect、beforeunload useEffect、`formatLastSaved`、`updateChapterAndChapters`；保留"脏检查 + 章节未加载跳过"行为（参见 [analyze-project-progress-and-plan Task 2](file:///c:/Users/luo/Documents/trae_projects/noval_writer/.trae/specs/analyze-project-progress-and-plan/tasks.md)）
  - [x] SubTask 2.3: 新建 `src/hooks/useFocusMode.ts`，按 spec 接口封装 `focusMode`、`effectsEnabled`、`sessionWordCount`、`fireworksTrigger`、6 个 ref（`prevTextLenRef`、`skipSessionAccumulateRef`、`sessionWordCountRef`、`focusModeRef`、`effectsEnabledRef`、`lastFireworksMilestoneRef`）及相关 useEffect（ESC 退出、localStorage 持久化、ref 同步、会话重置、烟花触发、渐变 mark 清理）；保留 [enhance-focus-mode-and-ai-popups](file:///c:/Users/luo/Documents/trae_projects/noval_writer/.trae/specs/enhance-focus-mode-and-ai-popups/spec.md) 已实现的增强行为
  - [Task 2.4 依赖 Task 2.2、Task 2.3]
  - [x] SubTask 2.4: 新建 `src/hooks/useAIAnalysis.ts`，按 spec 接口封装 13 个分析状态与全部处理函数（`openAnalysisConfig`、`buildPreviousChaptersText`、`buildOutlineContextText`、`handleAnalyzeChapter`、`handleViewLastAnalysis`、`handleQuickAddCharacter`、`handleQuickAddSetting`、`handleQuickAddOutline`、`handlePinImprovement`）；同步定义 `AnalysisResult`、`OutlineItem` 类型接口替代 `any`；保留 [ai-analysis-improvements-and-pinning](file:///c:/Users/luo/Documents/trae_projects/noval_writer/.trae/specs/ai-analysis-improvements-and-pinning/spec.md) 的改进项分级与合并逻辑（参考 project_memory 的合并规则：biography 行级去重、attributes 关键字去重）
  - [x] SubTask 2.5: 新建 `src/components/PinnedCardsPanel.tsx`，合并 Editor.tsx 第 1073-1137 行（focusMode）与第 1391-1458 行（normalMode）重复的钉住卡片渲染逻辑；通过 `mode: 'focus' | 'normal'` prop 控制是否显示 `PushpinFilled` 图标
  - [x] SubTask 2.6: 新建 `src/components/AnalysisConfigModal.tsx`，提取 Editor.tsx 第 767-883 行的 `analysisConfigModal` JSX 变量为独立组件，按 spec 接口定义 props；消除同一 Modal 被渲染两次的反模式
  - [x] SubTask 2.7: 重构 [Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx)，调用上述 hooks 与组件，目标行数 400-500 行；保留路由参数解析、章节管理、字体设置、参考面板状态、AI 助手弹窗状态、TipTap editor 实例（onUpdate 仅设置 wordCount/dirty）、钉住卡片管理、专注模式 JSX、普通模式 JSX
  - [x] SubTask 2.8: 拆分完成后在 `frontend/` 执行 `git add -A && git commit -m "refactor(frontend): 拆分 Editor.tsx 巨型组件"`（commit 7af987e）
  - 验证：`npx tsc --noEmit` 通过；`npm run build` 成功；手动验证 Editor 自动保存、专注模式、AI 分析、钉住卡片、上次分析按钮等行为与重构前一致

## P1 类型安全与 API 治理

- [x] Task 3: API 超时分层
  - [x] SubTask 3.1: 重写 [api.ts](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/utils/api.ts)，创建 `crudApi`（baseURL `/api/v1`、timeout 15000）与 `aiApi`（baseURL `/api/v1`、timeout 120000）；抽取 `setupInterceptors(instance)` 函数共享 token 注入、401 处理、new-token 续期逻辑
  - [x] SubTask 3.2: 导出 `crudApi`（命名导出）与 `aiApi`，并将 `crudApi` 作为默认导出保持向后兼容
  - [x] SubTask 3.3: 在所有 AI 接口调用处将 `api.post('/ai/...')` 改为 `aiApi.post('/ai/...')`，共迁移 18 处（AIPanel.tsx 7 处、AiConfigPage.tsx 8 处、useAIAnalysis.ts 2 处、CharacterManagement.tsx 1 处）
  - 验证：CRUD 请求 15 秒超时生效；AI 请求 120 秒超时；401 仍触发 logout 跳转；tsc/build/test 全通过

- [x] Task 4: `error: any` 类型收敛
  - [x] SubTask 4.1: 新建 `src/utils/error.ts`，实现 `getErrorMessage(error: unknown, fallback: string): string` 与 `showError(error: unknown, fallback: string): void`（内部调用 antd `message.error`）
  - [x] SubTask 4.2: 全项目替换 `catch (error: any) { message.error(error.response?.data?.message || '...') }` 为 `catch (error) { showError(error, '...') }`，覆盖 13 个文件 49 处替换 + Editor.tsx 3 处后续补丁（共 52 处）
  - 验证：`grep -rn "catch (error: any)" frontend/src` 返回 0 处；`npx tsc --noEmit` 通过

## P2 交互与样式优化

- [x] Task 5: 工具栏响应式优化
  - [x] SubTask 5.1: 在 [Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx)（Task 2 拆分后）普通模式 Header 将次级按钮（世界观、大纲、人物、主角、AI 分析、上次分析、字体设置）收入 Ant Design `Dropdown` 的 `menu`，核心按钮（返回、章节列表、标题、AI 辅助、保存、专注模式）保持原位
  - [x] SubTask 5.2: 在 [index.css](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/index.css) 新增媒体查询 `@media (max-width: 1024px)`，为 Header 按钮文字标签添加 `.btn-label` 类，窄屏下 `display: none`
  - 验证：宽屏下显示全部按钮文字；窄屏下核心按钮仅图标，次级按钮收入 "更多" Dropdown；tsc 通过

- [x] Task 6: 浮动字数统计交互修复
  - [x] SubTask 6.1: 在 [Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx) 专注模式浮动字数统计容器追加 `floating-word-count` className（原 `focus-word-count` 本就无 `pointerEvents: 'none'`，`pointerEvents: 'none'` 实属 EnergyBar 容器，保留不动）
  - [x] SubTask 6.2: 在 [index.css](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/index.css) 新增 `.floating-word-count` 类：默认 `opacity: 0.5`，`:hover` 时 `opacity: 1`，`transition: opacity 0.2s ease-in-out`，`user-select: none; cursor: default`
  - 验证：tsc 通过；纯 CSS hover 方案已生效

- [x] Task 7: 提取 inline style 为 CSS 类，减少 `!important`
  - [x] SubTask 7.1: 在 [index.css](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/index.css) 新增组件级 class：`.page-layout`、`.page-header`、`.page-content`、`.card-base`、`.text-primary`、`.text-secondary`
  - [x] SubTask 7.2: 替换 Dashboard.tsx（9 处）、NovelDetail.tsx（13 处）、WorldViewPage.tsx（4 处）的页面级 inline style 为新 class
  - [x] SubTask 7.3: 治理非动画/非滚动条场景的 `!important`，移除 3 处（modal-content box-shadow、editor-page-header 提升特异性 2 处）；保留动画/滚动条/Select portal 覆写等必要 `!important`
  - 验证：`!important` 数量从 29 降至 28（净减 1，加上并行 Task 5 新增 1 处 btn-label，实际净减 3）；tsc 通过

- [x] Task 8: 键盘可访问性补全
  - [x] SubTask 8.1: 在 [Dashboard.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Dashboard.tsx) 作品卡片 `<Card>` 添加 `tabIndex={0}`、`role="button"`、`onKeyDown`（Enter/Space 触发 `onClick`）
  - [x] SubTask 8.2: 在 [NovelDetail.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/NovelDetail.tsx) 章节行 `div` 添加同样属性
  - 验证：键盘 Tab 能聚焦卡片，Enter/Space 触发跳转；tsc 通过

## P3 基础设施与统一性

- [x] Task 9: 统一子页面导航风格
  - [x] SubTask 9.1: 重构 [WorldViewPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/WorldViewPage.tsx)，移除 Sider + Menu 布局
  - [x] SubTask 9.2: 在 Header 内使用 Ant Design `Select` 切换世界观，创建/编辑/删除改为 Header 旁按钮 + Modal，与 [ProtagonistPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ProtagonistPage.tsx) 风格一致
  - 验证：WorldViewPage 与 ProtagonistPage 切换实体的交互方式一致；tsc 通过

- [x] Task 10: 全局 Error Boundary
  - [x] SubTask 10.1: 新建 `src/components/ErrorBoundary.tsx`，实现 React class component 形式的错误边界，捕获渲染异常并显示降级 UI（含"刷新页面"按钮）
  - [x] SubTask 10.2: 在 [App.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/App.tsx) 的 `<Router>` 内层包裹 `<ErrorBoundary>`
  - 验证：tsc 通过；ErrorBoundary 含 getDerivedStateFromError 与 componentDidCatch

- [x] Task 11: FireworksEffect 检查 `prefers-reduced-motion`
  - [x] SubTask 11.1: 在 [FireworksEffect.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/FireworksEffect.tsx) 的 useEffect 开头添加 `if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return`，跳过 canvas `requestAnimationFrame` 动画
  - 验证：tsc 通过；浏览器启用"减少动效"后烟花不渲染

- [x] Task 12: 字体 CDN 加载
  - [x] SubTask 12.1: 在 [index.html](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/index.html) 的 `<head>` 添加 Google Fonts preconnect（fonts.googleapis.com 与 fonts.gstatic.com crossorigin）
  - [x] SubTask 12.2: 添加 Google Fonts stylesheet 链接，加载 Inter（400/500/600/700）、Noto Sans SC（400/500/700）与 Noto Serif SC（400/700，FontSettingsPanel 需要）
  - 验证：tsc 通过；preconnect 在 stylesheet 之前

# Task Dependencies

- Task 1 → 所有后续任务（建立基准锚点）
- Task 2 → Task 5、Task 6、Task 7（Editor 拆分后再做交互/样式优化更安全）
- Task 2.4 依赖 Task 2.2、Task 2.3（useAIAnalysis 可能引用 useAutoSave 的 wordCount）
- Task 3 可与 Task 2 并行（独立修改 api.ts 与 AI 调用点，但 SubTask 3.3 中 useAIAnalysis 的修改需在 Task 2.4 完成后合并）
- Task 4 可与 Task 2 并行（纯类型收敛，不依赖 Editor 结构）
- Task 7 依赖 Task 2（Editor.tsx 拆分后再处理 inline style 更安全）
- Task 8-12 互相独立，可任意顺序或并行
