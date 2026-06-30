package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateCustomCardRequest {
    @NotNull(message = "世界观ID不能为空")
    private Long worldViewId;
    
    @NotBlank(message = "卡片名称不能为空")
    private String name;
    
    private String type;
    
    private String rarity;
    
    private String attributes;
    
    private String description;
    
    private String effects;
    
    private String imageUrl;
}