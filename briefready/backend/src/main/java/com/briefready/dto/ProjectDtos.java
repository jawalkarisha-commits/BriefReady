package com.briefready.dto;

import java.time.Instant;

import com.fasterxml.jackson.databind.JsonNode;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ProjectDtos {
    private ProjectDtos() {}

    public record ProjectRequest(
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Size(max = 20000) String description
    ) {}

    public record WorkspaceRequest(@NotNull JsonNode workspace) {}

    public record ProjectResponse(
        Long id,
        String name,
        String description,
        JsonNode workspace,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record ProjectSummary(
        Long id,
        String name,
        String description,
        Instant createdAt,
        Instant updatedAt,
        String activeView,
        boolean briefReady
    ) {}
}
