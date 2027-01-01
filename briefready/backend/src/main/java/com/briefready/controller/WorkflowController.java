package com.briefready.controller;

import static com.briefready.dto.WorkflowDtos.*;

import com.briefready.entity.User;
import com.briefready.service.AuthService;
import com.briefready.service.ScopeImpactService;
import com.briefready.service.WorkflowService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects/{projectId}/workflow")
public class WorkflowController {
    private final WorkflowService workflows;
    private final ScopeImpactService scopeImpact;
    private final AuthService auth;

    public WorkflowController(WorkflowService workflows, ScopeImpactService scopeImpact, AuthService auth) {
        this.workflows = workflows;
        this.scopeImpact = scopeImpact;
        this.auth = auth;
    }

    @PostMapping("/analysis")
    public WorkflowResponse analyze(
        @PathVariable Long projectId,
        @RequestBody WorkflowRequest request,
        Authentication authentication
    ) {
        return workflows.analyze(currentUser(authentication), projectId, request);
    }

    @PostMapping("/validation")
    public ValidationResponse validate(
        @PathVariable Long projectId,
        @RequestBody WorkflowRequest request,
        Authentication authentication
    ) {
        return workflows.validate(currentUser(authentication), projectId, request);
    }

    @PostMapping("/impact")
    public ScopeImpactResponse impact(
        @PathVariable Long projectId,
        @RequestBody ScopeImpactRequest request,
        Authentication authentication
    ) {
        return scopeImpact.analyze(currentUser(authentication), projectId, request);
    }

    private User currentUser(Authentication authentication) {
        return auth.requireByEmail(authentication.getName());
    }
}
