package com.ai.novel.service;

import com.ai.novel.entity.Character;
import com.ai.novel.repository.CharacterRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class CharacterService {

    @Autowired
    private CharacterRepository characterRepository;

    @Autowired
    private WorldViewService worldViewService;

    public List<Character> getCharactersByWorldViewId(Long worldViewId, Long userId) {
        worldViewService.checkWorldViewOwnership(worldViewId, userId);
        // 人物卡片列表中排除主角（主角由独立的 Protagonist 实体管理）
        return characterRepository.findByWorldViewIdAndRoleNot(worldViewId, "主角");
    }

    public List<Character> getCharactersByWorldViewIdAndRole(Long worldViewId, String role, Long userId) {
        worldViewService.checkWorldViewOwnership(worldViewId, userId);
        return characterRepository.findByWorldViewIdAndRole(worldViewId, role);
    }

    public Optional<Character> getCharacterById(Long id, Long userId) {
        Character character = characterRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("角色不存在"));
        worldViewService.checkWorldViewOwnership(character.getWorldViewId(), userId);
        return Optional.of(character);
    }

    @Transactional
    public Character createCharacter(Long worldViewId, String name, String role,
                                      String attributes, String biography, String avatarUrl, Long userId) {
        worldViewService.checkWorldViewOwnership(worldViewId, userId);
        Character character = new Character();
        character.setWorldViewId(worldViewId);
        character.setName(name);
        character.setRole(role);
        character.setAttributes(attributes);
        character.setBiography(biography);
        character.setAvatarUrl(avatarUrl);

        return characterRepository.save(character);
    }

    @Transactional
    public Character updateCharacter(Long id, String name, String role,
                                      String attributes, String biography, String avatarUrl, Long userId) {
        Character character = characterRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("角色不存在"));

        worldViewService.checkWorldViewOwnership(character.getWorldViewId(), userId);

        if (name != null) {
            character.setName(name);
        }

        if (role != null) {
            character.setRole(role);
        }

        if (attributes != null) {
            character.setAttributes(attributes);
        }

        if (biography != null) {
            character.setBiography(biography);
        }

        if (avatarUrl != null) {
            character.setAvatarUrl(avatarUrl);
        }

        return characterRepository.save(character);
    }

    @Transactional
    public void deleteCharacter(Long id, Long userId) {
        Character character = characterRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("角色不存在"));

        worldViewService.checkWorldViewOwnership(character.getWorldViewId(), userId);

        characterRepository.delete(character);
    }
}
