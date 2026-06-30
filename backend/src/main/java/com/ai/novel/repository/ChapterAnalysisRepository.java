package com.ai.novel.repository;

import com.ai.novel.entity.ChapterAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface ChapterAnalysisRepository extends JpaRepository<ChapterAnalysis, Long> {
    Optional<ChapterAnalysis> findByChapterId(Long chapterId);
}
