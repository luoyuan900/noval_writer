package com.ai.novel.repository;

import com.ai.novel.entity.CustomCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CustomCardRepository extends JpaRepository<CustomCard, Long> {
    List<CustomCard> findByWorldViewId(Long worldViewId);
    List<CustomCard> findByWorldViewIdAndType(Long worldViewId, String type);
    List<CustomCard> findByWorldViewIdAndRarity(Long worldViewId, String rarity);
}