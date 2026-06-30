package com.ai.novel.service;

import com.ai.novel.entity.PromptTemplate;
import com.ai.novel.repository.PromptTemplateRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class PromptTemplateService {

    private static final Logger log = LoggerFactory.getLogger(PromptTemplateService.class);

    // 默认提示词模板常量（数据库无模板时初始化使用）
    private static final String DEFAULT_POLISH_TEMPLATE =
            "你是一位资深小说编辑,请对以下句子进行润色优化。\n要求:保持原意不变,优化表达,风格:{style}\n当前作品类型:{genre}\n待润色句子:{text}\n请提供3个不同版本的润色结果,每个版本单独编号。";
    private static final String DEFAULT_EXPAND_TEMPLATE =
            "你是一位小说写作助手,请将以下简短句子扩展为更丰富的描写。\n要求:保持作者原有风格,仅扩展选中部分,目标字数约{targetWords}字。\n当前章节风格:{style}\n待扩写句子:{text}\n请提供扩展后的完整段落。";
    private static final String DEFAULT_DESCRIBE_TEMPLATE =
            "你是一位小说描写专家,请基于五感为以下对象提供描写建议。\n对象:{object}\n请分别从视觉、听觉、嗅觉、味觉、触觉五个维度提供描写建议,每个维度提供2-3个句子。";
    private static final String DEFAULT_VOCABULARY_TEMPLATE =
            "请为以下词汇提供同义词、近义词和反义词建议。\n词汇:{word}\n请标注词汇的常用程度,并提供中文成语/俗语替换建议。";
    private static final String DEFAULT_PLOT_TEMPLATE =
            "你是一位小说剧情顾问,请基于当前内容提供剧情发展方向建议。\n当前章节前2000字:{context}\n大纲节点:{outline}\n请提供3-5个可能的剧情发展方向,每个建议50-100字,不生成正文。";
    private static final String DEFAULT_HOOK_TEMPLATE =
            "请为当前章节提供切入点建议。\n章节位置:{position}\n请提供3种不同的开头/过渡/结尾方式,每种方式提供具体的切入点描述。";
    private static final String DEFAULT_ANALYZE_TEMPLATE =
            "你是一位资深小说编辑,请对以下章节内容进行结构化分析。\n章节标题:{chapterTitle}\n章节内容:\n{chapterContent}\n\n"
                    + "请严格按照以下 JSON 格式返回分析结果,只返回 JSON,不要任何其他文字,不要使用 markdown 代码块包裹:\n"
                    + "{\n"
                    + "  \"chapterSummary\": \"章节内容评价,不超过500字\",\n"
                    + "  \"characters\": [\n"
                    + "    {\"name\": \"角色名\", \"description\": \"角色描述\", \"traits\": \"性格特征\"}\n"
                    + "  ],\n"
                    + "  \"settings\": [\n"
                    + "    {\"name\": \"设定名\", \"description\": \"设定描述\"}\n"
                    + "  ],\n"
                    + "  \"outline\": \"章节大纲,不超过500字\"\n"
                    + "}\n\n"
                    + "要求:\n"
                    + "1. 只返回纯 JSON 字符串,不要包含任何 markdown 代码块标记(如 ```json)\n"
                    + "2. 不要在 JSON 前后添加任何说明文字\n"
                    + "3. characters 和 settings 数组可为空数组,但字段必须存在\n"
                    + "4. 所有字符串值必须使用双引号,确保 JSON 格式合法";

    @Value("${novel.db.force-init:false}")
    private boolean forceInit;

    @Autowired
    private PromptTemplateRepository promptTemplateRepository;

    /**
     * 启动时初始化默认模板。
     *
     * - force-init=true：清空所有提示词模板，用 Java 常量重建。
     * - 数据库无模板：用 Java 常量创建默认模板。
     * - 数据库已有模板：不做覆盖。
     */
    @PostConstruct
    @Transactional
    public void initDefaultTemplates() {
        if (forceInit) {
            log.warn("force-init=true，清空并重建提示词模板...");
            promptTemplateRepository.deleteAll();
        }

        if (promptTemplateRepository.count() > 0) {
            return;
        }
        createDefaultTemplate("polish", "默认润色模板", DEFAULT_POLISH_TEMPLATE);
        createDefaultTemplate("expand", "默认扩写模板", DEFAULT_EXPAND_TEMPLATE);
        createDefaultTemplate("describe", "默认描写模板", DEFAULT_DESCRIBE_TEMPLATE);
        createDefaultTemplate("vocabulary", "默认词汇模板", DEFAULT_VOCABULARY_TEMPLATE);
        createDefaultTemplate("plot", "默认剧情模板", DEFAULT_PLOT_TEMPLATE);
        createDefaultTemplate("hook", "默认落笔点模板", DEFAULT_HOOK_TEMPLATE);
        createDefaultTemplate("analyze", "默认章节分析模板", DEFAULT_ANALYZE_TEMPLATE);
        log.info("已初始化 7 个默认提示词模板");
    }

    private void createDefaultTemplate(String type, String name, String content) {
        if (content == null || content.isEmpty()) {
            return;
        }
        PromptTemplate template = new PromptTemplate();
        template.setType(type);
        template.setName(name);
        template.setContent(content);
        template.setIsEnabled(true);
        template.setUserId(null);
        promptTemplateRepository.save(template);
    }

    public List<PromptTemplate> getAllTemplates() {
        return promptTemplateRepository.findAll();
    }

    public List<PromptTemplate> getTemplatesByType(String type) {
        return promptTemplateRepository.findByType(type);
    }

    /**
     * 获取某类型已启用的模板。若有多条已启用，返回第一条；若无，返回空。
     */
    public Optional<PromptTemplate> getEnabledTemplateByType(String type) {
        List<PromptTemplate> list = promptTemplateRepository.findByTypeAndIsEnabledTrue(type);
        return list.isEmpty() ? Optional.empty() : Optional.of(list.get(0));
    }

    @Transactional
    public PromptTemplate createTemplate(PromptTemplate template) {
        return promptTemplateRepository.save(template);
    }

    @Transactional
    public PromptTemplate updateTemplate(Long id, PromptTemplate template) {
        PromptTemplate db = promptTemplateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("模板不存在: " + id));
        if (template.getType() != null) {
            db.setType(template.getType());
        }
        if (template.getName() != null) {
            db.setName(template.getName());
        }
        if (template.getContent() != null) {
            db.setContent(template.getContent());
        }
        if (template.getIsEnabled() != null) {
            db.setIsEnabled(template.getIsEnabled());
        }
        if (template.getUserId() != null) {
            db.setUserId(template.getUserId());
        }
        return promptTemplateRepository.save(db);
    }

    @Transactional
    public void deleteTemplate(Long id) {
        promptTemplateRepository.deleteById(id);
    }

    /**
     * 启用指定模板，同类型其他模板自动禁用。
     */
    @Transactional
    public void enableTemplate(Long id) {
        PromptTemplate target = promptTemplateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("模板不存在: " + id));
        List<PromptTemplate> siblings = promptTemplateRepository.findByType(target.getType());
        for (PromptTemplate t : siblings) {
            if (t.getId().equals(id)) {
                t.setIsEnabled(true);
            } else {
                t.setIsEnabled(false);
            }
            promptTemplateRepository.save(t);
        }
    }
}
