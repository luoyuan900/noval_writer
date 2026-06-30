package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 内容润色请求
 */
@Data
public class PolishContentRequest {
    
    @NotBlank(message = "原始内容不能为空")
    private String originalContent;
    
    private String polishDirection;
    
    private String styleRequirement;
    
    private String requirements;
    
    private String provider;
    
    private String model;
}