package com.ai.novel.agent.workflow;

import com.ai.novel.entity.AgentConfig;
import com.ai.novel.entity.Chapter;
import com.ai.novel.entity.Novel;
import lombok.Data;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 工作流上下文：在一次全文分析运行中贯穿各阶段共享的数据。
 */
@Data
public class WorkflowContext {

    private Long novelId;

    private Novel novel;

    private List<Chapter> chapters = new ArrayList<>();

    private AgentConfig agentConfig;

    /**
     * 各阶段产出结果。key 为阶段枚举名，value 为阶段产出（可为 JSON 字符串或 POJO）。
     */
    private Map<WorkflowStage, Object> stageResults = new HashMap<>();

    /**
     * 自由扩展元数据。
     */
    private Map<String, Object> metadata = new HashMap<>();

    public WorkflowContext() {
    }

    public WorkflowContext(Long novelId, Novel novel, List<Chapter> chapters, AgentConfig agentConfig) {
        this.novelId = novelId;
        this.novel = novel;
        this.chapters = chapters == null ? new ArrayList<>() : chapters;
        this.agentConfig = agentConfig;
    }

    /**
     * 记录阶段产出。
     */
    public void putStageResult(WorkflowStage stage, Object result) {
        stageResults.put(stage, result);
    }

    /**
     * 读取阶段产出。
     */
    @SuppressWarnings("unchecked")
    public <T> T getStageResult(WorkflowStage stage) {
        return (T) stageResults.get(stage);
    }
}
