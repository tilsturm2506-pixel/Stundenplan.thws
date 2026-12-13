import java.nio.file.Path;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        List<Event> events = EventFilter.apply(ScheduleParser.load()).stream()
                .sorted(Comparator.comparing(Event::date).thenComparing(Event::start))
                .toList();
        // Leerer Plan heißt: Quelle kaputt. Abbrechen, damit die letzte gute Version online bleibt
        // und keine falschen "Entfällt"-Nachrichten verschickt werden.
        if (events.isEmpty()) throw new IllegalStateException("Keine Termine gefunden");
        String previous = Notifier.fetchPrevious();
        IcsWriter.write(events, Path.of("stundenplan.ics"));
        JsonWriter.write(events, Path.of("stundenplan.json"));
        Notifier.run(previous, events);
        System.out.println(events.size() + " Termine geschrieben");
    }
}
