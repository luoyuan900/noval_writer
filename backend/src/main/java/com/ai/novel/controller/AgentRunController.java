package com.ai.novel.controller;

import com.ai.novel.agent.workflow.AgentRunEvent;
import com.ai.novel.agent.workflow.AgentRunService;
import com.ai.novel.entity.AgentRun;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Optional;

/**
 * Agent 运行记录控制器。
 * 提供运行详情查询、SSE 事件流订阅与按 novel 列出历史运行的能力。
 */
@RestController
@RequestMapping("/api/v1")
public class AgentRunController {

    private static final Logger log = LoggerFactory.getLogger(AgentRunController.class);

    @Autowired
    private AgentRunService agentRunService;

    /**
     * 获取运行详情（含 stages JSON）。
     * 前端调用: GET /api/v1/agent-runs/{runId}
     * 不存在则返回 404。
     */
    @GetMapping("/agent-runs/{runId}")
    public ResponseEntity<AgentRun> getRun(@PathVariable Long runId) {
        Optional<AgentRun> run = agentRunService.getById(runId);
        return run
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }

    /**
     * SSE 事件流：先回放 DB 中已有阶段事件，再接 EventBus 实时事件。
     * 前端调用: GET /api/v1/agent-runs/{runId}/events
     * Spring 会自动将 Flux<AgentRunEvent> 序列化为 SSE 格式。
     */
    @GetMapping(value = "/agent-runs/{runId}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<AgentRunEvent> getEventStream(@PathVariable Long runId) {
        return agentRunService.getEventStream(runId);
    }

    /**
     * 获取指定 novel 的历史运行列表（默认 20 条）。
     * 前端调用: GET /api/v1/novels/{novelId}/agent-runs
     */
    @GetMapping("/novels/{novelId}/agent-runs")
    public ResponseEntity<List<AgentRun>> listByNovel(@PathVariable Long novelId) {
        List<AgentRun> runs = agentRunService.listByNovel(novelId, 20);
        return ResponseEntity.ok(runs);
    }
}
