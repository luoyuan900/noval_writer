package com.ai.novel.controller;

import com.ai.novel.dto.CreateOrganizationRequest;
import com.ai.novel.dto.OrganizationDto;
import com.ai.novel.entity.Organization;
import com.ai.novel.service.OrganizationService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/organizations")
public class OrganizationController {

    @Autowired
    private OrganizationService organizationService;

    @GetMapping("/world-view/{worldViewId}")
    public ResponseEntity<List<OrganizationDto>> getOrganizationsByWorldViewId(@PathVariable Long worldViewId) {
        List<Organization> organizations = organizationService.getOrganizationsByWorldViewId(worldViewId);
        List<OrganizationDto> dtos = organizations.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/world-view/{worldViewId}/type/{type}")
    public ResponseEntity<List<OrganizationDto>> getOrganizationsByWorldViewIdAndType(
            @PathVariable Long worldViewId,
            @PathVariable String type) {
        List<Organization> organizations = organizationService.getOrganizationsByWorldViewIdAndType(worldViewId, type);
        List<OrganizationDto> dtos = organizations.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrganizationDto> getOrganizationById(@PathVariable Long id) {
        Organization organization = organizationService.getOrganizationById(id)
                .orElseThrow(() -> new RuntimeException("组织不存在"));
        return ResponseEntity.ok(convertToDto(organization));
    }

    @PostMapping
    public ResponseEntity<OrganizationDto> createOrganization(@Valid @RequestBody CreateOrganizationRequest request) {
        Organization organization = organizationService.createOrganization(
                request.getWorldViewId(),
                request.getName(),
                request.getType(),
                request.getDetails()
        );
        return ResponseEntity.ok(convertToDto(organization));
    }

    @PutMapping("/{id}")
    public ResponseEntity<OrganizationDto> updateOrganization(
            @PathVariable Long id,
            @RequestBody CreateOrganizationRequest request) {
        Organization organization = organizationService.updateOrganization(
                id,
                request.getName(),
                request.getType(),
                request.getDetails()
        );
        return ResponseEntity.ok(convertToDto(organization));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrganization(@PathVariable Long id) {
        organizationService.deleteOrganization(id);
        return ResponseEntity.ok().build();
    }

    private OrganizationDto convertToDto(Organization organization) {
        return new OrganizationDto(
                organization.getId(),
                organization.getWorldViewId(),
                organization.getName(),
                organization.getType(),
                organization.getDetails(),
                organization.getCreatedAt(),
                organization.getUpdatedAt()
        );
    }
}