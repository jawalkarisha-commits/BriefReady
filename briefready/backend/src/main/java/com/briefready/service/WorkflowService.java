package com.briefready.service;

import static com.briefready.dto.WorkflowDtos.*;

import com.briefready.Ai;
import com.briefready.AiProviderException;
import com.briefready.DemoAi;
import com.briefready.Model.Analysis;
import com.briefready.Model.Conflict;
import com.briefready.Model.Req;
import com.briefready.Rules;
import com.briefready.Model.State;
import com.briefready.Model.Turn;
import com.briefready.entity.Project;
import com.briefready.entity.User;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class WorkflowService {
    private static final Logger log = LoggerFactory.getLogger(WorkflowService.class);
    private static final Set<String> REQUIREMENT_STATUSES = Set.of("CONFIRMED", "UNCLEAR", "MISSING", "SUGGESTED");

    private final ProjectService projects;
    private final Ai ai;
    private final DemoAi demoAi;

    public WorkflowService(ProjectService projects, Ai ai, DemoAi demoAi) {
        this.projects = projects;
        this.ai = ai;
        this.demoAi = demoAi;
    }

    public WorkflowResponse analyze(User owner, Long projectId, WorkflowRequest request) {
        Project project = projects.require(owner, projectId);
        State state = stateFor(project, request);
        Analysis analysis;
        List<Req> returned;
        String mode = ai.mode();
        String fallbackReason = request.fallbackReason();

        try {
            analysis = ai.analyze(state);
            returned = sanitize(analysis.requirements(), clientTexts(state));
        } catch (AiProviderException exception) {
            if (!"gemini".equals(ai.mode())) throw exception;
            log.warn("Gemini analysis failed; using the local demo provider.");
            analysis = demoAi.analyze(state);
            returned = sanitize(analysis.requirements(), clientTexts(state));
            mode = "demo";
            fallbackReason = "Gemini was unavailable; local demonstration analysis was used.";
        }

        List<String> clientTexts = clientTexts(state);
        List<Req> merged = Rules.merge(
            state.requirements(),
            returned,
            state.removed(),
            clientTexts
        );
        Set<String> ids = merged.stream().map(Req::id).collect(Collectors.toSet());
        var question = analysis.question();
        if (question != null && (!ids.contains(question.reqId()) || question.text() == null || question.text().isBlank())) {
            question = null;
        }
        return new WorkflowResponse(mode, fallbackReason, merged, question, Rules.conflicts(merged));
    }

    public ValidationResponse validate(User owner, Long projectId, WorkflowRequest request) {
        Project project = projects.require(owner, projectId);
        State state = stateFor(project, request);
        List<String> clientTexts = clientTexts(state);
        List<Req> requirements = sanitize(state.requirements(), clientTexts);
        requirements = applyLatestAnswer(requirements, state.question(), state.history());
        requirements.removeIf(item -> state.removed().contains(item.id()));

        Map<String, Req> byId = new HashMap<>();
        requirements.forEach(item -> byId.put(item.id(), item));
        List<ValidationRequirement> requirementViews = requirements.stream()
            .map(WorkflowService::requirementView)
            .toList();
        List<Dependency> dependencies = dependencies(requirements, byId);
        List<ValidationConflict> conflicts = conflicts(Rules.conflicts(requirements), byId);
        List<Insight> insights = insights(dependencies, conflicts);
        int unresolved = (int) requirements.stream()
            .filter(item -> "UNCLEAR".equals(item.status()) || "MISSING".equals(item.status()))
            .count();
        unresolved += conflicts.size();
        String checkMode = "demo";
        String checkNote = "Dependency and conflict checks use deterministic backend rules over analyzed requirements.";
        if (request.fallbackReason() != null && !request.fallbackReason().isBlank()) {
            checkNote += " " + request.fallbackReason();
        }
        return new ValidationResponse(
            checkMode,
            checkNote,
            requirementViews,
            dependencies,
            conflicts,
            insights,
            new ValidationCounts(requirementViews.size(), dependencies.size(), conflicts.size(), unresolved)
        );
    }

    private State stateFor(Project project, WorkflowRequest request) {
        if (request.requirements().size() > 200 || request.history().size() > 200) {
            throw new IllegalArgumentException("The workflow request exceeds the supported item limit.");
        }
        return new State(
            project.getDescription(),
            request.requirements(),
            request.question(),
            request.history(),
            request.removed(),
            List.of()
        );
    }

    private static List<String> clientTexts(State state) {
        List<String> clientTexts = new ArrayList<>();
        clientTexts.add(state.idea());
        state.history().stream()
            .map(Turn::answer)
            .filter(answer -> answer != null && !answer.isBlank())
            .forEach(clientTexts::add);
        return clientTexts;
    }

    private static List<Req> sanitize(List<Req> rawRequirements, List<String> clientTexts) {
        if (rawRequirements == null || rawRequirements.isEmpty()) {
            throw new AiProviderException("The analysis provider returned no requirements.", null);
        }
        Map<String, Req> unique = new java.util.LinkedHashMap<>();
        for (Req requirement : rawRequirements) {
            if (requirement == null || requirement.id() == null || requirement.id().isBlank()
                || requirement.text() == null || requirement.text().isBlank()) {
                continue;
            }
            String status = requirement.status() != null && REQUIREMENT_STATUSES.contains(requirement.status())
                ? requirement.status()
                : "UNCLEAR";
            String source = requirement.source() == null || requirement.source().isBlank()
                ? "AI"
                : requirement.source().toUpperCase(Locale.ROOT);
            Req safe = new Req(
                requirement.id().trim(),
                requirement.text().trim(),
                status,
                source,
                requirement.quote(),
                requirement.dependsOn(),
                requirement.conflictsWith()
            );
            unique.put(safe.id(), Rules.checkEvidence(safe, clientTexts));
        }
        if (unique.isEmpty()) {
            throw new AiProviderException("The analysis provider returned no usable requirements.", null);
        }
        return new ArrayList<>(unique.values());
    }

    private static List<Req> applyLatestAnswer(List<Req> requirements, com.briefready.Model.Question question, List<Turn> history) {
        if (question == null || history.isEmpty()) return requirements;
        Turn latest = history.get(history.size() - 1);
        if (latest.answer() == null || latest.answer().isBlank()) return requirements;
        for (int index = 0; index < requirements.size(); index++) {
            Req requirement = requirements.get(index);
            if (!requirement.id().equals(question.reqId())) continue;
            if (latest.answer().equalsIgnoreCase("Not sure yet")) {
                requirements.set(index, requirement.with("UNCLEAR", "AI"));
            } else {
                requirements.set(index, new Req(
                    requirement.id(),
                    requirement.text(),
                    "CONFIRMED",
                    "CLARIFIED",
                    latest.answer(),
                    requirement.dependsOn(),
                    requirement.conflictsWith()
                ));
            }
            break;
        }
        return requirements;
    }

    private static ValidationRequirement requirementView(Req requirement) {
        String detail = switch (requirement.status()) {
            case "CONFIRMED" -> "Supported by the project brief or a client clarification.";
            case "MISSING" -> "The project brief does not specify this requirement.";
            case "SUGGESTED" -> "A suggestion to review; it is not confirmed by the client.";
            default -> "This requirement needs clarification with the client.";
        };
        String status = "CONFIRMED".equals(requirement.status()) ? "confirmed" : "unresolved";
        return new ValidationRequirement(
            "requirement:" + requirement.id(),
            requirement.text(),
            detail,
            status,
            requirement.source(),
            requirement.quote()
        );
    }

    private static List<Dependency> dependencies(List<Req> requirements, Map<String, Req> byId) {
        List<Dependency> dependencies = new ArrayList<>();
        for (Req requirement : requirements) {
            for (String prerequisiteId : requirement.dependsOn()) {
                Req prerequisite = byId.get(prerequisiteId);
                String prerequisiteTitle = prerequisite == null ? prerequisiteId : prerequisite.text();
                dependencies.add(new Dependency(
                    "dependency:" + requirement.id() + ":" + prerequisiteId,
                    "requirement:" + requirement.id(),
                    requirement.text(),
                    "requirement:" + prerequisiteId,
                    prerequisiteTitle,
                    "Requirement prerequisite",
                    requirement.text() + " depends on " + prerequisiteTitle + ".",
                    List.of(requirement.text(), prerequisiteTitle),
                    requirement.source()
                ));
            }
        }
        return dependencies;
    }

    private static List<ValidationConflict> conflicts(List<Conflict> conflicts, Map<String, Req> byId) {
        List<ValidationConflict> result = new ArrayList<>();
        for (Conflict conflict : conflicts) {
            Req first = byId.get(conflict.first());
            Req second = byId.get(conflict.second());
            if (first == null || second == null) continue;
            result.add(new ValidationConflict(
                "conflict:" + conflict.first() + ":" + conflict.second(),
                "Conflicting requirements: " + first.text() + " and " + second.text(),
                new ConflictSide(first.text(), first.source()),
                new ConflictSide(second.text(), second.source()),
                "Both requirements are confirmed, but the AI identified them as incompatible.",
                List.of(
                    "Keep the first requirement and remove or revise the second.",
                    "Keep the second requirement and remove or revise the first."
                ),
                "AI-assisted conflict check"
            ));
        }
        return result;
    }

    private static List<Insight> insights(List<Dependency> dependencies, List<ValidationConflict> conflicts) {
        List<Insight> result = new ArrayList<>();
        for (Dependency dependency : dependencies) {
            result.add(new Insight(
                "insight:" + dependency.id(),
                dependency.dependentTitle() + " depends on " + dependency.prerequisiteTitle(),
                dependency.explanation(),
                "dependency",
                dependency.source()
            ));
        }
        for (ValidationConflict conflict : conflicts) {
            result.add(new Insight(
                "insight:" + conflict.id(),
                conflict.title(),
                conflict.resolutions().get(0),
                "conflict",
                conflict.source()
            ));
        }
        if (result.isEmpty()) {
            result.add(new Insight(
                "insight:no-rules",
                "No dependency or conflict was identified",
                "This check found no matching relationship; it does not prove that the project has none.",
                "info",
                "Workflow validation"
            ));
        }
        return result;
    }
}
