package com.ai.novel.repository;

import com.ai.novel.entity.AiModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AiModelRepository extends JpaRepository<AiModel, Long> {
    List<AiModel> findByProvider(String provider);

    Optional<AiModel> findByProviderAndIsDefaultTrue(String provider);

    void deleteByProvider(String provider);
}
