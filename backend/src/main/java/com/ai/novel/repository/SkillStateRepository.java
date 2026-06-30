package com.ai.novel.repository;

import com.ai.novel.entity.SkillState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SkillStateRepository extends JpaRepository<SkillState, Long> {

    Optional<SkillState> findBySkillName(String skillName);

    boolean existsBySkillName(String skillName);
}
