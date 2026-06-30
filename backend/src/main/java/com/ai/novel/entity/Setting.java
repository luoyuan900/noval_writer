package com.ai.novel.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "settings")
public class Setting {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private Long worldViewId;
    
    @Column(nullable = false)
    private String name;
    
    @Column(length = 50)
    private String category; // 基础设定/规则设定/职业设定/自定义
    
    @Column(columnDefinition = "TEXT")
    private String content; // 设定内容（纯文本）
    
    @Column(nullable = false)
    private Integer sortOrder = 0;
    
    @Column(updatable = false)
    private LocalDateTime createdAt;
    
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}