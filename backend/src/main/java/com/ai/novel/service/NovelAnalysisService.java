package com.ai.novel.service;

import com.ai.novel.entity.NovelAnalysis;
import com.ai.novel.repository.NovelAnalysisRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * 全文分析结果服务：按 novelId 保存/读取聚合分析结果与章节快照。
 */
@Service
public class NovelAnalysisService {

    private static final Logger log = LoggerFactory.getLogger(NovelAnalysisService.class);

    @Autowired
    private NovelAnalysisRepository novelAnalysisRepository;

    /**
     * 保存或更新指定 novel 的全文分析结果。
     *
     * @param novelId                小说 ID
     * @param analysisResult         聚合后的全文分析 JSON
     * @param chapterAnalysesSnapshot 章节分析快照 JSON（可空）
     */
    @Transactional
    public NovelAnalysis saveOrUpdate(Long novelId, String analysisResult, String chapterAnalysesSnapshot) {
        NovelAnalysis analysis = novelAnalysisRepository.findByNovelId(novelId)
                .orElseGet(() -> {
                    NovelAnalysis n = new NovelAnalysis();
                    n.setNovelId(novelId);
                    return n;
                });
        analysis.setAnalysisResult(analysisResult);
        if (chapterAnalysesSnapshot != null) {
            analysis.setChapterAnalysesSnapshot(chapterAnalysesSnapshot);
        }
        NovelAnalysis saved = novelAnalysisRepository.save(analysis);
        log.info("NovelAnalysis 已保存: novelId={}, resultLen={}", novelId,
                analysisResult == null ? 0 : analysisResult.length());
        return saved;
    }

    /**
     * 获取指定 novel 最近一次的全文分析结果。
     */
    public Optional<NovelAnalysis> getLatestByNovelId(Long novelId) {
        return novelAnalysisRepository.findByNovelId(novelId);
    }
}
