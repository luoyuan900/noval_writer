package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 生成对话请求
 */
@Data
public class GenerateDialogueRequest {
    
    @NotNull(message = "小说ID不能为空")
    private Long novelId;
    
    @NotBlank(message = "场景描述不能为空")
    private String sceneDescription;
    
    @NotBlank(message = "参与角色不能为空")
    private String characters;
    
    private String dialoguePurpose;
    
    private String emotionalTone;
    
    private String previousContent;
    
    private Integer wordCount = 500;
    
    private String requirements;
    
    private String provider;
    
    private String model;
}