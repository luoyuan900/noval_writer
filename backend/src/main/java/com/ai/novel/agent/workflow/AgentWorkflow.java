package com.ai.novel.agent.workflow;

/**
 * Agent 工作流接口。
 * 实现类负责编排多阶段分析流程，返回 runId。
 */
public interface AgentWorkflow {

    /**
     * 执行工作流。
     *
     * @param context 工作流上下文
     * @return 本次运行的 runId（对应 agent_run.id）
     */
    Long execute(WorkflowContext context);
}
