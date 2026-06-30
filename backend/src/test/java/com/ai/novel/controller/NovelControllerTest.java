package com.ai.novel.controller;

import com.ai.novel.dto.*;
import com.ai.novel.entity.User;
import com.ai.novel.exception.GlobalExceptionHandler;
import com.ai.novel.exception.OwnershipException;
import com.ai.novel.repository.UserRepository;
import com.ai.novel.service.NovelService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * NovelController 单元测试。
 *
 * 使用 MockMvc standalone setup，避免加载完整的 SecurityConfig 链路，
 * 专注于 Controller 逻辑测试。通过 setControllerAdvice 注册 GlobalExceptionHandler，
 * 使 OwnershipException 能正确映射为 HTTP 403。
 *
 * Controller 通过 Authentication 参数获取当前用户，再调用 userRepository.findByEmail
 * 获取 userId。测试中通过 .principal(authentication) 传入 mock 的 Authentication。
 */
@ExtendWith(MockitoExtension.class)
class NovelControllerTest {

    @Mock
    private NovelService novelService;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private NovelController novelController;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    private Authentication authentication;

    private static final Long USER_ID = 1L;
    private static final Long NOVEL_ID = 1L;
    private static final Long CHAPTER_ID = 1L;
    private static final String USER_EMAIL = "test@test.com";

    @BeforeEach
    void setUp() {
        // Standalone setup: 不加载 SecurityConfig，专注 Controller 逻辑测试
        mockMvc = MockMvcBuilders.standaloneSetup(novelController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        objectMapper = new ObjectMapper();
        objectMapper.findAndRegisterModules(); // 支持 LocalDateTime 序列化

        // Mock Authentication: getName() 返回测试用户邮箱
        authentication = mock(Authentication.class);
        when(authentication.getName()).thenReturn(USER_EMAIL);

        // Mock UserRepository: findByEmail 返回测试用户
        User user = new User();
        user.setId(USER_ID);
        user.setUsername("testuser");
        user.setEmail(USER_EMAIL);
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
    }

    @Test
    void getNovels_成功() throws Exception {
        NovelDto novel = new NovelDto(NOVEL_ID, "测试小说", "测试描述", "玄幻", 0, LocalDateTime.now(), LocalDateTime.now());
        when(novelService.getUserNovels(USER_ID)).thenReturn(Collections.singletonList(novel));

        mockMvc.perform(get("/api/v1/novels")
                        .principal(authentication)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(NOVEL_ID.intValue()))
                .andExpect(jsonPath("$[0].title").value("测试小说"))
                .andExpect(jsonPath("$[0].description").value("测试描述"))
                .andExpect(jsonPath("$[0].genre").value("玄幻"))
                .andExpect(jsonPath("$[0].totalWords").value(0));

        verify(novelService).getUserNovels(USER_ID);
    }

    @Test
    void createNovel_成功() throws Exception {
        CreateNovelRequest request = new CreateNovelRequest();
        request.setTitle("测试小说");
        request.setDescription("测试描述");
        request.setGenre("玄幻");

        NovelDto created = new NovelDto(NOVEL_ID, "测试小说", "测试描述", "玄幻", 0, LocalDateTime.now(), LocalDateTime.now());
        when(novelService.createNovel(eq(USER_ID), any(CreateNovelRequest.class))).thenReturn(created);

        mockMvc.perform(post("/api/v1/novels")
                        .principal(authentication)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(NOVEL_ID.intValue()))
                .andExpect(jsonPath("$.title").value("测试小说"))
                .andExpect(jsonPath("$.description").value("测试描述"))
                .andExpect(jsonPath("$.genre").value("玄幻"))
                .andExpect(jsonPath("$.totalWords").value(0));

        verify(novelService).createNovel(eq(USER_ID), any(CreateNovelRequest.class));
    }

    @Test
    void getChapters_成功() throws Exception {
        ChapterDto ch1 = new ChapterDto(1L, NOVEL_ID, "第一章", 1, "内容1", 100, LocalDateTime.now());
        ChapterDto ch2 = new ChapterDto(2L, NOVEL_ID, "第二章", 2, "内容2", 200, LocalDateTime.now());
        when(novelService.getNovelChapters(NOVEL_ID, USER_ID)).thenReturn(Arrays.asList(ch1, ch2));

        mockMvc.perform(get("/api/v1/novels/{novelId}/chapters", NOVEL_ID)
                        .principal(authentication)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].novelId").value(NOVEL_ID.intValue()))
                .andExpect(jsonPath("$[0].title").value("第一章"))
                .andExpect(jsonPath("$[0].chapterNumber").value(1))
                .andExpect(jsonPath("$[0].content").value("内容1"))
                .andExpect(jsonPath("$[0].wordCount").value(100))
                .andExpect(jsonPath("$[1].id").value(2))
                .andExpect(jsonPath("$[1].title").value("第二章"))
                .andExpect(jsonPath("$[1].chapterNumber").value(2))
                .andExpect(jsonPath("$[1].wordCount").value(200));

        verify(novelService).getNovelChapters(NOVEL_ID, USER_ID);
    }

    @Test
    void createChapter_成功() throws Exception {
        CreateChapterRequest request = new CreateChapterRequest();
        request.setTitle("第一章");
        request.setContent("章节内容");
        request.setChapterNumber(1);

        ChapterDto created = new ChapterDto(CHAPTER_ID, NOVEL_ID, "第一章", 1, "章节内容", 0, LocalDateTime.now());
        when(novelService.createChapter(eq(NOVEL_ID), any(CreateChapterRequest.class), eq(USER_ID)))
                .thenReturn(created);

        mockMvc.perform(post("/api/v1/novels/{novelId}/chapters", NOVEL_ID)
                        .principal(authentication)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(CHAPTER_ID.intValue()))
                .andExpect(jsonPath("$.novelId").value(NOVEL_ID.intValue()))
                .andExpect(jsonPath("$.title").value("第一章"))
                .andExpect(jsonPath("$.chapterNumber").value(1))
                .andExpect(jsonPath("$.content").value("章节内容"))
                .andExpect(jsonPath("$.wordCount").value(0));

        verify(novelService).createChapter(eq(NOVEL_ID), any(CreateChapterRequest.class), eq(USER_ID));
    }

    @Test
    void updateChapter_成功() throws Exception {
        UpdateChapterRequest request = new UpdateChapterRequest();
        request.setContent("更新后的内容");
        request.setWordCount(500);

        ChapterDto updated = new ChapterDto(CHAPTER_ID, NOVEL_ID, "第一章", 1, "更新后的内容", 500, LocalDateTime.now());
        when(novelService.updateChapter(eq(CHAPTER_ID), any(UpdateChapterRequest.class), eq(USER_ID)))
                .thenReturn(updated);

        mockMvc.perform(put("/api/v1/chapters/{chapterId}", CHAPTER_ID)
                        .principal(authentication)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(CHAPTER_ID.intValue()))
                .andExpect(jsonPath("$.novelId").value(NOVEL_ID.intValue()))
                .andExpect(jsonPath("$.title").value("第一章"))
                .andExpect(jsonPath("$.chapterNumber").value(1))
                .andExpect(jsonPath("$.content").value("更新后的内容"))
                .andExpect(jsonPath("$.wordCount").value(500));

        verify(novelService).updateChapter(eq(CHAPTER_ID), any(UpdateChapterRequest.class), eq(USER_ID));
    }

    @Test
    void deleteChapter_成功() throws Exception {
        mockMvc.perform(delete("/api/v1/chapters/{chapterId}", CHAPTER_ID)
                        .principal(authentication)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());

        verify(novelService).deleteChapter(CHAPTER_ID, USER_ID);
    }

    @Test
    void getChapters_归属校验失败返回403() throws Exception {
        when(novelService.getNovelChapters(NOVEL_ID, USER_ID))
                .thenThrow(new OwnershipException("无权访问该作品"));

        mockMvc.perform(get("/api/v1/novels/{novelId}/chapters", NOVEL_ID)
                        .principal(authentication)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("无权访问该作品"))
                .andExpect(jsonPath("$.status").value(403));

        verify(novelService).getNovelChapters(NOVEL_ID, USER_ID);
    }
}
