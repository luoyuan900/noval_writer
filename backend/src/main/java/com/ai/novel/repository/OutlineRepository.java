package com.ai.novel.repository;

import com.ai.novel.entity.Outline;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface OutlineRepository extends JpaRepository<Outline, Long> {
    List<Outline> findByNovelIdOrderByArcNumber(Long novelId);
    List<Outline> findByNovelIdAndParentId(Long novelId, Long parentId);
}