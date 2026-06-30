package com.ai.novel.service;

import com.ai.novel.entity.AiConfig;
import com.ai.novel.entity.AiModel;
import com.ai.novel.repository.AiConfigRepository;
import com.ai.novel.repository.AiModelRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class AiConfigService {

    private static final Logger log = LoggerFactory.getLogger(AiConfigService.class);

    // 默认配置常量（数据库无配置时初始化使用）
    private static final String DEFAULT_PROVIDER = "openai";
    private static final String DEFAULT_API_KEY = "sk-00fdf1548fa243d09b30a61d19dc0d1b";
    private static final String DEFAULT_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode";
    private static final String DEFAULT_MODEL = "qwen-plus";
    private static final double DEFAULT_TEMPERATURE = 0.7;
    private static final int DEFAULT_MAX_TOKENS = 4096;

    @Value("${novel.db.force-init:false}")
    private boolean forceInit;

    @Autowired
    private AiConfigRepository aiConfigRepository;

    @Autowired
    private AiModelRepository aiModelRepository;

    /**
     * 启动时初始化默认配置。
     *
     * - force-init=true：清空所有 AI 配置和模型缓存，用 Java 常量重建默认配置。
     * - 数据库无配置：使用 Java 常量创建默认配置（isDefault=true）。
     * - 数据库已有配置：不做同步，完全以数据库为准。
     */
    @PostConstruct
    @Transactional
    public void initDefaultConfig() {
        if (forceInit) {
            log.warn("force-init=true，清空并重建 AI 配置...");
            aiModelRepository.deleteAll();
            aiConfigRepository.deleteAll();
        }

        Optional<AiConfig> defaultOpt = aiConfigRepository.findByIsDefaultTrue();
        if (defaultOpt.isPresent()) {
            log.info("AI 配置已存在默认项: provider={}, model={}",
                    defaultOpt.get().getProvider(), defaultOpt.get().getDefaultModel());
            return;
        }

        // 无默认配置时创建一条
        AiConfig config = new AiConfig();
        config.setProvider(DEFAULT_PROVIDER);
        config.setApiKey(DEFAULT_API_KEY);
        config.setBaseUrl(DEFAULT_BASE_URL);
        config.setDefaultModel(DEFAULT_MODEL);
        config.setTemperature(DEFAULT_TEMPERATURE);
        config.setMaxTokens(DEFAULT_MAX_TOKENS);
        config.setIsDefault(true);
        aiConfigRepository.save(config);
        log.info("已初始化默认 AI 配置: provider={}, model={}", DEFAULT_PROVIDER, DEFAULT_MODEL);
    }

    /**
     * 获取当前默认配置。
     * 优先返回 isDefault=true 的配置；若不存在则返回第一条配置；若数据库为空则初始化默认配置。
     */
    public AiConfig getConfig() {
        Optional<AiConfig> defaultOpt = aiConfigRepository.findByIsDefaultTrue();
        if (defaultOpt.isPresent()) {
            return defaultOpt.get();
        }
        List<AiConfig> all = aiConfigRepository.findAllByOrderByIsDefaultDesc();
        if (!all.isEmpty()) {
            return all.get(0);
        }
        // 数据库为空，初始化默认配置
        log.warn("数据库无任何 AI 配置，初始化默认配置");
        AiConfig config = new AiConfig();
        config.setProvider(DEFAULT_PROVIDER);
        config.setApiKey(DEFAULT_API_KEY);
        config.setBaseUrl(DEFAULT_BASE_URL);
        config.setDefaultModel(DEFAULT_MODEL);
        config.setTemperature(DEFAULT_TEMPERATURE);
        config.setMaxTokens(DEFAULT_MAX_TOKENS);
        config.setIsDefault(true);
        return aiConfigRepository.save(config);
    }

    /**
     * 按提供商获取配置。
     */
    public Optional<AiConfig> getConfigByProvider(String provider) {
        return aiConfigRepository.findByProvider(provider);
    }

    /**
     * 获取所有配置，默认的排前面。
     */
    public List<AiConfig> getAllConfigs() {
        return aiConfigRepository.findAllByOrderByIsDefaultDesc();
    }

    /**
     * 保存配置。若 provider 已存在则更新，否则新建。
     * 保持原有 upsert 逻辑。
     */
    @Transactional
    public AiConfig saveConfig(AiConfig config) {
        if (config.getProvider() == null) {
            config.setProvider(DEFAULT_PROVIDER);
        }
        Optional<AiConfig> existing = aiConfigRepository.findByProvider(config.getProvider());
        if (existing.isPresent()) {
            AiConfig db = existing.get();
            db.setApiKey(config.getApiKey());
            db.setBaseUrl(config.getBaseUrl());
            db.setDefaultModel(config.getDefaultModel());
            db.setTemperature(config.getTemperature());
            db.setMaxTokens(config.getMaxTokens());
            AiConfig saved = aiConfigRepository.save(db);
            log.info("AI 配置已更新: provider={}, model={}, baseUrl={}",
                    saved.getProvider(), saved.getDefaultModel(), saved.getBaseUrl());
            return saved;
        }
        AiConfig saved = aiConfigRepository.save(config);
        log.info("AI 配置已新建: provider={}, model={}", saved.getProvider(), saved.getDefaultModel());
        return saved;
    }

    /**
     * 设置默认配置。
     * - 先取消所有配置的 isDefault（设为 false）
     * - 再将指定 id 的配置设为 isDefault=true
     * - 同时更新该配置的 defaultModel 到 AiConfig
     */
    @Transactional
    public AiConfig setDefaultConfig(Long id) {
        AiConfig target = aiConfigRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("AI 配置不存在: " + id));

        // 取消所有配置的默认标记
        List<AiConfig> all = aiConfigRepository.findAll();
        for (AiConfig c : all) {
            if (c.getIsDefault() != null && c.getIsDefault()) {
                c.setIsDefault(false);
                aiConfigRepository.save(c);
            }
        }

        // 设置目标配置为默认
        target.setIsDefault(true);
        AiConfig saved = aiConfigRepository.save(target);
        log.info("已设置默认 AI 配置: id={}, provider={}, model={}",
                saved.getId(), saved.getProvider(), saved.getDefaultModel());
        return saved;
    }

    /**
     * 删除配置。
     * - 不允许删除默认配置
     * - 删除该配置关联的 AiModel 缓存
     */
    @Transactional
    public void deleteConfig(Long id) {
        AiConfig target = aiConfigRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("AI 配置不存在: " + id));

        if (target.getIsDefault() != null && target.getIsDefault()) {
            throw new RuntimeException("不允许删除默认 AI 配置");
        }

        // 删除关联的模型缓存
        String provider = target.getProvider();
        if (provider != null) {
            aiModelRepository.deleteByProvider(provider);
        }

        aiConfigRepository.delete(target);
        log.info("已删除 AI 配置: id={}, provider={}", id, provider);
    }

    // ============================================
    // 模型管理
    // ============================================

    /**
     * 调用提供商 /models API 获取模型列表并缓存到数据库。
     * 支持指定 provider 的配置；若 provider 为空则使用默认配置。
     */
    @Transactional
    @SuppressWarnings("unchecked")
    public List<AiModel> fetchModelsFromProvider(String provider) {
        AiConfig config;
        if (provider == null || provider.isEmpty()) {
            config = getConfig();
            provider = config.getProvider();
        } else {
            Optional<AiConfig> opt = aiConfigRepository.findByProvider(provider);
            if (opt.isEmpty()) {
                log.warn("未找到 provider={} 的配置，回退到默认配置", provider);
                config = getConfig();
                provider = config.getProvider();
            } else {
                config = opt.get();
            }
        }

        String baseUrl = config.getBaseUrl();
        String apiKey = config.getApiKey();

        RestClient restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .build();

        Map<String, Object> response = restClient.get()
                .uri("/v1/models")
                .retrieve()
                .body(Map.class);

        if (response == null) {
            return new ArrayList<>();
        }

        Object dataObj = response.get("data");
        List<Map<String, Object>> data = (dataObj instanceof List) ? (List<Map<String, Object>>) dataObj : new ArrayList<>();

        // 保留当前默认模型 ID，便于刷新后维持默认
        Optional<AiModel> currentDefault = aiModelRepository.findByProviderAndIsDefaultTrue(provider);
        String defaultModelId = currentDefault.map(AiModel::getModelId)
                .orElseGet(() -> config.getDefaultModel());

        // 清除旧数据
        aiModelRepository.deleteByProvider(provider);

        List<AiModel> models = new ArrayList<>();
        for (Map<String, Object> item : data) {
            AiModel aiModel = new AiModel();
            aiModel.setProvider(provider);
            String modelId = (String) item.get("id");
            aiModel.setModelId(modelId);
            Object name = item.getOrDefault("name", modelId);
            aiModel.setModelName(name != null ? name.toString() : modelId);
            aiModel.setIsDefault(modelId != null && modelId.equals(defaultModelId));
            aiModel.setFetchedAt(LocalDateTime.now());
            aiModelRepository.save(aiModel);
            models.add(aiModel);
        }
        log.info("已从 {} 获取并缓存 {} 个模型", provider, models.size());
        return models;
    }

    /**
     * 从数据库获取缓存的模型列表。
     */
    public List<AiModel> getCachedModels(String provider) {
        return aiModelRepository.findByProvider(provider);
    }

    /**
     * 设置默认模型。
     */
    @Transactional
    public void setDefaultModel(Long modelId) {
        AiModel target = aiModelRepository.findById(modelId)
                .orElseThrow(() -> new RuntimeException("模型不存在: " + modelId));

        // 清除同 provider 其他模型的默认标记
        List<AiModel> siblings = aiModelRepository.findByProvider(target.getProvider());
        for (AiModel m : siblings) {
            if (m.getIsDefault() != null && m.getIsDefault()) {
                m.setIsDefault(false);
                aiModelRepository.save(m);
            }
        }
        target.setIsDefault(true);
        aiModelRepository.save(target);

        // 同步更新 AiConfig 的默认模型
        AiConfig config = getConfig();
        config.setDefaultModel(target.getModelId());
        aiConfigRepository.save(config);
    }
}
