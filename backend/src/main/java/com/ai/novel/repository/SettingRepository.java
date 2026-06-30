package com.ai.novel.repository;

import com.ai.novel.entity.Setting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface SettingRepository extends JpaRepository<Setting, Long> {
    List<Setting> findByWorldViewIdOrderBySortOrder(Long worldViewId);
    List<Setting> findByWorldViewIdAndCategory(Long worldViewId, String category);
}