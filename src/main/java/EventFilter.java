import java.util.List;

/** Entfernt Termine anderer Gruppen (Regeln in {@link Config#EXCLUDE}). */
public class EventFilter {
    public static List<Event> apply(List<Event> all) {
        return all.stream()
                .filter(e -> Config.EXCLUDE.stream().noneMatch(r -> r.matches(e)))
                .toList();
    }
}
