package com.ai.novel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class CharacterDto {
    private Long id;
    private Long worldViewId;
    private String name;
    private String role;
    private String attributes;
    private String biography;
    private String avatarUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}