package com.ai.novel.agent.skill;

import com.ai.novel.service.AiCallExecutor;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.model.function.FunctionCallback;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Supplier;

/**
 * Skill 函数：实现 Spring AI 的 {@link FunctionCallback}。
 *
 * 执行流程：
 *  1. 接收 AI 传入的 JSON 入参（call(String)）
 *  2. 用 {@link SkillDefinition#getPromptTemplate()} 做 String.replace 填充 {placeholders}
 *  3. 将模板中的 {{ }} 转义花括号还原为单花括号
 *  4. 调用 {@link AiCallExecutor#call(String, String)} 执行 AI 调用
 *  5. 返回 AI 输出字符串
 *
 * 该类既可直接通过 {@link #call(String)} 被 Java 代码调用（工作流编排），
 * 也可注册到 ChatClient 用于 AI function calling。
 */
public class SkillFunction implements FunctionCallback {

    private static final Logger log = LoggerFactory.getLogger(SkillFunction.class);

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final SkillDefinition skillDefinition;
    private final AiCallExecutor aiCallExecutor;
    private final Supplier<String> modelSupplier;

    public SkillFunction(SkillDefinition skillDefinition,
                         AiCallExecutor aiCallExecutor,
                         Supplier<String> modelSupplier) {
        this.skillDefinition = skillDefinition;
        this.aiCallExecutor = aiCallExecutor;
        this.modelSupplier = modelSupplier;
    }

    @Override
    public String getName() {
        return skillDefinition.getName();
    }

    @Override
    public String getDescription() {
        return skillDefinition.getDescription();
    }

    /**
     * 根据 inputSchema 构建 JSON Schema 字符串，供 AI 了解入参结构。
     */
    @Override
    public String getInputTypeSchema() {
        Map<String, String> schema = skillDefinition.getInputSchema();
        Map<String, Object> jsonSchema = new LinkedHashMap<>();
        jsonSchema.put("type", "object");
        Map<String, Object> properties = new LinkedHashMap<>();
        if (schema != null) {
            for (Map.Entry<String, String> e : schema.entrySet()) {
                Map<String, Object> prop = new LinkedHashMap<>();
                prop.put("type", e.getValue() == null ? "string" : e.getValue());
                prop.put("description", "参数: " + e.getKey());
                properties.put(e.getKey(), prop);
            }
        }
        jsonSchema.put("properties", properties);
        if (schema != null && !schema.isEmpty()) {
            jsonSchema.put("required", schema.keySet());
        }
        try {
            return OBJECT_MAPPER.writeValueAsString(jsonSchema);
        } catch (Exception ex) {
            log.warn("构建 inputTypeSchema 失败, skill={}: {}", skillDefinition.getName(), ex.getMessage());
            return "{\"type\":\"object\"}";
        }
    }

    /**
     * 执行 Skill：解析 JSON 入参 → 填充模板 → 调用 AI → 返回结果。
     */
    @Override
    public String call(String jsonInput) {
        String skillName = skillDefinition.getName();
        log.info("Skill 调用开始: name={}, inputLen={}", skillName,
                jsonInput == null ? 0 : jsonInput.length());

        Map<String, Object> params = parseJsonInput(jsonInput);
        String prompt = renderPrompt(skillDefinition.getPromptTemplate(), params);
        String model = modelSupplier == null ? null : modelSupplier.get();

        String result = aiCallExecutor.call(prompt, model);
        int resultLen = result == null ? 0 : result.length();
        log.info("Skill 调用完成: name={}, resultLen={}", skillName, resultLen);
        return result;
    }

    @Override
    public String call(String jsonInput, ToolContext toolContext) {
        // Skill 不依赖 ToolContext，直接委托给 call(String)
        return call(jsonInput);
    }

    // ============================================
    // 内部实现
    // ============================================

    private Map<String, Object> parseJsonInput(String jsonInput) {
        if (jsonInput == null || jsonInput.isBlank()) {
            return Map.of();
        }
        try {
            return OBJECT_MAPPER.readValue(jsonInput, new TypeReference<Map<String, Object>>() {});
        } catch (Exception ex) {
            log.warn("Skill 入参 JSON 解析失败, 作为空参处理: skill={}, error={}",
                    skillDefinition.getName(), ex.getMessage());
            return Map.of();
        }
    }

    /**
     * 填充 Prompt 模板：
     *  1. 先替换单花括号 {placeholder} 为实际值
     *  2. 再将 {{ }} 还原为单花括号（模板中用双花括号表示 JSON 字面花括号）
     *
     * 注意：必须先替换占位符，再做花括号还原，避免把占位符里的 { } 误处理。
     */
    private String renderPrompt(String template, Map<String, Object> params) {
        String rendered = template;
        if (params != null && !params.isEmpty()) {
            for (Map.Entry<String, Object> e : params.entrySet()) {
                String key = "{" + e.getKey() + "}";
                String value = e.getValue() == null ? "" : String.valueOf(e.getValue());
                rendered = rendered.replace(key, value);
            }
        }
        // 还原转义花括号
        rendered = rendered.replace("{{", "{").replace("}}", "}");
        return rendered;
    }
}
