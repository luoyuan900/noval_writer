package com.ai.novel.dto;

import lombok.Data;

@Data
public class UpdateChapterRequest {
    private String content;
    private Integer wordCount;
}