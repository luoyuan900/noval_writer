package com.ai.novel.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Data
@Entity
@Table(name = "protagonists")
public class Protagonist {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private Long worldViewId;
    
    @Column(nullable = false)
    private String name;
    
    @Column(length = 50)
    private String gender;
    
    @Column(length = 50)
    private String age;
    
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String attributes; // JSON格式的动态属性
    
    @Column(columnDefinition = "TEXT")
    private String background;
    
    @Column(columnDefinition = "TEXT")
    private String personality;
    
    @Column(columnDefinition = "TEXT")
    private String goals;
    
    @Column(length = 500)
    private String avatarUrl;
    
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