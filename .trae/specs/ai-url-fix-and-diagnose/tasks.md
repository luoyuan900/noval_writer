# Tasks

- [x] Task 1: 修复 base-url 配置（移除末尾 `/v1`）
  - [x] SubTask 1.1: 修改 `application.yml` 中 `spring.ai.openai.base-url` 为 `https://dashscope.aliyuncs.com/compatible-mode`
  - [x] SubTask 1.2: 修改 `AiConfigService.java` 中 `@Value` 默认值为 `https://dashscope.aliyuncs.com/compatible-mode`
  - [x] SubTask 1.3: 修改 `SpringAIConfig.java` 中 `@Value` 默认值为 `https://dashscope.aliyuncs.com/compatible-mode`
  - [x] SubTask 1.4: 在 `AiConfigService.initDefaultConfig()` 的同步逻辑中，检测旧 base-url（含 `/v1` 后缀）并自动更新为新值

- [x] Task 2: 配置日志文件输出
  - [x] SubTask 2.1: 在 `application.yml` 中添加 `logging.file.name: logs/ai-novel-writer.log`
  - [x] SubTask 2.2: 配置日志文件滚动策略（按天，保留 7 天，单文件 10MB）
  - [x] SubTask 2.3: 确认日志文件编码为 UTF-8（`logging.charset.file: UTF-8`）

- [x] Task 3: 增强后端诊断接口
  - [x] SubTask 3.1: 修改 `AiConfigController.diagnose()` 方法，返回完整请求 URL、请求体、响应状态码、响应头、响应体
  - [x] SubTask 3.2: 在诊断接口中打印实际请求的完整 URL 到日志
  - [x] SubTask 3.3: 确认诊断接口通过 JWT 认证可正常访问（无需修改 SecurityConfig，前端携带 token 即可）

- [x] Task 4: 前端 AI 配置页面增加诊断功能
  - [x] SubTask 4.1: 在 `AiConfigPage.tsx` 配置 Tab 中增加"诊断"按钮和模型选择输入框
  - [x] SubTask 4.2: 调用 `GET /api/v1/ai/diagnose?model={model}` 接口（通过 api 实例携带 JWT）
  - [x] SubTask 4.3: 展示诊断结果（成功/失败状态、请求 URL、HTTP 状态码、响应体），使用 Modal 或 Card 展示
  - [x] SubTask 4.4: 诊断结果中的 URL、响应体等使用等宽字体展示，便于阅读

- [x] Task 5: 调整写作页面编辑区域宽度
  - [x] SubTask 5.1: 修改 `Editor.tsx` 中编辑器容器的宽度样式，改为窗口宽度的 80%（`width: 80vw` 或 `max-width: 80%` + 居中）
  - [x] SubTask 5.2: 确保编辑器随窗口大小动态自适应（使用 CSS 响应式或 vw 单位）
  - [x] SubTask 5.3: 在小屏幕（< 768px）上，编辑器宽度至少占窗口的 95%（媒体查询）

- [x] Task 6: 编译验证
  - [x] SubTask 6.1: 后端 `mvn compile` 通过
  - [x] SubTask 6.2: 前端 `npm run build` 通过

# Task Dependencies
- Task 4 依赖 Task 3（前端调用后端诊断接口）
- Task 6 依赖 Task 1-5 全部完成
