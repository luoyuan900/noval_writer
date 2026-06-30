package com.ai.novel.repository;

import com.ai.novel.entity.NovelAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface NovelAnalysisRepository extends JpaRepository<NovelAnalysis, Long> {

    Optional<NovelAnalysis> findByNovelId(Long novelId);
}
