package com.ai.novel.controller;

import com.ai.novel.dto.*;
import com.ai.novel.entity.User;
import com.ai.novel.repository.UserRepository;
import com.ai.novel.service.NovelService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class NovelController {

    @Autowired
    private NovelService novelService;

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/novels")
    public ResponseEntity<List<NovelDto>> getUserNovels(Authentication authentication) {
        Long userId = getCurrentUserId(authentication);
        List<NovelDto> novels = novelService.getUserNovels(userId);
        return ResponseEntity.ok(novels);
    }

    @PostMapping("/novels")
    public ResponseEntity<NovelDto> createNovel(
            Authentication authentication,
            @Valid @RequestBody CreateNovelRequest request) {
        Long userId = getCurrentUserId(authentication);
        NovelDto novel = novelService.createNovel(userId, request);
        return ResponseEntity.ok(novel);
    }

    @GetMapping("/novels/{novelId}")
    public ResponseEntity<NovelDto> getNovelById(
            Authentication authentication,
            @PathVariable Long novelId) {
        Long userId = getCurrentUserId(authentication);
        NovelDto novel = novelService.getNovelById(novelId, userId);
        return ResponseEntity.ok(novel);
    }

    @DeleteMapping("/novels/{novelId}")
    public ResponseEntity<Void> deleteNovel(
            Authentication authentication,
            @PathVariable Long novelId) {
        Long userId = getCurrentUserId(authentication);
        novelService.deleteNovel(novelId, userId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/novels/{novelId}/chapters")
    public ResponseEntity<List<ChapterDto>> getNovelChapters(
            Authentication authentication,
            @PathVariable Long novelId) {
        Long userId = getCurrentUserId(authentication);
        List<ChapterDto> chapters = novelService.getNovelChapters(novelId, userId);
        return ResponseEntity.ok(chapters);
    }

    @PostMapping("/novels/{novelId}/chapters")
    public ResponseEntity<ChapterDto> createChapter(
            Authentication authentication,
            @PathVariable Long novelId,
            @Valid @RequestBody CreateChapterRequest request) {
        Long userId = getCurrentUserId(authentication);
        ChapterDto chapter = novelService.createChapter(novelId, request, userId);
        return ResponseEntity.ok(chapter);
    }

    @PutMapping("/chapters/{chapterId}")
    public ResponseEntity<ChapterDto> updateChapter(
            Authentication authentication,
            @PathVariable Long chapterId,
            @RequestBody UpdateChapterRequest request) {
        Long userId = getCurrentUserId(authentication);
        ChapterDto chapter = novelService.updateChapter(chapterId, request, userId);
        return ResponseEntity.ok(chapter);
    }

    @DeleteMapping("/chapters/{chapterId}")
    public ResponseEntity<Void> deleteChapter(
            Authentication authentication,
            @PathVariable Long chapterId) {
        Long userId = getCurrentUserId(authentication);
        novelService.deleteChapter(chapterId, userId);
        return ResponseEntity.ok().build();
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
