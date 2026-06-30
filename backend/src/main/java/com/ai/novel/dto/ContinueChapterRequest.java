package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 章节续写请求
 */
@Data
public class ContinueChapterRequest {
    
    @NotNull(message = "小说ID不能为空")
    private Long novelId;
    
    @NotNull(message = "章节ID不能为空")
    private Long chapterId;
    
    private Integer wordCount = 1000;
    
    private String requirements;
    
    private String provider;
    
    private String model;
}