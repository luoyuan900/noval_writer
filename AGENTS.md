# AI Agents 配置文档

本文档描述了AI辅助小说写作工具中使用的AI代理系统和配置。

## 概述

本项目使用 **Spring AI** 框架集成AI模型，提供多种AI辅助写作功能。AI代理的设计遵循"辅助而非替代"的原则，所有AI输出作为建议呈现，作者拥有最终决策权。

## AI提供商配置

### 支持的AI模型

| 提供商 | 类型 | 模型 | 用途 |
|--------|------|------|------|
| OpenAI (DashScope) | 云端API | qwen3-max-2026-01-23 | 高质量文本生成、润色（阿里云通义千问） |
| Ollama | 本地模型 | llama3 | 低成本、隐私保护的本地推理 |

### 配置方式

```yaml
# application.yml
spring:
  ai:
    # OpenAI配置（实际使用阿里云DashScope兼容接口）
    openai:
      api-key: ${DASHSCOPE_API_KEY}
      base-url: https://dashscope.aliyuncs.com/compatible-mode/v1
      chat:
        options:
          model: qwen3-max-2026-01-23
          temperature: 0.7
          max-tokens: 4096
    
    # Ollama配置（本地模型）
    ollama:
      base-url: http://localhost:11434
      chat:
        options:
          model: llama3
          temperature: 0.7

novel:
  ai:
    default-provider: openai  # 或 ollama
```

### 获取API Key

**阿里云 DashScope (通义千问)**:
1. 访问 https://dashscope.console.aliyun.com/
2. 开通 DashScope 服务
3. 创建 API Key
4. 将 API Key 配置到 `application.yml` 或环境变量 `DASHSCOPE_API_KEY`

**Ollama 本地模型**:
1. 安装 Ollama: https://ollama.ai/download
2. 拉取模型: `ollama pull llama3`
3. 启动服务: `ollama serve`

---

## API端点总览

### 前端兼容端点（用于前端AIPanel组件）

| 端点 | 方法 | 功能 | 参数 |
|------|------|------|------|
| `/api/v1/ai/providers` | GET | 获取可用提供商 | 无 |
| `/api/v1/ai/content/polish` | POST | 内容润色 | `content`, `style` |
| `/api/v1/ai/chapter/continue` | POST | 章节续写 | `existingContent`, `continuationLength` |
| `/api/v1/ai/worldview/create` | POST | 世界观描写 | `description` |
| `/api/v1/ai/plot/suggest` | POST | 剧情建议 | `currentSituation` |
| `/api/v1/ai/custom` | POST | 自定义Prompt | `prompt`, `provider` |

### 专用端点（用于特定功能）

| 端点 | 方法 | 功能 | 参数 |
|------|------|------|------|
| `/api/v1/ai/polish` | POST | 句子润色 | `text`, `style`, `genre` |
| `/api/v1/ai/expand` | POST | 单句扩写 | `text`, `style`, `targetWords` |
| `/api/v1/ai/describe` | POST | 描写辅助 | `object` |
| `/api/v1/ai/vocabulary` | POST | 词汇建议 | `word` |
| `/api/v1/ai/plot` | POST | 剧情构思 | `context`, `outline` |
| `/api/v1/ai/hook` | POST | 落笔点建议 | `position` |

---

## AI代理类型详解

### 1. 润色代理 (Polish Agent)

**功能**: 对选中文本进行风格优化

**Prompt模板**:
```
你是一位资深小说编辑，请对以下句子进行润色优化。
要求:保持原意不变，优化表达，风格:{style}
当前作品类型:{genre}
待润色句子:{text}
请提供3个不同版本的润色结果，每个版本单独编号。
```

**参数**:
- `text`: 待润色的文本
- `style`: 写作风格 (简洁/华丽/紧张/温馨/幽默/balanced)
- `genre`: 作品类型 (玄幻/都市/言情/科幻等)

**API**: `POST /api/v1/ai/polish` 或 `POST /api/v1/ai/content/polish`

**示例请求**:
```json
{
  "text": "他走进了房间。",
  "style": "华丽",
  "genre": "玄幻"
}
```

**示例响应**:
```json
{
  "polishedContent": "1. 他缓步踏入房间，烛火摇曳，在墙壁上投下诡异的影子。\n2. 他推开房门，一股陈旧的霉味扑面而来，昏暗的光线中隐约可见满地的狼藉。\n3. 房门在他身后吱呀一声合上，他站定，目光如炬地扫视着这个陌生的空间。"
}
```

---

### 2. 扩写代理 (Expand Agent)

**功能**: 将简短句子扩展为更丰富的描写

**Prompt模板**:
```
你是一位小说写作助手，请将以下简短句子扩展为更丰富的描写。
要求:保持作者原有风格，仅扩展选中部分，目标字数约{targetWords}字。
当前章节风格:{style}
待扩写句子:{text}
请提供扩展后的完整段落。
```

**参数**:
- `text`: 待扩写的文本
- `style`: 当前章节风格 (normal/简洁/华丽)
- `targetWords`: 目标字数 (默认200)

**API**: `POST /api/v1/ai/expand` 或 `POST /api/v1/ai/chapter/continue`

**示例请求**:
```json
{
  "text": "天空下起了雨。",
  "style": "normal",
  "targetWords": "200"
}
```

---

### 3. 描写代理 (Describe Agent)

**功能**: 基于五感提供描写建议

**Prompt模板**:
```
你是一位小说描写专家，请基于五感为以下对象提供描写建议。
对象:{object}
请分别从视觉、听觉、嗅觉、味觉、触觉五个维度提供描写建议，每个维度提供2-3个句子。
```

**参数**:
- `object`: 待描写的对象 (角色/场景/物品)

**API**: `POST /api/v1/ai/describe` 或 `POST /api/v1/ai/worldview/create`

**示例请求**:
```json
{
  "object": "一座古老的寺庙"
}
```

**示例响应**:
```json
{
  "description": "视觉: 寺庙的青砖黛瓦在阳光下泛着岁月的光泽，门楣上的匾额字迹斑驳，却依稀可见'古刹'二字...\n听觉: 风铃在檐角轻轻摇曳，发出清脆的叮当声，远处传来僧人诵经的低沉嗓音...\n嗅觉: 空气中弥漫着檀香的气息，混合着古木的沉香...\n味觉: ...\n触觉: ..."
}
```

---

### 4. 词汇代理 (Vocabulary Agent)

**功能**: 提供词汇替换建议

**Prompt模板**:
```
请为以下词汇提供同义词、近义词和反义词建议。
词汇:{word}
请标注词汇的常用程度，并提供中文成语/俗语替换建议。
```

**参数**:
- `word`: 待优化的词汇

**API**: `POST /api/v1/ai/vocabulary`

**缓存策略**: 
- 使用Redis缓存词汇建议结果
- 缓存时间: 3600秒 (1小时)
- 缓存Key格式: `vocabulary:{word}`

---

### 5. 剧情代理 (Plot Agent)

**功能**: 提供剧情发展方向建议

**Prompt模板**:
```
你是一位小说剧情顾问，请基于当前内容提供剧情发展方向建议。
当前章节前2000字:{context}
大纲节点:{outline}
请提供3-5个可能的剧情发展方向，每个建议50-100字，不生成正文。
```

**参数**:
- `context`: 当前章节内容 (最多2000字)
- `outline`: 大纲节点信息

**API**: `POST /api/v1/ai/plot` 或 `POST /api/v1/ai/plot/suggest`

**上下文注入**:
- 自动读取当前章节前2000字
- 自动注入大纲节点信息
- 自动关联世界观设定

---

### 6. 落笔点代理 (Hook Agent)

**功能**: 提供章节切入点建议

**Prompt模板**:
```
请为当前章节提供切入点建议。
章节位置:{position}
请提供3种不同的开头/过渡/结尾方式，每种方式提供具体的切入点描述。
```

**参数**:
- `position`: 章节位置 (开头/过渡/结尾)

**API**: `POST /api/v1/ai/hook`

**建议类型**:
- **开头建议**: 场景切入、对话切入、内心独白等
- **过渡建议**: 章节间衔接方案
- **结尾建议**: 悬念结尾、情感高潮、场景收束等

---

### 7. 自定义代理 (Custom Agent)

**功能**: 执行自定义Prompt

**API**: `POST /api/v1/ai/custom`

**参数**:
- `prompt`: 自定义Prompt内容
- `provider`: AI提供商 (可选，默认使用配置的默认提供商)

**示例请求**:
```json
{
  "prompt": "请为我的玄幻小说设计一个独特的魔法体系",
  "provider": "openai"
}
```

---

## 上下文管理

### 上下文注入策略

AI代理在执行时会自动注入以下上下文:

1. **章节上下文**: 当前章节前2000字内容
2. **世界观设定**: 相关的世界观信息
3. **角色信息**: 涉及的角色卡片信息
4. **大纲节点**: 当前章节对应的大纲节点
5. **作品类型**: 小说类型和风格

### 上下文裁剪

- 最大章节长度: 2000字
- 超长内容自动裁剪，保留最关键信息
- 使用Redis缓存上下文，避免重复传输

---

## 缓存策略

### Redis缓存配置

```yaml
novel:
  ai:
    context:
      cache-ttl: 3600  # 缓存过期时间(秒)
```

### 缓存使用场景

1. **词汇建议**: 相同词汇的建议缓存1小时
2. **上下文缓存**: 章节上下文缓存，减少重复读取
3. **响应缓存**: 相同输入的AI响应缓存(可选)

---

## 限流与成本控制

### 用户级限流

建议配置:
- **免费用户**: 50次/天
- **付费用户**: 500次/天

### Token控制

```yaml
spring:
  ai:
    openai:
      chat:
        options:
          max-tokens: 4096  # 单次请求最大Token数
```

---

## 错误处理

### 常见错误

| 错误类型 | 原因 | 处理方式 |
|----------|------|----------|
| API Key无效 | 未配置或配置错误 | 检查环境变量或配置文件 |
| 模型不可用 | 提供商服务异常 | 切换到备用提供商 |
| 请求超时 | 网络或模型响应慢 | 增加超时时间或使用本地模型 |
| Token超限 | 输入过长 | 自动裁剪上下文 |

### 错误响应示例

```json
{
  "error": "Provider not available",
  "message": "OpenAI API key not configured",
  "suggestion": "Please set DASHSCOPE_API_KEY environment variable"
}
```

---

## 最佳实践

### 1. 选择合适的AI提供商

- **高质量需求**: 使用阿里云 DashScope (qwen3-max)
- **隐私保护**: 使用 Ollama 本地模型
- **成本控制**: 优先使用本地模型，关键场景使用云端API

### 2. Prompt优化

- 明确指定风格和类型
- 提供足够的上下文
- 使用具体的参数而非模糊描述

### 3. 结果处理

- AI输出作为建议，不直接替换原文
- 提供多个版本供作者选择
- 保留作者修改的权利

---

## API调用示例

### JavaScript/TypeScript

```typescript
// 润色文本
const polishText = async (text: string, style: string) => {
  const response = await fetch('/api/v1/ai/polish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, style, genre: '玄幻' })
  });
  return response.json();
};

// 扩写文本
const expandText = async (text: string, targetWords: number) => {
  const response = await fetch('/api/v1/ai/expand', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, style: 'normal', targetWords })
  });
  return response.json();
};

// 获取可用提供商
const getProviders = async () => {
  const response = await fetch('/api/v1/ai/providers');
  return response.json();
  // 返回: { openai: true, ollama: false }
};
```

### Java

```java
// 使用NovelAIService
@Autowired
private NovelAIService novelAIService;

// 润色文本
String polished = novelAIService.polishText("他走进了房间。", "华丽", "玄幻");

// 扩写文本
String expanded = novelAIService.expandText("天空下起了雨。", "normal", 200);

// 使用指定提供商
String result = novelAIService.callWithProvider("ollama", "自定义Prompt");

// 检查提供商可用性
boolean available = novelAIService.isProviderAvailable("openai");
```

---

## 监控与日志

### 建议监控指标

1. **API调用次数**: 每日/每小时调用统计
2. **响应时间**: 平均响应时间监控
3. **错误率**: 失败请求比例
4. **Token消耗**: Token使用量统计
5. **缓存命中率**: Redis缓存效率

### 日志记录

建议记录:
- 请求时间戳
- 提供商类型
- 请求参数(脱敏)
- 响应时间
- 错误信息(如有)

---

## 未来扩展

### 计划支持的AI提供商

- Azure OpenAI
- Google Vertex AI
- Anthropic Claude (通过Spring AI未来版本)
- DeepSeek
- 其他国内模型

### 计划功能

- 流式响应(Streaming)
- 多轮对话支持
- AI角色扮演
- 自动大纲生成
- 智能续写建议

---

## 参考资料

- [Spring AI官方文档](https://docs.spring.io/spring-ai/reference/)
- [阿里云DashScope文档](https://help.aliyun.com/document_detail/2712195.html)
- [通义千问API文档](https://help.aliyun.com/document_detail/2400395.html)
- [Ollama文档](https://ollama.ai/docs)
- [项目设计文档](./ai-novel-writing-design/ai-novel-writing-design.html)

---

## 更新日志

| 版本 | 日期 | 更新内容 |
|------|------|----------|
| 1.0.0 | 2026-06-21 | 初始版本，集成Spring AI框架 |
| 1.1.0 | 2026-06-21 | 重构为纯Spring AI实现，删除旧适配器模式 |
| - | - | 支持阿里云DashScope (通义千问) 和 Ollama |
| - | - | 实现7大AI辅助功能 |
| - | - | Redis缓存优化 |
| - | - | 前端兼容API端点 |

---

**注意**: 本文档描述的AI代理系统遵循"辅助而非替代"的核心原则，旨在帮助作者提升创作效率和质量，而非替代作者的创造性工作。