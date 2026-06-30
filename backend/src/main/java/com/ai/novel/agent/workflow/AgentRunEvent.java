package com.ai.novel.agent.workflow;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Agent 运行事件 POJO，用于 SSE 推送。
 */
@Data
public class AgentRunEvent {

    private Long runId;

    private String stageName;

    /**
     * 事件状态：STARTED / COMPLETED / FAILED / CHAPTER_SUB 等。
     */
    private String status;

    private LocalDateTime timestamp;

    private String message;

    private List<String> skillsUsed = new ArrayList<>();

    /**
     * 章节子任务关联的章节 ID（仅章节级事件有效）。
     */
    private Long chapterId;

    public AgentRunEvent() {
        this.timestamp = LocalDateTime.now();
    }

    public AgentRunEvent(Long runId, String stageName, String status, String message) {
        this.runId = runId;
        this.stageName = stageName;
        this.status = status;
        this.message = message;
        this.timestamp = LocalDateTime.now();
    }
}
