package com.ai.novel.controller;

import com.ai.novel.dto.CharacterDto;
import com.ai.novel.dto.CreateCharacterRequest;
import com.ai.novel.entity.Character;
import com.ai.novel.entity.User;
import com.ai.novel.repository.UserRepository;
import com.ai.novel.service.CharacterService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/characters")
public class CharacterController {

    @Autowired
    private CharacterService characterService;

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/world-view/{worldViewId}")
    public ResponseEntity<List<CharacterDto>> getCharactersByWorldViewId(
            Authentication authentication,
            @PathVariable Long worldViewId) {
        Long userId = getCurrentUserId(authentication);
        List<Character> characters = characterService.getCharactersByWorldViewId(worldViewId, userId);
        List<CharacterDto> dtos = characters.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/world-view/{worldViewId}/role/{role}")
    public ResponseEntity<List<CharacterDto>> getCharactersByWorldViewIdAndRole(
            Authentication authentication,
            @PathVariable Long worldViewId,
            @PathVariable String role) {
        Long userId = getCurrentUserId(authentication);
        List<Character> characters = characterService.getCharactersByWorldViewIdAndRole(worldViewId, role, userId);
        List<CharacterDto> dtos = characters.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CharacterDto> getCharacterById(
            Authentication authentication,
            @PathVariable Long id) {
        Long userId = getCurrentUserId(authentication);
        Character character = characterService.getCharacterById(id, userId)
                .orElseThrow(() -> new RuntimeException("角色不存在"));
        return ResponseEntity.ok(convertToDto(character));
    }

    @PostMapping
    public ResponseEntity<CharacterDto> createCharacter(
            Authentication authentication,
            @Valid @RequestBody CreateCharacterRequest request) {
        Long userId = getCurrentUserId(authentication);
        Character character = characterService.createCharacter(
                request.getWorldViewId(),
                request.getName(),
                request.getRole(),
                request.getAttributes(),
                request.getBiography(),
                request.getAvatarUrl(),
                userId
        );
        return ResponseEntity.ok(convertToDto(character));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CharacterDto> updateCharacter(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody CreateCharacterRequest request) {
        Long userId = getCurrentUserId(authentication);
        Character character = characterService.updateCharacter(
                id,
                request.getName(),
                request.getRole(),
                request.getAttributes(),
                request.getBiography(),
                request.getAvatarUrl(),
                userId
        );
        return ResponseEntity.ok(convertToDto(character));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCharacter(
            Authentication authentication,
            @PathVariable Long id) {
        Long userId = getCurrentUserId(authentication);
        characterService.deleteCharacter(id, userId);
        return ResponseEntity.ok().build();
    }

    private CharacterDto convertToDto(Character character) {
        return new CharacterDto(
                character.getId(),
                character.getWorldViewId(),
                character.getName(),
                character.getRole(),
                character.getAttributes(),
                character.getBiography(),
                character.getAvatarUrl(),
                character.getCreatedAt(),
                character.getUpdatedAt()
        );
    }

    /**
     * 从 Authentication 中解析当前登录用户的 userId。
     */
    private Long getCurrentUserId(Authentication authentication) {
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
        return user.getId();
    }
}
