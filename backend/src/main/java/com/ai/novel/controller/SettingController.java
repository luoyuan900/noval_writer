package com.ai.novel.controller;

import com.ai.novel.dto.CreateSettingRequest;
import com.ai.novel.dto.SettingDto;
import com.ai.novel.entity.Setting;
import com.ai.novel.service.SettingService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/settings")
public class SettingController {

    @Autowired
    private SettingService settingService;

    @GetMapping("/world-view/{worldViewId}")
    public ResponseEntity<List<SettingDto>> getSettingsByWorldViewId(@PathVariable Long worldViewId) {
        List<Setting> settings = settingService.getSettingsByWorldViewId(worldViewId);
        List<SettingDto> dtos = settings.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/world-view/{worldViewId}/category/{category}")
    public ResponseEntity<List<SettingDto>> getSettingsByWorldViewIdAndCategory(
            @PathVariable Long worldViewId,
            @PathVariable String category) {
        List<Setting> settings = settingService.getSettingsByWorldViewIdAndCategory(worldViewId, category);
        List<SettingDto> dtos = settings.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SettingDto> getSettingById(@PathVariable Long id) {
        Setting setting = settingService.getSettingById(id)
                .orElseThrow(() -> new RuntimeException("设定不存在"));
        return ResponseEntity.ok(convertToDto(setting));
    }

    @PostMapping
    public ResponseEntity<SettingDto> createSetting(@Valid @RequestBody CreateSettingRequest request) {
        Setting setting = settingService.createSetting(
                request.getWorldViewId(),
                request.getName(),
                request.getCategory(),
                request.getContent(),
                request.getSortOrder()
        );
        return ResponseEntity.ok(convertToDto(setting));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SettingDto> updateSetting(
            @PathVariable Long id,
            @RequestBody CreateSettingRequest request) {
        Setting setting = settingService.updateSetting(
                id,
                request.getName(),
                request.getCategory(),
                request.getContent(),
                request.getSortOrder()
        );
        return ResponseEntity.ok(convertToDto(setting));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSetting(@PathVariable Long id) {
        settingService.deleteSetting(id);
        return ResponseEntity.ok().build();
    }

    private SettingDto convertToDto(Setting setting) {
        return new SettingDto(
                setting.getId(),
                setting.getWorldViewId(),
                setting.getName(),
                setting.getCategory(),
                setting.getContent(),
                setting.getSortOrder(),
                setting.getCreatedAt(),
                setting.getUpdatedAt()
        );
    }
}