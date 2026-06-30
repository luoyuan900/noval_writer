package com.ai.novel.service;

import com.ai.novel.entity.AgentConfig;
import com.ai.novel.repository.AgentConfigRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 全文分析编排配置服务（单行配置表，id 固定为 1）。
 */
@Service
public class AgentConfigService {

    private static final Logger log = LoggerFactory.getLogger(AgentConfigService.class);

    private static final Long SINGLETON_ID = 1L;

    @Autowired
    private AgentConfigRepository agentConfigRepository;

    /**
     * 获取配置；若 id=1 记录不存在，返回默认值并持久化。
     */
    @Transactional
    public AgentConfig getConfig() {
        return agentConfigRepository.findById(SINGLETON_ID)
                .orElseGet(this::createDefault);
    }

    /**
     * 更新配置。
     */
    @Transactional
    public AgentConfig updateConfig(Integer maxParallel, Boolean autoDistributeImprovements, String defaultModel) {
        AgentConfig config = getConfig();
        if (maxParallel != null) {
            config.setMaxParallel(maxParallel);
        }
        if (autoDistributeImprovements != null) {
            config.setAutoDistributeImprovements(autoDistributeImprovements);
        }
        if (defaultModel != null) {
            config.setDefaultModel(defaultModel.isBlank() ? null : defaultModel);
        }
        AgentConfig saved = agentConfigRepository.save(config);
        log.info("AgentConfig 已更新: maxParallel={}, autoDistribute={}, defaultModel={}",
                saved.getMaxParallel(), saved.getAutoDistributeImprovements(), saved.getDefaultModel());
        return saved;
    }

    private AgentConfig createDefault() {
        AgentConfig config = new AgentConfig();
        config.setId(SINGLETON_ID);
        config.setMaxParallel(3);
        config.setAutoDistributeImprovements(true);
        config.setDefaultModel(null);
        log.info("AgentConfig 默认记录不存在，创建默认配置");
        return agentConfigRepository.save(config);
    }
}
