package com.briefready;

import com.briefready.Model.*;
import java.util.*;

/** Checks applied to every AI reply. Plain Java, so it can be tested without Spring. */
public final class Rules {
    private Rules() {}

    private static String norm(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").trim();
    }

    /** "Client said" is allowed only if the quote really appears in the client's own words. */
    public static Req checkEvidence(Req r, List<String> clientTexts) {
        String quote = norm(r.quote());
        boolean found = !quote.isEmpty() && clientTexts.stream().anyMatch(t -> norm(t).contains(quote));
        if (found) return r;
        String status = "CONFIRMED".equals(r.status()) ? "UNCLEAR" : r.status();
        return r.with(status, "AI");
    }

    /** Keeps what the client already settled and drops what the client removed. */
    public static List<Req> merge(List<Req> before, List<Req> after, List<String> removed, List<String> clientTexts) {
        Map<String, Req> out = new LinkedHashMap<>();
        for (Req r : before) out.put(r.id(), r);
        for (Req r : after) {
            Req old = out.get(r.id());
            if (old != null && "CONFIRMED".equals(old.status())) continue;
            out.put(r.id(), checkEvidence(r, clientTexts));
        }
        removed.forEach(out::remove);
        return new ArrayList<>(out.values());
    }

    /** A conflict exists only when both sides are confirmed. */
    public static List<Conflict> conflicts(List<Req> reqs) {
        Map<String, Req> byId = new HashMap<>();
        reqs.forEach(r -> byId.put(r.id(), r));
        Set<Conflict> found = new LinkedHashSet<>();
        for (Req r : reqs) {
            for (String otherId : r.conflictsWith()) {
                Req other = byId.get(otherId);
                if (other == null || !"CONFIRMED".equals(r.status()) || !"CONFIRMED".equals(other.status())) continue;
                boolean inOrder = r.id().compareTo(otherId) < 0;
                found.add(new Conflict(inOrder ? r.id() : otherId, inOrder ? otherId : r.id()));
            }
        }
        return new ArrayList<>(found);
    }
}
