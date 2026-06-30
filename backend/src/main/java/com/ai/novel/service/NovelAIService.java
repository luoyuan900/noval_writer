package com.ai.novel.service;

import com.ai.novel.agent.workflow.FullTextAnalysisWorkflow;
import com.ai.novel.agent.workflow.WorkflowContext;
import com.ai.novel.entity.PromptTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

/**
 * 小说 AI 辅助服务。
 *
 * 职责：
 *  - 组装各功能的 prompt（从数据库模板或硬编码回退）
 *  - 追加用户自定义要求
 *  - 委托 {@link AiCallExecutor} 执行实际 AI 调用
 *
 * AI 调用细节（ChatModel 创建/缓存/重试/日志）全部下沉到 AiCallExecutor，
 * 便于后续扩展或修复时只改动一处。
 */
@Service
public class NovelAIService {

    private static final Logger log = LoggerFactory.getLogger(NovelAIService.class);

    @Autowired
    private AiCallExecutor aiCallExecutor;

    @Autowired
    private RedisTemplate<String, String> redisTemplate;

    @Autowired
    private PromptTemplateService promptTemplateService;

    @Autowired
    private FullTextAnalysisWorkflow fullTextAnalysisWorkflow;

    // 硬编码默认模板（数据库无模板时回退使用）
    private static final String FALLBACK_POLISH =
            "你是一位资深小说编辑,请对以下句子进行润色优化。\n要求:保持原意不变,优化表达,风格:{style}\n当前作品类型:{genre}\n待润色句子:{text}\n请提供3个不同版本的润色结果,每个版本单独编号。";
    private static final String FALLBACK_EXPAND =
            "你是一位小说写作助手,请将以下简短句子扩展为更丰富的描写。\n要求:保持作者原有风格,仅扩展选中部分,目标字数约{targetWords}字。\n当前章节风格:{style}\n待扩写句子:{text}\n请提供扩展后的完整段落。";
    private static final String FALLBACK_DESCRIBE =
            "你是一位小说描写专家,请基于五感为以下对象提供描写建议。\n对象:{object}\n请分别从视觉、听觉、嗅觉、味觉、触觉五个维度提供描写建议,每个维度提供2-3个句子。";
    private static final String FALLBACK_VOCABULARY =
            "请为以下词汇提供同义词、近义词和反义词建议。\n词汇:{word}\n请标注词汇的常用程度,并提供中文成语/俗语替换建议。";
    private static final String FALLBACK_PLOT =
            "你是一位小说剧情顾问,请基于当前内容提供剧情发展方向建议。\n当前章节前2000字:{context}\n大纲节点:{outline}\n请提供3-5个可能的剧情发展方向,每个建议50-100字,不生成正文。";
    private static final String FALLBACK_HOOK =
            "请为当前章节提供切入点建议。\n章节位置:{position}\n请提供3种不同的开头/过渡/结尾方式,每种方式提供具体的切入点描述。";
    private static final String FALLBACK_ANALYZE =
            "你是一位资深小说编辑,请对以下章节内容进行结构化分析。\n"
                    + "前置章节(用于理解剧情衔接):\n{previousChapters}\n\n"
                    + "大纲规划(用于校验本章节是否符合规划走向):\n{outlineContext}\n\n"
                    + "章节标题:{chapterTitle}\n章节内容:\n{chapterContent}\n\n"
                    + "请严格按照以下 JSON 格式返回分析结果,只返回 JSON,不要任何其他文字,不要使用 markdown 代码块包裹:\n"
                    + "{\n"
                    + "  \"chapterSummary\": \"章节内容评价,不超过500字\",\n"
                    + "  \"characters\": [\n"
                    + "    {\"name\": \"角色名\", \"description\": \"角色描述\", \"traits\": \"性格特征\"}\n"
                    + "  ],\n"
                    + "  \"settings\": [\n"
                    + "    {\"name\": \"设定名\", \"description\": \"设定描述\"}\n"
                    + "  ],\n"
                    + "  \"outline\": \"章节大纲,不超过500字\",\n"
                    + "  \"improvements\": [\n"
                    + "    {\"level\": \"必改|建议|可选\", \"title\": \"简短标题\", \"detail\": \"详细说明\"}\n"
                    + "  ]\n"
                    + "}\n\n"
                    + "要求:\n"
                    + "1. 只返回纯 JSON 字符串,不要包含任何 markdown 代码块标记(如 ```json)\n"
                    + "2. 不要在 JSON 前后添加任何说明文字\n"
                    + "3. characters 和 settings 数组可为空数组,但字段必须存在\n"
                    + "4. 所有字符串值必须使用双引号,确保 JSON 格式合法\n"
                    + "5. improvements 为改进建议数组,每项必须含 level(值为\"必改\"\"建议\"\"可选\"三选一)、title(简短标题)、detail(详细说明)\n"
                    + "6. improvements 必须按优先级从高到低排列:必改 → 建议 → 可选\n"
                    + "7. 必改项为必须修改的硬伤(逻辑错误、人设崩塌、前后矛盾等);建议项为提升质量的改进(节奏、描写、对话等);可选项为锦上添花的优化";

    private static final String FALLBACK_ORGANIZE_CHARACTERS =
            "你是一位资深小说编辑,请对以下人物信息进行整理优化。\n"
                    + "现有角色信息(JSON 数组):\n{characters}\n\n"
                    + "请对每个角色进行如下处理:\n"
                    + "1. 合并重复信息,消除前后矛盾的描述\n"
                    + "2. 优化人物小传,使其连贯完整、符合人物设定\n"
                    + "3. 整理特征关键词,去重并用顿号分隔\n"
                    + "4. 保留原有有效信息,不要凭空增加未提及的设定\n\n"
                    + "请严格按照以下 JSON 数组格式返回,只返回 JSON,不要任何其他文字,不要使用 markdown 代码块包裹:\n"
                    + "[\n"
                    + "  {\n"
                    + "    \"name\": \"角色名(必须与输入一致)\",\n"
                    + "    \"role\": \"原有角色定位,无则留空\",\n"
                    + "    \"biography\": \"优化后的人物小传\",\n"
                    + "    \"attributes\": {\"特征\": \"优化后的特征关键词,顿号分隔\"}\n"
                    + "  }\n"
                    + "]\n\n"
                    + "要求:\n"
                    + "1. 只返回纯 JSON 字符串,不要包含任何 markdown 代码块标记\n"
                    + "2. 不要在 JSON 前后添加任何说明文字\n"
                    + "3. 返回数组长度必须与输入一致,顺序与 name 一一对应\n"
                    + "4. 所有字符串值必须使用双引号,确保 JSON 格式合法";

    // ============================================
    // 辅助方法
    // ============================================

    /**
     * 从数据库读取已启用模板，无则回退到硬编码默认值。
     */
    private String resolveTemplate(String type, String fallback) {
        return promptTemplateService.getEnabledTemplateByType(type)
                .map(PromptTemplate::getContent)
                .orElse(fallback);
    }

    /**
     * 若 customRequirement 非空，追加到 prompt 末尾。
     */
    private String appendCustomRequirement(String prompt, String customRequirement) {
        if (customRequirement != null && !customRequirement.isEmpty()) {
            return prompt + "\n\n额外要求:" + customRequirement;
        }
        return prompt;
    }

    // ============================================
    // AI 辅助方法
    // ============================================

    /**
     * 句子润色
     */
    public String polishText(String text, String style, String genre) {
        return polishText(text, style, genre, null, null);
    }

    public String polishText(String text, String style, String genre,
                             String customRequirement, String model) {
        String template = resolveTemplate("polish", FALLBACK_POLISH);
        String prompt = template
                .replace("{style}", style)
                .replace("{genre}", genre)
                .replace("{text}", text);
        prompt = appendCustomRequirement(prompt, customRequirement);
        log.debug("polishText 组装完成: style={}, genre={}, model={}", style, genre, model);
        return aiCallExecutor.call(prompt, model);
    }

    /**
     * 单句扩写
     */
    public String expandText(String text, String style, int targetWords) {
        return expandText(text, style, targetWords, null, null);
    }

    public String expandText(String text, String style, int targetWords,
                             String customRequirement, String model) {
        String template = resolveTemplate("expand", FALLBACK_EXPAND);
        String prompt = template
                .replace("{style}", style)
                .replace("{targetWords}", String.valueOf(targetWords))
                .replace("{text}", text);
        prompt = appendCustomRequirement(prompt, customRequirement);
        log.debug("expandText 组装完成: style={}, targetWords={}, model={}", style, targetWords, model);
        return aiCallExecutor.call(prompt, model);
    }

    /**
     * 描写辅助
     */
    public String describeObject(String object) {
        return describeObject(object, null, null);
    }

    public String describeObject(String object, String customRequirement, String model) {
        String template = resolveTemplate("describe", FALLBACK_DESCRIBE);
        String prompt = template.replace("{object}", object);
        prompt = appendCustomRequirement(prompt, customRequirement);
        log.debug("describeObject 组装完成: model={}", model);
        return aiCallExecutor.call(prompt, model);
    }

    /**
     * 词汇建议
     */
    public String suggestVocabulary(String word) {
        return suggestVocabulary(word, null, null);
    }

    public String suggestVocabulary(String word, String customRequirement, String model) {
        String cacheKey = "vocabulary:" + word;
        String cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached != null) {
            log.info("词汇建议命中缓存: word={}", word);
            return cached;
        }

        String template = resolveTemplate("vocabulary", FALLBACK_VOCABULARY);
        String prompt = template.replace("{word}", word);
        prompt = appendCustomRequirement(prompt, customRequirement);
        String result = aiCallExecutor.call(prompt, model);

        redisTemplate.opsForValue().set(cacheKey, result, 3600, TimeUnit.SECONDS);
        return result;
    }

    /**
     * 剧情构思
     */
    public String suggestPlot(String context, String outline) {
        return suggestPlot(context, outline, null, null);
    }

    public String suggestPlot(String context, String outline,
                              String customRequirement, String model) {
        String template = resolveTemplate("plot", FALLBACK_PLOT);
        String prompt = template
                .replace("{context}", context)
                .replace("{outline}", outline);
        prompt = appendCustomRequirement(prompt, customRequirement);
        log.debug("suggestPlot 组装完成: model={}", model);
        return aiCallExecutor.call(prompt, model);
    }

    /**
     * 落笔点建议
     */
    public String suggestHook(String position) {
        return suggestHook(position, null, null);
    }

    public String suggestHook(String position, String customRequirement, String model) {
        String template = resolveTemplate("hook", FALLBACK_HOOK);
        String prompt = template.replace("{position}", position);
        prompt = appendCustomRequirement(prompt, customRequirement);
        log.debug("suggestHook 组装完成: model={}", model);
        return aiCallExecutor.call(prompt, model);
    }

    /**
     * 章节分析
     * 返回结构化 JSON 字符串,包含章节评价、角色、设定、大纲等信息。
     *
     * @param chapterContent    章节正文内容
     * @param chapterTitle      章节标题(可选)
     * @param previousChapters  前置章节内容(可选,用于理解剧情衔接)
     * @param outlineContext    大纲规划内容(可选,用于校验本章节是否符合规划走向)
     * @param customRequirement 用户自定义要求(可选)
     * @param model             指定模型(可选,为空则使用默认模型)
     * @return AI 返回的 JSON 字符串
     */
    public String analyzeChapter(String chapterContent, String chapterTitle,
                                 String previousChapters, String outlineContext,
                                 String customRequirement, String model) {
        String safeTitle = chapterTitle == null ? "" : chapterTitle;
        String template = resolveTemplate("analyze", FALLBACK_ANALYZE);
        String prompt = template
                .replace("{chapterTitle}", safeTitle)
                .replace("{previousChapters}", previousChapters == null || previousChapters.isEmpty() ? "无" : previousChapters)
                .replace("{outlineContext}", outlineContext == null || outlineContext.isEmpty() ? "无" : outlineContext)
                .replace("{chapterContent}", chapterContent);
        prompt = appendCustomRequirement(prompt, customRequirement);
        log.debug("analyzeChapter 组装完成: chapterTitle={}, model={}", safeTitle, model);
        return aiCallExecutor.call(prompt, model);
    }

    /**
     * 自定义 Prompt
     */
    public String customPrompt(String prompt) {
        return aiCallExecutor.callWithDefaultClient(prompt);
    }

    /**
     * 角色信息整理：将所有人物信息发给 AI，优化描述、消除重复与冲突。
     *
     * @param charactersJson 全部角色的 JSON 数组字符串（含 name/role/attributes/biography）
     * @param model          指定模型（可选）
     * @return AI 返回的 JSON 数组字符串，每项含 name 与优化后的 biography/attributes
     */
    public String organizeCharacters(String charactersJson, String model) {
        String template = resolveTemplate("organize_characters", FALLBACK_ORGANIZE_CHARACTERS);
        String prompt = template.replace("{characters}", charactersJson);
        prompt = appendCustomRequirement(prompt, null);
        log.debug("organizeCharacters 组装完成: model={}", model);
        return aiCallExecutor.call(prompt, model);
    }

    /**
     * 使用指定提供商
     */
    public String callWithProvider(String provider, String prompt) {
        // 当前动态实现仅支持 openai 兼容接口，回退到默认 chatClient
        return aiCallExecutor.callWithDefaultClient(prompt);
    }

    /**
     * 检查可用的提供商
     */
    public boolean isProviderAvailable(String provider) {
        return aiCallExecutor.isProviderAvailable(provider);
    }

    /**
     * 触发全文分析工作流（异步执行）。
     *
     * 构建 WorkflowContext 并调用 FullTextAnalysisWorkflow.trigger，
     * 内部会先创建 AgentRun 记录获取 runId，再异步执行 6 阶段分析流程，
     * 立即返回 runId 供前端订阅事件流。
     *
     * @param novelId 小说 ID
     * @return 本次运行的 runId（对应 agent_run.id）
     */
    public Long triggerFullTextAnalysis(Long novelId) {
        WorkflowContext context = new WorkflowContext();
        context.setNovelId(novelId);
        Long runId = fullTextAnalysisWorkflow.trigger(context);
        log.info("全文分析已触发: novelId={}, runId={}", novelId, runId);
        return runId;
    }
}
