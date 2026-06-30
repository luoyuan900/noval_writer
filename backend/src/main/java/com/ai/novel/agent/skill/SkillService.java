package com.ai.novel.agent.skill;

import com.ai.novel.entity.SkillState;
import com.ai.novel.repository.SkillStateRepository;
import com.ai.novel.service.AiCallExecutor;
import com.ai.novel.service.AgentConfigService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * Skill 管理服务：合并 SkillRegistry 元数据与 SkillState 持久化启用状态。
 *
 * 提供能力：
 *  - list(): 列出所有 Skill（含启用状态）
 *  - setEnabled(skillName, enabled): 更新启用状态
 *  - reload(): 重新加载 Skill 文件并同步 SkillState 表
 *  - getContent(skillName): 获取 Prompt 模板原文
 *  - getEnabledSkills(): 返回启用的 SkillDefinition（供工作流使用）
 *  - buildFunction(skillName): 构造 {@link SkillFunction} 用于执行
 *  - execute(skillName, jsonInput): 直接执行 Skill
 */
@Service
public class SkillService {

    private static final Logger log = LoggerFactory.getLogger(SkillService.class);

    @Autowired
    private SkillRegistry skillRegistry;

    @Autowired
    private SkillStateRepository skillStateRepository;

    @Autowired
    private AiCallExecutor aiCallExecutor;

    @Autowired
    private AgentConfigService agentConfigService;

    /**
     * 列出所有 Skill，合并持久化启用状态（DB 无记录时默认 true 并写入）。
     */
    @Transactional
    public List<SkillDefinition> list() {
        List<SkillDefinition> all = skillRegistry.list();
        List<SkillDefinition> result = new ArrayList<>(all.size());
        for (SkillDefinition def : all) {
            def.setEnabled(resolveEnabled(def.getName(), def.getFilePath()));
            result.add(def);
        }
        return result;
    }

    /**
     * 设置 Skill 启用状态。若 DB 无记录则新建。
     */
    @Transactional
    public void setEnabled(String skillName, boolean enabled) {
        if (!skillRegistry.contains(skillName)) {
            throw new IllegalArgumentException("Skill 不存在: " + skillName);
        }
        SkillState state = skillStateRepository.findBySkillName(skillName).orElseGet(() -> {
            SkillState s = new SkillState();
            s.setSkillName(skillName);
            SkillDefinition def = skillRegistry.get(skillName);
            if (def != null) {
                s.setFilePath(def.getFilePath());
            }
            return s;
        });
        state.setIsEnabled(enabled);
        skillStateRepository.save(state);
        log.info("Skill 启用状态已更新: name={}, enabled={}", skillName, enabled);
    }

    /**
     * 重新加载：Skill 文件 + Registry + 同步 SkillState 表（新增 Skill 默认 enabled=true）。
     */
    @Transactional
    public void reload() {
        skillRegistry.reload();
        syncSkillStates();
        log.info("SkillService reload 完成");
    }

    /**
     * 获取 Skill Prompt 模板原文。
     */
    public String getContent(String skillName) {
        SkillDefinition def = skillRegistry.get(skillName);
        if (def == null) {
            throw new IllegalArgumentException("Skill 不存在: " + skillName);
        }
        return def.getPromptTemplate();
    }

    /**
     * 返回 enabled=true 的 SkillDefinition 列表（供工作流使用）。
     */
    @Transactional
    public List<SkillDefinition> getEnabledSkills() {
        List<SkillDefinition> all = skillRegistry.list();
        List<SkillDefinition> enabled = new ArrayList<>();
        for (SkillDefinition def : all) {
            if (resolveEnabled(def.getName(), def.getFilePath())) {
                def.setEnabled(true);
                enabled.add(def);
            }
        }
        return enabled;
    }

    /**
     * 构造 SkillFunction（model 由 AgentConfig.defaultModel 动态解析）。
     */
    public SkillFunction buildFunction(String skillName) {
        SkillDefinition def = skillRegistry.get(skillName);
        if (def == null) {
            throw new IllegalArgumentException("Skill 不存在: " + skillName);
        }
        return new SkillFunction(def, aiCallExecutor,
                () -> agentConfigService.getConfig().getDefaultModel());
    }

    /**
     * 直接执行 Skill：接收 JSON 入参，返回 AI 输出。
     */
    public String execute(String skillName, String jsonInput) {
        return buildFunction(skillName).call(jsonInput);
    }

    // ============================================
    // 内部实现
    // ============================================

    /**
     * 解析 Skill 启用状态：DB 无记录时默认 true 并持久化。
     */
    private boolean resolveEnabled(String skillName, String filePath) {
        return skillStateRepository.findBySkillName(skillName)
                .orElseGet(() -> createDefaultState(skillName, filePath))
                .getIsEnabled();
    }

    private SkillState createDefaultState(String skillName, String filePath) {
        SkillState state = new SkillState();
        state.setSkillName(skillName);
        state.setIsEnabled(true);
        state.setFilePath(filePath);
        return skillStateRepository.save(state);
    }

    /**
     * 同步 SkillState 表：为 Registry 中新增的 Skill 创建默认 enabled=true 记录。
     */
    private void syncSkillStates() {
        for (SkillDefinition def : skillRegistry.list()) {
            if (!skillStateRepository.existsBySkillName(def.getName())) {
                SkillState state = new SkillState();
                state.setSkillName(def.getName());
                state.setIsEnabled(true);
                state.setFilePath(def.getFilePath());
                skillStateRepository.save(state);
                log.info("新增 SkillState 记录(默认启用): name={}", def.getName());
            }
        }
    }
}
