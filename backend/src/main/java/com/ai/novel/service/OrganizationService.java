package com.ai.novel.service;

import com.ai.novel.entity.Organization;
import com.ai.novel.repository.OrganizationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class OrganizationService {
    
    @Autowired
    private OrganizationRepository organizationRepository;
    
    public List<Organization> getOrganizationsByWorldViewId(Long worldViewId) {
        return organizationRepository.findByWorldViewId(worldViewId);
    }
    
    public List<Organization> getOrganizationsByWorldViewIdAndType(Long worldViewId, String type) {
        return organizationRepository.findByWorldViewIdAndType(worldViewId, type);
    }
    
    public Optional<Organization> getOrganizationById(Long id) {
        return organizationRepository.findById(id);
    }
    
    @Transactional
    public Organization createOrganization(Long worldViewId, String name, String type, String details) {
        Organization organization = new Organization();
        organization.setWorldViewId(worldViewId);
        organization.setName(name);
        organization.setType(type);
        organization.setDetails(details);
        
        return organizationRepository.save(organization);
    }
    
    @Transactional
    public Organization updateOrganization(Long id, String name, String type, String details) {
        Organization organization = organizationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("组织不存在"));
        
        if (name != null) {
            organization.setName(name);
        }
        
        if (type != null) {
            organization.setType(type);
        }
        
        if (details != null) {
            organization.setDetails(details);
        }
        
        return organizationRepository.save(organization);
    }
    
    @Transactional
    public void deleteOrganization(Long id) {
        Organization organization = organizationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("组织不存在"));
        
        organizationRepository.delete(organization);
    }
}