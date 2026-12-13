/* Kleine Helfer ohne App-Zustand: Datum, Text, Speicher, Farben, Symbole */

export const $ = id => document.getElementById(id);

export const esc = s => String(s ?? '').replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ───────── Datum & Zeit ───────── */
export const DAY_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const DAY_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export const pad = n => String(n).padStart(2, '0');
/** Date → "2026-12-13" (lokale Zeit) */
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** "2026-12-13" → Date um 12 Uhr (robust gegen Zeitumstellung) */
export const day = s => new Date(s + 'T12:00:00');
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const monday = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
export const sameDay = (a, b) => iso(a) === iso(b);
/** Sonntage überspringen (in Richtung dir) */
export const skipSunday = (d, dir = 1) => { while (d.getDay() === 0) d = addDays(d, dir || 1); return d; };

export const toMin = s => { const [h, m] = s.split(':'); return +h * 60 + +m; };
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
export const hhmm = (d = new Date()) => pad(d.getHours()) + ':' + pad(d.getMinutes());
export const fmtDM = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
export const stamp = d => d.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });

/** ISO-Kalenderwoche */
export const weekNo = d => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), n = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - n);
  return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7);
};

export const duration = m => m >= 60 ? Math.floor(m / 60) + ' Std' + (m % 60 ? ' ' + (m % 60) + ' Min' : '') : m + ' Min';
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ───────── Speicher (alle Schlüssel mit Präfix, kompatibel zur alten Version) ───────── */
const P = 'stundenplan.';
export const store = {
  get(k, d) { try { const v = localStorage.getItem(P + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch { /* voll oder gesperrt */ } },
  remove(k) { try { localStorage.removeItem(P + k); } catch { /* egal */ } },
};

/* ───────── Farben ───────── */
const channels = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const luminance = h => channels(h).map(v => v / 255)
  .map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const darken = (h, k) => '#' + channels(h).map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
/** Farbe so weit abdunkeln, bis weißer Text darauf gut lesbar ist (≥ 4,5:1) */
export const readableOnWhite = h => {
  let k = 1, x = h;
  while (1.05 / (luminance(x) + .05) < 4.5 && k > .3) { k -= .02; x = darken(h, k); }
  return x;
};

/* ───────── Symbole ───────── */
const PATHS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  note: '<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  prev: '<path d="m15 18-6-6 6-6"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
};
export const icon = (name, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;
