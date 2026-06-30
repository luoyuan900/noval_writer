package com.ai.novel.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * AI创建世界观请求
 */
@Data
public class CreateAIWorldViewRequest {
    
    @NotNull(message = "小说ID不能为空")
    private Long novelId;
    
    private String storyBackground;
    
    private String coreSetting;
    
    private String requirements;
    
    private String provider;
    
    private String model;
}