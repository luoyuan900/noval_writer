package com.ai.novel.repository;

import com.ai.novel.entity.Protagonist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ProtagonistRepository extends JpaRepository<Protagonist, Long> {
    List<Protagonist> findByWorldViewId(Long worldViewId);
}