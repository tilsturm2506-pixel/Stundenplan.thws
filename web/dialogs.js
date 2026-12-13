/* Dialoge: Modul bearbeiten (Farbe, Symbol, Notiz) und eigenes Modul hinzufügen */
import { $, iso, day, skipSunday } from './lib.js';
import { S, PALETTE, SYMBOLS, save, colorIndex, modules } from './model.js';

let changed = () => {};
let current = null, pickColor = 0, pickSymbol = '', addColor = 0;

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function closeDialog(d) {
  if (!d.open || d.classList.contains('closing')) return;
  d.classList.add('closing');
  setTimeout(() => { d.classList.remove('closing'); d.close(); }, reduceMotion() ? 0 : 200);
}

const colorSwatches = (sel, attr) => PALETTE.map((c, i) =>
  `<button type="button" class="sw" ${attr}="${i}" style="--c:${c}" aria-pressed="${i === sel}" aria-label="Farbe ${i + 1}"></button>`).join('');

function drawModule() {
  $('mColors').innerHTML = colorSwatches(pickColor, 'data-c');
  $('mSymbols').innerHTML = SYMBOLS.map(s =>
    `<button type="button" class="sw sym" data-s="${s}" aria-pressed="${s === pickSymbol}" aria-label="${s ? 'Symbol ' + s : 'Kein Symbol'}">${s || '–'}</button>`).join('');
}

export function openModule(title) {
  current = title;
  pickColor = colorIndex(title);
  pickSymbol = (S.mods[title] || {}).i || '';
  $('mTitle').textContent = title;
  const n = modules().find(m => m.t === title);
  $('mInfo').textContent = n ? `${n.n} ${n.n === 1 ? 'Termin' : 'Termine'}` : '';
  $('mNote').value = S.notes[title] || '';
  $('mDel').hidden = !S.custom.some(c => c.title === title);
  drawModule();
  $('modDlg').showModal();
}

function drawAdd() { $('aColors').innerHTML = colorSwatches(addColor, 'data-c'); }

export function openAdd() {
  ['fName', 'fRoom', 'fStart', 'fEnd'].forEach(id => $(id).value = '');
  $('fDate').value = iso(S.sel);
  $('fRepeat').checked = false;
  $('untilWrap').hidden = true;
  $('fUntil').value = S.lastDate;
  $('addErr').textContent = '';
  addColor = modules().length % PALETTE.length;
  drawAdd();
  $('addDlg').showModal();
  $('fName').focus();
}

function saveAdd() {
  const name = $('fName').value.trim(), date = $('fDate').value, start = $('fStart').value, end = $('fEnd').value;
  const repeat = $('fRepeat').checked, until = $('fUntil').value;
  const err = !name ? 'Bitte einen Namen eingeben.'
    : !date ? 'Bitte ein Datum wählen.'
    : !start || !end || end <= start ? 'Die Endzeit muss nach der Startzeit liegen.'
    : repeat && (!until || until < date) ? 'Das Enddatum muss nach dem Startdatum liegen.' : '';
  if (err) { $('addErr').textContent = err; return; }
  S.custom.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title: name, date, start, end, room: $('fRoom').value.trim() || null, color: addColor, until: repeat ? until : null,
  });
  save.custom();
  S.sel = skipSunday(day(date));
  S.tab = 'plan';
  closeDialog($('addDlg'));
  changed({ fade: true });
}

export function initDialogs(onChange) {
  changed = onChange;

  $('mColors').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { pickColor = +b.dataset.c; drawModule(); } };
  $('mSymbols').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { pickSymbol = b.dataset.s; drawModule(); } };
  $('mSave').onclick = () => {
    S.mods[current] = { c: pickColor, i: pickSymbol };
    save.mods();
    const v = $('mNote').value.trim();
    if (v) S.notes[current] = v; else delete S.notes[current];
    save.notes();
    closeDialog($('modDlg'));
    changed({});
  };
  $('mDel').onclick = () => {
    if (!confirm(`Alle eigenen Termine von „${current}“ löschen?`)) return;
    S.custom = S.custom.filter(c => c.title !== current);
    save.custom();
    closeDialog($('modDlg'));
    changed({});
  };
  $('mCancel').onclick = () => closeDialog($('modDlg'));

  $('aColors').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { addColor = +b.dataset.c; drawAdd(); } };
  $('fRepeat').onchange = () => $('untilWrap').hidden = !$('fRepeat').checked;
  $('addCancel').onclick = () => closeDialog($('addDlg'));
  $('addForm').onsubmit = e => { e.preventDefault(); saveAdd(); };

  for (const d of [$('modDlg'), $('addDlg')]) {
    d.addEventListener('click', e => { if (e.target === d) closeDialog(d); });  // Klick auf den Hintergrund
    d.addEventListener('cancel', e => { e.preventDefault(); closeDialog(d); }); // Esc
  }
}
