package com.ai.novel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class OrganizationDto {
    private Long id;
    private Long worldViewId;
    private String name;
    private String type;
    private String details;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}