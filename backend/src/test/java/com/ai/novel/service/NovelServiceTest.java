package com.ai.novel.service;

import com.ai.novel.dto.ChapterDto;
import com.ai.novel.dto.CreateNovelRequest;
import com.ai.novel.dto.NovelDto;
import com.ai.novel.entity.Chapter;
import com.ai.novel.entity.Novel;
import com.ai.novel.exception.OwnershipException;
import com.ai.novel.repository.ChapterRepository;
import com.ai.novel.repository.NovelRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * NovelService 单元测试。
 * 使用纯 Mockito，不加载 Spring Context，避免 Spring AI 自动配置导致的上下文加载失败。
 *
 * 覆盖关键路径：
 * - createNovel 成功
 * - getNovelChapters 归属校验通过
 * - getNovelChapters 归属校验不通过抛 OwnershipException
 */
@ExtendWith(MockitoExtension.class)
class NovelServiceTest {

    @Mock
    private NovelRepository novelRepository;

    @Mock
    private ChapterRepository chapterRepository;

    @InjectMocks
    private NovelService novelService;

    private static final Long USER_ID = 100L;
    private static final Long OTHER_USER_ID = 200L;
    private static final Long NOVEL_ID = 1L;

    @Test
    void createNovel_success_returnsNovelDtoWithFields() {
        // Arrange
        CreateNovelRequest request = new CreateNovelRequest();
        request.setTitle("测试小说");
        request.setDescription("这是一个测试小说的描述");
        request.setGenre("玄幻");

        // 模拟 JPA save：保存后分配 id 和 createdAt（@GeneratedValue / @PrePersist 行为）
        doAnswer(invocation -> {
            Novel saved = invocation.getArgument(0);
            saved.setId(NOVEL_ID);
            LocalDateTime now = LocalDateTime.now();
            saved.setCreatedAt(now);
            saved.setUpdatedAt(now);
            return saved;
        }).when(novelRepository).save(any(Novel.class));

        // Act
        NovelDto result = novelService.createNovel(USER_ID, request);

        // Assert
        assertNotNull(result);
        assertEquals(NOVEL_ID, result.getId());
        assertEquals("测试小说", result.getTitle());
        assertEquals("这是一个测试小说的描述", result.getDescription());
        assertEquals("玄幻", result.getGenre());
        assertEquals(0, result.getTotalWords());
        assertNotNull(result.getCreatedAt());

        // Verify：保存时 userId 应正确设置，totalWords 初始化为 0
        verify(novelRepository).save(argThat(n ->
                USER_ID.equals(n.getUserId()) &&
                "测试小说".equals(n.getTitle()) &&
                "玄幻".equals(n.getGenre()) &&
                n.getTotalWords() == 0
        ));
    }

    @Test
    void getNovelChapters_ownershipOk_returnsChapterList() {
        // Arrange：novel 属于 USER_ID，归属校验通过
        Novel novel = new Novel();
        novel.setId(NOVEL_ID);
        novel.setUserId(USER_ID);
        novel.setTitle("测试小说");
        when(novelRepository.findById(NOVEL_ID)).thenReturn(Optional.of(novel));

        Chapter ch1 = new Chapter();
        ch1.setId(10L);
        ch1.setNovelId(NOVEL_ID);
        ch1.setTitle("第一章");
        ch1.setChapterNumber(1);
        ch1.setContent("第一章内容");
        ch1.setWordCount(100);
        ch1.setUpdatedAt(LocalDateTime.of(2026, 6, 21, 10, 0));

        Chapter ch2 = new Chapter();
        ch2.setId(11L);
        ch2.setNovelId(NOVEL_ID);
        ch2.setTitle("第二章");
        ch2.setChapterNumber(2);
        ch2.setContent("第二章内容");
        ch2.setWordCount(200);
        ch2.setUpdatedAt(LocalDateTime.of(2026, 6, 21, 11, 0));

        when(chapterRepository.findByNovelIdOrderByChapterNumber(NOVEL_ID))
                .thenReturn(Arrays.asList(ch1, ch2));

        // Act
        List<ChapterDto> result = novelService.getNovelChapters(NOVEL_ID, USER_ID);

        // Assert
        assertNotNull(result);
        assertEquals(2, result.size());

        ChapterDto first = result.get(0);
        assertEquals(10L, first.getId());
        assertEquals(NOVEL_ID, first.getNovelId());
        assertEquals("第一章", first.getTitle());
        assertEquals(1, first.getChapterNumber());
        assertEquals("第一章内容", first.getContent());
        assertEquals(100, first.getWordCount());

        ChapterDto second = result.get(1);
        assertEquals(11L, second.getId());
        assertEquals("第二章", second.getTitle());
        assertEquals(2, second.getChapterNumber());
        assertEquals(200, second.getWordCount());

        // Verify
        verify(novelRepository).findById(NOVEL_ID);
        verify(chapterRepository).findByNovelIdOrderByChapterNumber(NOVEL_ID);
    }

    @Test
    void getNovelChapters_ownershipFails_throwsOwnershipException() {
        // Arrange：novel 属于 USER_ID，但 OTHER_USER_ID 尝试访问
        Novel novel = new Novel();
        novel.setId(NOVEL_ID);
        novel.setUserId(USER_ID);
        when(novelRepository.findById(NOVEL_ID)).thenReturn(Optional.of(novel));

        // Act & Assert：归属不匹配时应抛 OwnershipException（由 GlobalExceptionHandler 映射为 HTTP 403）
        OwnershipException ex = assertThrows(OwnershipException.class,
                () -> novelService.getNovelChapters(NOVEL_ID, OTHER_USER_ID));
        assertEquals("无权访问该作品", ex.getMessage());

        // Verify：归属校验失败后不应继续查询章节
        verify(novelRepository).findById(NOVEL_ID);
        verify(chapterRepository, never()).findByNovelIdOrderByChapterNumber(any());
    }

    @Test
    void getNovelChapters_novelNotFound_throwsRuntimeException() {
        // Arrange：novel 不存在
        when(novelRepository.findById(NOVEL_ID)).thenReturn(Optional.empty());

        // Act & Assert
        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> novelService.getNovelChapters(NOVEL_ID, USER_ID));
        assertEquals("作品不存在", ex.getMessage());

        // Verify
        verify(novelRepository).findById(NOVEL_ID);
        verify(chapterRepository, never()).findByNovelIdOrderByChapterNumber(any());
    }

    @Test
    void getNovelChapters_ownershipOkButNoChapters_returnsEmptyList() {
        // Arrange：归属通过但无章节
        Novel novel = new Novel();
        novel.setId(NOVEL_ID);
        novel.setUserId(USER_ID);
        when(novelRepository.findById(NOVEL_ID)).thenReturn(Optional.of(novel));
        when(chapterRepository.findByNovelIdOrderByChapterNumber(NOVEL_ID))
                .thenReturn(Collections.emptyList());

        // Act
        List<ChapterDto> result = novelService.getNovelChapters(NOVEL_ID, USER_ID);

        // Assert
        assertNotNull(result);
        assertTrue(result.isEmpty());

        verify(novelRepository).findById(NOVEL_ID);
        verify(chapterRepository).findByNovelIdOrderByChapterNumber(NOVEL_ID);
    }
}
