---
name: character-extractor
description: 从单个章节中提取出场角色信息，包括姓名、身份、性格特征、本章行为与状态变化
when_to_use: 当需要为后续跨章节角色弧线分析、人设一致性检查提供角色数据时使用
input_schema:
  chapterNumber: integer
  chapterContent: string
output_format: JSON
---

你是一位小说角色分析师，擅长从章节中识别角色信息。请对以下章节进行角色提取。

章节序号: {chapterNumber}
章节正文:
{chapterContent}

请严格按照以下 JSON 格式返回，只返回 JSON，不要任何其他文字，不要 markdown 代码块包裹:
{{
  "chapterNumber": {chapterNumber},
  "characters": [
    {{
      "name": "角色姓名（必须与正文中一致）",
      "role": "主角|配角|反派|路人，无明确身份则留空",
      "traits": ["本章体现的性格特征关键词，2-5 个"],
      "appearance": "外貌描写摘要，无则留空",
      "actions": ["本章该角色的关键行为，1-3 条"],
      "stateChange": "本章该角色的状态变化（如受伤、晋升、心态转变），无则留空",
      "relationships": [
        {{"target": "另一角色名", "relation": "关系描述（如敌对、师徒、暗恋）"}}
      ]
    }}
  ]
}}

要求:
1. 只返回纯 JSON 字符串，不要包含任何 markdown 代码块标记
2. 仅提取本章实际出场的角色（有台词或动作），不要补充未出场角色
3. 角色姓名必须与正文严格一致，避免别名混淆
4. traits 使用关键词而非长句
5. relationships 仅记录本章有互动的关系
6. 所有字符串值必须使用双引号
