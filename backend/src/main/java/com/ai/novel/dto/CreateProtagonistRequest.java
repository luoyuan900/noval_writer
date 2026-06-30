package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateProtagonistRequest {
    @NotNull(message = "世界观ID不能为空")
    private Long worldViewId;
    
    @NotBlank(message = "主角名称不能为空")
    private String name;
    
    private String gender;
    
    private String age;
    
    private String attributes;
    
    private String background;
    
    private String personality;
    
    private String goals;
    
    private String avatarUrl;
}