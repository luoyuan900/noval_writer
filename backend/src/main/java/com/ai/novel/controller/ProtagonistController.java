package com.ai.novel.controller;

import com.ai.novel.dto.ProtagonistDto;
import com.ai.novel.dto.CreateProtagonistRequest;
import com.ai.novel.entity.Protagonist;
import com.ai.novel.service.ProtagonistService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/protagonists")
public class ProtagonistController {

    @Autowired
    private ProtagonistService protagonistService;

    @GetMapping("/world-view/{worldViewId}")
    public ResponseEntity<List<ProtagonistDto>> getProtagonistsByWorldViewId(@PathVariable Long worldViewId) {
        List<Protagonist> protagonists = protagonistService.getProtagonistsByWorldViewId(worldViewId);
        List<ProtagonistDto> dtos = protagonists.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProtagonistDto> getProtagonistById(@PathVariable Long id) {
        Protagonist protagonist = protagonistService.getProtagonistById(id)
                .orElseThrow(() -> new RuntimeException("主角不存在"));
        return ResponseEntity.ok(convertToDto(protagonist));
    }

    @PostMapping
    public ResponseEntity<ProtagonistDto> createProtagonist(@Valid @RequestBody CreateProtagonistRequest request) {
        Protagonist protagonist = protagonistService.createProtagonist(
                request.getWorldViewId(),
                request.getName(),
                request.getGender(),
                request.getAge(),
                request.getAttributes(),
                request.getBackground(),
                request.getPersonality(),
                request.getGoals(),
                request.getAvatarUrl()
        );
        return ResponseEntity.ok(convertToDto(protagonist));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProtagonistDto> updateProtagonist(
            @PathVariable Long id,
            @RequestBody CreateProtagonistRequest request) {
        Protagonist protagonist = protagonistService.updateProtagonist(
                id,
                request.getName(),
                request.getGender(),
                request.getAge(),
                request.getAttributes(),
                request.getBackground(),
                request.getPersonality(),
                request.getGoals(),
                request.getAvatarUrl()
        );
        return ResponseEntity.ok(convertToDto(protagonist));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProtagonist(@PathVariable Long id) {
        protagonistService.deleteProtagonist(id);
        return ResponseEntity.ok().build();
    }

    private ProtagonistDto convertToDto(Protagonist protagonist) {
        return new ProtagonistDto(
                protagonist.getId(),
                protagonist.getWorldViewId(),
                protagonist.getName(),
                protagonist.getGender(),
                protagonist.getAge(),
                protagonist.getAttributes(),
                protagonist.getBackground(),
                protagonist.getPersonality(),
                protagonist.getGoals(),
                protagonist.getAvatarUrl(),
                protagonist.getCreatedAt(),
                protagonist.getUpdatedAt()
        );
    }
}