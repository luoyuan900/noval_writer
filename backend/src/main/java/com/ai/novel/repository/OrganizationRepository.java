package com.ai.novel.repository;

import com.ai.novel.entity.Organization;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface OrganizationRepository extends JpaRepository<Organization, Long> {
    List<Organization> findByWorldViewId(Long worldViewId);
    List<Organization> findByWorldViewIdAndType(Long worldViewId, String type);
}