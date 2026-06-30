package com.ai.novel.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.ai.ollama.OllamaChatModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.web.client.RestClient;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class SpringAIConfig {

    // 默认占位配置（仅用于 Spring AI 自动配置 Bean 创建，实际运行时配置从数据库读取）
    private static final String PLACEHOLDER_API_KEY = "placeholder";
    private static final String PLACEHOLDER_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode";
    private static final String PLACEHOLDER_MODEL = "qwen-plus";
    private static final double DEFAULT_TEMPERATURE = 0.7;
    private static final int DEFAULT_MAX_TOKENS = 4096;

    @Autowired(required = false)
    private OllamaChatModel ollamaChatModel;

    /**
     * 自定义 OpenAiChatModel，使用带响应Content-Type修正的RestClient。
     *
     * DashScope兼容接口返回 Content-Type: application/octet-stream，
     * 而Spring AI的OpenAiApi期望 application/json，导致反序列化失败。
     * 这里通过注入自定义的 RestClient.Builder（aiRestClientBuilder）解决该问题。
     *
     * 注意：此 Bean 仅作为 Spring AI 自动配置的占位 Bean，
     * 实际 AI 调用时 AiCallExecutor 会从数据库读取配置并动态创建 ChatModel。
     *
     * 该Bean会替代Spring AI自动配置的OpenAiChatModel
     * （自动配置使用 @ConditionalOnMissingBean，检测到本Bean后将不再创建）。
     */
    @Bean
    @Primary
    public OpenAiChatModel openAiChatModel(
            @Qualifier("aiRestClientBuilder") RestClient.Builder restClientBuilder,
            @Autowired(required = false) WebClient.Builder webClientBuilder) {
        WebClient.Builder webClient = (webClientBuilder != null) ? webClientBuilder : WebClient.builder();
        OpenAiApi openAiApi = new OpenAiApi(PLACEHOLDER_BASE_URL, PLACEHOLDER_API_KEY, restClientBuilder, webClient);
        OpenAiChatOptions options = OpenAiChatOptions.builder()
                .withModel(PLACEHOLDER_MODEL)
                .withTemperature(DEFAULT_TEMPERATURE)
                .withMaxTokens(DEFAULT_MAX_TOKENS)
                .build();
        return new OpenAiChatModel(openAiApi, options);
    }

    @Bean
    @Primary
    public ChatClient chatClient(OpenAiChatModel openAiChatModel) {
        if (openAiChatModel != null) {
            return ChatClient.create(openAiChatModel);
        } else if (ollamaChatModel != null) {
            return ChatClient.create(ollamaChatModel);
        }
        throw new IllegalStateException("No AI model available. Please configure OpenAI or Ollama.");
    }

    @Bean("openaiChatClient")
    public ChatClient openaiChatClient(OpenAiChatModel openAiChatModel) {
        if (openAiChatModel != null) {
            return ChatClient.create(openAiChatModel);
        }
        return null;
    }

    @Bean("ollamaChatClient")
    public ChatClient ollamaChatClient() {
        if (ollamaChatModel != null) {
            return ChatClient.create(ollamaChatModel);
        }
        return null;
    }
}
