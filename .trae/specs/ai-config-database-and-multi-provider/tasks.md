# Tasks

- [x] Task 1: 提示词模板完全数据库化（后端）
  - [x] SubTask 1.1: `application.yml` 移除所有 `novel.ai.templates.*` 配置项
  - [x] SubTask 1.2: `PromptTemplateService.java` 移除所有 `@Value` 注入的模板字段
  - [x] SubTask 1.3: 在 `PromptTemplateService.java` 中定义 Java 常量作为默认模板
  - [x] SubTask 1.4: `initDefaultTemplates` 方法改用 Java 常量初始化，移除对 yml 的依赖
  - [x] SubTask 1.5: 确保提示词管理页面可查看和编辑所有 7 种类型模板

- [x] Task 2: AI 配置完全数据库化（后端）
  - [x] SubTask 2.1: `application.yml` 移除 `spring.ai.openai.*` 和 `novel.ai.default-provider` 配置项
  - [x] SubTask 2.2: `AiConfigService.java` 移除所有 `@Value` 注入字段
  - [x] SubTask 2.3: `AiConfigService.java` 定义 Java 常量作为默认配置值
  - [x] SubTask 2.4: `initDefaultConfig` 方法改为：数据库无配置时用 Java 常量创建默认配置，不再同步 yml
  - [x] SubTask 2.5: `getConfig` 方法改为返回 `isDefault=true` 的配置

- [x] Task 3: 多 AI 提供商支持（后端）
  - [x] SubTask 3.1: `AiConfig.java` 新增 `isDefault` 字段（Boolean，默认 false）
  - [x] SubTask 3.2: `AiConfigRepository.java` 新增 `findByIsDefaultTrue()` 方法
  - [x] SubTask 3.3: `AiConfigService.java` 新增 `getAllConfigs()` 返回所有配置
  - [x] SubTask 3.4: `AiConfigService.java` 新增 `setDefaultConfig(Long id)` 方法
  - [x] SubTask 3.5: `AiConfigService.java` 新增 `deleteConfig(Long id)` 方法
  - [x] SubTask 3.6: `AiConfigController.java` 新增 `GET /ai/configs`、`POST /ai/configs`、`PUT /ai/configs/{id}/default`、`DELETE /ai/configs/{id}`
  - [x] SubTask 3.7: `AiCallExecutor.java` 通过 `getConfig()` 使用默认配置

- [x] Task 4: 多 AI 提供商支持（前端）
  - [x] SubTask 4.1: `AiConfigPage.tsx` ConfigTab 改为提供商列表展示
  - [x] SubTask 4.2: 新增"添加提供商"按钮和表单
  - [x] SubTask 4.3: 每个提供商行有"编辑""设为默认""删除"操作
  - [x] SubTask 4.4: 默认提供商标记显示（Tag）
  - [x] SubTask 4.5: 编辑提供商时弹出表单回填数据

- [x] Task 5: 修复模型列表 Tab 交互问题
  - [x] SubTask 5.1: 根因：全局 axios 超时 1 小时 + Table 无分页导致卡死
  - [x] SubTask 5.2: 修复：ModelsTab 请求添加 30 秒超时 + Table 分页 + scroll 高度限制
  - [x] SubTask 5.3: 确保模型列表 Tab 可正常切换、加载、设置默认模型

# Task Dependencies
- Task 2 depends on Task 1（共享 application.yml 修改）
- Task 3 depends on Task 2（AiConfigService 改造）
- Task 4 depends on Task 3（前端依赖后端新端点）
- Task 5 可独立并行
