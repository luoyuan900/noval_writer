package com.ai.novel.service;

import com.ai.novel.entity.Protagonist;
import com.ai.novel.repository.ProtagonistRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class ProtagonistService {
    
    @Autowired
    private ProtagonistRepository protagonistRepository;
    
    public List<Protagonist> getProtagonistsByWorldViewId(Long worldViewId) {
        return protagonistRepository.findByWorldViewId(worldViewId);
    }
    
    public Optional<Protagonist> getProtagonistById(Long id) {
        return protagonistRepository.findById(id);
    }
    
    @Transactional
    public Protagonist createProtagonist(Long worldViewId, String name, String gender, 
                                         String age, String attributes, String background,
                                         String personality, String goals, String avatarUrl) {
        Protagonist protagonist = new Protagonist();
        protagonist.setWorldViewId(worldViewId);
        protagonist.setName(name);
        protagonist.setGender(gender);
        protagonist.setAge(age);
        protagonist.setAttributes(attributes);
        protagonist.setBackground(background);
        protagonist.setPersonality(personality);
        protagonist.setGoals(goals);
        protagonist.setAvatarUrl(avatarUrl);
        
        return protagonistRepository.save(protagonist);
    }
    
    @Transactional
    public Protagonist updateProtagonist(Long id, String name, String gender, 
                                         String age, String attributes, String background,
                                         String personality, String goals, String avatarUrl) {
        Protagonist protagonist = protagonistRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("主角不存在"));
        
        if (name != null) {
            protagonist.setName(name);
        }
        
        if (gender != null) {
            protagonist.setGender(gender);
        }
        
        if (age != null) {
            protagonist.setAge(age);
        }
        
        if (attributes != null) {
            protagonist.setAttributes(attributes);
        }
        
        if (background != null) {
            protagonist.setBackground(background);
        }
        
        if (personality != null) {
            protagonist.setPersonality(personality);
        }
        
        if (goals != null) {
            protagonist.setGoals(goals);
        }
        
        if (avatarUrl != null) {
            protagonist.setAvatarUrl(avatarUrl);
        }
        
        return protagonistRepository.save(protagonist);
    }
    
    @Transactional
    public void deleteProtagonist(Long id) {
        Protagonist protagonist = protagonistRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("主角不存在"));
        
        protagonistRepository.delete(protagonist);
    }
}