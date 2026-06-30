package com.ai.novel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class OutlineDto {
    private Long id;
    private Long novelId;
    private Integer arcNumber;
    private String arcTitle;
    private String summary;
    private String plotPoints;
    private Long parentId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}