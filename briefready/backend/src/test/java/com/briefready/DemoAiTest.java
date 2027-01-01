package com.briefready;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.briefready.Model.Req;
import com.briefready.Model.State;
import com.briefready.Model.Turn;
import java.util.List;
import org.junit.jupiter.api.Test;

class DemoAiTest {
    private final DemoAi ai = new DemoAi();

    @Test
    void analyzesTheProvidedProjectInsteadOfReturningCannedRequirements() {
        String idea = "A web app helps neighborhood clubs book shared rooms. The launch timeline is within two months.";

        var result = ai.analyze(new State(idea, List.of(), null, List.of(), List.of(), List.of()));

        assertTrue(result.requirements().stream().anyMatch(item -> item.text().equals("Project intent")));
        assertTrue(result.requirements().stream().anyMatch(item -> item.text().equals("Booking")));
        assertFalse(result.requirements().stream().anyMatch(item -> item.text().contains("Food Delivery")));
        assertNotNull(result.question());
    }

    @Test
    void appliesClarificationAndMovesToAnotherOpenRequirement() {
        String idea = "A web app helps neighborhood clubs book shared rooms.";
        var initial = ai.analyze(new State(idea, List.of(), null, List.of(), List.of(), List.of()));
        String question = initial.question().text();

        var updated = ai.analyze(new State(
            idea,
            initial.requirements(),
            initial.question(),
            List.of(new Turn(question, "Within one month")),
            List.of(),
            List.of()
        ));

        Req clarified = updated.requirements().stream()
            .filter(item -> item.id().equals(initial.question().reqId()))
            .findFirst()
            .orElseThrow();
        assertEquals("CONFIRMED", clarified.status());
        assertEquals("CLARIFIED", clarified.source());
        assertEquals("Within one month", clarified.quote());
        assertNotNull(updated.question());
        assertFalse(updated.question().reqId().equals(clarified.id()));
    }

    @Test
    void returnsConflictsOnlyWhenBothEvidenceBackedRequirementsAreConfirmed() {
        Req guestAccess = new Req("guest", "Allow guest access", "CONFIRMED", "CLIENT", "guest checkout", List.of(), List.of("login"));
        Req login = new Req("login", "Require login", "CONFIRMED", "CLIENT", "login required", List.of(), List.of("guest"));

        var result = ai.analyze(new State(
            "Guest checkout is available, but login required for purchase.",
            List.of(guestAccess, login),
            null,
            List.of(),
            List.of(),
            List.of()
        ));

        assertTrue(Rules.conflicts(result.requirements()).contains(new Model.Conflict("guest", "login")));
    }
}
