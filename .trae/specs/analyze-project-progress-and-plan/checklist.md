# Checklist

> 用于在实施阶段逐项验证。每完成一项打勾；未通过项需回到 tasks.md 新增修复任务。

## P0 阻塞修复

- [x] Dashboard "创建新作品" 按钮点击后弹出表单 Modal，而非提示"即将上线"
- [x] 创建作品 Modal 提交后，作品列表立即出现新作品
- [x] 点击作品卡片进入编辑器，若该作品无章节，自动创建第一章
- [x] Editor 在章节未加载（currentChapter 为 null）时不触发自动保存
- [x] Editor 内容未变更时，30s 定时器不发起网络请求
- [x] Editor 内容变更后，30s 内自动保存一次并提示成功
- [x] ProtagonistPage 能根据 novelId 正确加载 worldView 并显示主角列表

## P1 前后端契约对齐

- [x] CharacterManagement 列表加载成功（无 404）
- [x] CharacterManagement 创建/编辑/删除角色成功
- [x] OrganizationManagement 列表加载成功
- [x] OrganizationManagement 创建/编辑/删除组织成功
- [x] SettingManagement 列表加载成功
- [x] SettingManagement 创建/编辑/删除设定成功
- [x] OutlineManagement 列表加载成功
- [x] OutlineManagement 创建/编辑/删除大纲节点成功
- [x] ProtagonistManagement 列表加载成功（字段对齐后端）
- [x] ProtagonistManagement 创建/编辑/删除主角成功
- [x] ItemManagement 列表加载成功（字段对齐后端）
- [x] ItemManagement 创建/编辑/删除道具成功
- [x] CustomCardManagement 列表加载成功（字段对齐后端）
- [x] CustomCardManagement 创建/编辑/删除卡片成功
- [x] ProtagonistPage 三个 Tab 数据来源统一为 worldViewId

## P2 AI 辅助面板打通

- [x] AIPanel 润色功能调用 `POST /api/v1/ai/polish` 并展示结果
- [x] AIPanel 扩写功能调用 `POST /api/v1/ai/expand` 并展示结果
- [x] AIPanel 描写功能调用 `POST /api/v1/ai/describe` 并展示结果
- [x] AIPanel 词汇功能调用 `POST /api/v1/ai/vocabulary` 并展示结果
- [x] AIPanel 剧情构思调用 `POST /api/v1/ai/plot` 并展示结果
- [x] AIPanel 落笔点建议调用 `POST /api/v1/ai/hook` 并展示结果
- [x] 润色 Tab 提供 style 下拉选择
- [x] 扩写 Tab 提供 targetWords 输入
- [x] 落笔点 Tab 提供 position 下拉选择
- [x] 剧情构思自动注入当前章节前 2000 字作为 context
- [x] AI 建议可一键插入到编辑器

## P3 安全与质量

- [x] 用 A 用户 token 访问 B 用户的 novel 返回 403
- [x] 用 A 用户 token 访问 B 用户的 worldView/character 等返回 403
- [x] application.yml 中无明文 API Key，改为 `${DASHSCOPE_API_KEY}`
- [x] application.yml 中 jwt.secret 改为 `${JWT_SECRET}`
- [x] 无环境变量时后端启动失败并给出明确提示
- [x] CORS allowed-origins 可通过配置文件修改
- [x] `mvn test` 全部通过
- [x] `npm run test`（或前端测试命令）全部通过
- [x] 后端覆盖 AuthService、NovelService、NovelController 的测试
- [x] 前端覆盖 api.ts 拦截器、authStore 的测试

## P4 体验增强

- [ ] 编辑器选中文本时浮出工具栏（润色/扩写/描写/词汇）
- [ ] 浮动工具栏按钮点击触发对应 AI 功能
- [ ] 输入 @ 弹出角色/设定/道具搜索列表
- [ ] 选择引用项后插入 Mention 节点
- [ ] Novel 实体包含 dailyGoal 字段
- [ ] Dashboard 作品卡片显示今日字数与目标进度
- [ ] Editor 底部状态栏显示今日字数
- [ ] chapter_versions 表存在且有数据写入
- [ ] Editor 历史版本抽屉能列出历史版本
- [ ] 历史版本支持查看与回滚
- [ ] AI 流式端点 `/ai/polish/stream` 等存在并返回 SSE
- [ ] AIPanel 流式结果逐字渲染
- [ ] character_relations 表存在
- [ ] 角色关系图谱可视化展示
- [ ] AI 调用超过 50 次/天返回 429

## 文档与配置

- [x] [CONFIGURE_ENV.md](file:///c:/Users/luo/Documents/trae_projects/noval_writer/CONFIGURE_ENV.md) 包含 DASHSCOPE_API_KEY、JWT_SECRET、CORS 配置说明
- [x] [AGENTS.md](file:///c:/Users/luo/Documents/trae_projects/noval_writer/AGENTS.md) 与最终实现一致（如有偏差需更新）
- [x] [README.md](file:///c:/Users/luo/Documents/trae_projects/noval_writer/README.md) 启动步骤可跑通
