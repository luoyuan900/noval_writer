package com.ai.novel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class ProtagonistDto {
    private Long id;
    private Long worldViewId;
    private String name;
    private String gender;
    private String age;
    private String attributes;
    private String background;
    private String personality;
    private String goals;
    private String avatarUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}