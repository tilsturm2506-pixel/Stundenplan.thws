/* Einstieg: verbindet Zustand, Darstellung und Eingaben */
import { $, icon, store, stamp, day, addDays, monday, skipSunday, iso } from './lib.js';
import { S, VIEWS, save, setData, changes, markSeen, nextEvent, todayTarget, modules } from './model.js';
import * as V from './views.js';
import { initDialogs, openModule, openAdd } from './dialogs.js';

const root = document.documentElement;
let started = false, shownWeek = '', bannerOpen = false;

/* ───────── Symbole einsetzen ───────── */
document.querySelectorAll('[data-ic]').forEach(el => el.innerHTML = icon(el.dataset.ic, +el.dataset.size || 20));

/* ───────── Hell / Dunkel ───────── */
const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
function themeButton() {
  const b = $('themeBtn');
  b.innerHTML = icon(dark() ? 'sun' : 'moon');
  const text = dark() ? 'Helles Design' : 'Dunkles Design';
  b.title = text; b.setAttribute('aria-label', text);
}
$('themeBtn').onclick = () => { const t = dark() ? 'light' : 'dark'; root.dataset.theme = t; store.set('theme', t); themeButton(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeButton);
themeButton();

function setAccent(c) {
  if (c) { root.style.setProperty('--accent', c); store.set('accent', c); }
  else { root.style.removeProperty('--accent'); store.remove('accent'); }
}

/* ───────── Darstellung ───────── */
function animate(el, cls) {
  el.classList.remove('in-r', 'in-l', 'in-f');
  if (cls) { void el.offsetWidth; el.classList.add(cls); }
}

/** Alles neu zeichnen. dir: -1/1 = Wischrichtung, fade = sanft einblenden, quiet = ohne Animation */
function render({ dir = 0, fade = false, quiet = false } = {}) {
  const plan = S.tab === 'plan', content = $('content');
  $('plantools').hidden = !plan;
  document.querySelectorAll('#tabs [data-t]').forEach(b => {
    if (b.dataset.t === S.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('#seg [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.view));

  if (plan) {
    $('ttl').textContent = 'Stundenplan';
    $('sub').textContent = V.subtitle();
    $('strip').innerHTML = V.strip();
    const today = $('todayBtn'), done = V.atToday();
    today.setAttribute('aria-disabled', done);
    const wk = iso(monday(S.sel));
    if (shownWeek && wk !== shownWeek && !quiet) animate($('strip'), wk > shownWeek ? 'in-r' : 'in-l');
    shownWeek = wk;
    content.innerHTML = V.plan();
    $('banner').innerHTML = V.banner(changes(), bannerOpen);
    $('hero').innerHTML = V.hero(nextEvent());
  } else {
    const notes = S.tab === 'notes';
    $('ttl').textContent = notes ? 'Notizen' : 'Module';
    const n = notes ? Object.keys(S.notes).length : modules().length;
    $('sub').textContent = notes ? `${n} gespeichert` : `${n} Module`;
    content.innerHTML = notes ? V.notesView() : V.modulesView();
    $('banner').innerHTML = $('hero').innerHTML = '';
  }
  if (!quiet) animate(content, dir ? (dir > 0 ? 'in-r' : 'in-l') : fade ? 'in-f' : '');
}

/* ───────── Navigation ───────── */
const go = (sel, opts) => { S.sel = sel; render(opts); };
const step = n => go(S.view === 'day' ? skipSunday(addDays(S.sel, n), n) : addDays(S.sel, 7 * n), { dir: n });
const stepWeek = n => go(addDays(S.sel, 7 * n), { dir: n });
function jumpToday() {
  const t = todayTarget(), view = d => iso(S.view === 'day' ? d : monday(d)), a = view(S.sel), b = view(t);
  go(t, { dir: a === b ? 0 : b > a ? 1 : -1 });
}
function setView(v) { S.view = v; save.view(); render({ fade: true }); }
function setTab(t) {
  if (S.tab === t) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
  S.tab = t; render({ fade: true }); scrollTo(0, 0);
}

$('prevW').onclick = () => stepWeek(-1);
$('nextW').onclick = () => stepWeek(1);
$('todayBtn').onclick = jumpToday;
$('addBtn').onclick = openAdd;
$('seg').onclick = e => { const b = e.target.closest('[data-v]'); if (b) setView(b.dataset.v); };
$('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) setTab(b.dataset.t); };
$('strip').onclick = e => {
  const b = e.target.closest('.chip'); if (!b) return;
  const d = day(b.dataset.d), dir = S.view === 'day' ? Math.sign(d - S.sel) : 0;
  S.view = 'day'; save.view();
  go(d, { dir, fade: !dir });
};
$('hero').onclick = e => { const h = e.target.closest('.hero'); if (h) { S.view = 'day'; save.view(); go(day(h.dataset.d), { fade: true }); } };
$('banner').onclick = e => {
  const b = e.target.closest('[data-b]'); if (!b) return;
  if (b.dataset.b === 'seen') { markSeen(); bannerOpen = false; } else bannerOpen = !bannerOpen;
  $('banner').innerHTML = V.banner(changes(), bannerOpen);
};
/* Termin, Modul oder Notiz antippen → Modul bearbeiten; Akzentfarbe wählen */
$('content').onclick = e => {
  const a = e.target.closest('[data-acc]');
  if (a) { setAccent(a.dataset.acc); render({ quiet: true }); return; }
  const m = e.target.closest('[data-mod]');
  if (m) openModule(m.dataset.mod);
};
addEventListener('scroll', () => $('top').classList.toggle('scrolled', scrollY > 4), { passive: true });

/* Tastatur: ← → Tag (mit ⇧ Woche), T = heute, 1/2/3 = Ansicht, N = neues Modul */
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest && e.target.closest('input,textarea,select')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (S.tab !== 'plan') return;
    e.preventDefault();
    const n = e.key === 'ArrowRight' ? 1 : -1;
    e.shiftKey ? stepWeek(n) : step(n);
  } else if (e.key === 't' || e.key === 'T') {
    if (S.tab !== 'plan') { S.tab = 'plan'; scrollTo(0, 0); }
    jumpToday();
  } else if (S.tab === 'plan' && ['1', '2', '3'].includes(e.key)) {
    setView(VIEWS[+e.key - 1]);
  } else if (e.key === 'n' || e.key === 'N') {
    e.preventDefault(); openAdd();
  }
});

/* Trackpad: mit zwei Fingern seitlich wischen */
let wheelX = 0, wheelLock = 0, wheelReset;
addEventListener('wheel', e => {
  if (S.tab !== 'plan' || document.querySelector('dialog[open]')) return;
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return;
  e.preventDefault();
  const t = Date.now();
  if (t < wheelLock) { wheelLock = t + 260; return; } // Nachschwung abwarten
  wheelX += e.deltaX;
  clearTimeout(wheelReset); wheelReset = setTimeout(() => wheelX = 0, 200);
  if (Math.abs(wheelX) > 60) { step(wheelX > 0 ? 1 : -1); wheelX = 0; wheelLock = t + 260; }
}, { passive: false });

/* Touch: wischen */
let touch = null;
document.addEventListener('touchstart', e => {
  if (document.querySelector('dialog[open]') || S.tab !== 'plan') return;
  touch = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
}, { passive: true });

/* ───────── Kurze Meldung ───────── */
let toastTimer;
function toast(text) {
  const t = $('toast');
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

/* ───────── Daten laden (mit Offline-Speicher) ───────── */
let loading = false, loadedAt = 0;

function footer() {
  if (!S.generated) { $('stand').textContent = ''; return; }
  const data = `Stand der Daten: ${stamp(new Date(S.generated))}`;
  $('stand').innerHTML = S.offline ? `Offline · ${data}`
    : loadedAt ? `${data}<br>Zuletzt geprüft: ${stamp(new Date(loadedAt))}` : data;
}

function apply(d) {
  setData(d);
  footer();
  if (!started) { started = true; S.sel = todayTarget(); render({ fade: true }); }
  else render({ quiet: true });
}

async function load(manual) {
  if (loading) return;
  loading = true; $('refreshBtn').classList.add('spin');
  try {
    const r = await fetch('stundenplan.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    store.set('cache', d);
    S.offline = false; loadedAt = Date.now();
    apply(d);
    if (manual) toast('Stundenplan ist aktuell');
  } catch {
    S.offline = true;
    if (!started) $('content').innerHTML = '<div class="empty card"><b aria-hidden="true">📡</b><strong>Keine Verbindung</strong>Es sind noch keine gespeicherten Daten vorhanden.</div>';
    else { footer(); if (manual) toast('Offline – es werden die gespeicherten Daten angezeigt'); }
  } finally {
    loading = false; $('refreshBtn').classList.remove('spin');
  }
}

$('refreshBtn').onclick = () => load(true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - loadedAt > 30000) load(false); });
addEventListener('pageshow', e => { if (e.persisted) load(false); });
addEventListener('online', () => load(false));
/* Jede Minute: "Läuft gerade" und die Jetzt-Linie nachführen */
setInterval(() => { if (!document.hidden && started && S.tab === 'plan') render({ quiet: true }); }, 60000);

initDialogs(opts => render(opts));
const cached = store.get('cache', null);
if (cached && cached.events) apply(cached);
load(false);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
