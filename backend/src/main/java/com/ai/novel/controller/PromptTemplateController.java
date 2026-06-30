package com.ai.novel.controller;

import com.ai.novel.entity.PromptTemplate;
import com.ai.novel.service.PromptTemplateService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 提示词模板管理控制器
 */
@RestController
@RequestMapping("/api/v1/ai/prompts")
public class PromptTemplateController {

    @Autowired
    private PromptTemplateService promptTemplateService;

    /**
     * 获取所有模板，可选按类型过滤
     */
    @GetMapping
    public ResponseEntity<List<PromptTemplate>> getTemplates(
            @RequestParam(required = false) String type) {
        List<PromptTemplate> templates = (type != null && !type.isEmpty())
                ? promptTemplateService.getTemplatesByType(type)
                : promptTemplateService.getAllTemplates();
        return ResponseEntity.ok(templates);
    }

    /**
     * 创建模板
     */
    @PostMapping
    public ResponseEntity<PromptTemplate> createTemplate(@RequestBody PromptTemplate template) {
        return ResponseEntity.ok(promptTemplateService.createTemplate(template));
    }

    /**
     * 更新模板
     */
    @PutMapping("/{id}")
    public ResponseEntity<PromptTemplate> updateTemplate(
            @PathVariable Long id,
            @RequestBody PromptTemplate template) {
        return ResponseEntity.ok(promptTemplateService.updateTemplate(id, template));
    }

    /**
     * 删除模板
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTemplate(@PathVariable Long id) {
        promptTemplateService.deleteTemplate(id);
        return ResponseEntity.ok().build();
    }

    /**
     * 启用模板（同类型其他模板自动禁用）
     */
    @PutMapping("/{id}/enable")
    public ResponseEntity<Void> enableTemplate(@PathVariable Long id) {
        promptTemplateService.enableTemplate(id);
        return ResponseEntity.ok().build();
    }
}
