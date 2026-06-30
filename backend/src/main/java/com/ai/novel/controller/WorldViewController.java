package com.ai.novel.controller;

import com.ai.novel.dto.CreateWorldViewRequest;
import com.ai.novel.dto.WorldViewDto;
import com.ai.novel.entity.User;
import com.ai.novel.entity.WorldView;
import com.ai.novel.repository.UserRepository;
import com.ai.novel.service.WorldViewService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/world-views")
public class WorldViewController {

    @Autowired
    private WorldViewService worldViewService;

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/novel/{novelId}")
    public ResponseEntity<List<WorldViewDto>> getWorldViewsByNovelId(
            Authentication authentication,
            @PathVariable Long novelId) {
        Long userId = getCurrentUserId(authentication);
        List<WorldView> worldViews = worldViewService.getWorldViewsByNovelId(novelId, userId);
        List<WorldViewDto> dtos = worldViews.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<WorldViewDto> getWorldViewById(
            Authentication authentication,
            @PathVariable Long id) {
        Long userId = getCurrentUserId(authentication);
        WorldView worldView = worldViewService.getWorldViewById(id, userId)
                .orElseThrow(() -> new RuntimeException("世界观不存在"));
        return ResponseEntity.ok(convertToDto(worldView));
    }

    @PostMapping
    public ResponseEntity<WorldViewDto> createWorldView(
            Authentication authentication,
            @Valid @RequestBody CreateWorldViewRequest request) {
        Long userId = getCurrentUserId(authentication);
        WorldView worldView = worldViewService.createWorldView(
                request.getNovelId(),
                request.getName(),
                request.getDescription(),
                userId
        );
        return ResponseEntity.ok(convertToDto(worldView));
    }

    @PutMapping("/{id}")
    public ResponseEntity<WorldViewDto> updateWorldView(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody CreateWorldViewRequest request) {
        Long userId = getCurrentUserId(authentication);
        WorldView worldView = worldViewService.updateWorldView(
                id,
                request.getName(),
                request.getDescription(),
                userId
        );
        return ResponseEntity.ok(convertToDto(worldView));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWorldView(
            Authentication authentication,
            @PathVariable Long id) {
        Long userId = getCurrentUserId(authentication);
        worldViewService.deleteWorldView(id, userId);
        return ResponseEntity.ok().build();
    }

    private WorldViewDto convertToDto(WorldView worldView) {
        return new WorldViewDto(
                worldView.getId(),
                worldView.getNovelId(),
                worldView.getName(),
                worldView.getDescription(),
                worldView.getCreatedAt(),
                worldView.getUpdatedAt()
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
