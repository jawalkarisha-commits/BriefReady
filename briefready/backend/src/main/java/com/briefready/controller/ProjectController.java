package com.briefready.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.briefready.dto.ProjectDtos.ProjectRequest;
import com.briefready.dto.ProjectDtos.ProjectResponse;
import com.briefready.dto.ProjectDtos.ProjectSummary;
import com.briefready.dto.ProjectDtos.WorkspaceRequest;
import com.briefready.entity.User;
import com.briefready.service.AuthService;
import com.briefready.service.ProjectService;
import com.briefready.service.ProjectService.ProjectResponseMapper;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {
    private final ProjectService projectService;
    private final AuthService authService;
    private final ProjectResponseMapper responseMapper = ProjectService.responseMapper();

    public ProjectController(ProjectService projectService, AuthService authService) {
        this.projectService = projectService;
        this.authService = authService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse create(@Valid @RequestBody ProjectRequest request, Authentication authentication) {
        return responseMapper.toResponse(projectService.create(currentUser(authentication), request));
    }

    @GetMapping
    public List<ProjectSummary> list(Authentication authentication) {
        return projectService.list(currentUser(authentication));
    }

    @GetMapping("/{id}")
    public ProjectResponse get(@PathVariable Long id, Authentication authentication) {
        return responseMapper.toResponse(projectService.require(currentUser(authentication), id));
    }

    @PutMapping("/{id}")
    public ProjectResponse update(
        @PathVariable Long id,
        @Valid @RequestBody ProjectRequest request,
        Authentication authentication
    ) {
        return responseMapper.toResponse(projectService.update(currentUser(authentication), id, request));
    }

    @PutMapping("/{id}/workspace")
    public ProjectResponse updateWorkspace(
        @PathVariable Long id,
        @Valid @RequestBody WorkspaceRequest request,
        Authentication authentication
    ) {
        return responseMapper.toResponse(projectService.updateWorkspace(currentUser(authentication), id, request.workspace()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication authentication) {
        projectService.delete(currentUser(authentication), id);
    }

    private User currentUser(Authentication authentication) {
        return authService.requireByEmail(authentication.getName());
    }
}
