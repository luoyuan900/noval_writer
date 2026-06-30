package com.ai.novel.controller;

import com.ai.novel.entity.AgentConfig;
import com.ai.novel.service.AgentConfigService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * 全文分析编排配置控制器（单行配置表）。
 * 提供获取与更新 maxParallel / autoDistributeImprovements / defaultModel 的能力。
 */
@RestController
@RequestMapping("/api/v1/agent-config")
public class AgentConfigController {

    private static final Logger log = LoggerFactory.getLogger(AgentConfigController.class);

    @Autowired
    private AgentConfigService agentConfigService;

    /**
     * 获取配置。
     * 前端调用: GET /api/v1/agent-config
     */
    @GetMapping
    public ResponseEntity<AgentConfig> getConfig() {
        return ResponseEntity.ok(agentConfigService.getConfig());
    }

    /**
     * 更新配置。
     * 前端调用: PUT /api/v1/agent-config
     * 请求体可含: maxParallel / autoDistributeImprovements / defaultModel
     */
    @PutMapping
    public ResponseEntity<Map<String, Object>> updateConfig(@RequestBody Map<String, Object> request) {
        try {
            Integer maxParallel = readInteger(request.get("maxParallel"));
            Boolean autoDistribute = readBoolean(request.get("autoDistributeImprovements"));
            String defaultModel = request.get("defaultModel") == null
                    ? null
                    : request.get("defaultModel").toString();

            AgentConfig updated = agentConfigService.updateConfig(maxParallel, autoDistribute, defaultModel);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("config", updated);
            return ResponseEntity.ok(response);
        } catch (Exception ex) {
            log.error("更新 AgentConfig 失败", ex);
            Map<String, Object> err = new HashMap<>();
            err.put("error", "更新配置失败");
            err.put("message", ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(err);
        }
    }

    private Integer readInteger(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number) {
            return ((Number) value).intValue();
        }
        return Integer.parseInt(value.toString());
    }

    private Boolean readBoolean(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Boolean) {
            return (Boolean) value;
        }
        return Boolean.parseBoolean(value.toString());
    }
}
