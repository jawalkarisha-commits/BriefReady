package com.briefready.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.briefready.dto.ProjectDtos.ProjectRequest;
import com.briefready.dto.ProjectDtos.ProjectSummary;
import com.briefready.entity.Project;
import com.briefready.entity.User;
import com.briefready.repository.ProjectRepository;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;

@Service
public class ProjectService {
    private final ProjectRepository projects;

    public ProjectService(ProjectRepository projects) {
        this.projects = projects;
    }

    @Transactional
    public Project create(User owner, ProjectRequest request) {
        return projects.save(new Project(
            owner,
            request.name().trim(),
            request.description().trim(),
            JsonNodeFactory.instance.objectNode()
        ));
    }

    @Transactional(readOnly = true)
    public List<ProjectSummary> list(User owner) {
        return projects.findAllByOwnerIdOrderByUpdatedAtDesc(owner.getId()).stream()
            .map(project -> new ProjectSummary(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getCreatedAt(),
                project.getUpdatedAt(),
                activeView(project),
                briefReady(project)
            ))
            .toList();
    }

    private static String activeView(Project project) {
        JsonNode workspace = project.getWorkspace();
        return workspace == null ? "create" : workspace.path("activeView").asText("create");
    }

    private static boolean briefReady(Project project) {
        JsonNode sections = project.getWorkspace() == null
            ? null
            : project.getWorkspace().path("briefDocument").path("sections");
        return sections != null && sections.isArray() && !sections.isEmpty();
    }

    @Transactional(readOnly = true)
    public Project require(User owner, Long id) {
        return projects.findByIdAndOwnerId(id, owner.getId())
            .orElseThrow(ProjectNotFoundException::new);
    }

    @Transactional
    public Project update(User owner, Long id, ProjectRequest request) {
        Project project = require(owner, id);
        project.setName(request.name().trim());
        project.setDescription(request.description().trim());
        return project;
    }

    @Transactional
    public Project updateWorkspace(User owner, Long id, JsonNode workspace) {
        Project project = require(owner, id);
        project.setWorkspace(workspace.deepCopy());
        return project;
    }

    @Transactional
    public void delete(User owner, Long id) {
        projects.delete(require(owner, id));
    }

    public static ProjectResponseMapper responseMapper() {
        return new ProjectResponseMapper();
    }

    public static class ProjectNotFoundException extends RuntimeException {}

    public static class ProjectResponseMapper {
        public com.briefready.dto.ProjectDtos.ProjectResponse toResponse(Project project) {
            JsonNode workspace = project.getWorkspace();
            return new com.briefready.dto.ProjectDtos.ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                workspace == null ? JsonNodeFactory.instance.objectNode() : workspace,
                project.getCreatedAt(),
                project.getUpdatedAt()
            );
        }
    }
}
