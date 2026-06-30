package com.ai.novel.controller;

import com.ai.novel.entity.NovelAnalysis;
import com.ai.novel.service.NovelAIService;
import com.ai.novel.service.NovelAnalysisService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * 小说全文分析控制器。
 * 提供触发全文分析与获取最近一次分析结果的能力。
 */
@RestController
@RequestMapping("/api/v1/novels")
public class NovelAnalysisController {

    private static final Logger log = LoggerFactory.getLogger(NovelAnalysisController.class);

    @Autowired
    private NovelAIService novelAIService;

    @Autowired
    private NovelAnalysisService novelAnalysisService;

    /**
     * 触发全文分析（异步执行）。
     * 前端调用: POST /api/v1/novels/{novelId}/full-analysis
     * 返回 runId 供前端订阅 SSE 事件流。
     */
    @PostMapping("/{novelId}/full-analysis")
    public ResponseEntity<Map<String, Object>> triggerFullAnalysis(@PathVariable Long novelId) {
        try {
            Long runId = novelAIService.triggerFullTextAnalysis(novelId);
            Map<String, Object> response = new HashMap<>();
            response.put("runId", runId);
            return ResponseEntity.ok(response);
        } catch (Exception ex) {
            log.error("触发全文分析失败: novelId={}", novelId, ex);
            Map<String, Object> err = new HashMap<>();
            err.put("error", "触发全文分析失败");
            err.put("message", ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(err);
        }
    }

    /**
     * 获取最近一次全文分析结果。
     * 前端调用: GET /api/v1/novels/{novelId}/full-analysis
     * 不存在则返回 404。
     */
    @GetMapping("/{novelId}/full-analysis")
    public ResponseEntity<NovelAnalysis> getLatestAnalysis(@PathVariable Long novelId) {
        Optional<NovelAnalysis> analysis = novelAnalysisService.getLatestByNovelId(novelId);
        return analysis
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }
}
