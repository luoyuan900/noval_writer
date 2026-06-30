package com.ai.novel.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 全文分析编排配置（单行表，id 固定为 1）。
 * 控制 Agent 工作流的并行度、改进项分发等行为。
 */
@Data
@Entity
@Table(name = "agent_config")
public class AgentConfig {
    /**
     * 固定为 1，单行配置表。
     */
    @Id
    private Long id = 1L;

    @Column(name = "max_parallel")
    private Integer maxParallel = 3;

    @Column(name = "auto_distribute_improvements")
    private Boolean autoDistributeImprovements = true;

    @Column(name = "default_model")
    private String defaultModel;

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
