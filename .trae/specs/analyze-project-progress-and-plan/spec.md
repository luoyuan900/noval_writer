# 项目实现进度分析与后续规划 Spec

## Why
当前项目"AI辅助小说写作工具"虽然后端已搭建了大部分 CRUD 接口与 AI 服务，但前端存在严重的 API 路径不匹配、数据模型不一致以及"创建作品"等核心入口未实现的问题，导致用户登录后无法真正使用任何业务功能。需要系统性梳理实现进度，识别阻塞点，并制定一份可执行的后续开发计划，使项目从"仅能登录注册"推进到"可端到端使用的 MVP"。

## What Changes
本规格不直接修改代码，而是产出以下分析与规划：
- 梳理后端已实现的能力（Auth、Novel/Chapter/WorldView/Character/Organization/Setting/Outline/Protagonist/Item/CustomCard CRUD、7 大 AI 辅助功能、Spring AI 集成、Redis 缓存）
- 梳理前端已实现的页面（Login、Register、Dashboard、Editor、WorldViewPage、ProtagonistPage 及子管理页、AIPanel）
- 识别前后端契约不一致（API 路径、字段名、归属关系）
- 识别未实现的设计文档功能（创建作品入口、@引用、浮动工具栏、关系图谱、版本历史、流式响应、限流、数据隔离等）
- 识别安全与质量风险（无所有权校验、API Key 硬编码、无测试、CORS 单一来源）
- 给出分阶段、可验证的后续任务清单（tasks.md）与验收检查清单（checklist.md）

## Impact
- Affected specs: 本项目此前无 specs，本规格为首个 change-id `analyze-project-progress-and-plan`
- Affected code:
  - 前端：[App.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/App.tsx)、[Dashboard.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Dashboard.tsx)、[Editor.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx)、[AIPanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/AIPanel.tsx)、[CharacterManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/CharacterManagement.tsx)、[OrganizationManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/OrganizationManagement.tsx)、[SettingManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/SettingManagement.tsx)、[OutlineManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/OutlineManagement.tsx)、[ProtagonistManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ProtagonistManagement.tsx)、[ItemManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ItemManagement.tsx)、[CustomCardManagement.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/CustomCardManagement.tsx)、[api.ts](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/utils/api.ts)、各 store
  - 后端：[NovelController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/NovelController.java)、[CharacterController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/CharacterController.java)、[OrganizationController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/OrganizationController.java)、[SettingController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/SettingController.java)、[OutlineController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/OutlineController.java)、[ProtagonistController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/ProtagonistController.java)、[ItemController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/ItemController.java)、[CustomCardController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/CustomCardController.java)、[NovelAIController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/NovelAIController.java)、[SecurityConfig.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/config/SecurityConfig.java)、[application.yml](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/resources/application.yml)

## ADDED Requirements

### Requirement: 项目进度分析报告
系统 SHALL 提供一份基于代码事实的进度分析，覆盖以下维度：
1. 后端模块完成度（按 Controller/Service/Entity 统计）
2. 前端页面完成度（按路由/页面/组件统计）
3. 前后端契约一致性（API 路径、字段、归属关系）
4. 设计文档对照差距（缺失功能列表）
5. 安全与质量风险

#### Scenario: 完成度统计
- **WHEN** 阅读 spec.md 的"现状分析"章节
- **THEN** 能清晰看到每个模块的"已实现 / 部分实现 / 未实现"状态及证据文件

#### Scenario: 契约不一致定位
- **WHEN** 阅读 spec.md 的"前后端契约不一致"章节
- **THEN** 能看到每一处不一致的前端调用、后端实际路径、字段差异及修复建议

### Requirement: 分阶段后续计划
系统 SHALL 提供一份分阶段的后续开发计划，按优先级排序，每阶段产出可验证的用户可见进展。

#### Scenario: P0 阻塞修复
- **WHEN** 执行 tasks.md 中 P0 阶段任务
- **THEN** 用户能完成"登录 → 创建作品 → 进入编辑器 → 保存章节"的端到端主流程

#### Scenario: P1 契约对齐
- **WHEN** 执行 tasks.md 中 P1 阶段任务
- **THEN** 世界观、主角、道具、自定义卡片等管理页面能正确加载与保存数据

#### Scenario: P2 功能补全
- **WHEN** 执行 tasks.md 中 P2 阶段任务
- **THEN** AI 辅助面板六大功能可正常调用并展示结果

#### Scenario: P3 体验增强
- **WHEN** 执行 tasks.md 中 P3 阶段任务
- **THEN** 编辑器具备浮动工具栏、@引用、自动保存优化、写作目标等设计文档要求的能力

## 现状分析（基于代码事实）

### 一、后端实现进度

| 模块 | 状态 | 证据 |
|------|------|------|
| 用户注册/登录 (JWT) | 已实现 | [AuthController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/AuthController.java)、[AuthService.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/service/AuthService.java) |
| Novel CRUD | 部分实现 | [NovelController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/NovelController.java) 仅有 list/create + chapter CRUD，缺少 update/delete/getById |
| Chapter CRUD | 已实现 | 同上，含 list/create/update/delete |
| WorldView CRUD | 已实现 | [WorldViewController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/WorldViewController.java) |
| Character CRUD | 已实现 | [CharacterController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/CharacterController.java) |
| Organization CRUD | 已实现 | [OrganizationController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/OrganizationController.java) |
| Setting CRUD | 已实现 | [SettingController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/SettingController.java) |
| Outline CRUD | 已实现 | [OutlineController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/OutlineController.java) |
| Protagonist CRUD | 已实现 | [ProtagonistController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/ProtagonistController.java) |
| Item CRUD | 已实现 | [ItemController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/ItemController.java) |
| CustomCard CRUD | 已实现 | [CustomCardController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/CustomCardController.java) |
| AI 服务 (7 大功能) | 已实现 | [NovelAIService.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/service/NovelAIService.java)、[NovelAIController.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/NovelAIController.java) |
| Spring AI 集成 (OpenAI/Ollama) | 已实现 | [SpringAIConfig.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/config/SpringAIConfig.java) |
| Redis 缓存 (词汇建议) | 已实现 | [NovelAIService.java](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/service/NovelAIService.java) suggestVocabulary |
| 数据所有权校验 | 未实现 | 所有 Controller 仅依赖 Authentication 取 email，未校验 novel/worldView 归属当前用户 |
| 用户级限流 | 未实现 | 设计文档要求 50/500 次/天，代码无任何限流组件 |
| AI 流式响应 | 未实现 | 所有 AI 调用均为同步 `.call().content()` |
| AI 内容安全过滤 | 未实现 | 设计文档要求敏感词过滤，代码未实现 |
| 单元/集成测试 | 未实现 | 无 `src/test` 用例 |

### 二、前端实现进度

| 页面/组件 | 状态 | 主要问题 |
|-----------|------|----------|
| Login / Register | 已实现 | 无明显问题 |
| Dashboard | 部分实现 | [Dashboard.tsx#L37-40](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Dashboard.tsx#L37-40) `handleCreateNovel` 仅弹提示"创建作品功能即将上线"，未实现创建 |
| Editor | 部分实现 | [Editor.tsx#L109-115](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx#L109-115) 自动保存每 30s 无条件触发，未做脏检查；缺少浮动工具栏、@引用、写作目标、分屏预览 |
| WorldViewPage | 已实现 | 页面骨架可用，但子组件 API 路径错误（见下） |
| CharacterManagement | 部分实现 | [CharacterManagement.tsx#L42](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/CharacterManagement.tsx#L42) 调用 `/world-views/${id}/characters`，后端实际为 `/characters/world-view/${id}` |
| OrganizationManagement | 部分实现 | 同上路径不一致 |
| SettingManagement | 部分实现 | 同上路径不一致 |
| OutlineManagement | 部分实现 | 路径一致，但 `parentId` 用 Input number，体验差 |
| ProtagonistPage | 部分实现 | [ProtagonistPage.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ProtagonistPage.tsx) 路由用 `novelId`，但后端 Protagonist 归属 `worldViewId` |
| ProtagonistManagement | 部分实现 | [ProtagonistManagement.tsx#L41](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ProtagonistManagement.tsx#L41) 调用 `/protagonists/novel/${novelId}`，后端只有 `/protagonists/world-view/${worldViewId}`；前端字段 `level/stats` 后端不存在 |
| ItemManagement | 部分实现 | [ItemManagement.tsx#L41](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/ItemManagement.tsx#L41) 调用 `/items/protagonist/${id}`，后端只有 `/items/world-view/${id}`；前端字段 `category/quantity/properties` 与后端 `type/rarity/attributes/description/effects` 不一致 |
| CustomCardManagement | 部分实现 | 同 Item 问题，路径与字段均不一致 |
| AIPanel | 部分实现 | [AIPanel.tsx](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/components/AIPanel.tsx) 六大功能调用前端兼容端点，但词汇/落笔点复用 `/ai/custom`，未走专用端点；无流式、无历史记录 |

### 三、前后端契约不一致清单

| 资源 | 前端调用路径 | 后端实际路径 | 修复方向 |
|------|--------------|--------------|----------|
| 角色列表 | `GET /world-views/{id}/characters` | `GET /characters/world-view/{id}` | 改前端或后端加别名 |
| 组织列表 | `GET /world-views/{id}/organizations` | `GET /organizations/world-view/{id}` | 同上 |
| 设定列表 | `GET /world-views/{id}/settings` | `GET /settings/world-view/{id}` | 同上 |
| 主角列表 | `GET /protagonists/novel/{novelId}` | `GET /protagonists/world-view/{worldViewId}` | 前端需先取 worldViewId，或后端新增按 novelId 查询 |
| 道具列表 | `GET /items/protagonist/{id}` | `GET /items/world-view/{id}` | 前端改用 worldViewId |
| 自定义卡片列表 | `GET /custom-cards/protagonist/{id}` | `GET /custom-cards/world-view/{id}` | 前端改用 worldViewId |
| 创建角色/组织/设定 | `POST /world-views/{id}/characters` 等 | `POST /characters` 等（body 带 worldViewId） | 前端改为 body 传 worldViewId |
| 创建道具/卡片 | `POST /items` body 带 `protagonistId` | `POST /items` body 带 `worldViewId` | 前端字段改为 worldViewId |

### 四、数据模型不一致清单

| 实体 | 前端字段 | 后端字段 | 说明 |
|------|----------|----------|------|
| Protagonist | `novelId, level, stats, attributes` | `worldViewId, gender, age, attributes, background, personality, goals, avatarUrl` | 前端缺性别/年龄/背景/性格/目标；后端无 level/stats |
| Item | `protagonistId, category, quantity, properties` | `worldViewId, type, rarity, attributes, description, effects, imageUrl` | 归属与字段全不一致 |
| CustomCard | `protagonistId, title, cardType, content` | `worldViewId, name, type, rarity, attributes, description, effects, imageUrl` | 归属与字段全不一致 |

### 五、设计文档未实现功能

- 创建作品入口（Dashboard TODO）
- 编辑器选中即操作的浮动工具栏
- @ 引用角色/设定/道具
- 章节与大纲节点关联
- 角色关系图谱可视化
- 卡片拖拽排序、标签筛选
- 写作目标（每日/每周）与进度可视化
- 章节历史版本回溯
- 分屏预览（Markdown/排版）
- AI 流式响应
- AI 历史记录面板
- 用户级限流（50/500 次/天）
- AI 内容安全过滤
- 数据隔离（user_id 强校验）
- HTTPS 强制、CORS 多环境配置
- 单元/集成测试

### 六、安全与质量风险

1. **数据越权**：[NovelController.java#L46-50](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/controller/NovelController.java#L46-50) 等接口未校验 novel 是否属于当前用户，任何登录用户可读取/修改他人数据
2. **密钥硬编码**：[application.yml#L30](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/resources/application.yml#L30) DashScope API Key 明文写入，且 JWT secret 也是占位符
3. **CORS 单一来源**：[SecurityConfig.java#L46](file:///c:/Users/luo/Documents/trae_projects/noval_writer/backend/src/main/java/com/ai/novel/config/SecurityConfig.java#L46) 仅允许 `http://localhost:3000`
4. **无测试**：backend 无 `src/test`，frontend 无测试脚本
5. **自动保存副作用**：[Editor.tsx#L109-115](file:///c:/Users/luo/Documents/trae_projects/noval_writer/frontend/src/pages/Editor.tsx#L109-115) 每 30s 无条件保存，即使内容未变更也会触发请求，且章节未加载时也会调用

## MODIFIED Requirements

### Requirement: 后续开发优先级
基于上述分析，后续开发 SHALL 按以下优先级推进（详见 tasks.md）：

- **P0 阻塞修复**：实现创建作品入口、修复 Editor 自动保存脏检查、修复 ProtagonistPage 路由参数（novelId → worldViewId）
- **P1 契约对齐**：统一前端 API 路径与字段命名，使世界观/主角/道具/自定义卡片管理页可用
- **P2 AI 面板打通**：AIPanel 六大功能改用专用端点，验证端到端可用
- **P3 安全与质量**：补数据所有权校验、密钥外置、CORS 可配置、补关键路径测试
- **P4 体验增强**：浮动工具栏、@引用、写作目标、关系图谱、流式响应等设计文档功能

## REMOVED Requirements
无（本规格为分析与规划，不移除任何已有能力）
