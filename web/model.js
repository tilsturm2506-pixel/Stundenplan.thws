/* App-Zustand und alles, was aus den Daten abgeleitet wird (keine Darstellung) */
import { store, iso, day, addDays, monday, toMin, hhmm, fmtDM, skipSunday } from './lib.js';

export const PALETTE = ['#eab308', '#8b5cf6', '#22c55e', '#ef4444', '#3b82f6', '#ec4899', '#06b6d4', '#64748b', '#f97316', '#84cc16'];
export const ACCENTS = ['', '#8b5cf6', '#22c55e', '#f97316', '#ec4899', '#ef4444'];
export const SYMBOLS = ['', '📘', '💻', '📐', '📊', '🧠', '🎓', '🧪', '💼', '⭐'];
export const VIEWS = ['day', 'week', 'grid'];

/** Der gesamte veränderliche Zustand an einer Stelle */
export const S = {
  events: [],          // Termine aus stundenplan.json (nach Datum sortiert)
  generated: '',       // Zeitpunkt der Datenerzeugung
  lastDate: '',        // letzter Tag mit Termin
  offline: false,
  custom: store.get('custom', []),   // eigene Termine
  notes: store.get('notes', {}),     // Notiz je Modul
  mods: store.get('mods', {}),       // Farbe/Symbol je Modul: {c, i}
  view: VIEWS.includes(store.get('view', 'day')) ? store.get('view', 'day') : 'day',
  tab: 'plan',
  sel: new Date(),
};

export const save = {
  custom: () => store.set('custom', S.custom),
  notes: () => store.set('notes', S.notes),
  mods: () => store.set('mods', S.mods),
  view: () => store.set('view', S.view),
};

/* ───────── Daten übernehmen ───────── */
let baseColor = {};
export function setData(d) {
  S.events = Array.isArray(d.events) ? d.events : [];
  S.generated = d.generated || '';
  S.lastDate = S.events.reduce((m, e) => e.date > m ? e.date : m, '');
  baseColor = {};
  [...new Set(S.events.map(e => e.title))].sort((a, b) => a.localeCompare(b, 'de'))
    .forEach((t, i) => baseColor[t] = i % PALETTE.length);
  if (!store.get('seen', null)) markSeen();
}

/* ───────── Module: Farbe, Symbol, Beschriftung ───────── */
export function colorIndex(title) {
  const m = S.mods[title];
  if (m && m.c != null) return m.c % PALETTE.length;
  if (title in baseColor) return baseColor[title];
  const own = S.custom.find(c => c.title === title);
  return own ? (own.color || 0) % PALETTE.length : 0;
}
export const colorOf = title => PALETTE[colorIndex(title)];
export const symbolOf = title => (S.mods[title] || {}).i || '';
export const label = e => [symbolOf(e.title), e.type, e.title].filter(Boolean).join(' ');
/** Kürzel für schmale Spalten: Symbol oder Anfangsbuchstaben */
export const short = e => symbolOf(e.title)
  || e.title.split(/\s+/).filter(w => w.length > 3).map(w => w[0].toUpperCase()).join('').slice(0, 3)
  || e.title.slice(0, 2);

export function modules() {
  const map = new Map();
  const add = (t, own) => { const x = map.get(t) || { t, n: 0, own: false }; x.n++; x.own ||= own; map.set(t, x); };
  S.events.forEach(e => add(e.title, false));
  S.custom.forEach(c => add(c.title, true));
  return [...map.values()].sort((a, b) => a.t.localeCompare(b.t, 'de'));
}

/* ───────── Termine eines Tages (inkl. eigener, ggf. wöchentlich) ───────── */
export function eventsOn(d) {
  const k = iso(d), wd = d.getDay();
  const own = S.custom
    .filter(c => c.date === k || (c.until && c.date < k && c.until >= k && day(c.date).getDay() === wd))
    .map(c => ({ ...c, date: k, type: '', group: null, lecturer: null, note: null, changed: false, custom: true }));
  return [...S.events.filter(e => e.date === k), ...own].sort((a, b) => a.start.localeCompare(b.start));
}
export const weekDays = d => [0, 1, 2, 3, 4, 5].map(i => addDays(monday(d), i));
export const busyTime = list => list.reduce((s, e) => s + toMin(e.end) - toMin(e.start), 0);

/** Nächster oder laufender Termin in den kommenden 30 Tagen */
export function nextEvent(now = new Date()) {
  const t = hhmm(now);
  for (let i = 0; i < 30; i++) {
    const d = addDays(now, i);
    for (const e of eventsOn(d)) {
      if (i === 0 && e.end <= t) continue;
      return { e, d, i, running: i === 0 && e.start <= t };
    }
  }
  return null;
}

/** "Heute": in vorlesungsfreien Wochen springt es zum nächsten Termin */
export function todayTarget() {
  const now = new Date(), from = iso(monday(now)), to = iso(addDays(monday(now), 5));
  let d = now;
  if (S.events.length && !S.events.some(e => e.date >= from && e.date <= to)) {
    const t = iso(now), nx = S.events.find(e => e.date >= t);
    d = day(nx ? nx.date : S.lastDate);
  }
  return skipSunday(d);
}

/* ───────── Semesterfortschritt ───────── */
export function semester() {
  if (!S.events.length) return null;
  const weeks = [];
  for (let m = monday(day(S.events[0].date)), last = day(S.lastDate); m <= last; m = addDays(m, 7)) weeks.push(iso(m));
  const cur = iso(monday(new Date())), i = weeks.indexOf(cur);
  return { n: weeks.length, i: i >= 0 ? i : (cur < weeks[0] ? -1 : weeks.length), start: day(weeks[0]) };
}

/* ───────── Änderungen seit dem letzten Besuch ───────── */
const keyOf = e => [e.date, e.start, e.type, e.title, e.group || ''].join('|');
const describe = e => `${e.title} ${fmtDM(day(e.date))} ${e.start}`;

export function markSeen() {
  const t = iso(new Date()), seen = {};
  S.events.filter(e => e.date >= t).forEach(e => seen[keyOf(e)] = { r: e.room || '', d: e.date, s: describe(e) });
  store.set('seen', seen);
}

export function changes() {
  const seen = store.get('seen', null);
  if (!seen) return [];
  const t = iso(new Date()), cur = {}, out = [];
  S.events.filter(e => e.date >= t).forEach(e => cur[keyOf(e)] = e);
  for (const k in cur) {
    const e = cur[k];
    if (!(k in seen)) out.push('Neu: ' + describe(e) + (e.room ? ` (${e.room})` : ''));
    else if (seen[k].r !== (e.room || '')) out.push(`Raum: ${describe(e)}: ${seen[k].r || '–'} → ${e.room || '–'}`);
  }
  for (const k in seen) if (seen[k].d >= t && !(k in cur)) out.push('Entfällt: ' + seen[k].s);
  return out;
}
