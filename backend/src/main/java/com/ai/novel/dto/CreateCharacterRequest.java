package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateCharacterRequest {
    @NotNull(message = "世界观ID不能为空")
    private Long worldViewId;
    
    @NotBlank(message = "角色名称不能为空")
    private String name;
    
    private String role;
    
    private String attributes;
    
    private String biography;
    
    private String avatarUrl;
}