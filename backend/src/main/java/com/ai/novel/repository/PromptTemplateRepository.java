package com.ai.novel.repository;

import com.ai.novel.entity.PromptTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PromptTemplateRepository extends JpaRepository<PromptTemplate, Long> {
    List<PromptTemplate> findByTypeAndIsEnabledTrue(String type);

    List<PromptTemplate> findByType(String type);
}
