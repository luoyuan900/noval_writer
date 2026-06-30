package com.ai.novel.agent.workflow;

/**
 * 工作流阶段枚举。
 */
public enum WorkflowStage {
    INIT,
    CHAPTER_ANALYSIS,
    AGGREGATION,
    FULL_TEXT_ANALYSIS,
    IMPROVEMENT_DISTRIBUTION,
    PERSIST
}
