# Tasks

- [x] Task 1: 专注模式新增"特效模式"开关与状态持久化
  - [x] SubTask 1.1: Editor.tsx 新增 `effectsEnabled` state，从 localStorage 读取初始值（key: `focus-mode-effects`），变更时写回
  - [x] SubTask 1.2: 专注模式浮动工具栏新增"特效模式"开关按钮（开关样式，开/关视觉区分），仅专注模式显示
  - [x] SubTask 1.3: 新增 `sessionWordCount` state（本次专注会话累计字数），进入专注模式/切换章节时重置为 0；编辑器 onUpdate 时累加新增字数（注意删除不扣减，避免来回增删刷烟花）
  - 验证：开关可切换，刷新后状态保留；进入/退出专注模式、切换章节时会话字数归零

- [x] Task 2: 聚气条组件（EnergyBar）
  - [x] SubTask 2.1: 新建 `frontend/src/components/EnergyBar.tsx`，接收 `wordCount` props，渲染一条进度条
  - [x] SubTask 2.2: 实现颜色阶段逻辑：
    - 0-99 字：灰阶（`linear-gradient(#888,#ccc)`）
    - 100-999 字：从灰阶过渡到单色青绿（饱和度按比例 0→100%）
    - ≥1000 字：彩色多色渐变（`linear-gradient(90deg, #ff6b6b, #f7d046, #6bcf7f, #4d9de0, #b06bcf)`）
  - [x] SubTask 2.3: 进度条宽度 = `min(wordCount / 1000, 1) * 100%`（满 1000 字即满条，之后保持满条彩色）
  - [x] SubTask 2.4: 在专注模式编辑区上方插入 EnergyBar（仅 effectsEnabled 时显示），样式与深色背景协调
  - 验证：打字时进度条增长；100/1000 字时颜色阶段切换正确

- [x] Task 3: 烟花特效组件（FireworksEffect）
  - [x] SubTask 3.1: 新建 `frontend/src/components/FireworksEffect.tsx`，使用 canvas 实现一次性烟花粒子动画（多发射点 + 粒子扩散 + 重力下坠 + 淡出）
  - [x] SubTask 3.2: 组件接收 `trigger` 计数 props，每次 `trigger` 增加时播放一次动画，约 1.8 秒后自动清理
  - [x] SubTask 3.3: 父层以 `position: fixed; inset: 0; pointer-events: none; z-index: 1100` 覆盖编辑区，不阻挡输入
  - [x] SubTask 3.4: Editor.tsx 中监听 `sessionWordCount`：每当 `sessionWordCount > 0 && sessionWordCount % 1000 === 0` 且本次未触发过该里程碑时，增加 `fireworksTrigger`
  - 验证：达到 1000/2000/3000 字时各触发一次烟花；连续打字不重复触发同一里程碑

- [x] Task 4: 字体颜色渐变（TipTap Mark 扩展）
  - [x] SubTask 4.1: 新建 `frontend/src/components/GradientTextExtension.ts`，定义 TipTap Mark 扩展 `GradientColor`，attributes: `group`（数字，表示第几组 100 字）
  - [x] SubTask 4.2: 在 Editor.tsx 的 useEditor extensions 中注册该 Mark（始终注册，通过 effectsEnabled 控制是否应用；关闭时清除已有 mark）
  - [x] SubTask 4.3: 编辑器 onUpdate 时，若 effectsEnabled，计算当前新增字所属组号 `Math.floor((sessionWordCount - 1) / 100)`，对本次新增字应用 `setMark(GradientColor, { group })`
  - [x] SubTask 4.4: 在 index.css 中为 `[data-group]` 按 group 计算 HSL 颜色（hue = group * 30 % 360），通过 CSS 变量或 inline style 渲染
  - [x] SubTask 4.5: 关闭特效模式或退出专注模式时，调用 `editor.commands.unsetMark(GradientColor)` 清除所有渐变 mark
  - 验证：特效模式下新输入的字按 100 字一组渐变着色；关闭后文字恢复默认色

- [x] Task 5: AI 辅助功能改为半透明弹窗
  - [x] SubTask 5.1: 新建 `frontend/src/components/AIAssistantModal.tsx`，使用 antd Modal，配置 `centered`、`footer={null}`、自定义 mask 与 body 样式（rgba 背景 + backdrop-filter: blur）
  - [x] SubTask 5.2: Modal 内渲染原 AIPanel 组件（保留 Tab 与功能）
  - [x] SubTask 5.3: Editor.tsx 将原 `aiDrawerVisible` 替换为 `aiAssistantModalVisible`，AI 辅助按钮改为打开 Modal
  - [x] SubTask 5.4: 专注模式与普通模式均使用同一 Modal 入口
  - 验证：点击 AI 辅助按钮弹出居中半透明弹窗；关闭后编辑器布局不变；AIPanel 功能正常

- [x] Task 6: AI 分析过程炫酷界面
  - [x] SubTask 6.1: 新建 `frontend/src/components/AIAnalysisModal.tsx`，包含两个内部状态分支：`loading` 与 `result`
  - [x] SubTask 6.2: loading 分支：半透明全屏 Modal，渲染旋转光环（多层 conic-gradient 旋转）、粒子动画、进度条、渐变文字"正在分析章节内容…"
  - [x] SubTask 6.3: 在 index.css 中添加相关 keyframes（rotate、pulse、shimmer、gradientText）
  - [x] SubTask 6.4: Editor.tsx 中 `handleAnalyzeChapter` 改为：打开 AIAnalysisModal（loading 态），请求返回后切换到 result 态
  - 验证：点击 AI 分析后弹出炫酷加载界面，结果返回后切换到结算页

- [x] Task 7: AI 分析结果结算弹窗（游戏化）
  - [x] SubTask 7.1: AIAnalysisModal 的 result 分支：半透明弹窗 + 毛玻璃，两栏并排布局
  - [x] SubTask 7.2: 左栏（区块一）：顶部"章节评价"卡片（带评分样式徽章），下方"章节大纲"卡片
  - [x] SubTask 7.3: 右栏（区块二）：角色列表卡片（每项含 name/description/traits + "快速添加"按钮）+ 设定列表卡片（每项 + "快速添加"按钮）
  - [x] SubTask 7.4: 弹窗入场动画（淡入 + scale 0.95→1），通过 CSS class 或 framer-motion 实现
  - [x] SubTask 7.5: 当当前章节无大纲且 AI 返回大纲时，显示"一键添加大纲"按钮，复用现有 `handleAddOutline` 逻辑
  - [x] SubTask 7.6: "快速添加"按钮复用现有 `handleQuickAddCharacter` / `handleQuickAddSetting` 逻辑，按钮点击后显示成功反馈（绿色对勾或 message.success）
  - [x] SubTask 7.7: 弹窗底部"关闭"按钮 + 支持 ESC 关闭
  - 验证：分析结果以游戏化双栏弹窗展示；快速添加角色/设定/大纲功能正常；ESC/关闭按钮可关闭

- [x] Task 8: 移除原 AI Drawer 与清理
  - [x] SubTask 8.1: 移除 Editor.tsx 中 `aiDrawerVisible` 相关 Drawer 渲染（普通模式）
  - [x] SubTask 8.2: 移除 Editor.tsx 中 `analysisDrawerVisible` 相关 Drawer 渲染与 Drawer 内 loading/结果展示
  - [x] SubTask 8.3: 保留 `analysisResult`、`analysisModel`、`analysisCustomRequirement` 等状态供新 Modal 使用
  - 验证：编译无未使用变量警告；原 Drawer 不再渲染

# Task Dependencies
- Task 2、Task 3、Task 4 依赖 Task 1（特效开关与会话字数）
- Task 6、Task 7 可并行开发，但 Task 7 依赖 Task 6 的 Modal 容器
- Task 8 应在 Task 5、Task 6、Task 7 完成后执行，避免渲染冲突
