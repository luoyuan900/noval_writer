package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateOutlineRequest {
    @NotNull(message = "小说ID不能为空")
    private Long novelId;
    
    @NotNull(message = "卷号不能为空")
    private Integer arcNumber;
    
    private String arcTitle;
    
    private String summary;
    
    private String plotPoints;
    
    private Long parentId;
}