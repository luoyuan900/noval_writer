package com.ai.novel.agent.workflow;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.List;

/**
 * Agent 工作流抽象基类。
 *
 * 提供：
 *  - 模板方法 {@link #execute(WorkflowContext)}：创建运行记录 → 执行子类 {@link #doExecute} → 更新状态
 *  - 阶段事件辅助方法：{@link #startStage} / {@link #completeStage} / {@link #failStage}
 *  - 章节子任务事件：{@link #publishChapterSubEvent}
 *  - 统一异常处理：捕获子类异常 → failStage → updateStatus(FAILED) → 不重新抛出
 */
public abstract class BaseAgentWorkflow implements AgentWorkflow {

    private static final Logger log = LoggerFactory.getLogger(BaseAgentWorkflow.class);

    protected static final String STAGE_WORKFLOW = "WORKFLOW";

    @Autowired
    protected AgentRunService agentRunService;

    @Autowired
    protected AgentRunEventBus eventBus;

    @Override
    public Long execute(WorkflowContext context) {
        Long runId = agentRunService.createRun(context.getNovelId(), getRunType());
        try {
            agentRunService.updateStatus(runId, "RUNNING");
            doExecute(runId, context);
            agentRunService.updateStatus(runId, "SUCCESS");
            eventBus.complete(runId);
            log.info("工作流执行成功: runId={}, type={}", runId, getRunType());
            return runId;
        } catch (Exception ex) {
            log.error("工作流执行失败: runId={}, type={}, error={}", runId, getRunType(), ex.getMessage(), ex);
            failStage(runId, STAGE_WORKFLOW, "工作流异常: " + ex.getMessage());
            agentRunService.updateStatus(runId, "FAILED");
            recordFailure(runId, ex);
            eventBus.complete(runId);
            return runId;
        }
    }

    /**
     * 子类实现具体编排逻辑。
     */
    protected abstract void doExecute(Long runId, WorkflowContext context) throws Exception;

    /**
     * 返回运行类型标识（如 FULL_TEXT_ANALYSIS）。
     */
    protected abstract String getRunType();

    // ============================================
    // 阶段事件辅助方法
    // ============================================

    /**
     * 标记阶段开始。
     */
    protected void startStage(Long runId, String stageName, String message) {
        log.info("阶段开始: runId={}, stage={}, msg={}", runId, stageName, message);
        agentRunService.appendStage(runId, stageName, "STARTED", message, null, null);
    }

    /**
     * 标记阶段完成。
     */
    protected void completeStage(Long runId, String stageName, String message, List<String> skillsUsed) {
        log.info("阶段完成: runId={}, stage={}, skills={}", runId, stageName, skillsUsed);
        agentRunService.appendStage(runId, stageName, "COMPLETED", message, skillsUsed, null);
    }

    /**
     * 标记阶段失败。
     */
    protected void failStage(Long runId, String stageName, String errorMessage) {
        log.warn("阶段失败: runId={}, stage={}, error={}", runId, stageName, errorMessage);
        agentRunService.appendStage(runId, stageName, "FAILED", errorMessage, null, null);
    }

    /**
     * 发布章节子任务事件（用于并行章节分析）。
     */
    protected void publishChapterSubEvent(Long runId, Long chapterId, String status,
                                          String message, List<String> skillsUsed) {
        log.info("章节子任务: runId={}, chapterId={}, status={}", runId, chapterId, status);
        agentRunService.appendStage(runId, "CHAPTER_SUB", status, message, skillsUsed, chapterId);
    }

    /**
     * 记录失败详情到 AgentRun.errorMessage。
     */
    protected void recordFailure(Long runId, Exception ex) {
        agentRunService.recordError(runId, ex.getClass().getSimpleName() + ": " + ex.getMessage());
    }
}
