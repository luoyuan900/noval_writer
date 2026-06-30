package com.ai.novel.controller;

import com.ai.novel.agent.skill.SkillDefinition;
import com.ai.novel.agent.skill.SkillService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Skill 管理控制器。
 * 提供列出 Skill、启用/禁用、获取原始 Markdown 内容与重新加载的能力。
 */
@RestController
@RequestMapping("/api/v1/skills")
public class SkillController {

    private static final Logger log = LoggerFactory.getLogger(SkillController.class);

    @Autowired
    private SkillService skillService;

    /**
     * 列出所有 Skill。
     * 前端调用: GET /api/v1/skills
     * 每项含 name/description/whenToUse/outputFormat/enabled/filePath。
     */
    @GetMapping
    public ResponseEntity<List<SkillDefinition>> list() {
        return ResponseEntity.ok(skillService.list());
    }

    /**
     * 启用/禁用指定 Skill。
     * 前端调用: PUT /api/v1/skills/{skillName}
     * 请求体: {"isEnabled": true/false}
     */
    @PutMapping("/{skillName}")
    public ResponseEntity<Map<String, Object>> setEnabled(
            @PathVariable String skillName,
            @RequestBody Map<String, Boolean> request) {
        Boolean isEnabled = request.get("isEnabled");
        if (isEnabled == null) {
            Map<String, Object> err = new HashMap<>();
            err.put("error", "isEnabled 不能为空");
            return ResponseEntity.badRequest().body(err);
        }
        try {
            skillService.setEnabled(skillName, isEnabled);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("skillName", skillName);
            response.put("isEnabled", isEnabled);
            response.put("message", "Skill " + skillName + " 已" + (isEnabled ? "启用" : "禁用"));
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException ex) {
            Map<String, Object> err = new HashMap<>();
            err.put("error", ex.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(err);
        } catch (Exception ex) {
            log.error("更新 Skill 启用状态失败: skillName={}", skillName, ex);
            Map<String, Object> err = new HashMap<>();
            err.put("error", "更新 Skill 启用状态失败");
            err.put("message", ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(err);
        }
    }

    /**
     * 获取 Skill 原始 Markdown 内容（promptTemplate 正文）。
     * 前端调用: GET /api/v1/skills/{skillName}/content
     */
    @GetMapping("/{skillName}/content")
    public ResponseEntity<Map<String, Object>> getContent(@PathVariable String skillName) {
        try {
            String content = skillService.getContent(skillName);
            Map<String, Object> response = new HashMap<>();
            response.put("skillName", skillName);
            response.put("content", content);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException ex) {
            Map<String, Object> err = new HashMap<>();
            err.put("error", ex.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(err);
        } catch (Exception ex) {
            log.error("获取 Skill 内容失败: skillName={}", skillName, ex);
            Map<String, Object> err = new HashMap<>();
            err.put("error", "获取 Skill 内容失败");
            err.put("message", ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(err);
        }
    }

    /**
     * 重新加载所有 Skill 文件。
     * 前端调用: POST /api/v1/skills/reload
     * 返回 success message + 重新加载后的列表。
     */
    @PostMapping("/reload")
    public ResponseEntity<Map<String, Object>> reload() {
        try {
            skillService.reload();
            List<SkillDefinition> skills = skillService.list();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Skill 已重新加载");
            response.put("skills", skills);
            return ResponseEntity.ok(response);
        } catch (Exception ex) {
            log.error("Skill 重新加载失败", ex);
            Map<String, Object> err = new HashMap<>();
            err.put("error", "Skill 重新加载失败");
            err.put("message", ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(err);
        }
    }
}
