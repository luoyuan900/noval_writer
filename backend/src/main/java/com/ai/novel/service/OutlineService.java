package com.ai.novel.service;

import com.ai.novel.entity.Outline;
import com.ai.novel.repository.OutlineRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class OutlineService {
    
    @Autowired
    private OutlineRepository outlineRepository;
    
    public List<Outline> getOutlinesByNovelId(Long novelId) {
        return outlineRepository.findByNovelIdOrderByArcNumber(novelId);
    }
    
    public List<Outline> getOutlinesByNovelIdAndParentId(Long novelId, Long parentId) {
        return outlineRepository.findByNovelIdAndParentId(novelId, parentId);
    }
    
    public Optional<Outline> getOutlineById(Long id) {
        return outlineRepository.findById(id);
    }
    
    @Transactional
    public Outline createOutline(Long novelId, Integer arcNumber, String arcTitle, 
                                  String summary, String plotPoints, Long parentId) {
        Outline outline = new Outline();
        outline.setNovelId(novelId);
        outline.setArcNumber(arcNumber);
        outline.setArcTitle(arcTitle);
        outline.setSummary(summary);
        outline.setPlotPoints(plotPoints);
        outline.setParentId(parentId);
        
        return outlineRepository.save(outline);
    }
    
    @Transactional
    public Outline updateOutline(Long id, Integer arcNumber, String arcTitle, 
                                  String summary, String plotPoints, Long parentId) {
        Outline outline = outlineRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("大纲不存在"));
        
        if (arcNumber != null) {
            outline.setArcNumber(arcNumber);
        }
        
        if (arcTitle != null) {
            outline.setArcTitle(arcTitle);
        }
        
        if (summary != null) {
            outline.setSummary(summary);
        }
        
        if (plotPoints != null) {
            outline.setPlotPoints(plotPoints);
        }
        
        if (parentId != null) {
            outline.setParentId(parentId);
        }
        
        return outlineRepository.save(outline);
    }
    
    @Transactional
    public void deleteOutline(Long id) {
        Outline outline = outlineRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("大纲不存在"));
        
        outlineRepository.delete(outline);
    }
}