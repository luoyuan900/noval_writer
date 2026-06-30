package com.ai.novel.repository;

import com.ai.novel.entity.WorldView;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface WorldViewRepository extends JpaRepository<WorldView, Long> {
    List<WorldView> findByNovelId(Long novelId);
    Optional<WorldView> findByNovelIdAndName(Long novelId, String name);
}