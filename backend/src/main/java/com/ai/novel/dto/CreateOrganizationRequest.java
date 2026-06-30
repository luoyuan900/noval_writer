package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateOrganizationRequest {
    @NotNull(message = "世界观ID不能为空")
    private Long worldViewId;
    
    @NotBlank(message = "组织名称不能为空")
    private String name;
    
    private String type;
    
    private String details;
}