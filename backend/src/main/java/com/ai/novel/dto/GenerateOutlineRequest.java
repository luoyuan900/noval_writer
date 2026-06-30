package com.ai.novel.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 生成大纲请求
 */
@Data
public class GenerateOutlineRequest {
    
    @NotNull(message = "小说ID不能为空")
    private Long novelId;
    
    private String theme;
    
    private Integer expectedWords = 100000;
    
    private String requirements;
    
    private String provider;
    
    private String model;
}