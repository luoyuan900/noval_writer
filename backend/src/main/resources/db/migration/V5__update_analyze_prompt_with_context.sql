-- V5: 更新章节分析 prompt 模板，新增前置章节与大纲上下文占位符
-- 对应 NovelAIService.FALLBACK_ANALYZE 的最新版本，使 DB 模板与硬编码回退保持一致。
-- 使用 dollar-quoting $prompt$ 避免内容中的单引号/双引号转义问题。

-- 更新已存在的默认章节分析模板（type='analyze' 且 user_id 为空）
UPDATE prompt_template
SET content = $prompt$你是一位资深小说编辑,请对以下章节内容进行结构化分析。
前置章节(用于理解剧情衔接):
{previousChapters}

大纲规划(用于校验本章节是否符合规划走向):
{outlineContext}

章节标题:{chapterTitle}
章节内容:
{chapterContent}

请严格按照以下 JSON 格式返回分析结果,只返回 JSON,不要任何其他文字,不要使用 markdown 代码块包裹:
{
  "chapterSummary": "章节内容评价,不超过500字",
  "characters": [
    {"name": "角色名", "description": "角色描述", "traits": "性格特征"}
  ],
  "settings": [
    {"name": "设定名", "description": "设定描述"}
  ],
  "outline": "章节大纲,不超过500字",
  "improvements": [
    {"level": "必改|建议|可选", "title": "简短标题", "detail": "详细说明"}
  ]
}

要求:
1. 只返回纯 JSON 字符串,不要包含任何 markdown 代码块标记(如 ```json)
2. 不要在 JSON 前后添加任何说明文字
3. characters 和 settings 数组可为空数组,但字段必须存在
4. 所有字符串值必须使用双引号,确保 JSON 格式合法
5. improvements 为改进建议数组,每项必须含 level(值为"必改""建议""可选"三选一)、title(简短标题)、detail(详细说明)
6. improvements 必须按优先级从高到低排列:必改 → 建议 → 可选
7. 必改项为必须修改的硬伤(逻辑错误、人设崩塌、前后矛盾等);建议项为提升质量的改进(节奏、描写、对话等);可选项为锦上添花的优化$prompt$,
    updated_at = NOW()
WHERE type = 'analyze' AND user_id IS NULL;

-- 若不存在（新环境），插入默认模板
INSERT INTO prompt_template (type, name, content, is_enabled, user_id, created_at, updated_at)
SELECT 'analyze', '默认章节分析模板', $prompt$你是一位资深小说编辑,请对以下章节内容进行结构化分析。
前置章节(用于理解剧情衔接):
{previousChapters}

大纲规划(用于校验本章节是否符合规划走向):
{outlineContext}

章节标题:{chapterTitle}
章节内容:
{chapterContent}

请严格按照以下 JSON 格式返回分析结果,只返回 JSON,不要任何其他文字,不要使用 markdown 代码块包裹:
{
  "chapterSummary": "章节内容评价,不超过500字",
  "characters": [
    {"name": "角色名", "description": "角色描述", "traits": "性格特征"}
  ],
  "settings": [
    {"name": "设定名", "description": "设定描述"}
  ],
  "outline": "章节大纲,不超过500字",
  "improvements": [
    {"level": "必改|建议|可选", "title": "简短标题", "detail": "详细说明"}
  ]
}

要求:
1. 只返回纯 JSON 字符串,不要包含任何 markdown 代码块标记(如 ```json)
2. 不要在 JSON 前后添加任何说明文字
3. characters 和 settings 数组可为空数组,但字段必须存在
4. 所有字符串值必须使用双引号,确保 JSON 格式合法
5. improvements 为改进建议数组,每项必须含 level(值为"必改""建议""可选"三选一)、title(简短标题)、detail(详细说明)
6. improvements 必须按优先级从高到低排列:必改 → 建议 → 可选
7. 必改项为必须修改的硬伤(逻辑错误、人设崩塌、前后矛盾等);建议项为提升质量的改进(节奏、描写、对话等);可选项为锦上添花的优化$prompt$,
       true, NULL, NOW(), NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM prompt_template WHERE type = 'analyze' AND user_id IS NULL
);
