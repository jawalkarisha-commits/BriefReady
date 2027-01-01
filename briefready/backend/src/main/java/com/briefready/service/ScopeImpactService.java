package com.briefready.service;

import static com.briefready.dto.WorkflowDtos.*;

import com.briefready.entity.User;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

@Service
public class ScopeImpactService {
    private static final Set<String> STOP_WORDS = Set.of(
        "about", "after", "also", "and", "are", "because", "been", "before", "being", "between",
        "brief", "could", "from", "have", "into", "more", "must", "need", "only", "product",
        "project", "should", "that", "their", "there", "these", "they", "this", "those", "with",
        "would", "your"
    );

    private final WorkflowService workflows;

    public ScopeImpactService(WorkflowService workflows) {
        this.workflows = workflows;
    }

    public ScopeImpactResponse analyze(User owner, Long projectId, ScopeImpactRequest request) {
        if (request == null || request.workflow() == null || request.change() == null || request.document() == null) {
            throw new IllegalArgumentException("Change, document, and workflow details are required.");
        }
        ValidationResponse validation = workflows.validate(owner, projectId, request.workflow());
        JsonNode change = request.change();
        JsonNode proposed = change.path("proposed");
        JsonNode original = change.path("original");
        String changedText = String.join(" ",
            original.path("title").asText(""),
            original.path("detail").asText(""),
            proposed.path("title").asText(""),
            proposed.path("detail").asText("")
        );
        Set<String> beforeTerms = terms(original.path("title").asText("") + " " + original.path("detail").asText(""));
        Set<String> afterTerms = terms(proposed.path("title").asText("") + " " + proposed.path("detail").asText(""));
        Set<String> changedTerms = new LinkedHashSet<>(beforeTerms);
        afterTerms.stream().filter(term -> !beforeTerms.contains(term)).forEach(changedTerms::add);
        beforeTerms.stream().filter(term -> !afterTerms.contains(term)).forEach(changedTerms::add);
        if (changedTerms.isEmpty()) changedTerms.addAll(terms(changedText));
        String targetId = change.path("targetId").asText("");
        List<ImpactItem> directlyAffected = new ArrayList<>();
        Set<String> modules = new LinkedHashSet<>();

        JsonNode sections = request.document().path("sections");
        if (sections.isArray()) {
            for (JsonNode section : sections) {
                String sectionId = section.path("id").asText("");
                String sectionTitle = section.path("title").asText("Project section");
                JsonNode items = section.path("items");
                if (!items.isArray()) continue;
                for (JsonNode item : items) {
                    String itemId = item.path("id").asText("");
                    if (itemId.isBlank() || itemId.equals(targetId)
                        || List.of("dependencies", "open-questions", "technical", "deliverables").contains(sectionId)) {
                        continue;
                    }
                    String title = item.path("title").asText("");
                    String detail = item.path("detail").asText("");
                    Set<String> itemTerms = terms(title + " " + detail);
                    List<String> matches = changedTerms.stream().filter(itemTerms::contains).toList();
                    if (matches.size() < 1 || (terms(title).stream().noneMatch(changedTerms::contains) && matches.size() < 2)) {
                        continue;
                    }
                    directlyAffected.add(new ImpactItem(
                        "direct:" + itemId,
                        itemId,
                        title,
                        detail,
                        sectionId,
                        sectionTitle,
                        "direct",
                        "Shares changed terms with the proposal: " + String.join(", ", matches) + "."
                    ));
                    modules.add(sectionTitle);
                }
            }
        }

        List<Dependency> affectedDependencies = validation.dependencies().stream()
            .filter(dependency -> overlaps(changedTerms, terms(dependency.dependentTitle() + " " + dependency.prerequisiteTitle())))
            .toList();
        if (!affectedDependencies.isEmpty()) modules.add("Dependencies");
        List<String> insight = new ArrayList<>();
        insight.add(directlyAffected.isEmpty()
            ? "No other requirement matched the server-side term rules."
            : directlyAffected.size() + " requirement(s) matched the server-side term rules.");
        insight.add(affectedDependencies.isEmpty()
            ? "No saved dependency matched the changed terms."
            : affectedDependencies.size() + " saved dependency relation(s) matched the changed terms.");

        return new ScopeImpactResponse(
            "demo",
            "Impact links use deterministic server-side matching and need project-team review.",
            directlyAffected,
            affectedDependencies,
            List.copyOf(modules),
            insight
        );
    }

    private static boolean overlaps(Set<String> first, Set<String> second) {
        return first.stream().anyMatch(second::contains);
    }

    private static Set<String> terms(String text) {
        Set<String> result = new LinkedHashSet<>();
        Matcher matcher = Pattern.compile("[a-z0-9][a-z0-9-]*").matcher(text.toLowerCase(Locale.ROOT));
        while (matcher.find()) {
            String word = matcher.group();
            if (word.length() > 3 && !STOP_WORDS.contains(word)) result.add(word);
        }
        return result;
    }
}
