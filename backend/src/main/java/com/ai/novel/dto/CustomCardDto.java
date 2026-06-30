package com.ai.novel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class CustomCardDto {
    private Long id;
    private Long worldViewId;
    private String name;
    private String type;
    private String rarity;
    private String attributes;
    private String description;
    private String effects;
    private String imageUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}