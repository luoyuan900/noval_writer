package com.ai.novel.repository;

import com.ai.novel.entity.Character;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CharacterRepository extends JpaRepository<Character, Long> {
    List<Character> findByWorldViewId(Long worldViewId);
    List<Character> findByWorldViewIdAndRole(Long worldViewId, String role);

    // 查询指定世界观下角色类型不等于给定值的角色（用于在人物卡片列表中排除主角）
    List<Character> findByWorldViewIdAndRoleNot(Long worldViewId, String role);
}