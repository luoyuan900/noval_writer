package com.ai.novel.repository;

import com.ai.novel.entity.Item;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ItemRepository extends JpaRepository<Item, Long> {
    List<Item> findByWorldViewId(Long worldViewId);
    List<Item> findByWorldViewIdAndType(Long worldViewId, String type);
    List<Item> findByWorldViewIdAndRarity(Long worldViewId, String rarity);
}