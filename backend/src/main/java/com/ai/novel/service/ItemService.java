package com.ai.novel.service;

import com.ai.novel.entity.Item;
import com.ai.novel.repository.ItemRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class ItemService {
    
    @Autowired
    private ItemRepository itemRepository;
    
    public List<Item> getItemsByWorldViewId(Long worldViewId) {
        return itemRepository.findByWorldViewId(worldViewId);
    }
    
    public List<Item> getItemsByWorldViewIdAndType(Long worldViewId, String type) {
        return itemRepository.findByWorldViewIdAndType(worldViewId, type);
    }
    
    public List<Item> getItemsByWorldViewIdAndRarity(Long worldViewId, String rarity) {
        return itemRepository.findByWorldViewIdAndRarity(worldViewId, rarity);
    }
    
    public Optional<Item> getItemById(Long id) {
        return itemRepository.findById(id);
    }
    
    @Transactional
    public Item createItem(Long worldViewId, String name, String type, String rarity,
                           String attributes, String description, String effects, String imageUrl) {
        Item item = new Item();
        item.setWorldViewId(worldViewId);
        item.setName(name);
        item.setType(type);
        item.setRarity(rarity);
        item.setAttributes(attributes);
        item.setDescription(description);
        item.setEffects(effects);
        item.setImageUrl(imageUrl);
        
        return itemRepository.save(item);
    }
    
    @Transactional
    public Item updateItem(Long id, String name, String type, String rarity,
                           String attributes, String description, String effects, String imageUrl) {
        Item item = itemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("道具不存在"));
        
        if (name != null) {
            item.setName(name);
        }
        
        if (type != null) {
            item.setType(type);
        }
        
        if (rarity != null) {
            item.setRarity(rarity);
        }
        
        if (attributes != null) {
            item.setAttributes(attributes);
        }
        
        if (description != null) {
            item.setDescription(description);
        }
        
        if (effects != null) {
            item.setEffects(effects);
        }
        
        if (imageUrl != null) {
            item.setImageUrl(imageUrl);
        }
        
        return itemRepository.save(item);
    }
    
    @Transactional
    public void deleteItem(Long id) {
        Item item = itemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("道具不存在"));
        
        itemRepository.delete(item);
    }
}