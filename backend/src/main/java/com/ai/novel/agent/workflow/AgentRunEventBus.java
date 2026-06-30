package com.ai.novel.agent.workflow;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Agent 运行事件总线：基于 Reactor Sinks.Many，按 runId 分发事件。
 *
 * 提供：
 *  - {@link #publish(Long, AgentRunEvent)}：发布事件
 *  - {@link #subscribe(Long)}：订阅指定 runId 的事件流
 *  - {@link #complete(Long)}：发送完成信号并清理 sink
 */
@Component
public class AgentRunEventBus {

    private static final Logger log = LoggerFactory.getLogger(AgentRunEventBus.class);

    /**
     * runId -> Sinks.Many。每个 run 一个独立的 sink。
     */
    private final Map<Long, Sinks.Many<AgentRunEvent>> sinks = new ConcurrentHashMap<>();

    /**
     * 订阅指定 runId 的事件流。若 sink 不存在则创建。
     */
    public Flux<AgentRunEvent> subscribe(Long runId) {
        Sinks.Many<AgentRunEvent> sink = sinks.computeIfAbsent(runId,
                k -> Sinks.many().multicast().onBackpressureBuffer());
        return sink.asFlux();
    }

    /**
     * 发布事件到指定 runId 的流。
     */
    public void publish(Long runId, AgentRunEvent event) {
        if (runId == null || event == null) {
            return;
        }
        event.setRunId(runId);
        Sinks.Many<AgentRunEvent> sink = sinks.get(runId);
        if (sink == null) {
            sink = sinks.computeIfAbsent(runId,
                    k -> Sinks.many().multicast().onBackpressureBuffer());
        }
        Sinks.EmitResult result = sink.tryEmitNext(event);
        if (result.isFailure()) {
            log.warn("事件发布失败: runId={}, stage={}, result={}", runId, event.getStageName(), result);
        }
    }

    /**
     * 发送完成信号并清理 sink。
     */
    public void complete(Long runId) {
        Sinks.Many<AgentRunEvent> sink = sinks.remove(runId);
        if (sink != null) {
            Sinks.EmitResult result = sink.tryEmitComplete();
            if (result.isFailure()) {
                log.debug("事件流完成信号发送结果: runId={}, result={}", runId, result);
            }
        }
    }
}
