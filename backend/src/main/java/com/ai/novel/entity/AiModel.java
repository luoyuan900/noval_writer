package com.ai.novel.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "ai_model")
@Data
public class AiModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String provider;

    private String modelId;

    private String modelName;

    private Boolean isDefault;

    private LocalDateTime fetchedAt;
}
