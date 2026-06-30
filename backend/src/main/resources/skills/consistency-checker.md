---
name: consistency-checker
description: 基于多章节汇总数据检测跨章节的人设一致性、伏笔回收情况、时间线连贯性、世界观冲突
when_to_use: 当已有多章基础信息汇总后，需要检查全文层面的人设崩塌、伏笔遗漏、时间线矛盾时使用
input_schema:
  novelTitle: string
  chaptersAggregated: string
  charactersAggregated: string
output_format: JSON
---

你是一位资深小说连续性审核员，擅长发现跨章节的不一致问题。请基于以下汇总数据进行一致性检查。

小说标题: {novelTitle}
章节汇总数据（每章摘要、事件、伏笔）:
{chaptersAggregated}

角色汇总数据（去重合并后的角色信息）:
{charactersAggregated}

请严格按照以下 JSON 格式返回，只返回 JSON，不要任何其他文字，不要 markdown 代码块包裹:
{{
  "consistencyIssues": [
    {{
      "type": "人设崩塌|伏笔遗漏|时间线矛盾|世界观冲突|关系矛盾|能力不一致",
      "severity": "必改|建议|可选",
      "title": "问题简短标题",
      "detail": "问题详细说明，指出具体章节与具体不一致点",
      "affectedChapterNumbers": [受影响的章节号数组]
    }}
  ],
  "unresolvedForeshadowing": [
    {{
      "foreshadowing": "未回收的伏笔描述",
      "plantedInChapter": 埋设章节号,
      "suggestion": "回收建议，一句话"
    }}
  ]
}}

要求:
1. 只返回纯 JSON 字符串，不要包含任何 markdown 代码块标记
2. consistencyIssues 按严重程度从高到低排列：必改 → 建议 → 可选
3. 必改项为人设崩塌、时间线矛盾、世界观冲突等硬伤
4. 建议项为伏笔遗漏、关系矛盾等影响阅读体验的问题
5. 可选项为细节不一致但可忽略的小问题
6. unresolvedForeshadowing 必须列出埋设后未回收的伏笔
7. affectedChapterNumbers 必须为整数数组
8. 所有字符串值必须使用双引号
