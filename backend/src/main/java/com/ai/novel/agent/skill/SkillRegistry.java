package com.ai.novel.agent.skill;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Skill 注册中心：内存 Map<String, SkillDefinition>。
 * 启动时通过 {@link SkillLoader} 加载，提供 list/get/reload。
 */
@Component
public class SkillRegistry {

    private static final Logger log = LoggerFactory.getLogger(SkillRegistry.class);

    @Autowired
    private SkillLoader skillLoader;

    private final Map<String, SkillDefinition> skills = new ConcurrentHashMap<>();

    @PostConstruct
    public void init() {
        reload();
    }

    /**
     * 重新加载所有 Skill。
     */
    public synchronized void reload() {
        List<SkillDefinition> loaded = skillLoader.reload();
        Map<String, SkillDefinition> newMap = new ConcurrentHashMap<>();
        for (SkillDefinition def : loaded) {
            newMap.put(def.getName(), def);
        }
        skills.clear();
        skills.putAll(newMap);
        log.info("SkillRegistry 已注册 {} 个 Skill: {}", skills.size(), skills.keySet());
    }

    /**
     * 返回所有 Skill 定义的不可变副本。
     */
    public List<SkillDefinition> list() {
        return Collections.unmodifiableList(new ArrayList<>(skills.values()));
    }

    /**
     * 按名称获取 Skill 定义。
     */
    public SkillDefinition get(String name) {
        return skills.get(name);
    }

    /**
     * 是否存在指定 Skill。
     */
    public boolean contains(String name) {
        return skills.containsKey(name);
    }
}
