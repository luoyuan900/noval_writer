package com.ai.novel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class NovelDto {
    private Long id;
    private String title;
    private String description;
    private String genre;
    private Integer totalWords;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}