package com.ai.novel.controller;

import com.ai.novel.entity.ChapterAnalysis;
import com.ai.novel.service.ChapterAnalysisService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * 章节分析结果持久化控制器。
 * 提供 AI 章节分析结果的保存与查询接口。
 */
@RestController
@RequestMapping("/api/v1/chapters")
public class ChapterAnalysisController {

    @Autowired
    private ChapterAnalysisService chapterAnalysisService;

    /**
     * 保存或更新指定章节的分析结果。
     * 前端调用: POST /api/v1/chapters/{chapterId}/analysis
     */
    @PostMapping("/{chapterId}/analysis")
    public ResponseEntity<Map<String, Object>> saveAnalysis(
            @PathVariable Long chapterId,
            @RequestBody Map<String, String> request) {
        String analysisResult = request.get("analysisResult");
        if (analysisResult == null || analysisResult.isEmpty()) {
            Map<String, Object> err = new HashMap<>();
            err.put("error", "analysisResult 不能为空");
            return ResponseEntity.badRequest().body(err);
        }

        ChapterAnalysis saved = chapterAnalysisService.saveOrUpdate(chapterId, analysisResult);

        Map<String, Object> response = new HashMap<>();
        response.put("id", saved.getId());
        response.put("chapterId", saved.getChapterId());
        response.put("analysisResult", saved.getAnalysisResult());
        response.put("updatedAt", saved.getUpdatedAt());
        return ResponseEntity.ok(response);
    }

    /**
     * 获取指定章节最近一次的分析结果。
     * 前端调用: GET /api/v1/chapters/{chapterId}/analysis
     * 不存在则返回 404。
     */
    @GetMapping("/{chapterId}/analysis")
    public ResponseEntity<Map<String, Object>> getAnalysis(@PathVariable Long chapterId) {
        Optional<ChapterAnalysis> analysis = chapterAnalysisService.getLatestByChapterId(chapterId);
        if (analysis.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }

        ChapterAnalysis a = analysis.get();
        Map<String, Object> response = new HashMap<>();
        response.put("id", a.getId());
        response.put("chapterId", a.getChapterId());
        response.put("analysisResult", a.getAnalysisResult());
        response.put("createdAt", a.getCreatedAt());
        response.put("updatedAt", a.getUpdatedAt());
        return ResponseEntity.ok(response);
    }
}
