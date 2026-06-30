package com.ai.novel.agent.skill;

import lombok.Data;

import java.util.Map;

/**
 * Skill 定义 POJO：从 .md 文件的 YAML frontmatter + Markdown 正文解析而来。
 *
 * 字段说明：
 *  - name: Skill 唯一标识（同时作为 function name）
 *  - description: Skill 功能描述（提供给 AI 用于 function calling 决策）
 *  - whenToUse: 使用时机说明
 *  - inputSchema: 输入参数 schema（字段名 -> 类型，如 "chapterContent" -> "string"）
 *  - outputFormat: 输出格式（如 JSON）
 *  - promptTemplate: Prompt 模板正文，含 {placeholders} 占位符
 *  - filePath: 源文件绝对路径
 */
@Data
public class SkillDefinition {

    private String name;

    private String description;

    private String whenToUse;

    /**
     * 输入参数 schema：字段名 -> 类型字符串（string/integer/boolean 等）。
     */
    private Map<String, String> inputSchema;

    private String outputFormat;

    /**
     * Prompt 模板正文（Markdown 部分）。
     * 含 {placeholder} 单花括号占位符；JSON 字面花括号用 {{ }} 转义。
     */
    private String promptTemplate;

    /**
     * 源 .md 文件绝对路径。
     */
    private String filePath;

    /**
     * 运行时启用状态（由 SkillService 合并 SkillState 后填充）。
     * null 表示尚未与持久化状态合并。
     */
    private Boolean enabled;
}
