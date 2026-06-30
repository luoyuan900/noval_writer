# AI 小说写作工具 -- 前端修稿/重构实施计划

## 概述

基于前端审阅报告，对本项目进行系统性重构。核心目标：拆分巨型组件、统一设计系统、提升类型安全和可访问性。

**重要勘误：** 审阅报告中称 `AIPanel.tsx` 为死代码，经验证**不正确** -- `AIAssistantModal.tsx` 第 3 行导入并渲染了 `<AIPanel />`，两者是包裹关系，不应删除。

---

## 步骤 0：Git 基准提交（前置）

**目的：** 在所有改动之前建立可回滚的安全锚点，使后续修改可被 git 追踪和 diff。

**操作：**
```bash
cd c:\Users\luo\Documents\trae_projects\noval_writer\frontend
git add -A
git commit -m "chore: 基准代码提交 - 重构前快照"
```

---

## 步骤 1（P0）：拆分 Editor.tsx 巨型组件

**当前问题：** `src/pages/Editor.tsx` 共 1578 行，约 35 个 `useState`、12 个 `useRef`、15 个 `useEffect`，承载 8+ 独立职责。钉住卡片渲染逻辑重复两次（focusMode 第 1073-1137 行和 normalMode 第 1391-1458 行），`analysisConfigModal` JSX 变量被引用两次。

### 1.1 新建 `src/theme/colors.ts` 统一色板常量

从 Editor.tsx 第 38-47 行提取 COLORS 对象，作为所有组件的单一来源。

```typescript
export const COLORS = {
  bg: '#353849',
  bgDark: '#2e303f',
  cardBg: '#3a3d4f',
  border: '#42454f',
  textPrimary: '#e8e8ec',
  textSecondary: '#9ca0b0',
  textTertiary: '#6c6f7e',
  primary: '#63938c',
  accent: '#eb35d0',
} as const
```

**修改文件：** `src/pages/Editor.tsx`（第 38-47 行删除）、`src/components/ReferencePanel.tsx`（第 53-61 行删除）、`src/components/FontSettingsPanel.tsx`（第 40-46 行删除），均改为 `import { COLORS } from '../theme/colors'`

### 1.2 新建 `src/hooks/useAutoSave.ts`

提取状态和逻辑：`saving`、`saveStatus`、`lastSavedAt`、`dirty`、`skipSaveOnContentChange` ref、`saveChapter` 函数、自动保存 30 秒定时器 useEffect、beforeunload useEffect、`formatLastSaved` 辅助函数。

接口：
```typescript
interface UseAutoSaveOptions {
  currentChapter: Chapter | null
  editor: Editor | null
  novelId: string
  chapterId: string
}
interface UseAutoSaveReturn {
  saving: boolean
  saveStatus: 'idle' | 'saving' | 'saved'
  lastSavedAt: Date | null
  dirty: boolean
  wordCount: number
  setDirty: (v: boolean) => void
  setWordCount: (n: number) => void
  saveChapter: () => Promise<void>
  skipSaveRef: React.MutableRefObject<boolean>
  formatLastSaved: (date: Date | null) => string
  updateChapterAndChapters: (content: string, wordCount: number) => void
}
```

### 1.3 新建 `src/hooks/useFocusMode.ts`

提取状态和逻辑：`focusMode`、`effectsEnabled`、`sessionWordCount`、`fireworksTrigger`、6 个 ref（`prevTextLenRef`、`skipSessionAccumulateRef`、`sessionWordCountRef`、`focusModeRef`、`effectsEnabledRef`、`lastFireworksMilestoneRef`），以及全部相关 useEffect（ESC 退出、localStorage 持久化、ref 同步、会话重置、烟花触发、渐变 mark 清理）。

接口：
```typescript
interface UseFocusModeOptions {
  editor: Editor | null
}
interface UseFocusModeReturn {
  focusMode: boolean
  setFocusMode: React.Dispatch<React.SetStateAction<boolean>>
  effectsEnabled: boolean
  setEffectsEnabled: React.Dispatch<React.SetStateAction<boolean>>
  sessionWordCount: number
  fireworksTrigger: number
  handleTextUpdate: (textLength: number) => void
}
```

### 1.4 新建 `src/hooks/useAIAnalysis.ts`

提取 13 个 AI 分析相关状态、模型列表加载 useEffect、以及全部分析函数（`openAnalysisConfig`、`buildPreviousChaptersText`、`buildOutlineContextText`、`handleAnalyzeChapter`、`handleViewLastAnalysis`、`handleQuickAddCharacter`、`handleQuickAddSetting`、`handleQuickAddOutline`、`handlePinImprovement`）。

**同步定义类型接口，消除 `any`：**
```typescript
interface AnalysisResult {
  chapterSummary: string
  characters: Array<{ name: string; description: string; traits: string }>
  settings: Array<{ name: string; description: string }>
  outline: string
  improvements?: Array<{ level: string; title: string; detail: string }>
}

interface OutlineItem {
  id: number
  arcNumber: number
  arcTitle?: string
  summary?: string
  plotPoints?: string
}
```

### 1.5 新建 `src/components/PinnedCardsPanel.tsx`

合并 focusMode 和 normalMode 中重复的钉住卡片渲染逻辑为一个组件。差异（普通卡片是否显示 `PushpinFilled` 图标）通过 `mode: 'focus' | 'normal'` prop 控制。

```typescript
interface PinnedCardsPanelProps {
  pinnedCards: PinnedCard[]
  onUnpin: (cardId: string) => void
  mode: 'focus' | 'normal'
}
```

### 1.6 新建 `src/components/AnalysisConfigModal.tsx`

提取 Editor.tsx 第 767-883 行的 `analysisConfigModal` JSX 变量为独立组件，消除同一 Modal 被渲染两次的反模式。

```typescript
interface AnalysisConfigModalProps {
  open: boolean
  onCancel: () => void
  onAnalyze: () => void
  chapters: Chapter[]
  currentChapter: Chapter | null
  analysisModel: string | undefined
  setAnalysisModel: (v: string | undefined) => void
  analysisCustomRequirement: string
  setAnalysisCustomRequirement: (v: string) => void
  selectedChapterIds: number[]
  setSelectedChapterIds: (ids: number[]) => void
  includeOutline: boolean
  setIncludeOutline: (v: boolean) => void
  outlineAvailable: boolean
  outlineList: OutlineItem[]
  aiModelList: AiModel[]
  modelInputMode: 'select' | 'manual'
  setModelInputMode: (m: 'select' | 'manual') => void
}
```

### 1.7 重构后 Editor.tsx 预期结构

从 1578 行缩减到约 400-500 行：
- 路由参数 + 章节管理状态 + 加载逻辑
- 字体设置状态 + localStorage 持久化
- 参考面板状态、AI 助手弹窗状态
- TipTap editor 实例（onUpdate 仅设置 wordCount/dirty，不处理专注逻辑）
- 调用自定义 hooks：`useAutoSave`、`useFocusMode`、`useAIAnalysis`
- 钉住卡片管理（`handlePinCard`、`handleUnpinCard`，约 15 行）
- 专注模式 JSX（约 100 行）+ 普通模式 JSX（约 150 行）

**新建文件：** `src/theme/colors.ts`、`src/hooks/useAutoSave.ts`、`src/hooks/useFocusMode.ts`、`src/hooks/useAIAnalysis.ts`、`src/components/PinnedCardsPanel.tsx`、`src/components/AnalysisConfigModal.tsx`

**修改文件：** `src/pages/Editor.tsx`、`src/components/ReferencePanel.tsx`、`src/components/FontSettingsPanel.tsx`

---

## 步骤 2（P1）：API 超时分层

**当前问题：** `src/utils/api.ts` 第 6 行 `timeout: 3600000`（1 小时），所有请求共用，网络异常时用户等待过久。

**修改文件：** `src/utils/api.ts`

**方案：** 创建分层 axios 实例，共享拦截器。

```typescript
// CRUD 请求实例（15秒超时）-- 默认导出，保持向后兼容
const crudApi = axios.create({ baseURL: '/api/v1', timeout: 15000 })

// AI 请求实例（120秒超时）
const aiApi = axios.create({ baseURL: '/api/v1', timeout: 120000 })

// 共享拦截器（token 注入 + 401 处理 + new-token 续期）
function setupInterceptors(instance: AxiosInstance) { ... }

export { crudApi, aiApi }
export default crudApi
```

**后续调整：** 在所有 AI 接口调用处将 `api.post('/ai/...')` 改为 `aiApi.post('/ai/...')`。涉及：`src/components/AIPanel.tsx`、`src/hooks/useAIAnalysis.ts`、`src/pages/AiConfigPage.tsx`

---

## 步骤 3（P1）：`error: any` 类型收敛

**当前问题：** 全项目约 61 处 `catch (error: any)`。

### 3.1 新建 `src/utils/error.ts`

```typescript
import { message } from 'antd'

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const resp = (error as { response: { data?: { message?: string } } }).response
    return resp?.data?.message || fallback
  }
  return fallback
}

export function showError(error: unknown, fallback: string) {
  message.error(getErrorMessage(error, fallback))
}
```

### 3.2 逐步替换

将所有 `catch (error: any) { message.error(error.response?.data?.message || '...') }` 替换为 `catch (error) { showError(error, '...') }`。涉及全项目约 15 个文件，按出现频次：`AiConfigPage.tsx`(12)、`Editor.tsx`/hooks(9)、`CharacterManagement.tsx`(4)、`AIPanel.tsx`(6) 等。

---

## 步骤 4（P2）：工具栏响应式优化

**当前问题：** Editor 普通模式 Header 有 12 个按钮，窄屏溢出。

**修改文件：** `src/pages/Editor.tsx`（步骤 1 拆分后）、`src/index.css`

**方案：**
- 核心按钮始终可见：返回、章节列表、标题、AI 辅助、保存、专注模式
- 次级按钮收入 Dropdown：世界观、大纲、人物、主角、AI 分析、上次分析、字体设置
- 新增 CSS class，在 `max-width: 1024px` 以下隐藏按钮文字标签仅保留图标

---

## 步骤 5（P2）：浮动字数统计交互修复

**当前问题：** 专注模式浮动字数统计 `pointerEvents: 'none'` 但绑定了 `onMouseEnter`/`onMouseLeave`，hover 事件永远不触发。

**修改文件：** `src/pages/Editor.tsx`、`src/index.css`

**方案：** 移除 `pointerEvents: 'none'`，改为纯 CSS 方案：默认 `opacity: 0.5`，hover 时 `opacity: 1`，`user-select: none; cursor: default` 防止误选。

---

## 步骤 6（P2）：提取 inline style 为 CSS 类，减少 `!important`

**当前问题：** `index.css` 有 15+ 处 `!important`；几乎所有组件通过 inline style 控制样式，与 CSS 变量脱节。

**修改策略：**

### 6.1 在 `src/index.css` 新增组件级 CSS class

```css
.page-layout { min-height: 100vh; background: var(--bg-base); }
.page-header { background: rgba(53,56,73,0.85); backdrop-filter: blur(20px); ... }
.page-content { padding: 32px 24px; background: var(--bg-base); }
.card-base { background: var(--bg-elevated); border-color: var(--border-base); }
.text-primary { color: var(--text-primary); }
.text-secondary { color: var(--text-secondary); }
```

### 6.2 逐步替换 inline style

优先处理 Dashboard、NovelDetail、WorldViewPage 等页面，最后处理 Editor.tsx（已拆分后更安全）。

### 6.3 消除 `!important`

利用 Ant Design `ConfigProvider` 的 `components.Select`/`components.Modal` 主题 token 覆盖替代强制 CSS。保留动画/滚动条类的 `!important`（CSS 变量覆写 Ant Design 的标准做法）。

---

## 步骤 7（P2）：键盘可访问性补全

**修改文件：** `src/pages/Dashboard.tsx`、`src/pages/NovelDetail.tsx`

**方案：** 为 Dashboard 作品卡片 `<Card>` 添加 `tabIndex={0}`、`role="button"`、`onKeyDown`（Enter/Space 触发 click）；为 NovelDetail 章节行 `div` 添加同样属性。

---

## 步骤 8（P3）：统一子页面导航风格

**当前问题：** WorldViewPage 使用 Sider+Menu 切换世界观，ProtagonistPage 使用 Select 下拉，交互不一致。

**修改文件：** `src/pages/WorldViewPage.tsx`

**方案：** 统一为 ProtagonistPage 的 Select 方案（更轻量，移动端友好），移除 Sider 和 Menu，在 Header 内用 Select 切换世界观，创建/编辑/删除改为 Header 旁按钮 + Modal。

---

## 步骤 9（P3）：全局 Error Boundary

**新建文件：** `src/components/ErrorBoundary.tsx`

**修改文件：** `src/App.tsx` -- 在 `<Router>` 内层包裹 `<ErrorBoundary>`

---

## 步骤 10（P3）：FireworksEffect 检查 `prefers-reduced-motion`

**当前问题：** `index.css` 的 `@media (prefers-reduced-motion: reduce)` 只影响 CSS 动画，不影响 canvas `requestAnimationFrame`。

**修改文件：** `src/components/FireworksEffect.tsx`

**方案：** 在 useEffect 开头添加 `window.matchMedia('(prefers-reduced-motion: reduce)').matches` 检查，匹配则直接跳过动画。

---

## 步骤 11（P3）：字体 CDN 加载

**当前问题：** `index.css` 声明了 Inter、Noto Sans SC 等字体但 `index.html` 无 CDN `<link>`，Windows 默认无 Inter 字体会 fallback。

**修改文件：** `index.html`

**方案：** 在 `<head>` 添加 Google Fonts preconnect 和 stylesheet 链接。

---

## 实施顺序与依赖关系

| 优先级 | 步骤 | 新建文件 | 修改文件 | 依赖 |
|--------|------|----------|----------|------|
| 前置 | 0 Git 基准 | -- | -- | 无 |
| P0 | 1 拆分 Editor | 6 | 3 | 步骤 0 |
| P1 | 2 API 超时 | -- | api.ts + AI 文件 | 步骤 0 |
| P1 | 3 error: any 收敛 | 1 | 全项目 ~15 文件 | 步骤 0 |
| P2 | 4 工具栏响应式 | -- | Editor + index.css | 步骤 1 |
| P2 | 5 浮动字数修复 | -- | Editor + index.css | 步骤 1 |
| P2 | 6 CSS 类提取 | -- | index.css + 全部页面 | 步骤 1（优先） |
| P2 | 7 键盘可访问性 | -- | Dashboard + NovelDetail | 无 |
| P3 | 8 导航统一 | -- | WorldViewPage | 无 |
| P3 | 9 Error Boundary | 1 | App.tsx | 无 |
| P3 | 10 reduced-motion | -- | FireworksEffect | 无 |
| P3 | 11 字体 CDN | -- | index.html | 无 |

**关键路径：** 步骤 0 → 步骤 1 → 步骤 4/5/6。步骤 2 和步骤 3 可与步骤 1 并行。步骤 7-11 互相独立，可任意顺序。

---

## 验证方式

每个步骤完成后：
1. `npx tsc --noEmit` -- 类型检查通过
2. `npm run build` -- 构建成功
3. `npm test` -- 现有测试通过
4. 手动验证对应页面功能（Dashboard、Editor、NovelDetail 等）
5. 步骤 0 和步骤 1 完成后各执行一次 `git commit`
