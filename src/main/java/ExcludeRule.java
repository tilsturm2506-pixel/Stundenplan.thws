/** Blendet einen Termin aus, wenn Typ (optional), Titelteil und Gruppe passen. */
record ExcludeRule(String type, String titlePart, String group) {
    boolean matches(Event e) {
        return (type == null || type.equals(e.type()))
                && e.title().contains(titlePart)
                && group.equals(e.group());
    }
}
