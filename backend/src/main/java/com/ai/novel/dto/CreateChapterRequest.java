package com.ai.novel.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateChapterRequest {
    @NotBlank(message = "标题不能为空")
    private String title;
    
    private Integer chapterNumber;
    
    private String content;
}