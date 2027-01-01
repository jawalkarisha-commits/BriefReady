package com.briefready;

import com.briefready.Model.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/** Project-specific local analysis used when Gemini is not configured or available. */
public class DemoAi implements Ai {
    private record Signal(String id, String title, Pattern pattern) {}

    private static final List<Signal> CAPABILITIES = List.of(
        new Signal("discovery", "Discovery", Pattern.compile("\\b(discover|find|search)\\w*\\b", Pattern.CASE_INSENSITIVE)),
        new Signal("browse", "Browsing", Pattern.compile("\\bbrowse\\w*\\b", Pattern.CASE_INSENSITIVE)),
        new Signal("booking", "Booking", Pattern.compile("\\b(book|appointment|schedule)\\w*\\b", Pattern.CASE_INSENSITIVE)),
        new Signal("orders", "Order placement", Pattern.compile("\\b(order|purchase|checkout)\\w*\\b", Pattern.CASE_INSENSITIVE)),
        new Signal("delivery", "Delivery", Pattern.compile("\\b(deliver|delivery|shipping)\\w*\\b", Pattern.CASE_INSENSITIVE)),
        new Signal("payments", "Payments", Pattern.compile("\\b(pay|payment|transaction)\\w*\\b", Pattern.CASE_INSENSITIVE)),
        new Signal("accounts", "Account management", Pattern.compile("\\b(account|profile|role|permission)\\w*\\b", Pattern.CASE_INSENSITIVE)),
        new Signal("notifications", "Notifications", Pattern.compile("\\b(notif(?:y|ication|ications)|alert|alerts)\\w*\\b", Pattern.CASE_INSENSITIVE))
    );

    public String mode() {
        return "demo";
    }

    public Analysis analyze(State state) {
        List<Req> requirements = state.requirements() == null || state.requirements().isEmpty()
            ? initialRequirements(state.idea())
            : new ArrayList<>(state.requirements());

        applyLatestAnswer(requirements, state.question(), state.history());
        if (state.removed() != null) requirements.removeIf(item -> state.removed().contains(item.id()));

        Question next = requirements.stream()
            .filter(item -> "UNCLEAR".equals(item.status()) || "MISSING".equals(item.status()))
            .filter(item -> state.history() == null || state.history().stream()
                .noneMatch(turn -> questionFor(item).equalsIgnoreCase(turn.question())))
            .findFirst()
            .map(item -> new Question(item.id(), questionFor(item)))
            .orElse(null);

        return new Analysis(requirements, next);
    }

    private static List<Req> initialRequirements(String idea) {
        String text = idea == null ? "" : idea.trim();
        List<Req> requirements = new ArrayList<>();
        if (!text.isEmpty()) {
            requirements.add(new Req("project-intent", "Project intent", "CONFIRMED", "CLIENT", text, List.of(), List.of()));
        }

        for (Signal signal : CAPABILITIES) {
            var matcher = signal.pattern().matcher(text);
            if (matcher.find()) {
                requirements.add(new Req(
                    signal.id(),
                    signal.title(),
                    "CONFIRMED",
                    "CLIENT",
                    matcher.group(),
                    List.of(),
                    List.of()
                ));
            }
        }

        addMissing(requirements, "timeline", "Timeline and milestones",
            Pattern.compile("\\b(deadline|timeline|launch date|milestone|20\\d{2})\\b", Pattern.CASE_INSENSITIVE), text);
        addMissing(requirements, "platform", "Target platform",
            Pattern.compile("\\b(web|mobile|ios|android|desktop|browser)\\b", Pattern.CASE_INSENSITIVE), text);
        addMissing(requirements, "success-criteria", "Success criteria",
            Pattern.compile("\\b(success criteria|acceptance criteria|metrics?|measur(?:e|ed|ement)|outcomes?)\\b", Pattern.CASE_INSENSITIVE), text);
        addMissing(requirements, "data-security", "Data and privacy needs",
            Pattern.compile("\\b(privacy|security|personal data|data protection|compliance)\\b", Pattern.CASE_INSENSITIVE), text);

        if (Pattern.compile("\\b(easy|simple|intuitive|user[- ]friendly|modern|fast)\\b", Pattern.CASE_INSENSITIVE).matcher(text).find()) {
            requirements.add(new Req(
                "usability",
                "Usability expectations",
                "UNCLEAR",
                "AI",
                null,
                List.of(),
                List.of()
            ));
        }

        requirements.add(new Req(
            "accessibility",
            "Accessibility considerations",
            "SUGGESTED",
            "AI",
            null,
            List.of(),
            List.of()
        ));

        var guestMatcher = Pattern.compile("\\b(no login|no sign[- ]?in|without an account|guest checkout)\\b", Pattern.CASE_INSENSITIVE).matcher(text);
        var authenticatedMatcher = Pattern.compile("\\b(login required|sign[- ]?in required|account required)\\b", Pattern.CASE_INSENSITIVE).matcher(text);
        if (guestMatcher.find() && authenticatedMatcher.find()) {
            requirements.add(new Req(
                "guest-access",
                "Guest access",
                "CONFIRMED",
                "CLIENT",
                guestMatcher.group(),
                List.of(),
                List.of("authenticated-access")
            ));
            requirements.add(new Req(
                "authenticated-access",
                "Authenticated access",
                "CONFIRMED",
                "CLIENT",
                authenticatedMatcher.group(),
                List.of(),
                List.of("guest-access")
            ));
        }

        return requirements;
    }

    private static void addMissing(List<Req> requirements, String id, String title, Pattern pattern, String idea) {
        if (!pattern.matcher(idea).find()) {
            requirements.add(new Req(id, title, "MISSING", "AI", null, List.of(), List.of()));
        }
    }

    private static void applyLatestAnswer(List<Req> requirements, Question question, List<Turn> history) {
        if (question == null || history == null || history.isEmpty()) return;
        Turn latest = history.get(history.size() - 1);
        if (latest.answer() == null || latest.answer().isBlank()) return;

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
            return;
        }
    }

    private static String questionFor(Req requirement) {
        return switch (requirement.id()) {
            case "timeline" -> "What launch timeline or milestone should the first release target?";
            case "platform" -> "Which platforms should be supported at launch?";
            case "success-criteria" -> "How should the team measure success for the first release?";
            case "data-security" -> "What data will the product handle, and what privacy or security constraints apply?";
            case "usability" -> "What specific behaviors would make the experience easy to use?";
            default -> "Could you clarify " + requirement.text().toLowerCase(Locale.ROOT) + "?";
        };
    }
}
