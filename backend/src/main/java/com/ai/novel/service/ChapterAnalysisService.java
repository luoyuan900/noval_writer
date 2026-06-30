package com.ai.novel.service;

import com.ai.novel.entity.ChapterAnalysis;
import com.ai.novel.repository.ChapterAnalysisRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

@Service
public class ChapterAnalysisService {

    @Autowired
    private ChapterAnalysisRepository chapterAnalysisRepository;

    /**
     * 保存或更新指定章节的分析结果。
     * 若该 chapterId 已存在记录则更新 analysisResult，否则新建。
     */
    @Transactional
    public ChapterAnalysis saveOrUpdate(Long chapterId, String analysisResult) {
        Optional<ChapterAnalysis> existing = chapterAnalysisRepository.findByChapterId(chapterId);
        if (existing.isPresent()) {
            ChapterAnalysis analysis = existing.get();
            analysis.setAnalysisResult(analysisResult);
            return chapterAnalysisRepository.save(analysis);
        }

        ChapterAnalysis analysis = new ChapterAnalysis();
        analysis.setChapterId(chapterId);
        analysis.setAnalysisResult(analysisResult);
        return chapterAnalysisRepository.save(analysis);
    }

    /**
     * 获取指定章节最近一次的分析结果。
     */
    public Optional<ChapterAnalysis> getLatestByChapterId(Long chapterId) {
        return chapterAnalysisRepository.findByChapterId(chapterId);
    }
}
