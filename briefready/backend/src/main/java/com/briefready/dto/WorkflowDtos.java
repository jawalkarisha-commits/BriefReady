package com.briefready.dto;

import java.util.List;

import com.briefready.Model.Conflict;
import com.briefready.Model.Question;
import com.briefready.Model.Req;
import com.briefready.Model.Turn;
import com.fasterxml.jackson.databind.JsonNode;

public final class WorkflowDtos {
    private WorkflowDtos() {}

    public record WorkflowRequest(
        List<Req> requirements,
        Question question,
        List<Turn> history,
        List<String> removed,
        String mode,
        String fallbackReason
    ) {
        public WorkflowRequest {
            requirements = requirements == null ? List.of() : List.copyOf(requirements);
            history = history == null ? List.of() : List.copyOf(history);
            removed = removed == null ? List.of() : List.copyOf(removed);
        }
    }

    public record WorkflowResponse(
        String mode,
        String fallbackReason,
        List<Req> requirements,
        Question question,
        List<Conflict> conflicts
    ) {}

    public record ValidationRequirement(
        String id,
        String title,
        String detail,
        String status,
        String source,
        String evidence
    ) {}

    public record Dependency(
        String id,
        String dependentRequirementId,
        String dependentTitle,
        String prerequisiteId,
        String prerequisiteTitle,
        String category,
        String explanation,
        List<String> affectedFeatures,
        String source
    ) {}

    public record ConflictSide(String text, String source) {}

    public record ValidationConflict(
        String id,
        String title,
        ConflictSide first,
        ConflictSide second,
        String explanation,
        List<String> resolutions,
        String source
    ) {}

    public record Insight(
        String id,
        String title,
        String detail,
        String kind,
        String source
    ) {}

    public record ValidationCounts(
        int requirementsChecked,
        int dependenciesIdentified,
        int conflictsDetected,
        int unresolvedIssues
    ) {}

    public record ValidationResponse(
        String mode,
        String fallbackReason,
        List<ValidationRequirement> requirements,
        List<Dependency> dependencies,
        List<ValidationConflict> conflicts,
        List<Insight> insights,
        ValidationCounts counts
    ) {}

    public record ScopeImpactRequest(WorkflowRequest workflow, JsonNode change, JsonNode document) {}

    public record ImpactItem(
        String id,
        String targetId,
        String title,
        String detail,
        String sectionId,
        String sectionTitle,
        String kind,
        String reason
    ) {}

    public record ScopeImpactResponse(
        String mode,
        String fallbackReason,
        List<ImpactItem> directlyAffected,
        List<Dependency> affectedDependencies,
        List<String> affectedModules,
        List<String> insight
    ) {}
}
