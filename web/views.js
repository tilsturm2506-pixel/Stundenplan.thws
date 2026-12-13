/* Darstellung: jede Funktion liefert HTML für einen Bereich der App */
import { esc, iso, addDays, monday, toMin, nowMin, pad, sameDay, fmtDM, weekNo, duration, plural, readableOnWhite, icon, store, DAY_SHORT, DAY_LONG, MONTHS } from './lib.js';
import { S, ACCENTS, eventsOn, weekDays, busyTime, colorOf, label, short, semester, modules, todayTarget } from './model.js';

const PX = 1.1; // Pixel pro Minute im Zeitraster
const isToday = d => sameDay(d, new Date());

/* ───────── Kopfbereich ───────── */
export function strip() {
  return weekDays(S.sel).map(d => {
    const dots = [...new Set(eventsOn(d).map(e => colorOf(e.title)))].slice(0, 3);
    const pressed = S.view === 'day' && sameDay(d, S.sel);
    return `<button class="chip${isToday(d) ? ' today' : ''}" data-d="${iso(d)}" aria-pressed="${pressed}" aria-label="${DAY_LONG[d.getDay()]}, ${fmtDM(d)}">
      <span>${DAY_SHORT[d.getDay()]}</span><b>${d.getDate()}</b>
      <span class="dots">${dots.map(c => `<i style="--c:${c}"></i>`).join('')}</span></button>`;
  }).join('');
}

function monthLabel(w) {
  const e = addDays(w, 5), a = w.getMonth(), b = e.getMonth();
  if (a === b) return `${MONTHS[a]} ${w.getFullYear()}`;
  return `${MONTHS[a].slice(0, 3)}${w.getFullYear() !== e.getFullYear() ? ' ' + w.getFullYear() : ''} – ${MONTHS[b].slice(0, 3)} ${e.getFullYear()}`;
}

export function subtitle() {
  const w = monday(S.sel), s = semester();
  const sw = s && s.i >= 0 && s.i < s.n ? ` · Woche ${s.i + 1}/${s.n}` : '';
  return `${monthLabel(w)} · KW ${weekNo(S.sel)}${sw}`;
}

/** Steht die Auswahl schon auf "heute"? Dann ist der Heute-Knopf ausgegraut. */
export function atToday() {
  const t = todayTarget();
  return S.view === 'day' ? sameDay(S.sel, t) : sameDay(monday(S.sel), monday(t));
}

/* ───────── Hinweis auf Änderungen ───────── */
export function banner(list, open) {
  if (!list.length) return '';
  const n = list.length;
  return `<div class="ban" role="status"><i class="wi" aria-hidden="true">!</i><div class="bx">
    <b>${n} Änderung${n > 1 ? 'en' : ''} seit deinem letzten Besuch</b>
    ${open ? '<ul>' + list.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : ''}
    <div class="ba"><button data-b="toggle">${open ? 'Weniger' : 'Anzeigen'}</button><button data-b="seen">Gelesen</button></div>
  </div></div>`;
}

/* ───────── "Läuft gerade" / "Als Nächstes" ───────── */
export function hero(x) {
  if (!x) return '';
  const { e, d, i, running } = x, now = nowMin(), c = colorOf(e.title), room = e.room ? ' · ' + esc(e.room) : '';
  let tag, line, side, bar = '';
  if (running) {
    const s = toMin(e.start), t = toMin(e.end), left = t - now;
    const p = Math.min(100, Math.max(0, (now - s) / (t - s) * 100));
    tag = '<i class="pulse"></i>Läuft gerade';
    line = `bis ${esc(e.end)} Uhr${room}`;
    side = `<span class="hs"><b>${left >= 100 ? Math.round(left / 60) + ' h' : left}</b><span>${left >= 100 ? 'übrig' : 'Min übrig'}</span></span>`;
    bar = `<span class="hp" aria-hidden="true"><u style="width:${p.toFixed(1)}%"></u></span>`;
  } else {
    const when = i === 0 ? 'in ' + duration(toMin(e.start) - now) : i === 1 ? 'Morgen' : `${DAY_LONG[d.getDay()]}, ${fmtDM(d)}`;
    tag = 'Als Nächstes';
    line = when + room;
    side = `<span class="hs"><b>${esc(e.start)}</b><span>${i === 0 ? 'Heute' : i === 1 ? 'Morgen' : DAY_SHORT[d.getDay()]}</span></span>`;
  }
  return `<button class="hero" data-d="${iso(d)}" style="--c:${readableOnWhite(c)};--g:${c}">
    <span class="hx"><small>${tag}</small><span class="ht">${esc(label(e))}</span><span class="hl2">${line}</span></span>${side}${bar}</button>`;
}

/* ───────── Zeitraster (Tag und Woche) ───────── */
/** Überlappende Termine nebeneinander in Spuren verteilen */
function lanes(list) {
  const out = []; let cluster = [], end = 0;
  const flush = () => { const n = Math.max(...cluster.map(x => x.l)) + 1; cluster.forEach(x => x.n = n); out.push(...cluster); cluster = []; };
  for (const e of list) {
    const s = toMin(e.start);
    if (cluster.length && s >= end) flush();
    const used = cluster.filter(x => toMin(x.e.end) > s).map(x => x.l);
    let l = 0; while (used.includes(l)) l++;
    cluster.push({ e, l });
    end = Math.max(end, toMin(e.end));
  }
  if (cluster.length) flush();
  return out;
}

function range(days) {
  let lo = 480, hi = 1020;
  for (const d of days) for (const e of eventsOn(d)) { lo = Math.min(lo, toMin(e.start)); hi = Math.max(hi, toMin(e.end)); }
  return [Math.floor(lo / 60) * 60, Math.ceil(hi / 60) * 60];
}

const y = (m, a) => ((m - a) * PX).toFixed(1);

function hours(a, b) {
  let h = `<div class="hrs" style="height:${y(b, a)}px" aria-hidden="true">`;
  for (let m = a; m < b; m += 60) h += `<span style="top:${y(m, a)}px">${pad(m / 60)}</span>`;
  return h + '</div>';
}

function column(d, a, b, withPauses) {
  const list = eventsOn(d);
  let h = `<div class="col" style="height:${y(b, a)}px">`;
  for (let m = a; m < b; m += 60) h += `<i class="line" style="top:${y(m, a)}px"></i>`;
  if (withPauses) {
    let end = null;
    for (const e of list) {
      const s = toMin(e.start);
      if (end !== null && s - end >= 20) h += `<em class="gap" style="top:${y(end, a)}px;height:${y(s, end)}px">Pause · ${duration(s - end)}</em>`;
      end = Math.max(end ?? 0, toMin(e.end));
    }
  }
  for (const { e, l, n } of lanes(list)) {
    const s = toMin(e.start), t = toMin(e.end), hgt = (t - s) * PX - 3;
    const aria = `${e.start}–${e.end} ${label(e)}${e.room ? ', Raum ' + e.room : ''}${e.changed ? ', geändert' : ''}`;
    h += `<button class="blk${e.changed ? ' ch' : ''}${hgt < 50 ? ' tight' : ''}" data-mod="${esc(e.title)}" aria-label="${esc(aria)}"
      style="--c:${colorOf(e.title)};top:${y(s, a)}px;height:${hgt.toFixed(1)}px;left:calc(${(l / n * 100).toFixed(3)}% + 2px);width:calc(${(100 / n).toFixed(3)}% - 4px)">
      <b class="full">${esc(label(e))}</b><b class="abbr">${esc(short(e))}</b>
      <span class="t">${esc(e.start)}–${esc(e.end)}</span>${e.room ? `<span class="r">${esc(e.room)}</span>` : ''}${S.notes[e.title] ? '<span class="t">Notiz</span>' : ''}</button>`;
  }
  if (isToday(d)) { const n = nowMin(); if (n >= a && n <= b) h += `<i class="now" style="top:${y(n, a)}px"></i>`; }
  return h + '</div>';
}

const empty = (emoji, title, text = '') =>
  `<div class="empty card"><b aria-hidden="true">${emoji}</b><strong>${title}</strong>${text}</div>`;

function dayView() {
  const d = S.sel, list = eventsOn(d);
  let h = `<h2 class="bigday">${DAY_LONG[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}</h2>`;
  if (!list.length) return h + empty('🎉', 'Keine Termine', 'Genieß den freien Tag.');
  const [a, b] = range([d]), end = list.reduce((m, e) => e.end > m ? e.end : m, '');
  h += `<p class="sum">${plural(list.length, 'Termin', 'Termine')} · ${list[0].start}–${end} · ${duration(busyTime(list))}</p>`;
  return h + `<div class="grid card">${hours(a, b)}<div class="cols">${column(d, a, b, true)}</div></div>`;
}

function gridView() {
  const ds = weekDays(S.sel), [a, b] = range(ds);
  return `<div class="gh" aria-hidden="true">${ds.map(d => `<span class="${isToday(d) ? 'today' : ''}">${DAY_SHORT[d.getDay()]} ${d.getDate()}</span>`).join('')}</div>
    <div class="grid card wk">${hours(a, b)}<div class="cols">${ds.map(d => column(d, a, b, false)).join('')}</div></div>`;
}

function card(e) {
  const meta = [e.group, e.lecturer, e.room].filter(Boolean).map(esc).join(' · '), note = S.notes[e.title];
  return `<button class="ev card${e.changed ? ' ch' : ''}" data-mod="${esc(e.title)}" style="--c:${colorOf(e.title)}">
    <span class="tm"><b>${esc(e.start)}</b><span>${esc(e.end)}</span></span><i class="bar"></i>
    <span class="bd"><span class="ti">${esc(label(e))}</span>${meta ? `<span class="mt">${meta}</span>` : ''}
      ${e.changed ? `<span class="badge">${esc(e.note || 'Änderung')}</span>` : ''}${note ? `<span class="nt">${esc(note)}</span>` : ''}</span>
    <span class="go" aria-hidden="true">${icon('pen', 16)}</span></button>`;
}

function weekView() {
  let h = '';
  for (const d of weekDays(S.sel)) {
    const list = eventsOn(d);
    if (!list.length) continue;
    h += `<h2 class="dh${isToday(d) ? ' today' : ''}">${DAY_LONG[d.getDay()]}, ${fmtDM(d)}<span>${duration(busyTime(list))}</span></h2>` + list.map(card).join('');
  }
  return h || empty('🎉', 'Keine Termine in dieser Woche');
}

export const plan = () => S.view === 'grid' ? gridView() : S.view === 'week' ? weekView() : dayView();

/* ───────── Notizen & Module ───────── */
const row = (m, sub) => `<button class="li" data-mod="${esc(m.t)}"><i class="dot" style="--c:${colorOf(m.t)}"></i>
  <span class="g"><span class="ti">${esc(label({ title: m.t }))}${m.own ? '<span class="pill">Eigen</span>' : ''}</span><span class="mt">${sub}</span></span>
  <span class="go" aria-hidden="true">${icon('next', 16)}</span></button>`;

export function notesView() {
  const keys = Object.keys(S.notes).sort((a, b) => a.localeCompare(b, 'de'));
  if (!keys.length) return empty('✏️', 'Noch keine Notizen', 'Tippe im Plan auf einen Termin, um eine Notiz zum Modul zu schreiben.');
  const known = Object.fromEntries(modules().map(m => [m.t, m]));
  return '<div class="list card">' + keys.map(k => row(known[k] || { t: k }, esc(S.notes[k]))).join('') + '</div>';
}

export function modulesView() {
  let h = '';
  const s = semester();
  if (s) {
    const running = s.i >= 0 && s.i < s.n;
    const title = s.i < 0 ? `Beginnt am ${fmtDM(s.start)}${s.start.getFullYear()}` : running ? `Woche ${s.i + 1} von ${s.n}` : 'Vorlesungszeit beendet';
    const p = s.i < 0 ? 0 : running ? (s.i + 1) / s.n * 100 : 100;
    h += `<section class="box card"><h3>Semester</h3><div class="big">${title}</div>${running ? `<div class="mt">noch ${plural(s.n - s.i - 1, 'Woche', 'Wochen')}</div>` : ''}
      <div class="pb" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><u style="width:${p}%"></u></div></section>`;
  }
  const acc = store.get('accent', null) || '';
  h += `<section class="box card"><h3>Akzentfarbe</h3><div class="sws">${ACCENTS.map((c, i) =>
    `<button class="sw" data-acc="${c}" style="--c:${c || 'var(--accent-default)'}" aria-pressed="${acc === c}" aria-label="Akzentfarbe ${i + 1}"></button>`).join('')}</div></section>`;
  const ms = modules();
  if (!ms.length) return h + empty('📚', 'Keine Module geladen');
  return h + '<h3 class="sh">Module</h3><div class="list card">'
    + ms.map(m => row(m, `${plural(m.n, 'Termin', 'Termine')}${S.notes[m.t] ? ' · Notiz vorhanden' : ''}`)).join('') + '</div>';
}
