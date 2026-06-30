package com.ai.novel.service;

import com.ai.novel.entity.AiConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.ai.retry.NonTransientAiException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * AI 调用执行器（功能类）。
 *
 * 职责：
 *  - 从 {@link AiConfigService} 读取数据库配置
 *  - 根据配置（可选 modelOverride）动态创建/复用 {@link ChatModel}
 *  - 执行 prompt 调用并返回文本结果
 *  - 记录关键业务流程日志（配置读取、模型创建/复用、调用耗时、错误）
 *
 * 设计目标：
 *  - 将 AI 调用细节从 {@link NovelAIService} 中剥离，便于后续扩展或修复
 *  - 通过配置签名缓存 ChatModel，避免每次调用都重建
 *  - 配置变更后签名变化，自动重建
 *  - 404 错误时尝试 fallback 到默认模型，并提供友好错误信息
 */
@Component
public class AiCallExecutor {

    private static final Logger log = LoggerFactory.getLogger(AiCallExecutor.class);

    @Autowired
    private ChatClient chatClient;

    @Autowired
    private AiConfigService aiConfigService;

    @Autowired
    @Qualifier("aiRestClientBuilder")
    private RestClient.Builder restClientBuilder;

    @Autowired(required = false)
    private WebClient.Builder webClientBuilder;

    // ChatModel 缓存（配置签名变化时自动重建）
    private volatile ChatModel cachedChatModel;
    private volatile String cachedSignature;

    // ============================================
    // 对外 API
    // ============================================

    /**
     * 执行 AI 调用。
     *
     * @param prompt         完整 prompt
     * @param modelOverride  可选模型名（null/空则使用数据库默认模型）
     * @return AI 返回的文本内容
     * @throws AiCallException 调用失败时抛出，包含模型名和错误详情
     */
    public String call(String prompt, String modelOverride) {
        if (prompt == null || prompt.isEmpty()) {
            throw new IllegalArgumentException("prompt 不能为空");
        }

        AiConfig config = aiConfigService.getConfig();
        String defaultModel = config != null ? config.getDefaultModel() : null;
        String requestedModel = resolveModelName(modelOverride, config);
        int promptLen = prompt.length();
        long start = System.currentTimeMillis();

        // 第一次尝试：使用用户选择的模型
        try {
            log.info("AI 调用开始: model={}, prompt长度={}", requestedModel, promptLen);
            String content = doCall(requestedModel, prompt, config);
            long elapsed = System.currentTimeMillis() - start;
            int resultLen = content == null ? 0 : content.length();
            log.info("AI 调用成功: model={}, 耗时={}ms, 结果长度={}", requestedModel, elapsed, resultLen);
            return content;
        } catch (NonTransientAiException ex) {
            long elapsed = System.currentTimeMillis() - start;
            // 检查是否为 404（模型不存在）
            if (isNotFoundError(ex) && modelOverride != null && !modelOverride.isEmpty()
                    && defaultModel != null && !defaultModel.equals(modelOverride)) {
                // 尝试 fallback 到默认模型
                log.warn("模型 {} 调用失败(404)，尝试 fallback 到默认模型 {}", modelOverride, defaultModel);
                try {
                    String content = doCall(defaultModel, prompt, config);
                    log.info("AI 调用成功(fallback): model={}, 耗时={}ms",
                            defaultModel, System.currentTimeMillis() - start);
                    return content;
                } catch (Exception fallbackEx) {
                    log.error("Fallback 模型 {} 也失败: {}", defaultModel, fallbackEx.getMessage());
                    throw new AiCallException(
                            "AI 调用失败: 模型[" + modelOverride + "]不可用，默认模型[" + defaultModel + "]也失败。错误: " + fallbackEx.getMessage(),
                            requestedModel, fallbackEx);
                }
            }
            log.error("AI 调用失败: model={}, 耗时={}ms, 错误={}", requestedModel, elapsed, ex.getMessage());
            throw new AiCallException(
                    "AI 调用失败: 模型[" + requestedModel + "]返回404，请检查模型名称是否正确。DashScope /models 接口返回的模型不一定都支持 chat 补全，请选择标准模型(如 qwen-plus, qwen3-max, qwen3.6-flash 等)。",
                    requestedModel, ex);
        } catch (Exception ex) {
            long elapsed = System.currentTimeMillis() - start;
            log.error("AI 调用失败: model={}, 耗时={}ms, 错误类型={}, 错误={}",
                    requestedModel, elapsed, ex.getClass().getSimpleName(), ex.getMessage());
            throw new AiCallException("AI 调用失败: " + ex.getMessage(), requestedModel, ex);
        }
    }

    private String doCall(String model, String prompt, AiConfig config) {
        ChatClient client = getOrCreateChatClient(model, config);
        return client.prompt().user(prompt).call().content();
    }

    /**
     * 检查异常是否为 404 错误。
     */
    private boolean isNotFoundError(NonTransientAiException ex) {
        // NonTransientAiException 的 message 通常包含 "404"
        return ex.getMessage() != null && ex.getMessage().contains("404");
    }

    /**
     * 使用默认 chatClient（Spring AI 自动配置）执行调用，作为兜底。
     */
    public String callWithDefaultClient(String prompt) {
        if (prompt == null || prompt.isEmpty()) {
            throw new IllegalArgumentException("prompt 不能为空");
        }
        long start = System.currentTimeMillis();
        try {
            log.info("AI 调用开始(默认Client): prompt长度={}", prompt.length());
            String content = chatClient.prompt().user(prompt).call().content();
            log.info("AI 调用成功(默认Client): 耗时={}ms", System.currentTimeMillis() - start);
            return content;
        } catch (Exception ex) {
            log.error("AI 调用失败(默认Client): 耗时={}ms, 错误={}",
                    System.currentTimeMillis() - start, ex.getMessage());
            throw new AiCallException("AI 调用失败(默认Client): " + ex.getMessage(), null, ex);
        }
    }

    /**
     * 检查指定提供商是否可用（当前仅支持 openai 兼容接口）。
     */
    public boolean isProviderAvailable(String provider) {
        if ("openai".equals(provider)) {
            AiConfig config = aiConfigService.getConfig();
            return config != null
                    && config.getApiKey() != null
                    && !config.getApiKey().isEmpty();
        }
        return false;
    }

    // ============================================
    // 内部实现
    // ============================================

    private ChatClient getOrCreateChatClient(String modelOverride, AiConfig config) {
        if (config == null || config.getApiKey() == null || config.getApiKey().isEmpty()) {
            log.warn("AI 配置缺失或 API Key 为空，回退到默认 chatClient");
            return chatClient;
        }

        String model = resolveModelName(modelOverride, config);
        String signature = buildSignature(config, model);

        ChatModel chatModel = cachedChatModel;
        if (chatModel != null && signature.equals(cachedSignature)) {
            return ChatClient.create(chatModel);
        }

        ChatModel newModel = buildChatModel(config, model);
        cachedChatModel = newModel;
        cachedSignature = signature;
        log.info("ChatModel 已创建/重建: model={}, baseUrl={}, temperature={}, maxTokens={}",
                model, config.getBaseUrl(), config.getTemperature(), config.getMaxTokens());
        return ChatClient.create(newModel);
    }

    private String resolveModelName(String modelOverride, AiConfig config) {
        if (modelOverride != null && !modelOverride.isEmpty()) {
            return modelOverride;
        }
        return config != null ? config.getDefaultModel() : "(unknown)";
    }

    private String buildSignature(AiConfig config, String model) {
        return config.getBaseUrl() + "|" + config.getApiKey() + "|" + model
                + "|" + config.getTemperature() + "|" + config.getMaxTokens();
    }

    private ChatModel buildChatModel(AiConfig config, String model) {
        WebClient.Builder webClient = (webClientBuilder != null) ? webClientBuilder : WebClient.builder();
        OpenAiApi openAiApi = new OpenAiApi(config.getBaseUrl(), config.getApiKey(), restClientBuilder, webClient);
        OpenAiChatOptions options = OpenAiChatOptions.builder()
                .withModel(model)
                .withTemperature(config.getTemperature())
                .withMaxTokens(config.getMaxTokens())
                .build();
        return new OpenAiChatModel(openAiApi, options);
    }
}
