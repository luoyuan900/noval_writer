package com.ai.novel.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Data
@Entity
@Table(name = "custom_cards")
public class CustomCard {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private Long worldViewId;
    
    @Column(nullable = false)
    private String name;
    
    @Column(length = 50)
    private String type; // 卡片类型：技能/事件/地点/物品等
    
    @Column(length = 50)
    private String rarity; // 稀有度：普通/稀有/史诗/传说等
    
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String attributes; // JSON格式的动态属性
    
    @Column(columnDefinition = "TEXT")
    private String description; // 卡片描述
    
    @Column(columnDefinition = "TEXT")
    private String effects; // 卡片效果
    
    @Column(length = 500)
    private String imageUrl;
    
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