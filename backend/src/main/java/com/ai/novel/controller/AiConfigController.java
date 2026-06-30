package com.ai.novel.controller;

import com.ai.novel.entity.AiConfig;
import com.ai.novel.entity.AiModel;
import com.ai.novel.service.AiConfigService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

/**
 * AI 配置与模型管理控制器
 */
@RestController
@RequestMapping("/api/v1/ai")
public class AiConfigController {

    private static final Logger log = LoggerFactory.getLogger(AiConfigController.class);

    @Autowired
    private AiConfigService aiConfigService;

    /**
     * 获取当前 AI 配置
     */
    @GetMapping("/config")
    public ResponseEntity<AiConfig> getConfig() {
        return ResponseEntity.ok(aiConfigService.getConfig());
    }

    /**
     * 保存 AI 配置
     */
    @PutMapping("/config")
    public ResponseEntity<AiConfig> saveConfig(@RequestBody AiConfig config) {
        return ResponseEntity.ok(aiConfigService.saveConfig(config));
    }

    /**
     * 获取所有 AI 配置列表（默认的排前面）
     */
    @GetMapping("/configs")
    public ResponseEntity<List<AiConfig>> getAllConfigs() {
        return ResponseEntity.ok(aiConfigService.getAllConfigs());
    }

    /**
     * 创建新的 AI 配置
     */
    @PostMapping("/configs")
    public ResponseEntity<AiConfig> createConfig(@RequestBody AiConfig config) {
        return ResponseEntity.ok(aiConfigService.saveConfig(config));
    }

    /**
     * 设置默认 AI 配置
     */
    @PutMapping("/configs/{id}/default")
    public ResponseEntity<AiConfig> setDefaultConfig(@PathVariable Long id) {
        return ResponseEntity.ok(aiConfigService.setDefaultConfig(id));
    }

    /**
     * 删除 AI 配置（不允许删除默认配置）
     */
    @DeleteMapping("/configs/{id}")
    public ResponseEntity<Map<String, String>> deleteConfig(@PathVariable Long id) {
        aiConfigService.deleteConfig(id);
        return ResponseEntity.ok(Map.of("message", "配置已删除"));
    }

    /**
     * 获取模型列表。
     * 可选参数 provider（默认 openai）、refresh=true 强制刷新。
     */
    @GetMapping("/models")
    public ResponseEntity<List<AiModel>> getModels(
            @RequestParam(defaultValue = "openai") String provider,
            @RequestParam(required = false) Boolean refresh) {
        List<AiModel> models;
        if (Boolean.TRUE.equals(refresh)) {
            models = aiConfigService.fetchModelsFromProvider(provider);
        } else {
            models = aiConfigService.getCachedModels(provider);
            if (models.isEmpty()) {
                models = aiConfigService.fetchModelsFromProvider(provider);
            }
        }
        return ResponseEntity.ok(models);
    }

    /**
     * 设置默认模型
     */
    @PutMapping("/models/{id}/default")
    public ResponseEntity<Map<String, String>> setDefaultModel(@PathVariable Long id) {
        aiConfigService.setDefaultModel(id);
        return ResponseEntity.ok(Map.of("message", "默认模型已更新"));
    }

    /**
     * 诊断接口：直接调用 DashScope 并返回原始响应，用于排查 404 等问题。
     * GET /api/v1/ai/diagnose?model=qwen3.7-plus-2026-05-26
     */
    @GetMapping("/diagnose")
    public ResponseEntity<?> diagnose(@RequestParam String model) {
        AiConfig config = aiConfigService.getConfig();
        if (config == null || config.getApiKey() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "AI 配置未设置"));
        }

        String baseUrl = config.getBaseUrl();
        String apiKey = config.getApiKey();

        // Spring AI OpenAiApi 会自动拼接 /v1/chat/completions
        // 所以实际请求 URL = baseUrl + "/v1/chat/completions"
        String actualUrl = baseUrl.endsWith("/") ? baseUrl + "v1/chat/completions" : baseUrl + "/v1/chat/completions";
        log.info("诊断请求: baseUrl={}, 实际URL={}, model={}", baseUrl, actualUrl, model);

        RestClient restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .defaultHeader("Content-Type", "application/json")
                .build();

        String requestBody = """
                {
                    "model": "%s",
                    "messages": [{"role": "user", "content": "say hi"}],
                    "max_tokens": 10
                }
                """.formatted(model);

        try {
            String response = restClient.post()
                    .uri("/v1/chat/completions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(String.class);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "baseUrl", baseUrl,
                    "requestUrl", actualUrl,
                    "model", model,
                    "requestBody", requestBody,
                    "response", response));
        } catch (HttpStatusCodeException ex) {
            String rawBody = ex.getResponseBodyAsString();
            int status = ex.getStatusCode().value();
            MediaType contentType = ex.getResponseHeaders() != null ? ex.getResponseHeaders().getContentType() : null;
            log.error("诊断失败: baseUrl={}, requestUrl={}, status={}, contentType={}, body={}", baseUrl, actualUrl, status, contentType, rawBody);
            return ResponseEntity.status(status).body(Map.of(
                    "status", "error",
                    "baseUrl", baseUrl,
                    "requestUrl", actualUrl,
                    "model", model,
                    "requestBody", requestBody,
                    "httpStatus", status,
                    "contentType", contentType != null ? contentType.toString() : "null",
                    "rawBody", rawBody));
        } catch (Exception ex) {
            log.error("诊断异常: {}", ex.getMessage(), ex);
            return ResponseEntity.status(500).body(Map.of(
                    "status", "exception",
                    "baseUrl", baseUrl,
                    "requestUrl", actualUrl,
                    "model", model,
                    "message", ex.getMessage(),
                    "type", ex.getClass().getName()));
        }
    }
}
