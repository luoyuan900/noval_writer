package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * AI创建角色请求
 */
@Data
public class CreateAICharacterRequest {
    
    @NotNull(message = "小说ID不能为空")
    private Long novelId;
    
    @NotBlank(message = "角色名称不能为空")
    private String characterName;
    
    private String characterType;
    
    private String basicDescription;
    
    private String requirements;
    
    private String provider;
    
    private String model;
}