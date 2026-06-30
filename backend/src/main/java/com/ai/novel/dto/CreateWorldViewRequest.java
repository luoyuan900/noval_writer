package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateWorldViewRequest {
    @NotNull(message = "小说ID不能为空")
    private Long novelId;
    
    @NotBlank(message = "世界观名称不能为空")
    private String name;
    
    private String description;
}