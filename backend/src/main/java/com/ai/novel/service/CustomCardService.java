package com.ai.novel.service;

import com.ai.novel.entity.CustomCard;
import com.ai.novel.repository.CustomCardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class CustomCardService {
    
    @Autowired
    private CustomCardRepository customCardRepository;
    
    public List<CustomCard> getCustomCardsByWorldViewId(Long worldViewId) {
        return customCardRepository.findByWorldViewId(worldViewId);
    }
    
    public List<CustomCard> getCustomCardsByWorldViewIdAndType(Long worldViewId, String type) {
        return customCardRepository.findByWorldViewIdAndType(worldViewId, type);
    }
    
    public List<CustomCard> getCustomCardsByWorldViewIdAndRarity(Long worldViewId, String rarity) {
        return customCardRepository.findByWorldViewIdAndRarity(worldViewId, rarity);
    }
    
    public Optional<CustomCard> getCustomCardById(Long id) {
        return customCardRepository.findById(id);
    }
    
    @Transactional
    public CustomCard createCustomCard(Long worldViewId, String name, String type, String rarity,
                                       String attributes, String description, String effects,
                                       String imageUrl) {
        CustomCard customCard = new CustomCard();
        customCard.setWorldViewId(worldViewId);
        customCard.setName(name);
        customCard.setType(type);
        customCard.setRarity(rarity);
        customCard.setAttributes(attributes);
        customCard.setDescription(description);
        customCard.setEffects(effects);
        customCard.setImageUrl(imageUrl);
        
        return customCardRepository.save(customCard);
    }
    
    @Transactional
    public CustomCard updateCustomCard(Long id, String name, String type, String rarity,
                                       String attributes, String description, String effects,
                                       String imageUrl) {
        CustomCard customCard = customCardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("自定义卡片不存在"));
        
        if (name != null) {
            customCard.setName(name);
        }
        
        if (type != null) {
            customCard.setType(type);
        }
        
        if (rarity != null) {
            customCard.setRarity(rarity);
        }
        
        if (attributes != null) {
            customCard.setAttributes(attributes);
        }
        
        if (description != null) {
            customCard.setDescription(description);
        }
        
        if (effects != null) {
            customCard.setEffects(effects);
        }
        
        if (imageUrl != null) {
            customCard.setImageUrl(imageUrl);
        }
        
        return customCardRepository.save(customCard);
    }
    
    @Transactional
    public void deleteCustomCard(Long id) {
        CustomCard customCard = customCardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("自定义卡片不存在"));
        
        customCardRepository.delete(customCard);
    }
}