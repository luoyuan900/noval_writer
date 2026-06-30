package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateSettingRequest {
    @NotNull(message = "世界观ID不能为空")
    private Long worldViewId;
    
    @NotBlank(message = "设定名称不能为空")
    private String name;
    
    private String category;
    
    private String content;
    
    private Integer sortOrder;
}