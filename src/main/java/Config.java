import java.time.ZoneId;
import java.util.List;
import java.util.Map;

/** Alle Einstellungen an einer Stelle: Quelle, Veröffentlichung, eigene Gruppen und Umbenennungen. */
final class Config {
    private Config() {}

    /** Stundenplan der Hochschule (wird alle 15 Minuten gelesen) */
    static final String SOURCE_URL = "https://fiw.thws.de/fileadmin/share/vlplan/BaWinf1_2026ws.html";

    /** Veröffentlichte Web-App (GitHub Pages) */
    static final String LIVE_URL = "https://tilsturm2506-pixel.github.io/Stundenplan.thws/";

    static final ZoneId ZONE = ZoneId.of("Europe/Berlin");

    static final String CALENDAR_NAME = "Stundenplan BWI1";

    /** Termine anderer Gruppen, die ausgeblendet werden (Typ null = jeder Typ) */
    static final List<ExcludeRule> EXCLUDE = List.of(
            new ExcludeRule("Ü",  "Grundlagen Programmieren", "Gruppe 1"),
            new ExcludeRule("Ü",  "Grundlagen Programmieren", "Gruppe 3"),
            new ExcludeRule("SU", "Diskrete Mathematik",      "Gruppe 2")
    );

    /** Modulnamen aus dem Plan, die anders angezeigt werden */
    static final Map<String, String> RENAME = Map.of(
            "Reserviert", "Code, KI & Karriere"
    );
}
