package com.ai.novel.controller;

import com.ai.novel.service.NovelAIService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.Map;

/**
 * AI辅助功能控制器
 * 基于 Spring AI 框架实现
 */
@RestController
@RequestMapping("/api/v1/ai")
public class NovelAIController {

    @Autowired
    private NovelAIService novelAIService;

    /**
     * 获取可用的AI提供商
     */
    @GetMapping("/providers")
    public ResponseEntity<Map<String, Boolean>> getProviders() {
        Map<String, Boolean> providers = new HashMap<>();
        providers.put("openai", novelAIService.isProviderAvailable("openai"));
        providers.put("ollama", novelAIService.isProviderAvailable("ollama"));
        return ResponseEntity.ok(providers);
    }

    /**
     * 内容润色
     * 前端调用: POST /api/v1/ai/content/polish
     */
    @PostMapping("/content/polish")
    public ResponseEntity<Map<String, String>> polishContent(@RequestBody Map<String, Object> request) {
        String content = (String) request.get("content");
        String style = (String) request.getOrDefault("style", "balanced");

        String result = novelAIService.polishText(content, style, "玄幻");

        Map<String, String> response = new HashMap<>();
        response.put("polishedContent", result);
        response.put("content", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 章节续写/扩写
     * 前端调用: POST /api/v1/ai/chapter/continue
     */
    @PostMapping("/chapter/continue")
    public ResponseEntity<Map<String, String>> continueChapter(@RequestBody Map<String, Object> request) {
        String existingContent = (String) request.get("existingContent");
        if (existingContent == null) {
            existingContent = (String) request.get("content");
        }
        int continuationLength = request.containsKey("continuationLength")
                ? ((Number) request.get("continuationLength")).intValue()
                : 200;

        String result = novelAIService.expandText(existingContent, "normal", continuationLength);

        Map<String, String> response = new HashMap<>();
        response.put("continuation", result);
        response.put("content", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 世界观/场景描写
     * 前端调用: POST /api/v1/ai/worldview/create
     */
    @PostMapping("/worldview/create")
    public ResponseEntity<Map<String, String>> createWorldView(@RequestBody Map<String, Object> request) {
        String description = (String) request.get("description");
        if (description == null) {
            description = (String) request.get("content");
        }

        String result = novelAIService.describeObject(description);

        Map<String, String> response = new HashMap<>();
        response.put("description", result);
        response.put("content", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 剧情建议
     * 前端调用: POST /api/v1/ai/plot/suggest
     */
    @PostMapping("/plot/suggest")
    public ResponseEntity<Map<String, String>> suggestPlot(@RequestBody Map<String, Object> request) {
        String currentSituation = (String) request.get("currentSituation");
        if (currentSituation == null) {
            currentSituation = (String) request.get("content");
        }
        String context = currentSituation != null ? currentSituation : "";

        String result = novelAIService.suggestPlot(context, "");

        Map<String, String> response = new HashMap<>();
        response.put("suggestion", result);
        response.put("content", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 自定义Prompt执行
     * 前端调用: POST /api/v1/ai/custom
     */
    @PostMapping("/custom")
    public ResponseEntity<Map<String, String>> customPrompt(@RequestBody Map<String, Object> request) {
        String prompt = (String) request.get("prompt");
        String provider = (String) request.getOrDefault("provider", "default");

        String result;
        if ("default".equals(provider)) {
            result = novelAIService.customPrompt(prompt);
        } else {
            result = novelAIService.callWithProvider(provider, prompt);
        }

        Map<String, String> response = new HashMap<>();
        response.put("response", result);
        response.put("content", result);
        return ResponseEntity.ok(response);
    }

    // ============================================
    // 以下为 AGENTS.md 文档中定义的专用端点
    // ============================================

    /**
     * 句子润色
     */
    @PostMapping("/polish")
    public ResponseEntity<Map<String, String>> polishText(@RequestBody Map<String, String> request) {
        String text = request.get("text");
        String style = request.getOrDefault("style", "balanced");
        String genre = request.getOrDefault("genre", "玄幻");
        String customRequirement = request.get("customRequirement");
        String model = request.get("model");

        String result = novelAIService.polishText(text, style, genre, customRequirement, model);

        Map<String, String> response = new HashMap<>();
        response.put("polishedContent", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 单句扩写
     */
    @PostMapping("/expand")
    public ResponseEntity<Map<String, String>> expandText(@RequestBody Map<String, Object> request) {
        String text = (String) request.get("text");
        String style = (String) request.getOrDefault("style", "normal");
        Object targetWordsObj = request.get("targetWords");
        int targetWords = 200;
        if (targetWordsObj != null) {
            if (targetWordsObj instanceof Number) {
                targetWords = ((Number) targetWordsObj).intValue();
            } else {
                targetWords = Integer.parseInt(targetWordsObj.toString());
            }
        }
        String customRequirement = (String) request.get("customRequirement");
        String model = (String) request.get("model");

        String result = novelAIService.expandText(text, style, targetWords, customRequirement, model);

        Map<String, String> response = new HashMap<>();
        response.put("expandedContent", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 章节分析
     * 返回包含章节评价、角色、设定、大纲等信息的 JSON 字符串。
     */
    @PostMapping("/analyze-chapter")
    public ResponseEntity<Map<String, String>> analyzeChapter(@RequestBody Map<String, Object> request) {
        String chapterContent = (String) request.get("chapterContent");
        String chapterTitle = (String) request.get("chapterTitle");
        String previousChapters = (String) request.get("previousChapters");
        String outlineContext = (String) request.get("outlineContext");
        String customRequirement = (String) request.get("customRequirement");
        String model = (String) request.get("model");

        String result = novelAIService.analyzeChapter(chapterContent, chapterTitle, previousChapters, outlineContext, customRequirement, model);

        Map<String, String> response = new HashMap<>();
        response.put("analysisResult", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 描写辅助
     */
    @PostMapping("/describe")
    public ResponseEntity<Map<String, String>> describeObject(@RequestBody Map<String, String> request) {
        String object = request.get("object");
        String customRequirement = request.get("customRequirement");
        String model = request.get("model");

        String result = novelAIService.describeObject(object, customRequirement, model);

        Map<String, String> response = new HashMap<>();
        response.put("description", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 词汇建议
     */
    @PostMapping("/vocabulary")
    public ResponseEntity<Map<String, String>> suggestVocabulary(@RequestBody Map<String, String> request) {
        String word = request.get("word");
        String customRequirement = request.get("customRequirement");
        String model = request.get("model");

        String result = novelAIService.suggestVocabulary(word, customRequirement, model);

        Map<String, String> response = new HashMap<>();
        response.put("suggestions", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 剧情构思
     */
    @PostMapping("/plot")
    public ResponseEntity<Map<String, String>> plotSuggestions(@RequestBody Map<String, String> request) {
        String context = request.getOrDefault("context", "");
        String outline = request.getOrDefault("outline", "");
        String customRequirement = request.get("customRequirement");
        String model = request.get("model");

        String result = novelAIService.suggestPlot(context, outline, customRequirement, model);

        Map<String, String> response = new HashMap<>();
        response.put("suggestions", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 落笔点建议
     */
    @PostMapping("/hook")
    public ResponseEntity<Map<String, String>> suggestHook(@RequestBody Map<String, String> request) {
        String position = request.getOrDefault("position", "开头");
        String customRequirement = request.get("customRequirement");
        String model = request.get("model");

        String result = novelAIService.suggestHook(position, customRequirement, model);

        Map<String, String> response = new HashMap<>();
        response.put("suggestions", result);
        return ResponseEntity.ok(response);
    }

    /**
     * 角色信息整理：将全部人物信息发给 AI，优化描述、消除重复与冲突。
     * 请求体: { "characters": "[...]", "model": "可选" }
     * 返回: { "result": "[...优化后的角色 JSON 数组...]" }
     */
    @PostMapping("/characters/organize")
    public ResponseEntity<Map<String, String>> organizeCharacters(@RequestBody Map<String, Object> request) {
        String characters = (String) request.get("characters");
        String model = (String) request.get("model");

        if (characters == null || characters.isEmpty()) {
            Map<String, String> err = new HashMap<>();
            err.put("error", "characters 不能为空");
            return ResponseEntity.badRequest().body(err);
        }

        String result = novelAIService.organizeCharacters(characters, model);

        Map<String, String> response = new HashMap<>();
        response.put("result", result);
        return ResponseEntity.ok(response);
    }
}
