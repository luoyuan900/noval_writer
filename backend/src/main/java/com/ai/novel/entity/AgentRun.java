package com.ai.novel.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * Agent 工作流运行记录。
 * 记录一次全文分析/章节分析的执行状态与阶段事件（stages 为 JSON 数组字符串）。
 */
@Data
@Entity
@Table(name = "agent_run")
public class AgentRun {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "novel_id", nullable = false)
    private Long novelId;

    @Column(name = "run_type")
    private String runType;

    @Column(name = "status")
    private String status;

    /**
     * 阶段事件 JSON 数组字符串，由 AgentRunService.appendStage 维护。
     */
    @Column(name = "stages", columnDefinition = "TEXT")
    private String stages;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @PrePersist
    protected void onCreate() {
        if (startedAt == null) {
            startedAt = LocalDateTime.now();
        }
    }
}
