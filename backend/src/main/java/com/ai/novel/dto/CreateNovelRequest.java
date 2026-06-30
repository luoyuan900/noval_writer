package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateNovelRequest {
    @NotBlank(message = "标题不能为空")
    private String title;
    
    private String description;
    
    private String genre;
}