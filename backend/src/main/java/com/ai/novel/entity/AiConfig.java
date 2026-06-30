package com.ai.novel.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "ai_config")
@Data
public class AiConfig {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String provider;

    private String apiKey;

    private String baseUrl;

    private String defaultModel;

    private Double temperature;

    private Integer maxTokens;

    @Column(name = "is_default")
    private Boolean isDefault;

    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
