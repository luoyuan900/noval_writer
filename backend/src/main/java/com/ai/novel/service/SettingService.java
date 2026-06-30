package com.ai.novel.service;

import com.ai.novel.entity.Setting;
import com.ai.novel.repository.SettingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class SettingService {
    
    @Autowired
    private SettingRepository settingRepository;
    
    public List<Setting> getSettingsByWorldViewId(Long worldViewId) {
        return settingRepository.findByWorldViewIdOrderBySortOrder(worldViewId);
    }
    
    public List<Setting> getSettingsByWorldViewIdAndCategory(Long worldViewId, String category) {
        return settingRepository.findByWorldViewIdAndCategory(worldViewId, category);
    }
    
    public Optional<Setting> getSettingById(Long id) {
        return settingRepository.findById(id);
    }
    
    @Transactional
    public Setting createSetting(Long worldViewId, String name, String category, 
                                  String content, Integer sortOrder) {
        Setting setting = new Setting();
        setting.setWorldViewId(worldViewId);
        setting.setName(name);
        setting.setCategory(category);
        setting.setContent(content);
        setting.setSortOrder(sortOrder != null ? sortOrder : 0);
        
        return settingRepository.save(setting);
    }
    
    @Transactional
    public Setting updateSetting(Long id, String name, String category, 
                                  String content, Integer sortOrder) {
        Setting setting = settingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("设定不存在"));
        
        if (name != null) {
            setting.setName(name);
        }
        
        if (category != null) {
            setting.setCategory(category);
        }
        
        if (content != null) {
            setting.setContent(content);
        }
        
        if (sortOrder != null) {
            setting.setSortOrder(sortOrder);
        }
        
        return settingRepository.save(setting);
    }
    
    @Transactional
    public void deleteSetting(Long id) {
        Setting setting = settingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("设定不存在"));
        
        settingRepository.delete(setting);
    }
}