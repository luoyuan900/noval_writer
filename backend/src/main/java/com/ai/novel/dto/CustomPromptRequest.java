package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 自定义Prompt请求
 */
@Data
public class CustomPromptRequest {
    
    @NotBlank(message = "系统提示词不能为空")
    private String systemPrompt;
    
    @NotBlank(message = "用户提示词不能为空")
    private String userPrompt;
    
    private String provider;
    
    private String model;
    
    private Double temperature;
    
    private Integer maxTokens;
}