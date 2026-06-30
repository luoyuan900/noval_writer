package com.ai.novel.repository;

import com.ai.novel.entity.AiConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AiConfigRepository extends JpaRepository<AiConfig, Long> {
    Optional<AiConfig> findByProvider(String provider);

    Optional<AiConfig> findByIsDefaultTrue();

    List<AiConfig> findAllByOrderByIsDefaultDesc();
}
