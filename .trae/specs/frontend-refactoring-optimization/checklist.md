# Checklist

> 验证规则：每个 checkpoint 须通过代码审查或手动验证确认。每完成一个步骤后，按 [frontend-refactoring-plan.md](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/.trae/documents/frontend-refactoring-plan.md) "验证方式" 章节，依次执行 `npx tsc --noEmit`、`npm run build`、`npm test`，并手动验证对应页面功能。

## P0 前置与核心拆分

- [x] Task 1 完成：`git log -1` 显示 "chore: 基准代码提交 - 重构前快照"（commit 3cda664），工作区干净
- [x] `src/theme/colors.ts` 文件存在，导出 `COLORS` 常量（含 bg/bgDark/cardBg/border/textPrimary/textSecondary/textTertiary/primary/accent 字段）
- [x] [Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx) 不再本地定义 COLORS 对象，改为 `import { COLORS } from '../theme/colors'`
- [x] [ReferencePanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/ReferencePanel.tsx) 不再本地定义 COLORS 对象，改为 import
- [x] [FontSettingsPanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/FontSettingsPanel.tsx) 不再本地定义 COLORS 对象，改为 import
- [x] `src/hooks/useAutoSave.ts` 文件存在，导出 `useAutoSave` 函数，返回接口包含 saving/saveStatus/lastSavedAt/dirty/wordCount/setDirty/setWordCount/saveChapter/skipSaveRef/formatLastSaved/updateChapterAndChapters
- [x] useAutoSave 保留 30 秒自动保存定时器、beforeunload 监听、脏检查（dirty && currentChapter 才保存）、章节未加载跳过等行为
- [x] `src/hooks/useFocusMode.ts` 文件存在，导出 `useFocusMode` 函数，返回接口包含 focusMode/setFocusMode/effectsEnabled/setEffectsEnabled/sessionWordCount/fireworksTrigger/handleTextUpdate
- [x] useFocusMode 保留 ESC 退出、localStorage 持久化、ref 同步、会话重置、烟花触发、渐变 mark 清理等行为
- [x] `src/hooks/useAIAnalysis.ts` 文件存在，导出 `useAIAnalysis` 函数与 `AnalysisResult`、`OutlineItem` 类型接口
- [x] useAIAnalysis 中无 `any` 类型注解（分析结果、大纲项均使用强类型接口）
- [x] useAIAnalysis 保留 `handleQuickAddCharacter` 的合并逻辑（biography 行级去重、attributes 关键字去重，参考 project_memory）
- [x] `src/components/PinnedCardsPanel.tsx` 文件存在，接受 `pinnedCards`、`onUnpin`、`mode: 'focus' | 'normal'` props
- [x] Editor.tsx 中不再存在重复的钉住卡片 JSX 块（focusMode 与 normalMode 共用 `<PinnedCardsPanel />`）
- [x] `src/components/AnalysisConfigModal.tsx` 文件存在，接受 spec 定义的完整 props 接口
- [x] Editor.tsx 中 `analysisConfigModal` JSX 变量被 `<AnalysisConfigModal />` 替代，同一 Modal 不再被渲染两次
- [x] [Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx) 行数从 1578 缩减至 539 行（接近 400-500 行目标，略超 39 行因保留专注模式工具栏内联 Tooltip/Button）
- [x] Editor.tsx 主文件结构符合 spec：路由参数、章节管理、字体设置、参考面板状态、AI 助手弹窗状态、TipTap editor 实例、三个 hooks 调用、钉住卡片管理、专注模式 JSX、普通模式 JSX
- [x] `npx tsc --noEmit` 通过
- [x] `npm run build` 成功
- [x] `npm test` 通过（12 个测试全部通过，现有测试无回归）
- [ ] 手动验证 Editor：自动保存（30s 触发，无内容时不触发）、专注模式（ESC 退出、烟花触发）、AI 分析（模型选择、自定义需求、改进项分级与钉住）、钉住卡片（focus 与 normal 模式行为一致）、上次分析按钮、参考面板均正常 —— 需人工浏览器验证
- [x] Task 2 完成后 `git log` 显示 "refactor(frontend): 拆分 Editor.tsx 巨型组件"（commit 7af987e）

## P1 类型安全与 API 治理

- [x] [api.ts](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/utils/api.ts) 创建 `crudApi`（timeout 15000）与 `aiApi`（timeout 120000）两个 axios 实例
- [x] api.ts 抽取 `setupInterceptors(instance)` 函数，共享 token 注入、401 处理、new-token 续期逻辑
- [x] api.ts 默认导出仍为 crudApi（向后兼容）
- [x] api.ts 命名导出 `crudApi` 与 `aiApi`
- [x] [AIPanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/AIPanel.tsx) AI 调用改用 `aiApi`（7 处）
- [x] `src/hooks/useAIAnalysis.ts` AI 调用改用 `aiApi`（2 处）
- [x] [AiConfigPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/AiConfigPage.tsx) AI 调用改用 `aiApi`（8 处）
- [x] `src/utils/error.ts` 文件存在，导出 `getErrorMessage(error: unknown, fallback: string): string` 与 `showError(error: unknown, fallback: string): void`
- [x] `getErrorMessage` 对带 `response.data.message` 的 axios 错误返回后端 message，对非标准错误返回 fallback
- [x] 全项目 `catch (error: any)` 写法已替换为 `catch (error)` + `showError(error, '...')`（Grep 验证 0 处匹配）
- [x] 重点文件已替换：AiConfigPage.tsx（12 处）、AIPanel.tsx（6 处）、CharacterManagement.tsx（4 处）、Editor.tsx（3 处补丁）、其他管理页与 Login/Register 等
- [x] `npx tsc --noEmit` 通过
- [x] `npm run build` 成功

## P2 交互与样式优化

- [x] [Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx) 普通模式 Header 次级按钮（世界观、大纲、人物、主角、AI 分析、上次分析、字体设置）已收入 Dropdown
- [x] 核心按钮（返回、章节列表、标题、AI 辅助、保存、专注模式）保持原位可见
- [x] [index.css](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/index.css) 新增 `@media (max-width: 1024px)` 媒体查询，窄屏下 `.btn-label` 类 `display: none`
- [ ] 视口宽度 > 1024px 时核心与次级按钮均显示图标 + 文字 —— 需人工浏览器验证
- [ ] 视口宽度 ≤ 1024px 时核心按钮仅图标，次级按钮收入 "更多" Dropdown —— 需人工浏览器验证
- [x] Editor 专注模式浮动字数统计容器追加 `floating-word-count` className（原 `focus-word-count` 本就无 `pointerEvents: 'none'`；`pointerEvents: 'none'` 属 EnergyBar 容器，保留不动）
- [x] index.css 新增 `.floating-word-count` 类：默认 `opacity: 0.5`，`:hover` 时 `opacity: 1`，`transition: opacity 0.2s ease-in-out`，`user-select: none; cursor: default`
- [ ] 鼠标悬停浮动字数统计时透明度过渡生效（手动验证）—— 需人工浏览器验证
- [x] index.css 新增 `.page-layout`、`.page-header`、`.page-content`、`.card-base`、`.text-primary`、`.text-secondary` 等组件级 class
- [x] [Dashboard.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Dashboard.tsx)（9 处）、[NovelDetail.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/NovelDetail.tsx)（13 处）、[WorldViewPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/WorldViewPage.tsx)（4 处）页面级 inline style 已替换为新 class
- [x] 非动画/非滚动条场景的 `!important` 数量下降（29 → 28，含并行 Task 5 新增 1 处 btn-label，实际净减 3）
- [x] 动画与滚动条类的 `!important` 保留（CSS 变量覆写 Ant Design 的标准做法）
- [ ] 页面视觉无回归（手动对比 Dashboard、NovelDetail、WorldViewPage、Editor）—— 需人工浏览器验证
- [x] [Dashboard.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Dashboard.tsx) 作品卡片 `<Card>` 添加 `tabIndex={0}`、`role="button"`、`onKeyDown`（Enter/Space 触发 onClick）
- [x] [NovelDetail.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/NovelDetail.tsx) 章节行 `div` 添加 `tabIndex={0}`、`role="button"`、`onKeyDown`
- [ ] 键盘 Tab 能聚焦作品卡片与章节行，Enter/Space 触发跳转（手动验证）—— 需人工浏览器验证

## P3 基础设施与统一性

- [x] [WorldViewPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/WorldViewPage.tsx) 移除 Sider + Menu 布局
- [x] WorldViewPage Header 内使用 Ant Design `Select` 切换世界观
- [x] WorldViewPage 创建/编辑/删除改为 Header 旁按钮 + Modal
- [ ] WorldViewPage 与 [ProtagonistPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ProtagonistPage.tsx) 切换实体交互方式一致（手动对比验证）—— 需人工浏览器验证
- [x] `src/components/ErrorBoundary.tsx` 文件存在，实现 React class component 形式错误边界
- [x] ErrorBoundary 捕获渲染异常并显示降级 UI（含"刷新页面"按钮）
- [x] [App.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/App.tsx) 在 `<Router>` 内层包裹 `<ErrorBoundary>`
- [ ] 人为抛出渲染错误时显示降级 UI，不白屏（手动验证）—— 需人工浏览器验证
- [x] [FireworksEffect.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/FireworksEffect.tsx) useEffect 开头检查 `window.matchMedia('(prefers-reduced-motion: reduce)').matches`，匹配时跳过 canvas 动画
- [ ] 浏览器 DevTools 启用"减少动效"模拟后，烟花动画不渲染（手动验证）—— 需人工浏览器验证
- [x] [index.html](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/index.html) `<head>` 添加 Google Fonts preconnect（fonts.googleapis.com 与 fonts.gstatic.com crossorigin）
- [x] index.html 添加 Google Fonts stylesheet 链接，加载 Inter（400/500/600/700）、Noto Sans SC（400/500/700）与 Noto Serif SC（400/700，FontSettingsPanel 需要）
- [ ] 浏览器 Network 面板显示字体加载请求，CSS 中 `font-family: 'Inter', 'Noto Sans SC', ...` 生效（手动验证）—— 需人工浏览器验证

## 最终全局验证

- [x] `npx tsc --noEmit` 全项目通过，无类型错误（exit code 0）
- [x] `npm run build` 成功，无构建错误（3242 模块转换成功，11.78s）
- [x] `npm test` 通过，现有测试无回归（12/12 通过：authStore 7 + api 5）
- [x] 全项目 `grep -rn "catch (error: any)" frontend/src` 返回 0 处
- [x] AIPanel.tsx 仍存在且被 AIAssistantModal.tsx 导入使用（未被误删，第 3 行 `import AIPanel from './AIPanel'`）
- [x] Editor.tsx 行数为 539 行（接近 400-500 行目标区间，略超 39 行因保留专注模式工具栏内联 Tooltip/Button 组合）
- [ ] 手动端到端验证：登录 → Dashboard 创建作品 → 进入 Editor 编辑 → 自动保存 → 进入专注模式 → AI 分析 → 钉住改进项 → 切换章节 → 退出登录，全流程无回归 —— 需人工浏览器验证

## 备注

**需人工浏览器验证的项目（共 9 项）**：所有涉及"手动验证"的 checkpoint 均需在浏览器中实际操作确认。代码层面、类型层面、构建层面、单元测试层面的验证已全部通过。建议在浏览器中：
1. 启动 frontend dev server（`npm run dev`）与 backend
2. 执行上述端到端流程
3. 验证响应式（窄屏下工具栏收纳）
4. 验证键盘可访问性（Tab + Enter/Space）
5. 验证动效偏好（DevTools Rendering 面板启用 prefers-reduced-motion）
6. 验证字体加载（Network 面板）
