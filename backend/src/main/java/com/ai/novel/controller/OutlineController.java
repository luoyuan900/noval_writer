package com.ai.novel.controller;

import com.ai.novel.dto.CreateOutlineRequest;
import com.ai.novel.dto.OutlineDto;
import com.ai.novel.entity.Outline;
import com.ai.novel.service.OutlineService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/outlines")
public class OutlineController {

    @Autowired
    private OutlineService outlineService;

    @GetMapping("/novel/{novelId}")
    public ResponseEntity<List<OutlineDto>> getOutlinesByNovelId(@PathVariable Long novelId) {
        List<Outline> outlines = outlineService.getOutlinesByNovelId(novelId);
        List<OutlineDto> dtos = outlines.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/novel/{novelId}/parent/{parentId}")
    public ResponseEntity<List<OutlineDto>> getOutlinesByNovelIdAndParentId(
            @PathVariable Long novelId,
            @PathVariable Long parentId) {
        List<Outline> outlines = outlineService.getOutlinesByNovelIdAndParentId(novelId, parentId);
        List<OutlineDto> dtos = outlines.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<OutlineDto> getOutlineById(@PathVariable Long id) {
        Outline outline = outlineService.getOutlineById(id)
                .orElseThrow(() -> new RuntimeException("大纲不存在"));
        return ResponseEntity.ok(convertToDto(outline));
    }

    @PostMapping
    public ResponseEntity<OutlineDto> createOutline(@Valid @RequestBody CreateOutlineRequest request) {
        Outline outline = outlineService.createOutline(
                request.getNovelId(),
                request.getArcNumber(),
                request.getArcTitle(),
                request.getSummary(),
                request.getPlotPoints(),
                request.getParentId()
        );
        return ResponseEntity.ok(convertToDto(outline));
    }

    @PutMapping("/{id}")
    public ResponseEntity<OutlineDto> updateOutline(
            @PathVariable Long id,
            @RequestBody CreateOutlineRequest request) {
        Outline outline = outlineService.updateOutline(
                id,
                request.getArcNumber(),
                request.getArcTitle(),
                request.getSummary(),
                request.getPlotPoints(),
                request.getParentId()
        );
        return ResponseEntity.ok(convertToDto(outline));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOutline(@PathVariable Long id) {
        outlineService.deleteOutline(id);
        return ResponseEntity.ok().build();
    }

    private OutlineDto convertToDto(Outline outline) {
        return new OutlineDto(
                outline.getId(),
                outline.getNovelId(),
                outline.getArcNumber(),
                outline.getArcTitle(),
                outline.getSummary(),
                outline.getPlotPoints(),
                outline.getParentId(),
                outline.getCreatedAt(),
                outline.getUpdatedAt()
        );
    }
}