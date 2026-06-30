package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 情节建议请求
 */
@Data
public class SuggestPlotRequest {
    
    @NotNull(message = "小说ID不能为空")
    private Long novelId;
    
    @NotBlank(message = "当前情节不能为空")
    private String currentPlot;
    
    private String problems;
    
    private String requirements;
    
    private String provider;
    
    private String model;
}