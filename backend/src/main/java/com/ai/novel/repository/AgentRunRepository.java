package com.ai.novel.repository;

import com.ai.novel.entity.AgentRun;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgentRunRepository extends JpaRepository<AgentRun, Long> {

    Page<AgentRun> findByNovelIdOrderByStartedAtDesc(Long novelId, Pageable pageable);

    List<AgentRun> findByNovelIdOrderByStartedAtDesc(Long novelId);
}
