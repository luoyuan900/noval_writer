package com.ai.novel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class ChapterDto {
    private Long id;
    private Long novelId;
    private String title;
    private Integer chapterNumber;
    private String content;
    private Integer wordCount;
    private LocalDateTime updatedAt;
}