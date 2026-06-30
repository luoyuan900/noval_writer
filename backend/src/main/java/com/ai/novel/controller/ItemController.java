package com.ai.novel.controller;

import com.ai.novel.dto.ItemDto;
import com.ai.novel.dto.CreateItemRequest;
import com.ai.novel.entity.Item;
import com.ai.novel.service.ItemService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/items")
public class ItemController {

    @Autowired
    private ItemService itemService;

    @GetMapping("/world-view/{worldViewId}")
    public ResponseEntity<List<ItemDto>> getItemsByWorldViewId(@PathVariable Long worldViewId) {
        List<Item> items = itemService.getItemsByWorldViewId(worldViewId);
        List<ItemDto> dtos = items.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/world-view/{worldViewId}/type/{type}")
    public ResponseEntity<List<ItemDto>> getItemsByWorldViewIdAndType(
            @PathVariable Long worldViewId,
            @PathVariable String type) {
        List<Item> items = itemService.getItemsByWorldViewIdAndType(worldViewId, type);
        List<ItemDto> dtos = items.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/world-view/{worldViewId}/rarity/{rarity}")
    public ResponseEntity<List<ItemDto>> getItemsByWorldViewIdAndRarity(
            @PathVariable Long worldViewId,
            @PathVariable String rarity) {
        List<Item> items = itemService.getItemsByWorldViewIdAndRarity(worldViewId, rarity);
        List<ItemDto> dtos = items.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ItemDto> getItemById(@PathVariable Long id) {
        Item item = itemService.getItemById(id)
                .orElseThrow(() -> new RuntimeException("道具不存在"));
        return ResponseEntity.ok(convertToDto(item));
    }

    @PostMapping
    public ResponseEntity<ItemDto> createItem(@Valid @RequestBody CreateItemRequest request) {
        Item item = itemService.createItem(
                request.getWorldViewId(),
                request.getName(),
                request.getType(),
                request.getRarity(),
                request.getAttributes(),
                request.getDescription(),
                request.getEffects(),
                request.getImageUrl()
        );
        return ResponseEntity.ok(convertToDto(item));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ItemDto> updateItem(
            @PathVariable Long id,
            @RequestBody CreateItemRequest request) {
        Item item = itemService.updateItem(
                id,
                request.getName(),
                request.getType(),
                request.getRarity(),
                request.getAttributes(),
                request.getDescription(),
                request.getEffects(),
                request.getImageUrl()
        );
        return ResponseEntity.ok(convertToDto(item));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        itemService.deleteItem(id);
        return ResponseEntity.ok().build();
    }

    private ItemDto convertToDto(Item item) {
        return new ItemDto(
                item.getId(),
                item.getWorldViewId(),
                item.getName(),
                item.getType(),
                item.getRarity(),
                item.getAttributes(),
                item.getDescription(),
                item.getEffects(),
                item.getImageUrl(),
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }
}