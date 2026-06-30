package com.ai.novel.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 全文分析结果实体（每个 novel 一条）。
 * analysisResult 存储聚合后的全文分析 JSON，chapterAnalysesSnapshot 存储章节分析快照。
 */
@Data
@Entity
@Table(name = "novel_analysis")
public class NovelAnalysis {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "novel_id", nullable = false, unique = true)
    private Long novelId;

    @Column(name = "analysis_result", columnDefinition = "TEXT")
    private String analysisResult;

    @Column(name = "chapter_analyses_snapshot", columnDefinition = "TEXT")
    private String chapterAnalysesSnapshot;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
