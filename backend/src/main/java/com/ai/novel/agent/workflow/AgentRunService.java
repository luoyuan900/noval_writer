package com.ai.novel.agent.workflow;

import com.ai.novel.entity.AgentRun;
import com.ai.novel.repository.AgentRunRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

/**
 * Agent 运行记录服务。
 *
 * 职责：
 *  - 创建/更新运行记录（agent_run 表）
 *  - 维护 stages JSON 数组（追加阶段事件）
 *  - 推送事件到 {@link AgentRunEventBus}
 *  - 提供事件流（结合 EventBus 实时事件 + DB 已有事件回放）
 */
@Service
public class AgentRunService {

    private static final Logger log = LoggerFactory.getLogger(AgentRunService.class);

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    @Autowired
    private AgentRunRepository agentRunRepository;

    @Autowired
    private AgentRunEventBus eventBus;

    /**
     * 创建一次 PENDING 运行记录，返回 runId。
     */
    @Transactional
    public Long createRun(Long novelId, String runType) {
        AgentRun run = new AgentRun();
        run.setNovelId(novelId);
        run.setRunType(runType);
        run.setStatus("PENDING");
        run.setStages("[]");
        run.setStartedAt(LocalDateTime.now());
        AgentRun saved = agentRunRepository.save(run);
        log.info("AgentRun 已创建: runId={}, novelId={}, runType={}", saved.getId(), novelId, runType);
        return saved.getId();
    }

    /**
     * 更新运行状态。status 为 SUCCESS/FAILED/RUNNING 时同时设置完成时间。
     */
    @Transactional
    public void updateStatus(Long runId, String status) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            log.warn("更新状态失败，runId 不存在: {}", runId);
            return;
        }
        run.setStatus(status);
        if ("SUCCESS".equalsIgnoreCase(status) || "FAILED".equalsIgnoreCase(status)) {
            run.setCompletedAt(LocalDateTime.now());
        }
        agentRunRepository.save(run);
        log.info("AgentRun 状态更新: runId={}, status={}", runId, status);
    }

    /**
     * 记录错误信息到 AgentRun.errorMessage 列（用于工作流失败时持久化错误原因）。
     */
    @Transactional
    public void recordError(Long runId, String errorMessage) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            log.warn("记录错误失败，runId 不存在: {}", runId);
            return;
        }
        String msg = errorMessage;
        if (msg != null && msg.length() > 2000) {
            msg = msg.substring(0, 2000);
        }
        run.setErrorMessage(msg);
        agentRunRepository.save(run);
        log.info("AgentRun 错误已记录: runId={}, error={}", runId, errorMessage);
    }

    /**
     * 追加阶段事件：更新 stages JSON 数组 + 推送事件到 EventBus。
     */
    @Transactional
    public void appendStage(Long runId, String stageName, String status,
                            String message, List<String> skillsUsed, Long chapterId) {
        AgentRun run = agentRunRepository.findById(runId).orElse(null);
        if (run == null) {
            log.warn("追加阶段失败，runId 不存在: {}", runId);
            return;
        }
        List<AgentRunEvent> events = parseStages(run.getStages());
        AgentRunEvent event = new AgentRunEvent(runId, stageName, status, message);
        if (skillsUsed != null) {
            event.setSkillsUsed(skillsUsed);
        }
        event.setChapterId(chapterId);
        events.add(event);
        run.setStages(serializeStages(events));
        agentRunRepository.save(run);

        eventBus.publish(runId, event);
    }

    /**
     * 工作流完成时发送完成信号。
     */
    public void completeRun(Long runId) {
        eventBus.complete(runId);
    }

    public Optional<AgentRun> getById(Long runId) {
        return agentRunRepository.findById(runId);
    }

    /**
     * 获取指定 novel 最近 limit 条运行记录。
     */
    public List<AgentRun> listByNovel(Long novelId, int limit) {
        PageRequest page = PageRequest.of(0, Math.max(1, limit),
                Sort.by(Sort.Direction.DESC, "startedAt"));
        return agentRunRepository.findByNovelIdOrderByStartedAtDesc(novelId, page).getContent();
    }

    /**
     * 获取事件流：先回放 DB 中已有阶段事件，再接 EventBus 实时事件。
     */
    public Flux<AgentRunEvent> getEventStream(Long runId) {
        // 先订阅 EventBus（捕获订阅后的实时事件，减少丢失）
        Flux<AgentRunEvent> live = eventBus.subscribe(runId);
        // 回放 DB 中已有事件
        List<AgentRunEvent> replayed = getById(runId)
                .map(run -> parseStages(run.getStages()))
                .orElse(Collections.emptyList());
        // 若运行已结束，确保回放后发送 complete
        boolean finished = getById(runId)
                .map(run -> "SUCCESS".equalsIgnoreCase(run.getStatus())
                        || "FAILED".equalsIgnoreCase(run.getStatus()))
                .orElse(false);
        Flux<AgentRunEvent> replay = Flux.fromIterable(replayed);
        if (finished) {
            return replay.concatWith(Flux.empty());
        }
        return replay.concatWith(live);
    }

    // ============================================
    // 内部实现
    // ============================================

    private List<AgentRunEvent> parseStages(String stagesJson) {
        if (stagesJson == null || stagesJson.isBlank()) {
            return new ArrayList<>();
        }
        try {
            List<AgentRunEvent> list = OBJECT_MAPPER.readValue(stagesJson,
                    new TypeReference<List<AgentRunEvent>>() {});
            return list == null ? new ArrayList<>() : list;
        } catch (Exception ex) {
            log.warn("stages JSON 解析失败，重置为空数组: {}", ex.getMessage());
            return new ArrayList<>();
        }
    }

    private String serializeStages(List<AgentRunEvent> events) {
        try {
            return OBJECT_MAPPER.writeValueAsString(events);
        } catch (Exception ex) {
            log.warn("stages JSON 序列化失败: {}", ex.getMessage());
            return "[]";
        }
    }
}
