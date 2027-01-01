package com.briefready.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.briefready.entity.Project;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findAllByOwnerIdOrderByUpdatedAtDesc(Long ownerId);
    Optional<Project> findByIdAndOwnerId(Long id, Long ownerId);
}
