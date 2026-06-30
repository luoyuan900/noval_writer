package com.ai.novel.agent.workflow;

import com.ai.novel.agent.skill.SkillDefinition;
import com.ai.novel.agent.skill.SkillService;
import com.ai.novel.entity.AgentConfig;
import com.ai.novel.entity.Chapter;
import com.ai.novel.entity.ChapterAnalysis;
import com.ai.novel.entity.Novel;
import com.ai.novel.repository.ChapterRepository;
import com.ai.novel.repository.NovelRepository;
import com.ai.novel.service.AgentConfigService;
import com.ai.novel.service.AiCallExecutor;
import com.ai.novel.service.ChapterAnalysisService;
import com.ai.novel.service.NovelAnalysisService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * 全文分析工作流：多 Agent 协作完成整部小说的结构化分析。
 *
 * 阶段编排：
 *  1. INIT                     - 加载小说、章节、配置
 *  2. CHAPTER_ANALYSIS         - 并行分析每章（路由 + 显式调用 Skill）
 *  3. AGGREGATION              - 聚合角色/设定/剧情链
 *  4. FULL_TEXT_ANALYSIS       - 跨章节一致性/节奏/世界观分析
 *  5. IMPROVEMENT_DISTRIBUTION - 将跨章节改进项路由到章节
 *  6. PERSIST                  - 持久化全文与章节分析结果
 *
 * Skill 调用方式：显式路由（方式 A）
 *  - 先用路由 Prompt 让 AI 输出需要调用的 Skill 名称数组
 *  - 再对每个被选中的 Skill 调用 SkillService.execute 显式执行
 */
@Component
public class FullTextAnalysisWorkflow extends BaseAgentWorkflow {

    private static final Logger log = LoggerFactory.getLogger(FullTextAnalysisWorkflow.class);

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private static final String STAGE_INIT = "INIT";
    private static final String STAGE_CHAPTER_ANALYSIS = "CHAPTER_ANALYSIS";
    private static final String STAGE_AGGREGATION = "AGGREGATION";
    private static final String STAGE_FULL_TEXT_ANALYSIS = "FULL_TEXT_ANALYSIS";
    private static final String STAGE_IMPROVEMENT_DISTRIBUTION = "IMPROVEMENT_DISTRIBUTION";
    private static final String STAGE_PERSIST = "PERSIST";

    @Autowired
    private NovelRepository novelRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    @Autowired
    private AgentConfigService agentConfigService;

    @Autowired
    private SkillService skillService;

    @Autowired
    private AiCallExecutor aiCallExecutor;

    @Autowired
    private NovelAnalysisService novelAnalysisService;

    @Autowired
    private ChapterAnalysisService chapterAnalysisService;

    @Override
    protected String getRunType() {
        return "FULL_TEXT_ANALYSIS";
    }

    // ============================================
    // 异步触发入口
    // ============================================

    /**
     * 异步触发全文分析：先创建运行记录获取 runId，再异步执行，立即返回 runId。
     */
    public Long trigger(WorkflowContext context) {
        Long runId = agentRunService.createRun(context.getNovelId(), getRunType());
        log.info("触发全文分析: runId={}, novelId={}", runId, context.getNovelId());
        CompletableFuture.runAsync(() -> safeExecute(runId, context));
        return runId;
    }

    /**
     * doExecute 的安全包装：复用 BaseAgentWorkflow 的异常处理逻辑，但跳过 createRun（已在 trigger 中完成）。
     */
    private void safeExecute(Long runId, WorkflowContext context) {
        try {
            agentRunService.updateStatus(runId, "RUNNING");
            doExecute(runId, context);
            agentRunService.updateStatus(runId, "SUCCESS");
            eventBus.complete(runId);
            log.info("全文分析工作流执行成功: runId={}", runId);
        } catch (Exception ex) {
            log.error("全文分析工作流执行失败: runId={}, error={}", runId, ex.getMessage(), ex);
            failStage(runId, STAGE_WORKFLOW, "工作流异常: " + ex.getMessage());
            agentRunService.recordError(runId, ex.getClass().getSimpleName() + ": " + ex.getMessage());
            agentRunService.updateStatus(runId, "FAILED");
            eventBus.complete(runId);
        }
    }

    // ============================================
    // 主编排
    // ============================================

    @Override
    protected void doExecute(Long runId, WorkflowContext context) throws Exception {
        stageInit(runId, context);
        stageChapterAnalysis(runId, context);
        stageAggregation(runId, context);
        stageFullTextAnalysis(runId, context);
        stageImprovementDistribution(runId, context);
        stagePersist(runId, context);
    }

    // ============================================
    // 阶段 1: INIT
    // ============================================

    private void stageInit(Long runId, WorkflowContext context) {
        startStage(runId, STAGE_INIT, "初始化工作流上下文");

        Long novelId = context.getNovelId();
        if (novelId == null) {
            throw new IllegalArgumentException("novelId 不能为空");
        }

        Novel novel = novelRepository.findById(novelId)
                .orElseThrow(() -> new IllegalArgumentException("小说不存在: " + novelId));

        List<Chapter> chapters = chapterRepository.findByNovelIdOrderByChapterNumber(novelId);
        if (chapters == null || chapters.isEmpty()) {
            throw new IllegalArgumentException("小说没有章节，无法进行全文分析: " + novelId);
        }

        AgentConfig agentConfig = agentConfigService.getConfig();
        List<SkillDefinition> enabledSkills = skillService.getEnabledSkills();

        // 写入 context 字段
        context.setNovel(novel);
        context.setChapters(chapters);
        context.setAgentConfig(agentConfig);

        // 同时写入 metadata 供后续阶段读取
        context.getMetadata().put("novel", novel);
        context.getMetadata().put("chapters", chapters);
        context.getMetadata().put("agentConfig", agentConfig);
        context.getMetadata().put("enabledSkills", enabledSkills);

        log.info("INIT 完成: novelId={}, 章节数={}, 启用Skill={}",
                novelId, chapters.size(),
                enabledSkills.stream().map(SkillDefinition::getName).toList());

        completeStage(runId, STAGE_INIT,
                "加载小说[" + novel.getTitle() + "], " + chapters.size() + " 章, " + enabledSkills.size() + " 个 Skill",
                null);
    }

    // ============================================
    // 阶段 2: CHAPTER_ANALYSIS（并行）
    // ============================================

    private void stageChapterAnalysis(Long runId, WorkflowContext context) {
        startStage(runId, STAGE_CHAPTER_ANALYSIS, "开始并行章节分析");

        List<Chapter> chapters = (List<Chapter>) context.getMetadata().get("chapters");
        AgentConfig agentConfig = (AgentConfig) context.getMetadata().get("agentConfig");
        List<SkillDefinition> enabledSkills = (List<SkillDefinition>) context.getMetadata().get("enabledSkills");

        int maxParallel = (agentConfig.getMaxParallel() != null && agentConfig.getMaxParallel() > 0)
                ? agentConfig.getMaxParallel() : 3;
        ExecutorService executor = Executors.newFixedThreadPool(Math.max(1, maxParallel));

        // 用于串行化 publishChapterSubEvent 调用，避免 DB stages 字段并发覆盖
        Object chapterEventLock = new Object();

        try {
            List<CompletableFuture<Map<String, Object>>> futures = chapters.stream()
                    .map(ch -> CompletableFuture.supplyAsync(
                            () -> analyzeOneChapter(runId, ch, enabledSkills, agentConfig, chapterEventLock),
                            executor))
                    .toList();

            List<Map<String, Object>> results = new ArrayList<>();
            int successCount = 0;
            int failCount = 0;

            for (int i = 0; i < futures.size(); i++) {
                Chapter chapter = chapters.get(i);
                try {
                    Map<String, Object> result = futures.get(i).join();
                    results.add(result);
                    if (result.containsKey("error")) {
                        failCount++;
                    } else {
                        successCount++;
                    }
                } catch (Exception ex) {
                    log.error("章节 {} 获取结果失败: {}", chapter.getChapterNumber(), ex.getMessage());
                    failCount++;
                    Map<String, Object> errResult = new LinkedHashMap<>();
                    errResult.put("chapterId", chapter.getId());
                    errResult.put("chapterNumber", chapter.getChapterNumber());
                    errResult.put("chapterTitle", chapter.getTitle());
                    errResult.put("error", ex.getMessage());
                    results.add(errResult);
                }
            }

            if (successCount == 0) {
                failStage(runId, STAGE_CHAPTER_ANALYSIS, "所有章节分析均失败");
                throw new RuntimeException("所有章节分析均失败，无法继续后续阶段");
            }

            // 顺序写入 context.metadata
            List<Map<String, Object>> validResults = new ArrayList<>();
            for (int i = 0; i < results.size(); i++) {
                Map<String, Object> r = results.get(i);
                context.getMetadata().put("chapterAnalysis_" + chapters.get(i).getId(), r);
                validResults.add(r);
            }
            context.getMetadata().put("chapterAnalyses", validResults);

            List<String> allSkills = collectAllSkillsUsed(validResults);
            completeStage(runId, STAGE_CHAPTER_ANALYSIS,
                    String.format("章节分析完成: 成功 %d, 失败 %d", successCount, failCount), allSkills);
        } finally {
            executor.shutdown();
            try {
                executor.awaitTermination(1, TimeUnit.SECONDS);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
        }
    }

    /**
     * 分析单个章节：路由选择 Skill → 按依赖顺序显式执行 → 汇总结果。
     */
    private Map<String, Object> analyzeOneChapter(Long runId, Chapter chapter,
                                                   List<SkillDefinition> enabledSkills,
                                                   AgentConfig agentConfig,
                                                   Object chapterEventLock) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("chapterId", chapter.getId());
        result.put("chapterNumber", chapter.getChapterNumber());
        result.put("chapterTitle", chapter.getTitle());
        List<String> skillsUsed = new ArrayList<>();

        try {
            // 1. 路由：让 AI 选择需要调用的 Skill
            List<String> selectedSkills = routeChapterSkills(chapter, enabledSkills, agentConfig);

            // 路由失败或返回空时，回退到所有已启用的章节级 Skill
            if (selectedSkills.isEmpty()) {
                selectedSkills = enabledSkills.stream()
                        .map(SkillDefinition::getName)
                        .filter(this::isChapterLevelSkill)
                        .toList();
                log.info("章节 {} 路由回退到全部章节级 Skill: {}", chapter.getChapterNumber(), selectedSkills);
            }

            String chapterSummary = null;

            // 2. 按依赖顺序执行 Skill
            //    chapter-summarizer 必须先于 plot-analyzer（后者依赖前者的 summary）
            for (String skillName : selectedSkills) {
                if (!isChapterLevelSkill(skillName)) {
                    continue;
                }
                try {
                    Map<String, Object> input = new LinkedHashMap<>();
                    input.put("chapterNumber", chapter.getChapterNumber());
                    input.put("chapterTitle", chapter.getTitle());
                    input.put("chapterContent", truncate(chapter.getContent(), 6000));

                    if ("plot-analyzer".equals(skillName)) {
                        input.put("chapterSummary", chapterSummary != null ? chapterSummary : "无");
                    }

                    String output = skillService.execute(skillName, toJsonString(input));
                    Map<String, Object> parsed = parseJsonObject(output);
                    result.put(skillName, parsed);
                    skillsUsed.add(skillName);

                    // 提取 summary 供 plot-analyzer 使用
                    if ("chapter-summarizer".equals(skillName)) {
                        Object sum = parsed.get("summary");
                        chapterSummary = sum != null ? String.valueOf(sum) : null;
                    }
                } catch (Exception ex) {
                    log.warn("章节 {} Skill {} 执行失败: {}", chapter.getChapterNumber(), skillName, ex.getMessage());
                }
            }

            result.put("skillsUsed", skillsUsed);

            synchronized (chapterEventLock) {
                publishChapterSubEvent(runId, chapter.getId(), "COMPLETED",
                        "第" + chapter.getChapterNumber() + "章分析完成", skillsUsed);
            }
        } catch (Exception ex) {
            log.error("章节 {} 分析失败: {}", chapter.getChapterNumber(), ex.getMessage(), ex);
            result.put("error", ex.getMessage());
            synchronized (chapterEventLock) {
                publishChapterSubEvent(runId, chapter.getId(), "FAILED",
                        "第" + chapter.getChapterNumber() + "章分析失败: " + ex.getMessage(), skillsUsed);
            }
        }

        return result;
    }

    /**
     * 路由 Prompt：让 AI 选择章节级 Skill。
     */
    private List<String> routeChapterSkills(Chapter chapter, List<SkillDefinition> enabledSkills,
                                            AgentConfig agentConfig) {
        List<SkillDefinition> chapterSkills = enabledSkills.stream()
                .filter(def -> isChapterLevelSkill(def.getName()))
                .toList();
        if (chapterSkills.isEmpty()) {
            return List.of();
        }

        StringBuilder skillList = new StringBuilder();
        for (SkillDefinition def : chapterSkills) {
            skillList.append("- ").append(def.getName()).append(": ")
                    .append(def.getDescription()).append("\n");
        }

        String prompt = "你是小说分析路由助手。以下是可用的章节级 Skill：\n"
                + skillList
                + "\n请判断分析以下章节需要调用哪些 Skill（通常全部都需要）。"
                + "返回 JSON 数组，如 [\"chapter-summarizer\",\"character-extractor\",\"plot-analyzer\"]。\n"
                + "只返回 JSON 数组，不要任何其他文字，不要 markdown 代码块。\n\n"
                + "章节标题: " + chapter.getTitle() + "\n"
                + "章节序号: " + chapter.getChapterNumber() + "\n"
                + "章节内容前500字: " + truncate(chapter.getContent(), 500);

        String response = aiCallExecutor.call(prompt, agentConfig.getDefaultModel());
        Set<String> enabledNames = enabledSkills.stream()
                .map(SkillDefinition::getName)
                .collect(Collectors.toSet());
        return parseSkillNames(response).stream()
                .filter(enabledNames::contains)
                .toList();
    }

    // ============================================
    // 阶段 3: AGGREGATION
    // ============================================

    private void stageAggregation(Long runId, WorkflowContext context) {
        startStage(runId, STAGE_AGGREGATION, "开始聚合章节分析数据");

        List<Map<String, Object>> chapterAnalyses = (List<Map<String, Object>>)
                context.getMetadata().get("chapterAnalyses");

        // 合并角色（按 name 去重）
        List<Map<String, Object>> aggregatedCharacters = aggregateCharacters(chapterAnalyses);

        // 合并设定（按 name 去重，当前无章节级 Skill 产出设定，结果为空数组）
        List<Map<String, Object>> aggregatedSettings = aggregateSettings(chapterAnalyses);

        // 串联剧情链
        String plotChain = buildPlotChain(chapterAnalyses);

        // 构建供全文 Skill 使用的聚合 JSON 字符串
        String chaptersAggregatedJson = buildChaptersAggregatedJson(chapterAnalyses);
        String charactersAggregatedJson = buildCharactersAggregatedJson(aggregatedCharacters);
        String chaptersPacingDataJson = buildChaptersPacingDataJson(chapterAnalyses);

        context.getMetadata().put("aggregatedCharacters", aggregatedCharacters);
        context.getMetadata().put("aggregatedSettings", aggregatedSettings);
        context.getMetadata().put("plotChain", plotChain);
        context.getMetadata().put("chaptersAggregatedJson", chaptersAggregatedJson);
        context.getMetadata().put("charactersAggregatedJson", charactersAggregatedJson);
        context.getMetadata().put("chaptersPacingDataJson", chaptersPacingDataJson);

        log.info("AGGREGATION 完成: 角色={}, 设定={}, 剧情链长度={}",
                aggregatedCharacters.size(), aggregatedSettings.size(), plotChain.length());

        completeStage(runId, STAGE_AGGREGATION,
                "聚合完成: " + aggregatedCharacters.size() + " 角色, 剧情链 " + plotChain.length() + " 字", null);
    }

    /**
     * 合并所有章节的角色：按 name 去重，合并 traits/actions/relationships。
     */
    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> aggregateCharacters(List<Map<String, Object>> chapterAnalyses) {
        Map<String, Map<String, Object>> byName = new LinkedHashMap<>();

        for (Map<String, Object> ca : chapterAnalyses) {
            Map<String, Object> ce = (Map<String, Object>) ca.get("character-extractor");
            if (ce == null) continue;
            List<Map<String, Object>> characters = (List<Map<String, Object>>) ce.get("characters");
            if (characters == null) continue;

            for (Map<String, Object> ch : characters) {
                String name = ch.get("name") != null ? String.valueOf(ch.get("name")) : null;
                if (name == null || name.isBlank()) continue;

                Map<String, Object> existing = byName.get(name);
                if (existing == null) {
                    existing = new LinkedHashMap<>(ch);
                    byName.put(name, existing);
                } else {
                    mergeCharacter(existing, ch);
                }
            }
        }
        return new ArrayList<>(byName.values());
    }

    @SuppressWarnings("unchecked")
    private void mergeCharacter(Map<String, Object> target, Map<String, Object> source) {
        // 合并 traits（去重）
        mergeStringList(target, source, "traits");
        // 合并 actions（拼接，保留顺序）
        mergeStringList(target, source, "actions");
        // 合并 appearance（取非空值）
        if (target.get("appearance") == null || "".equals(target.get("appearance"))) {
            Object src = source.get("appearance");
            if (src != null && !"".equals(src)) {
                target.put("appearance", src);
            }
        }
        // 合并 stateChange（拼接）
        Object tState = target.get("stateChange");
        Object sState = source.get("stateChange");
        if (sState != null && !"".equals(sState)) {
            if (tState != null && !"".equals(tState)) {
                target.put("stateChange", tState + " → " + sState);
            } else {
                target.put("stateChange", sState);
            }
        }
        // 合并 relationships（按 target 去重）
        List<Map<String, Object>> tRels = (List<Map<String, Object>>) target.get("relationships");
        if (tRels == null) {
            tRels = new ArrayList<>();
            target.put("relationships", tRels);
        }
        List<Map<String, Object>> sRels = (List<Map<String, Object>>) source.get("relationships");
        if (sRels != null) {
            Set<String> existingTargets = tRels.stream()
                    .filter(r -> r.get("target") != null)
                    .map(r -> String.valueOf(r.get("target")))
                    .collect(Collectors.toSet());
            for (Map<String, Object> r : sRels) {
                String t = r.get("target") != null ? String.valueOf(r.get("target")) : null;
                if (t != null && !existingTargets.contains(t)) {
                    tRels.add(r);
                    existingTargets.add(t);
                }
            }
        }
    }

    @SuppressWarnings("unchecked")
    private void mergeStringList(Map<String, Object> target, Map<String, Object> source, String key) {
        List<String> tList = (List<String>) target.get(key);
        if (tList == null) {
            tList = new ArrayList<>();
            target.put(key, tList);
        }
        List<String> sList = (List<String>) source.get(key);
        if (sList != null) {
            Set<String> existing = new LinkedHashSet<>(tList);
            for (String s : sList) {
                if (s != null && existing.add(s)) {
                    tList.add(s);
                }
            }
        }
    }

    /**
     * 合并设定（当前无章节级 Skill 产出设定，预留接口）。
     */
    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> aggregateSettings(List<Map<String, Object>> chapterAnalyses) {
        Map<String, Map<String, Object>> byName = new LinkedHashMap<>();
        for (Map<String, Object> ca : chapterAnalyses) {
            Object settingsObj = ca.get("settings");
            if (!(settingsObj instanceof List)) continue;
            List<Map<String, Object>> settings = (List<Map<String, Object>>) settingsObj;
            for (Map<String, Object> s : settings) {
                String name = s.get("name") != null ? String.valueOf(s.get("name")) : null;
                if (name == null || name.isBlank()) continue;
                byName.putIfAbsent(name, new LinkedHashMap<>(s));
            }
        }
        return new ArrayList<>(byName.values());
    }

    /**
     * 串联剧情链：按章节顺序拼接 mainEvents。
     */
    @SuppressWarnings("unchecked")
    private String buildPlotChain(List<Map<String, Object>> chapterAnalyses) {
        StringBuilder sb = new StringBuilder();
        for (Map<String, Object> ca : chapterAnalyses) {
            Map<String, Object> cs = (Map<String, Object>) ca.get("chapter-summarizer");
            if (cs == null) continue;
            Integer num = ca.get("chapterNumber") != null
                    ? ((Number) ca.get("chapterNumber")).intValue() : null;
            sb.append("第").append(num).append("章: ");
            List<String> events = (List<String>) cs.get("mainEvents");
            if (events != null && !events.isEmpty()) {
                sb.append(String.join("; ", events));
            } else {
                Object summary = cs.get("summary");
                if (summary != null) sb.append(summary);
            }
            sb.append("\n");
        }
        return sb.toString();
    }

    @SuppressWarnings("unchecked")
    private String buildChaptersAggregatedJson(List<Map<String, Object>> chapterAnalyses) {
        List<Map<String, Object>> simplified = new ArrayList<>();
        for (Map<String, Object> ca : chapterAnalyses) {
            if (ca.containsKey("error")) continue;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("chapterNumber", ca.get("chapterNumber"));
            item.put("chapterTitle", ca.get("chapterTitle"));
            Map<String, Object> cs = (Map<String, Object>) ca.get("chapter-summarizer");
            if (cs != null) {
                item.put("summary", cs.get("summary"));
                item.put("mainEvents", cs.get("mainEvents"));
                item.put("foreshadowing", cs.get("foreshadowing"));
            }
            simplified.add(item);
        }
        return toJsonString(simplified);
    }

    private String buildCharactersAggregatedJson(List<Map<String, Object>> aggregatedCharacters) {
        return toJsonString(aggregatedCharacters);
    }

    @SuppressWarnings("unchecked")
    private String buildChaptersPacingDataJson(List<Map<String, Object>> chapterAnalyses) {
        List<Map<String, Object>> simplified = new ArrayList<>();
        for (Map<String, Object> ca : chapterAnalyses) {
            if (ca.containsKey("error")) continue;
            Map<String, Object> pa = (Map<String, Object>) ca.get("plot-analyzer");
            if (pa == null) continue;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("chapterNumber", ca.get("chapterNumber"));
            item.put("plotFunction", pa.get("plotFunction"));
            item.put("pacingScore", pa.get("pacingScore"));
            item.put("tensionLevel", pa.get("tensionLevel"));
            item.put("pacingNote", pa.get("pacingNote"));
            simplified.add(item);
        }
        return toJsonString(simplified);
    }

    // ============================================
    // 阶段 4: FULL_TEXT_ANALYSIS
    // ============================================

    private void stageFullTextAnalysis(Long runId, WorkflowContext context) {
        startStage(runId, STAGE_FULL_TEXT_ANALYSIS, "开始全文分析");

        Novel novel = (Novel) context.getMetadata().get("novel");
        AgentConfig agentConfig = (AgentConfig) context.getMetadata().get("agentConfig");
        List<SkillDefinition> enabledSkills = (List<SkillDefinition>) context.getMetadata().get("enabledSkills");
        String chaptersAggregated = (String) context.getMetadata().get("chaptersAggregatedJson");
        String charactersAggregated = (String) context.getMetadata().get("charactersAggregatedJson");
        String chaptersPacingData = (String) context.getMetadata().get("chaptersPacingDataJson");
        List<Map<String, Object>> aggregatedCharacters = (List<Map<String, Object>>)
                context.getMetadata().get("aggregatedCharacters");

        // 路由
        List<String> selectedSkills = routeFullTextSkills(novel, enabledSkills, agentConfig,
                chaptersAggregated, charactersAggregated, chaptersPacingData);
        if (selectedSkills.isEmpty()) {
            selectedSkills = enabledSkills.stream()
                    .map(SkillDefinition::getName)
                    .filter(this::isFullTextLevelSkill)
                    .toList();
            log.info("全文分析路由回退到全部全文级 Skill: {}", selectedSkills);
        }

        Map<String, Object> consistencyResult = null;
        Map<String, Object> pacingResult = null;
        Map<String, Object> worldviewResult = null;
        List<String> skillsUsed = new ArrayList<>();

        for (String skillName : selectedSkills) {
            if (!isFullTextLevelSkill(skillName)) continue;
            try {
                Map<String, Object> input = new LinkedHashMap<>();
                input.put("novelTitle", novel.getTitle());

                if ("consistency-checker".equals(skillName)) {
                    input.put("chaptersAggregated", chaptersAggregated);
                    input.put("charactersAggregated", charactersAggregated);
                } else if ("pacing-analyzer".equals(skillName)) {
                    input.put("chaptersPacingData", chaptersPacingData);
                } else if ("worldview-validator".equals(skillName)) {
                    input.put("worldviewSettings", "无");
                    input.put("chaptersAggregated", chaptersAggregated);
                }

                String output = skillService.execute(skillName, toJsonString(input));
                Map<String, Object> parsed = parseJsonObject(output);
                skillsUsed.add(skillName);

                switch (skillName) {
                    case "consistency-checker" -> consistencyResult = parsed;
                    case "pacing-analyzer" -> pacingResult = parsed;
                    case "worldview-validator" -> worldviewResult = parsed;
                }
            } catch (Exception ex) {
                log.warn("全文 Skill {} 执行失败: {}", skillName, ex.getMessage());
            }
        }

        // 组合全文分析结果
        Map<String, Object> fullTextResult = new LinkedHashMap<>();
        fullTextResult.put("overallEvaluation", buildOverallEvaluation(consistencyResult, pacingResult, worldviewResult));
        fullTextResult.put("crossChapterIssues",
                consistencyResult != null ? consistencyResult.get("consistencyIssues") : new ArrayList<>());
        fullTextResult.put("plotArc",
                pacingResult != null && pacingResult.get("pacingCurve") != null
                        ? pacingResult.get("pacingCurve") : "");
        fullTextResult.put("characterArc", buildCharacterArc(aggregatedCharacters, consistencyResult));
        fullTextResult.put("worldviewAssessment",
                worldviewResult != null && worldviewResult.get("worldviewAssessment") != null
                        ? worldviewResult.get("worldviewAssessment") : "");

        // 合并 globalImprovements
        List<Map<String, Object>> globalImprovements = new ArrayList<>();
        appendImprovements(globalImprovements, consistencyResult, "consistencyIssues");
        appendImprovements(globalImprovements, pacingResult, "improvements");
        appendImprovements(globalImprovements, worldviewResult, "improvements");
        fullTextResult.put("globalImprovements", globalImprovements);

        // 附加原始 Skill 输出供参考
        if (consistencyResult != null) fullTextResult.put("consistencyDetail", consistencyResult);
        if (pacingResult != null) fullTextResult.put("pacingDetail", pacingResult);
        if (worldviewResult != null) fullTextResult.put("worldviewDetail", worldviewResult);

        context.getMetadata().put("fullTextAnalysisResult", fullTextResult);

        log.info("FULL_TEXT_ANALYSIS 完成: globalImprovements={}", globalImprovements.size());
        completeStage(runId, STAGE_FULL_TEXT_ANALYSIS, "全文分析完成", skillsUsed);
    }

    @SuppressWarnings("unchecked")
    private void appendImprovements(List<Map<String, Object>> target, Map<String, Object> source, String key) {
        if (source == null) return;
        Object obj = source.get(key);
        if (!(obj instanceof List)) return;
        List<Map<String, Object>> list = (List<Map<String, Object>>) obj;
        for (Map<String, Object> item : list) {
            if (item instanceof Map) {
                target.add(new LinkedHashMap<>(item));
            }
        }
    }

    /**
     * 路由 Prompt：让 AI 选择全文级 Skill。
     */
    private List<String> routeFullTextSkills(Novel novel, List<SkillDefinition> enabledSkills,
                                             AgentConfig agentConfig,
                                             String chaptersAggregated, String charactersAggregated,
                                             String chaptersPacingData) {
        List<SkillDefinition> fullTextSkills = enabledSkills.stream()
                .filter(def -> isFullTextLevelSkill(def.getName()))
                .toList();
        if (fullTextSkills.isEmpty()) {
            return List.of();
        }

        StringBuilder skillList = new StringBuilder();
        for (SkillDefinition def : fullTextSkills) {
            skillList.append("- ").append(def.getName()).append(": ")
                    .append(def.getDescription()).append("\n");
        }

        String prompt = "你是小说全文分析路由助手。以下是可用的全文级 Skill：\n"
                + skillList
                + "\n请判断对这部小说进行全文分析需要调用哪些 Skill（通常全部都需要）。"
                + "返回 JSON 数组，如 [\"consistency-checker\",\"pacing-analyzer\",\"worldview-validator\"]。\n"
                + "只返回 JSON 数组，不要任何其他文字，不要 markdown 代码块。\n\n"
                + "小说标题: " + novel.getTitle() + "\n"
                + "章节数: " + (chaptersAggregated != null ? chaptersAggregated.length() : 0) + " 字聚合数据\n"
                + "角色数: " + (charactersAggregated != null ? charactersAggregated.length() : 0) + " 字聚合数据\n"
                + "节奏数据: " + (chaptersPacingData != null ? chaptersPacingData.length() : 0) + " 字";

        String response = aiCallExecutor.call(prompt, agentConfig.getDefaultModel());
        Set<String> enabledNames = enabledSkills.stream()
                .map(SkillDefinition::getName)
                .collect(Collectors.toSet());
        return parseSkillNames(response).stream()
                .filter(enabledNames::contains)
                .toList();
    }

    private String buildOverallEvaluation(Map<String, Object> consistency, Map<String, Object> pacing,
                                          Map<String, Object> worldview) {
        StringBuilder sb = new StringBuilder();
        if (pacing != null && pacing.get("pacingCurve") != null) {
            sb.append("【节奏】").append(pacing.get("pacingCurve")).append(" ");
        }
        if (worldview != null && worldview.get("worldviewAssessment") != null) {
            sb.append("【世界观】").append(worldview.get("worldviewAssessment")).append(" ");
        }
        if (consistency != null) {
            Object issues = consistency.get("consistencyIssues");
            if (issues instanceof List<?> list && !list.isEmpty()) {
                sb.append("【一致性】发现 ").append(list.size()).append(" 项问题。");
            } else {
                sb.append("【一致性】未发现明显问题。");
            }
        }
        if (sb.length() == 0) {
            sb.append("全文分析完成，未发现重大问题。");
        }
        return sb.toString();
    }

    @SuppressWarnings("unchecked")
    private String buildCharacterArc(List<Map<String, Object>> aggregatedCharacters,
                                     Map<String, Object> consistency) {
        if (aggregatedCharacters == null || aggregatedCharacters.isEmpty()) {
            return "未提取到角色信息。";
        }
        StringBuilder sb = new StringBuilder();
        sb.append("共提取角色 ").append(aggregatedCharacters.size()).append(" 位: ");
        int show = Math.min(5, aggregatedCharacters.size());
        for (int i = 0; i < show; i++) {
            sb.append(aggregatedCharacters.get(i).get("name"));
            if (i < show - 1) sb.append("、");
        }
        if (aggregatedCharacters.size() > 5) sb.append("等");

        if (consistency != null) {
            List<Map<String, Object>> issues = (List<Map<String, Object>>) consistency.get("consistencyIssues");
            if (issues != null) {
                long charIssues = issues.stream()
                        .filter(i -> "人设崩塌".equals(i.get("type")) || "能力不一致".equals(i.get("type")))
                        .count();
                if (charIssues > 0) {
                    sb.append("。存在 ").append(charIssues).append(" 项人设一致性问题");
                }
            }
        }
        sb.append("。");
        return sb.toString();
    }

    // ============================================
    // 阶段 5: IMPROVEMENT_DISTRIBUTION
    // ============================================

    @SuppressWarnings("unchecked")
    private void stageImprovementDistribution(Long runId, WorkflowContext context) {
        startStage(runId, STAGE_IMPROVEMENT_DISTRIBUTION, "开始分发跨章节改进项");

        AgentConfig agentConfig = (AgentConfig) context.getMetadata().get("agentConfig");
        if (!Boolean.TRUE.equals(agentConfig.getAutoDistributeImprovements())) {
            log.info("autoDistributeImprovements=false，跳过改进项分发");
            completeStage(runId, STAGE_IMPROVEMENT_DISTRIBUTION,
                    "已跳过(autoDistributeImprovements=false)", null);
            return;
        }

        Map<String, Object> fullTextResult = (Map<String, Object>)
                context.getMetadata().get("fullTextAnalysisResult");
        List<Map<String, Object>> globalImprovements = (List<Map<String, Object>>)
                fullTextResult.get("globalImprovements");
        List<Chapter> chapters = (List<Chapter>) context.getMetadata().get("chapters");

        // chapterNumber -> chapterId 映射
        Map<Integer, Long> numberToId = new LinkedHashMap<>();
        for (Chapter ch : chapters) {
            numberToId.put(ch.getChapterNumber(), ch.getId());
        }

        Map<Long, List<Map<String, Object>>> improvementsByChapter = new LinkedHashMap<>();
        if (globalImprovements != null) {
            for (Map<String, Object> imp : globalImprovements) {
                Object affectedObj = imp.get("affectedChapterNumbers");
                if (!(affectedObj instanceof List<?> affectedList) || affectedList.isEmpty()) {
                    continue;
                }
                Map<String, Object> impWithSource = new LinkedHashMap<>(imp);
                impWithSource.put("source", "cross-chapter");

                for (Object numObj : affectedList) {
                    Integer num = toInteger(numObj);
                    if (num == null) continue;
                    Long chapterId = numberToId.get(num);
                    if (chapterId == null) {
                        log.warn("改进项引用的章节号 {} 不存在，跳过", num);
                        continue;
                    }
                    improvementsByChapter.computeIfAbsent(chapterId, k -> new ArrayList<>())
                            .add(impWithSource);
                }
            }
        }

        context.getMetadata().put("improvementsByChapter", improvementsByChapter);

        log.info("IMPROVEMENT_DISTRIBUTION 完成: 分发到 {} 个章节", improvementsByChapter.size());
        completeStage(runId, STAGE_IMPROVEMENT_DISTRIBUTION,
                "改进项已分发到 " + improvementsByChapter.size() + " 个章节", null);
    }

    // ============================================
    // 阶段 6: PERSIST
    // ============================================

    @SuppressWarnings("unchecked")
    private void stagePersist(Long runId, WorkflowContext context) throws Exception {
        startStage(runId, STAGE_PERSIST, "开始持久化分析结果");

        Long novelId = context.getNovelId();
        Map<String, Object> fullTextResult = (Map<String, Object>)
                context.getMetadata().get("fullTextAnalysisResult");
        List<Map<String, Object>> chapterAnalyses = (List<Map<String, Object>>)
                context.getMetadata().get("chapterAnalyses");
        AgentConfig agentConfig = (AgentConfig) context.getMetadata().get("agentConfig");

        // 保存全文分析结果
        String fullTextJson = toJsonString(fullTextResult);
        List<Map<String, Object>> snapshot = chapterAnalyses != null ? chapterAnalyses : new ArrayList<>();
        String snapshotJson = toJsonString(snapshot);
        novelAnalysisService.saveOrUpdate(novelId, fullTextJson, snapshotJson);

        // 分发改进项到章节分析记录
        if (Boolean.TRUE.equals(agentConfig.getAutoDistributeImprovements())) {
            Map<Long, List<Map<String, Object>>> improvementsByChapter = (Map<Long, List<Map<String, Object>>>)
                    context.getMetadata().get("improvementsByChapter");
            if (improvementsByChapter != null) {
                for (Map.Entry<Long, List<Map<String, Object>>> entry : improvementsByChapter.entrySet()) {
                    Long chapterId = entry.getKey();
                    List<Map<String, Object>> improvements = entry.getValue();
                    persistChapterImprovements(chapterId, improvements);
                }
            }
        }

        log.info("PERSIST 完成: novelId={}", novelId);
        completeStage(runId, STAGE_PERSIST, "持久化完成", null);
    }

    private void persistChapterImprovements(Long chapterId, List<Map<String, Object>> improvements) throws Exception {
        String improvementsJson = toJsonString(improvements);
        Optional<ChapterAnalysis> existing = chapterAnalysisService.getLatestByChapterId(chapterId);

        if (existing.isPresent()) {
            String existingJson = existing.get().getAnalysisResult();
            Map<String, Object> existingMap = parseJsonObject(existingJson);
            if (existingMap.isEmpty()) {
                existingMap = new LinkedHashMap<>();
            }
            existingMap.put("crossChapterImprovements", improvements);
            chapterAnalysisService.saveOrUpdate(chapterId, toJsonString(existingMap));
        } else {
            Map<String, Object> newMap = new LinkedHashMap<>();
            newMap.put("crossChapterImprovements", improvements);
            chapterAnalysisService.saveOrUpdate(chapterId, toJsonString(newMap));
        }
    }

    // ============================================
    // 辅助方法
    // ============================================

    private boolean isChapterLevelSkill(String name) {
        return "chapter-summarizer".equals(name)
                || "character-extractor".equals(name)
                || "plot-analyzer".equals(name);
    }

    private boolean isFullTextLevelSkill(String name) {
        return "consistency-checker".equals(name)
                || "pacing-analyzer".equals(name)
                || "worldview-validator".equals(name);
    }

    private String truncate(String text, int maxLen) {
        if (text == null) return "";
        return text.length() <= maxLen ? text : text.substring(0, maxLen);
    }

    private String toJsonString(Object obj) {
        try {
            return MAPPER.writeValueAsString(obj);
        } catch (Exception ex) {
            log.warn("JSON 序列化失败: {}", ex.getMessage());
            return "{}";
        }
    }

    private Map<String, Object> parseJsonObject(String json) {
        if (json == null || json.isBlank()) return new LinkedHashMap<>();
        String cleaned = json.trim();
        // 去除 markdown 代码块包裹
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceAll("^```(json)?\\s*", "").replaceAll("\\s*```$", "");
        }
        int start = cleaned.indexOf('{');
        int end = cleaned.lastIndexOf('}');
        if (start < 0 || end < 0 || end <= start) {
            return new LinkedHashMap<>();
        }
        String jsonPart = cleaned.substring(start, end + 1);
        try {
            return MAPPER.readValue(jsonPart, new TypeReference<Map<String, Object>>() {});
        } catch (Exception ex) {
            log.warn("JSON 解析失败: {}", ex.getMessage());
            return new LinkedHashMap<>();
        }
    }

    private List<String> parseSkillNames(String response) {
        if (response == null || response.isBlank()) return List.of();
        String cleaned = response.trim();
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceAll("^```(json)?\\s*", "").replaceAll("\\s*```$", "");
        }
        int start = cleaned.indexOf('[');
        int end = cleaned.lastIndexOf(']');
        if (start < 0 || end < 0 || end <= start) return List.of();
        String jsonPart = cleaned.substring(start, end + 1);
        try {
            return MAPPER.readValue(jsonPart, new TypeReference<List<String>>() {});
        } catch (Exception ex) {
            log.warn("路由响应解析失败: {}", response);
            return List.of();
        }
    }

    @SuppressWarnings("unchecked")
    private List<String> collectAllSkillsUsed(List<Map<String, Object>> chapterAnalyses) {
        Set<String> all = new LinkedHashSet<>();
        for (Map<String, Object> ca : chapterAnalyses) {
            Object obj = ca.get("skillsUsed");
            if (obj instanceof List<?> list) {
                for (Object s : list) {
                    if (s != null) all.add(String.valueOf(s));
                }
            }
        }
        return new ArrayList<>(all);
    }

    private Integer toInteger(Object obj) {
        if (obj == null) return null;
        if (obj instanceof Integer i) return i;
        if (obj instanceof Number n) return n.intValue();
        try {
            return Integer.parseInt(String.valueOf(obj));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
