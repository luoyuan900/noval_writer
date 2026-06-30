package com.ai.novel.service;

import com.ai.novel.dto.*;
import com.ai.novel.entity.Chapter;
import com.ai.novel.entity.Novel;
import com.ai.novel.exception.OwnershipException;
import com.ai.novel.repository.ChapterRepository;
import com.ai.novel.repository.NovelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class NovelService {

    @Autowired
    private NovelRepository novelRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    public List<NovelDto> getUserNovels(Long userId) {
        List<Novel> novels = novelRepository.findByUserId(userId);
        return novels.stream()
                .map(novel -> new NovelDto(
                    novel.getId(),
                    novel.getTitle(),
                    novel.getDescription(),
                    novel.getGenre(),
                    novel.getTotalWords(),
                    novel.getCreatedAt(),
                    novel.getUpdatedAt()
                ))
                .collect(Collectors.toList());
    }

    public NovelDto getNovelById(Long novelId, Long userId) {
        checkNovelOwnership(novelId, userId);
        Novel novel = novelRepository.findById(novelId)
                .orElseThrow(() -> new RuntimeException("作品不存在"));
        return new NovelDto(
            novel.getId(),
            novel.getTitle(),
            novel.getDescription(),
            novel.getGenre(),
            novel.getTotalWords(),
            novel.getCreatedAt(),
            novel.getUpdatedAt()
        );
    }

    public NovelDto createNovel(Long userId, CreateNovelRequest request) {
        Novel novel = new Novel();
        novel.setUserId(userId);
        novel.setTitle(request.getTitle());
        novel.setDescription(request.getDescription());
        novel.setGenre(request.getGenre());
        novel.setTotalWords(0);

        novelRepository.save(novel);

        return new NovelDto(
            novel.getId(),
            novel.getTitle(),
            novel.getDescription(),
            novel.getGenre(),
            novel.getTotalWords(),
            novel.getCreatedAt(),
            novel.getUpdatedAt()
        );
    }

    public List<ChapterDto> getNovelChapters(Long novelId, Long userId) {
        checkNovelOwnership(novelId, userId);
        List<Chapter> chapters = chapterRepository.findByNovelIdOrderByChapterNumber(novelId);
        return chapters.stream()
                .map(chapter -> new ChapterDto(
                    chapter.getId(),
                    chapter.getNovelId(),
                    chapter.getTitle(),
                    chapter.getChapterNumber(),
                    chapter.getContent(),
                    chapter.getWordCount(),
                    chapter.getUpdatedAt()
                ))
                .collect(Collectors.toList());
    }

    public ChapterDto createChapter(Long novelId, CreateChapterRequest request, Long userId) {
        checkNovelOwnership(novelId, userId);
        Chapter chapter = new Chapter();
        chapter.setNovelId(novelId);
        chapter.setTitle(request.getTitle());

        if (request.getChapterNumber() != null) {
            chapter.setChapterNumber(request.getChapterNumber());
        } else {
            List<Chapter> existingChapters = chapterRepository.findByNovelIdOrderByChapterNumber(novelId);
            chapter.setChapterNumber(existingChapters.size() + 1);
        }

        chapter.setContent(request.getContent() != null ? request.getContent() : "");
        chapter.setWordCount(0);

        chapterRepository.save(chapter);

        return new ChapterDto(
            chapter.getId(),
            chapter.getNovelId(),
            chapter.getTitle(),
            chapter.getChapterNumber(),
            chapter.getContent(),
            chapter.getWordCount(),
            chapter.getUpdatedAt()
        );
    }

    @Transactional
    public ChapterDto updateChapter(Long chapterId, UpdateChapterRequest request, Long userId) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new RuntimeException("章节不存在"));

        checkNovelOwnership(chapter.getNovelId(), userId);

        if (request.getContent() != null) {
            chapter.setContent(request.getContent());
        }

        if (request.getWordCount() != null) {
            chapter.setWordCount(request.getWordCount());
        }

        chapterRepository.save(chapter);

        // Update novel total words
        Novel novel = novelRepository.findById(chapter.getNovelId())
                .orElseThrow(() -> new RuntimeException("作品不存在"));

        List<Chapter> chapters = chapterRepository.findByNovelIdOrderByChapterNumber(novel.getId());
        int totalWords = chapters.stream().mapToInt(Chapter::getWordCount).sum();
        novel.setTotalWords(totalWords);
        novelRepository.save(novel);

        return new ChapterDto(
            chapter.getId(),
            chapter.getNovelId(),
            chapter.getTitle(),
            chapter.getChapterNumber(),
            chapter.getContent(),
            chapter.getWordCount(),
            chapter.getUpdatedAt()
        );
    }

    public void deleteChapter(Long chapterId, Long userId) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new RuntimeException("章节不存在"));

        checkNovelOwnership(chapter.getNovelId(), userId);

        chapterRepository.delete(chapter);

        // Update novel total words
        Novel novel = novelRepository.findById(chapter.getNovelId())
                .orElseThrow(() -> new RuntimeException("作品不存在"));

        List<Chapter> chapters = chapterRepository.findByNovelIdOrderByChapterNumber(novel.getId());
        int totalWords = chapters.stream().mapToInt(Chapter::getWordCount).sum();
        novel.setTotalWords(totalWords);
        novelRepository.save(novel);
    }

    /**
     * 删除作品及其关联的章节。
     * 删除前会校验作品归属当前用户，并级联清理该作品下的所有章节。
     */
    @Transactional
    public void deleteNovel(Long novelId, Long userId) {
        checkNovelOwnership(novelId, userId);

        // 级联删除该作品下的所有章节
        chapterRepository.deleteByNovelId(novelId);

        novelRepository.deleteById(novelId);
    }

    /**
     * 校验指定 novel 是否属于当前用户。不属于则抛 OwnershipException（由全局异常处理器映射为 403）。
     */
    private void checkNovelOwnership(Long novelId, Long userId) {
        Novel novel = novelRepository.findById(novelId)
                .orElseThrow(() -> new RuntimeException("作品不存在"));
        if (!novel.getUserId().equals(userId)) {
            throw new OwnershipException("无权访问该作品");
        }
    }
}
