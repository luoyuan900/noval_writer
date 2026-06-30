package com.ai.novel.controller;

import com.ai.novel.dto.CustomCardDto;
import com.ai.novel.dto.CreateCustomCardRequest;
import com.ai.novel.entity.CustomCard;
import com.ai.novel.service.CustomCardService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/custom-cards")
public class CustomCardController {

    @Autowired
    private CustomCardService customCardService;

    @GetMapping("/world-view/{worldViewId}")
    public ResponseEntity<List<CustomCardDto>> getCustomCardsByWorldViewId(@PathVariable Long worldViewId) {
        List<CustomCard> customCards = customCardService.getCustomCardsByWorldViewId(worldViewId);
        List<CustomCardDto> dtos = customCards.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/world-view/{worldViewId}/type/{type}")
    public ResponseEntity<List<CustomCardDto>> getCustomCardsByWorldViewIdAndType(
            @PathVariable Long worldViewId,
            @PathVariable String type) {
        List<CustomCard> customCards = customCardService.getCustomCardsByWorldViewIdAndType(worldViewId, type);
        List<CustomCardDto> dtos = customCards.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/world-view/{worldViewId}/rarity/{rarity}")
    public ResponseEntity<List<CustomCardDto>> getCustomCardsByWorldViewIdAndRarity(
            @PathVariable Long worldViewId,
            @PathVariable String rarity) {
        List<CustomCard> customCards = customCardService.getCustomCardsByWorldViewIdAndRarity(worldViewId, rarity);
        List<CustomCardDto> dtos = customCards.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CustomCardDto> getCustomCardById(@PathVariable Long id) {
        CustomCard customCard = customCardService.getCustomCardById(id)
                .orElseThrow(() -> new RuntimeException("自定义卡片不存在"));
        return ResponseEntity.ok(convertToDto(customCard));
    }

    @PostMapping
    public ResponseEntity<CustomCardDto> createCustomCard(@Valid @RequestBody CreateCustomCardRequest request) {
        CustomCard customCard = customCardService.createCustomCard(
                request.getWorldViewId(),
                request.getName(),
                request.getType(),
                request.getRarity(),
                request.getAttributes(),
                request.getDescription(),
                request.getEffects(),
                request.getImageUrl()
        );
        return ResponseEntity.ok(convertToDto(customCard));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CustomCardDto> updateCustomCard(
            @PathVariable Long id,
            @RequestBody CreateCustomCardRequest request) {
        CustomCard customCard = customCardService.updateCustomCard(
                id,
                request.getName(),
                request.getType(),
                request.getRarity(),
                request.getAttributes(),
                request.getDescription(),
                request.getEffects(),
                request.getImageUrl()
        );
        return ResponseEntity.ok(convertToDto(customCard));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCustomCard(@PathVariable Long id) {
        customCardService.deleteCustomCard(id);
        return ResponseEntity.ok().build();
    }

    private CustomCardDto convertToDto(CustomCard customCard) {
        return new CustomCardDto(
                customCard.getId(),
                customCard.getWorldViewId(),
                customCard.getName(),
                customCard.getType(),
                customCard.getRarity(),
                customCard.getAttributes(),
                customCard.getDescription(),
                customCard.getEffects(),
                customCard.getImageUrl(),
                customCard.getCreatedAt(),
                customCard.getUpdatedAt()
        );
    }
}