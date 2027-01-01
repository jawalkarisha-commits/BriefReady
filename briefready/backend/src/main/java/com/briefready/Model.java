package com.briefready;

import java.util.List;

public final class Model {
    private Model() {}
    /** status: CONFIRMED, UNCLEAR, MISSING, SUGGESTED. source: CLIENT, AI, CLARIFIED. */
    public record Req(String id, String text, String status, String source, String quote,
                      List<String> dependsOn, List<String> conflictsWith) {
        public Req {
            dependsOn = dependsOn == null ? List.of() : dependsOn;
            conflictsWith = conflictsWith == null ? List.of() : conflictsWith;
        }
        public Req with(String newStatus, String newSource) {
            return new Req(id, text, newStatus, newSource, quote, dependsOn, conflictsWith);
        }
    }
    public record Question(String reqId, String text) {}
    public record Turn(String question, String answer) {}
    public record Analysis(List<Req> requirements, Question question) {}
    public record Conflict(String first, String second) {}
    public record State(String idea, List<Req> requirements, Question question, List<Turn> history,
                        List<String> removed, List<Conflict> conflicts) {}
}
