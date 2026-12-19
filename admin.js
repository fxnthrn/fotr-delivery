/* Fox on the Run – Delivery · Verwaltung */
{
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const toast = t => { const x = el('div', 'toast', t); document.body.appendChild(x); setTimeout(() => x.remove(), 2200); };
const fmt = s => s ? new Date(s + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
const heute = t => { const d = new Date(); d.setDate(d.getDate() + t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

let TOKEN = null; try { TOKEN = localStorage.getItem('fotr-admin'); } catch (e) {}
let GALERIEN = [], ANSICHT = 'liste', AKTIV = null, ORD = null, FILTER = 'alle', SORT = null, ZIEL = null, LINKS = [], LINK = null, FOTO = null;
let UP = { token: null, bis: 0 };

/* ---------- Server ---------- */
function api(aktion, daten) {
  return FOTR.api(aktion, Object.assign({ token: TOKEN }, daten || {})).catch(e => {
    if (/neu anmelden/i.test(e.message)) { abmelden(); }
    throw e;
  });
}
function fehler(e) { toast(e && e.message ? e.message : 'Fehler'); console.error(e); }

/* ---------- Anmeldung ---------- */
let EINRICHTUNG = false;
async function zeigeLogin() {
  $('vLogin').hidden = false;
  try {
    const s = await FOTR.api('adminStatus');
    EINRICHTUNG = !s.eingerichtet;
  } catch (e) { $('lFehler').textContent = 'Server nicht erreichbar: ' + e.message; }
  $('lCode').hidden = !EINRICHTUNG;
  $('loginText').textContent = EINRICHTUNG
    ? 'Ersteinrichtung: Gib den Einrichtungscode aus dem Apps Script ein und wähle dein Admin-Passwort (mindestens 8 Zeichen).'
    : 'Dein Admin-Passwort.';
  $('lPw').setAttribute('autocomplete', EINRICHTUNG ? 'new-password' : 'current-password');
  setTimeout(() => (EINRICHTUNG ? $('lCode') : $('lPw')).focus(), 50);
}
$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('lFehler').textContent = '';
  try {
    const r = await FOTR.api('adminLogin', { pw: $('lPw').value, code: $('lCode').value.trim() });
    TOKEN = r.token; try { localStorage.setItem('fotr-admin', TOKEN); } catch (e) {}
    $('lPw').value = ''; $('lCode').value = '';
    $('vLogin').hidden = true;
    ladeListe();
  } catch (err) { $('lFehler').textContent = err.message; }
});
function abmelden() {
  TOKEN = null; try { localStorage.removeItem('fotr-admin'); } catch (e) {}
  zeigeLogin();
}
$('abmelden').onclick = abmelden;

/* ---------- Icons ---------- */
const IC = {
  schild: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
  dl: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>',
  stern: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',
  uhr: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  mehr: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
  ordner: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 6h6l2 2h10v11H3z"/></svg>',
  bild: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#9a958a" stroke-width="1.4"><rect x="3" y="5" width="18" height="14"/><path d="M3 15l5-4 4 3 3-2 6 4"/></svg>'
};
const icons = e =>
  '<span class="' + (e.passwort ? 'on' : '') + '" title="Passwortschutz">' + IC.schild + '</span>' +
  '<span class="' + (e.download ? 'on' : '') + '" title="Download">' + IC.dl + '</span>' +
  '<span class="' + (e.bewertung ? 'on' : '') + '" title="Bewertungen">' + IC.stern + '</span>' +
  '<span class="' + (e.ablauf ? 'on' : '') + '" title="Ablaufdatum">' + IC.uhr + '</span>';
function bildFeld(node, fileId, w) {
  if (fileId) node.style.backgroundImage = 'url("' + FOTR.bild(fileId, w) + '")';
  else { node.classList.add('leer'); node.innerHTML = IC.bild; }
}

/* ---------- Übersicht ---------- */
let ERSTER_START = true;
async function ladeListe() {
  $('liste').innerHTML = '<p class="laden lbl">Lade Galerien …</p>';
  try { GALERIEN = await api('liste'); zeigeListe(); if (ERSTER_START) { ERSTER_START = false; fortsetzen(); } }
  catch (e) { $('liste').innerHTML = ''; const p = el('p', 'fehlerzeile', 'Konnte Galerien nicht laden: ' + e.message); $('liste').appendChild(p); }
}
function zeigeListe() {
  const q = $('filter').value.trim().toLowerCase();
  const gs = GALERIEN.filter(g => g.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  const box = $('liste'); box.innerHTML = '';
  if (!gs.length) { box.appendChild(el('p', 'lead', GALERIEN.length ? 'Keine Galerie gefunden.' : 'Noch keine Galerie. Leg oben deine erste an.')); return; }
  const meta = g => g.anzahl + ' Dateien' + (g.bewertet ? ' · ' + g.bewertet + ' bewertet' : '') + ' · ' + fmt(g.geaendert);

  if (ANSICHT === 'kacheln') {
    const k = el('div', 'kacheln');
    gs.forEach(g => {
      const c = el('div', 'kachel'), b = el('div', 'bild');
      bildFeld(b, g.cover, 600);
      c.append(b, el('div', 't', g.name), el('div', 'm', meta(g)));
      c.onclick = () => oeffne(g);
      k.appendChild(c);
    });
    box.appendChild(k); return;
  }
  const gruppen = {};
  gs.forEach(g => { const b = g.name.charAt(0).toUpperCase(); (gruppen[b] = gruppen[b] || []).push(g); });
  Object.keys(gruppen).forEach(b => {
    const sec = el('div', 'gruppe'); sec.appendChild(el('h2', null, b));
    const th = el('div', 'thead');
    th.innerHTML = '<span></span><span>Name</span><span>Dateien</span><span>Erstellt</span><span>Geändert</span><span>Einstellungen</span><span></span>';
    sec.appendChild(th);
    gruppen[b].forEach(g => {
      const z = el('div', 'zeile'), t = el('div', 'thumb');
      bildFeld(t, g.cover, 300);
      const n = el('div', 'name', g.name);
      if (g.abgeschickt) n.appendChild(el('small', null, g.abgeschickt > 1 ? g.abgeschickt + ' Auswahlen' : 'Auswahl da'));
      if (g.privat) n.appendChild(el('small', 'priv', 'Privat'));
      n.appendChild(el('span', 'mobil-meta', meta(g)));
      const ic = el('div', 'icons'); ic.innerHTML = icons(g.flags);
      const m = el('button', 'mehr'); m.innerHTML = IC.mehr; m.setAttribute('aria-label', 'Mehr');
      m.onclick = ev => { ev.stopPropagation(); menu(ev, g); };
      z.append(t, n, el('div', 'c-files', g.anzahl + ' Dateien'), el('div', 'c-erst', fmt(g.erstellt)), el('div', 'c-geaend', fmt(g.geaendert)), ic, m);
      z.onclick = () => oeffne(g);
      sec.appendChild(z);
    });
    box.appendChild(sec);
  });
}
function menu(ev, g) {
  schliesseMenu();
  const m = el('div', 'menu'); m.id = 'menu';
  [['Öffnen', () => oeffne(g)],
   ['Teilen & Zugänge', () => { AKTIV = g; teilen(); }],
   ['Umbenennen', () => { ZIEL = g; $('uName').value = g.name; auf('dUmb'); }],
   ['Löschen', () => { ZIEL = g; $('delText').textContent = '„' + g.name + '“ wird mit allen Fotos in den Google-Drive-Papierkorb verschoben und ist dort 30 Tage wiederherstellbar. Alle Links dieser Galerie funktionieren danach nicht mehr.'; auf('dDel'); }, 'rot']
  ].forEach(a => { const b = el('button', a[2] || '', a[0]); b.onclick = () => { schliesseMenu(); a[1](); }; m.appendChild(b); });
  document.body.appendChild(m);
  const r = ev.currentTarget.getBoundingClientRect();
  m.style.top = Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 10) + 'px';
  m.style.left = Math.max(10, r.right - m.offsetWidth) + 'px';
}
function schliesseMenu() { const m = $('menu'); if (m) m.remove(); }
document.addEventListener('click', e => { if (!e.target.closest('.menu') && !e.target.closest('.mehr')) schliesseMenu(); });

/* ---------- Galerie ---------- */
function oeffne(g) {
  if (!LAEUFT) $('upBox').hidden = true;
  AKTIV = g; FILTER = 'alle';
  document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('an', x.dataset.f === 'alle'));
  $('vUebersicht').hidden = true; $('vDetail').hidden = false;
  $('dTitel').textContent = g.name; $('crumb').innerHTML = ''; $('ordner').innerHTML = ''; $('fotos').innerHTML = '';
  $('dStat').textContent = 'Lade …';
  scrollTo(0, 0);
  ladeOrdner(g.folderId);
}
async function ladeOrdner(fid) {
  try { ORD = await api('ordner', { id: AKTIV.id, folderId: fid }); zeigeDetail(); }
  catch (e) { fehler(e); $('dStat').textContent = 'Konnte den Ordner nicht laden.'; }
}
function zeigeDetail() {
  const c = $('crumb'); c.innerHTML = '';
  const h = el('button', null, 'Galerien'); h.onclick = zurUebersicht; c.appendChild(h);
  ORD.pfad.forEach((p, i) => {
    c.appendChild(el('span', null, '›'));
    const b = el('button', null, p.name); b.onclick = () => ladeOrdner(p.id); c.appendChild(b);
  });
  $('dTitel').textContent = ORD.pfad[ORD.pfad.length - 1].name;
  $('privatBox').hidden = !ORD.privat;
  $('dStat').textContent = ORD.fotos.length + ' Fotos' + (ORD.unter.length ? ' · ' + ORD.unter.length + ' Untergalerien' : '');

  const od = $('ordner'); od.innerHTML = '';
  ORD.unter.forEach(u => {
    const b = el('button'); b.innerHTML = IC.ordner;
    const t = el('div', null, u.name); t.appendChild(el('small', null, u.anzahl + ' Dateien')); b.appendChild(t);
    b.onclick = () => ladeOrdner(u.id); od.appendChild(b);
  });
  od.hidden = !ORD.unter.length;
  zeigeFotos();
}
function sichtbar() {
  const b = ORD.bewertungen || {};
  const k = ORD.kommentare || {};
  if (FILTER === 'bewertet') return ORD.fotos.filter(f => b[f.id] || k[f.id]);
  if (FILTER === '5') return ORD.fotos.filter(f => b[f.id] && b[f.id].s === 5);
  return ORD.fotos;
}
function zeigeFotos() {
  const f = $('fotos'); f.innerHTML = '';
  const b = ORD.bewertungen || {};
  const n = ORD.fotos.filter(x => b[x.id]).length;
  $('sortHinweis').textContent = FILTER !== 'alle' ? 'Gefiltert: Verschieben geht nur in „Alle“.'
    : ORD.fotos.length ? 'Ziehen zum Sortieren · Tippen für Optionen' + (n ? ' · ' + n + ' bewertet' : '') : 'Noch keine Fotos in diesem Ordner.';
  sichtbar().forEach(p => {
    const d = el('div', 'foto'); d.dataset.id = p.id;
    const img = el('img'); img.loading = 'lazy'; img.alt = p.name; img.src = p.local || FOTR.bild(p.id, 400); d.appendChild(img);
    if (b[p.id]) {
      d.appendChild(el('span', 'sterne', '★'.repeat(b[p.id].s)));
      if (b[p.id].n > 1) d.appendChild(el('span', 'n', b[p.id].n + '×'));
    }
    const ks = (ORD.kommentare || {})[p.id];
    if (ks && ks.length) { const k = el('span', 'komm'); k.title = ks.map(x => x.von + ': ' + x.text).join('\n'); k.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v11H9l-5 4z"/></svg>'; d.appendChild(k); }
    if (p.lade != null) { const l = el('div', 'lade'), i = el('i'); i.style.width = (p.lade * 100) + '%'; l.appendChild(i); d.appendChild(l); p._bar = i; }
    d.onclick = () => { if (p.lade == null) fotoDialog(p); };
    f.appendChild(d);
  });
  initSort();
}
function initSort() {
  if (SORT) { SORT.destroy(); SORT = null; }
  if (FILTER !== 'alle' || typeof Sortable === 'undefined') return;
  SORT = Sortable.create($('fotos'), {
    animation: 180, forceFallback: true, fallbackClass: 'sortfb', ghostClass: 'geist', chosenClass: 'gewaehlt',
    delay: 200, delayOnTouchOnly: true, touchStartThreshold: 6, filter: '.hochladend',
    onEnd: ev => {
      if (ev.oldIndex === ev.newIndex) return;
      const x = ORD.fotos.splice(ev.oldIndex, 1)[0]; ORD.fotos.splice(ev.newIndex, 0, x);
      speichereReihenfolge();
    }
  });
}
let sortTimer;
function speichereReihenfolge() {
  clearTimeout(sortTimer);
  sortTimer = setTimeout(() => {
    api('reihenfolge', { id: AKTIV.id, folderId: ORD.id, ids: ORD.fotos.map(f => f.id) })
      .then(() => toast('Reihenfolge gespeichert')).catch(fehler);
  }, 600);
}
document.querySelectorAll('.seg button').forEach(b => {
  b.onclick = () => { FILTER = b.dataset.f; document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('an', x === b)); zeigeFotos(); };
});
function zurUebersicht() { AKTIV = null; ORD = null; $('vDetail').hidden = true; $('vUebersicht').hidden = false; ladeListe(); }

/* ---------- Foto-Optionen ---------- */
function fotoDialog(p) {
  FOTO = p;
  $('fBild').src = p.local || FOTR.bild(p.id, 1200); $('fBild').alt = p.name;
  const b = (ORD.bewertungen || {})[p.id];
  $('fInfo').textContent = p.name + (b ? ' · bis zu ' + b.s + ' Sterne von ' + b.n + (b.n > 1 ? ' Personen' : ' Person') : '');
  $('fOrig').href = FOTR.original(p.id);
  const fk = $('fKom'); fk.innerHTML = '';
  ((ORD.kommentare || {})[p.id] || []).forEach(x => { const d = el('div', 'kommentar'); d.appendChild(el('b', null, x.von)); d.appendChild(document.createTextNode(x.text)); fk.appendChild(d); });
  auf('dFoto');
}
$('fCover').onclick = () => api('titelbild', { id: AKTIV.id, fileId: FOTO.id }).then(() => { AKTIV.cover = FOTO.id; $('dFoto').hidden = true; toast('Titelbild gesetzt'); }).catch(fehler);
$('fLoeschen').onclick = () => {
  if ($('fLoeschen').dataset.sicher !== '1') { $('fLoeschen').dataset.sicher = '1'; $('fLoeschen').textContent = 'Wirklich löschen?'; return; }
  api('fotoLoeschen', { id: AKTIV.id, fileId: FOTO.id }).then(() => {
    ORD.fotos = ORD.fotos.filter(f => f !== FOTO); $('dFoto').hidden = true; zeigeFotos(); toast('In den Drive-Papierkorb verschoben');
  }).catch(fehler);
};

/* ---------- Upload ---------- */
async function uploadToken() {
  if (UP.token && Date.now() < UP.bis) return UP.token;
  const r = await api('uploadToken');
  UP = { token: r.token, bis: Date.now() + 45 * 60 * 1000 };
  return UP.token;
}
/* Warteschlange im Browser (IndexedDB): überlebt Neuladen, Absturz und
   das Wegwischen der App. Beim nächsten Öffnen geht der Upload weiter. */
const Q = {
  db: null,
  oeffne() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((ok, nein) => {
      const r = indexedDB.open('fotr-upload', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('auftraege', { keyPath: 'key' });
      r.onsuccess = () => ok(this.db = r.result);
      r.onerror = () => nein(r.error);
    });
  },
  async tx(modus, fn) {
    const db = await this.oeffne();
    return new Promise((ok, nein) => {
      const t = db.transaction('auftraege', modus), st = t.objectStore('auftraege');
      let erg; const r = fn(st); if (r) r.onsuccess = () => { erg = r.result; };
      t.oncomplete = () => ok(erg); t.onerror = () => nein(t.error); t.onabort = () => nein(t.error || new Error('Speicher voll'));
    });
  },
  alle() { return this.tx('readonly', st => st.getAll()).then(a => (a || []).sort((x, y) => x.key - y.key)); },
  rein(a) { return this.tx('readwrite', st => st.put(a)); },
  raus(key) { return this.tx('readwrite', st => st.delete(key)); }
};
let LAEUFT = false, SPEICHER_OK = true;
const LOKAL = []; // Rückfall, falls der Browser keinen Zwischenspeicher erlaubt

async function hochladen(liste) {
  if (!ORD) return;
  const dateien = [].filter.call(liste, f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp|tiff?)$/i.test(f.name));
  if (!dateien.length) return toast('Keine Bilddateien gefunden');
  let n = Date.now();
  const neu = dateien.map(f => ({ key: n++, galerieId: AKTIV.id, galerieName: AKTIV.name, folderId: ORD.id, name: f.name, typ: f.type || 'image/jpeg', groesse: f.size || 1, blob: f }));
  $('upBox').hidden = false; $('upBox').className = 'upload laeuft'; $('upText').textContent = 'Bereite vor …'; $('upMeta').textContent = '';
  for (const a of neu) {
    if (SPEICHER_OK) {
      try { await Q.rein(a); continue; } catch (e) { SPEICHER_OK = false; }
    }
    LOKAL.push(a);
  }
  if (!SPEICHER_OK) toast('Zwischenspeicher voll: Bitte die Seite während dieses Uploads nicht neu laden.');
  verarbeite();
}

async function offeneAuftraege() {
  let a = [];
  try { a = await Q.alle(); } catch (e) { SPEICHER_OK = false; }
  return a.concat(LOKAL.filter(l => !a.some(x => x.key === l.key)));
}
async function erledigt(a) {
  const i = LOKAL.indexOf(a); if (i >= 0) LOKAL.splice(i, 1);
  try { await Q.raus(a.key); } catch (e) {}
}

async function verarbeite() {
  if (LAEUFT) return;
  LAEUFT = true;
  const box = $('upBox'); clearTimeout(box._weg);
  const start = Date.now(), fertigBytes = { v: 0 };
  let ok = 0, fehl = 0, gesamt = 0, laufend = new Map(), gesehen = new Set();
  const mb = b => (b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace('.', ',') + ' MB';
  const balken = async () => {
    const offen = await offeneAuftraege();
    offen.forEach(a => { if (!gesehen.has(a.key)) { gesehen.add(a.key); gesamt += a.groesse; } });
    let geladen = fertigBytes.v; laufend.forEach(v => { geladen += v; });
    const anteil = gesamt ? Math.min(1, geladen / gesamt) : 0;
    box.hidden = false; box.className = 'upload laeuft';
    $('upBar').style.width = (anteil * 100).toFixed(1) + '%';
    $('upProz').textContent = Math.floor(anteil * 100) + '%';
    $('upText').textContent = 'Upload · ' + Math.min(ok + fehl + 1, gesehen.size) + ' von ' + gesehen.size;
    const s = (Date.now() - start) / 1000, rate = geladen / Math.max(s, .5), rest = rate > 0 ? Math.round((gesamt - geladen) / rate) : 0;
    $('upMeta').textContent = mb(geladen) + ' von ' + mb(gesamt) + (s > 3 && rest > 0 ? ' · noch ca. ' + (rest > 90 ? Math.round(rest / 60) + ' Min.' : rest + ' Sek.') : '');
  };
  await balken();
  const tick = setInterval(balken, 300);
  const kacheln = new Map(); // key -> Platzhalter im Raster

  const zeigePlatzhalter = a => {
    if (!ORD || ORD.id !== a.folderId || kacheln.has(a.key)) return;
    const p = { id: 'tmp' + a.key, name: a.name, local: URL.createObjectURL(a.blob), lade: 0 };
    kacheln.set(a.key, p); ORD.fotos.unshift(p); zeigeFotos();
  };

  let token = null;
  const holeToken = async neu => { if (neu) UP.token = null; token = await uploadToken(); return token; };
  try { await holeToken(); } catch (e) { clearInterval(tick); LAEUFT = false; return fehler(e); }

  const inArbeit = new Set();
  async function arbeiter() {
    for (;;) {
      const offen = (await offeneAuftraege()).filter(a => !inArbeit.has(a.key) && !a.fehler);
      const a = offen[0]; if (!a) return;
      inArbeit.add(a.key); laufend.set(a.key, 0); zeigePlatzhalter(a);
      const p = kacheln.get(a.key);
      try {
        for (let versuch = 0; ; versuch++) {
          try {
            if (!a.fileId) {
              const r = await FOTR.hochladen(a.blob, a.folderId, token, x => { laufend.set(a.key, x * a.groesse); if (p) { p.lade = x; if (p._bar) p._bar.style.width = (x * 100) + '%'; } });
              a.fileId = r.id; if (r.local && p) p.local = r.local;
              const i = LOKAL.indexOf(a); if (i < 0) { try { await Q.rein(a); } catch (e) {} }
            }
            await api('uploadFertig', { id: a.galerieId, folderId: a.folderId, fileId: a.fileId, name: a.name });
            break;
          } catch (e) {
            if (e.abgelaufen && versuch === 0) { await holeToken(true); continue; }
            if (versuch < 2 && !/gehört nicht|nicht gefunden/i.test(e.message)) { await new Promise(r => setTimeout(r, 1500 * (versuch + 1))); continue; }
            throw e;
          }
        }
        ok++; fertigBytes.v += a.groesse; laufend.delete(a.key);
        await erledigt(a);
        if (p) { p.id = a.fileId; delete p.lade; if (p._bar) p._bar.parentNode.remove(); }
      } catch (e) {
        fehl++; laufend.delete(a.key); a.fehler = e.message;
        await erledigt(a);
        if (p && ORD) { ORD.fotos = ORD.fotos.filter(x => x !== p); }
        console.error('Upload fehlgeschlagen:', a.name, e);
      }
    }
  }
  await Promise.all([arbeiter(), arbeiter(), arbeiter()]);
  clearInterval(tick); await balken();
  if (ORD) zeigeFotos();
  box.className = 'upload ' + (fehl ? 'fehler' : 'fertig');
  $('upBar').style.width = '100%';
  $('upText').textContent = fehl ? 'Upload beendet' : 'Upload fertig';
  $('upMeta').textContent = ok + ' hochgeladen' + (fehl ? ' · ' + fehl + ' fehlgeschlagen' : '') + ' · ' + mb(gesamt);
  box._weg = setTimeout(() => { box.hidden = true; }, fehl ? 12000 : 4000);
  LAEUFT = false;
  // Falls während des Abschlusses neue Dateien dazukamen
  if ((await offeneAuftraege()).length) verarbeite();
}

/** Nach dem Neuladen: offene Uploads finden, Galerie öffnen und weitermachen. */
async function fortsetzen() {
  let offen = [];
  try { offen = await Q.alle(); } catch (e) { return; }
  if (!offen.length) return;
  const a = offen[0];
  toast(offen.length + (offen.length > 1 ? ' Fotos werden' : ' Foto wird') + ' weiter hochgeladen');
  AKTIV = GALERIEN.find(g => g.id === a.galerieId) || { id: a.galerieId, name: a.galerieName, folderId: a.folderId, flags: {} };
  $('vUebersicht').hidden = true; $('vDetail').hidden = false;
  $('dTitel').textContent = AKTIV.name;
  await ladeOrdner(a.folderId);
  verarbeite();
}
// Wenn die App aus dem Hintergrund zurückkommt (iPhone), hängende Uploads wieder anstoßen
document.addEventListener('visibilitychange', () => { if (!document.hidden && !LAEUFT && TOKEN) offeneAuftraege().then(o => { if (o.length) verarbeite(); }); });
$('datei').onchange = function () { hochladen(this.files); this.value = ''; };
const drop = $('drop');
const hatDateien = ev => ev.dataTransfer && [].indexOf.call(ev.dataTransfer.types || [], 'Files') >= 0;
['dragenter', 'dragover'].forEach(t => document.addEventListener(t, ev => { if (AKTIV && hatDateien(ev)) { ev.preventDefault(); drop.classList.add('aktiv'); } }));
['dragleave', 'drop'].forEach(t => document.addEventListener(t, ev => { if (hatDateien(ev)) ev.preventDefault(); drop.classList.remove('aktiv'); }));
document.addEventListener('drop', ev => { if (AKTIV && hatDateien(ev)) hochladen(ev.dataTransfer.files); });

/* ---------- Dialoge ---------- */
function auf(id) {
  $(id).hidden = false;
  const i = $(id).querySelector('.inp:not([readonly])');
  if (i && matchMedia('(hover:hover)').matches) setTimeout(() => i.focus(), 50);
}
document.querySelectorAll('.dim').forEach(d => d.addEventListener('click', e => {
  if (e.target === d || e.target.hasAttribute('data-zu')) {
    d.hidden = true;
    if (d.id === 'dFoto') { $('fLoeschen').dataset.sicher = ''; $('fLoeschen').textContent = 'Löschen'; }
    if (d.id === 'dTeilen' && !AKTIV) ladeListe();
  }
}));
function neueGalerie() { $('nName').value = ''; auf('dNeu'); }
$('btnNeu').onclick = neueGalerie; $('tabNeu').onclick = neueGalerie;
$('nOk').onclick = async () => {
  const n = $('nName').value.trim(); if (!n) return;
  $('nOk').disabled = true;
  try {
    const r = await api('erstelle', { name: n });
    $('dNeu').hidden = true;
    oeffne({ id: r.id, name: n, folderId: r.folderId, cover: '', anzahl: 0, flags: {} });
    toast('Galerie angelegt');
  } catch (e) { fehler(e); } finally { $('nOk').disabled = false; }
};
$('nName').addEventListener('keydown', e => { if (e.key === 'Enter') $('nOk').click(); });
$('btnOrdner').onclick = () => { $('oName').value = ''; auf('dOrdner'); };
$('oOk').onclick = async () => {
  const n = $('oName').value.trim(); if (!n) return;
  try { await api('unterordner', { id: AKTIV.id, parentId: ORD.id, name: n }); $('dOrdner').hidden = true; ladeOrdner(ORD.id); } catch (e) { fehler(e); }
};
$('oName').addEventListener('keydown', e => { if (e.key === 'Enter') $('oOk').click(); });
$('uOk').onclick = async () => {
  const n = $('uName').value.trim(); if (!n || !ZIEL) return;
  try { await api('umbenennen', { id: ZIEL.id, name: n }); $('dUmb').hidden = true; ladeListe(); } catch (e) { fehler(e); }
};
$('delOk').onclick = async () => {
  try { await api('loeschen', { id: ZIEL.id }); $('dDel').hidden = true; toast('In den Drive-Papierkorb verschoben'); ladeListe(); } catch (e) { fehler(e); }
};

/* ---------- Teilen & Zugänge ---------- */
function seit(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 2) return 'gerade eben';
  if (m < 60) return 'vor ' + m + ' Min.';
  const h = Math.round(m / 60); if (h < 24) return 'vor ' + h + ' Std.';
  const d = Math.round(h / 24); return d === 1 ? 'gestern' : 'vor ' + d + ' Tagen';
}
function tagVor(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }); }
const linkUrl = (l, fid) => FOTR.basis.replace(/\/?$/, '/') + 'g/#' + l.code;
function kopiere(t) {
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Link kopiert'), () => {
    const i = $('eLink'); if (!$('pEdit').hidden) { i.value = t; i.select(); } toast('Bitte Link manuell kopieren');
  });
}
async function teilen() {
  $('pEdit').hidden = true; $('pListe').hidden = false;
  $('tTitel').textContent = '„' + AKTIV.name + '“ teilen';
  $('links').innerHTML = '<p class="laden lbl">Lade Links …</p>';
  auf('dTeilen');
  try { LINKS = await api('links', { id: AKTIV.id }); zeigeLinks(); } catch (e) { fehler(e); }
}
function zeigeLinks() {
  const box = $('links'); box.innerHTML = '';
  if (!LINKS.length) box.appendChild(el('p', 'sub', 'Noch kein Link. Erstelle einen, um die Galerie zu verschicken.'));
  LINKS.forEach(l => {
    const k = el('div', 'lk'), i = el('div', 'info'), nm = el('div', 'nm');
    nm.appendChild(document.createTextNode(l.name || 'Ohne Namen'));
    const st = l.status === 'gesperrt' ? ['Gesperrt', 'aus'] : l.status === 'abgelaufen' ? ['Abgelaufen', 'aus'] : ['Aktiv', ''];
    nm.appendChild(el('span', 'badge ' + st[1], st[0]));
    i.appendChild(nm);
    i.appendChild(el('div', 'meta', (l.ablauf && l.datum ? (l.status === 'abgelaufen' ? 'Abgelaufen am ' : 'Gültig bis ') + fmt(l.datum) : 'Unbegrenzt gültig') + (l.passwort ? ' · mit Passwort' : '')));
    const ic = el('div', 'icons'); ic.innerHTML = icons(l); i.appendChild(ic);
    if (l.abgeschlossen) nm.appendChild(el('span', 'badge fertigb', 'Auswahl da'));
    const stat = l.statistik;
    if (stat) {
      const z = el('div', 'statzeile');
      const teil = (zahl, text) => { const s = el('span'); s.appendChild(el('b', null, String(zahl))); s.appendChild(document.createTextNode(' ' + text)); z.appendChild(s); };
      teil(stat.aufrufe, stat.aufrufe === 1 ? 'Aufruf' : 'Aufrufe');
      teil(stat.downloads, stat.downloads === 1 ? 'Download' : 'Downloads');
      if (l.bewertung) { teil(stat.bewertet, 'bewertet'); teil(stat.kommentare, stat.kommentare === 1 ? 'Kommentar' : 'Kommentare'); }
      z.appendChild(el('span', null, stat.zuletzt ? 'zuletzt aktiv ' + seit(stat.zuletzt) : 'noch nicht geöffnet'));
      i.appendChild(z);
      const max = Math.max(1, ...stat.tage), bk = el('div', 'balken');
      bk.title = 'Aufrufe der letzten 14 Tage';
      stat.tage.forEach((n, j) => { const b = el('i', n ? '' : 'null'); b.style.height = (n ? Math.max(12, n / max * 100) : 6) + '%'; b.title = n + ' am ' + tagVor(13 - j); bk.appendChild(b); });
      i.appendChild(bk);
      const ax = el('div', 'balkenachse'); ax.appendChild(el('span', null, 'vor 14 Tagen')); ax.appendChild(el('span', null, 'heute')); i.appendChild(ax);
    }
    if (l.abgeschlossen) {
      const f = el('div', 'fertig');
      f.appendChild(el('b', null, 'Auswahl abgeschickt am ' + fmt(l.abgeschlossen.zeit)));
      if (l.abgeschlossen.nachricht) f.appendChild(document.createTextNode('„' + l.abgeschlossen.nachricht + '“'));
      const o = el('button', 'btn', 'Wieder zum Bearbeiten öffnen');
      o.onclick = async () => { try { await api('auswahlOeffnen', { id: AKTIV.id, code: l.code }); l.abgeschlossen = null; zeigeLinks(); toast('Auswahl ist wieder offen'); } catch (e) { fehler(e); } };
      f.appendChild(el('br')); f.appendChild(o);
      i.appendChild(f);
    }
    const c = el('button', 'btn', 'Kopieren'); c.onclick = () => kopiere(linkUrl(l));
    const b = el('button', 'btn', 'Bearbeiten'); b.onclick = () => bearbeite(l);
    k.append(i, c, b); box.appendChild(k);
  });
}
function bearbeite(l) {
  LINK = Object.assign({ pw: '' }, l);
  $('pListe').hidden = true; $('pEdit').hidden = false;
  $('eTitel').textContent = l.code ? 'Link für ' + (l.name || 'Kund:in') : 'Neuer Link';
  $('eName').value = LINK.name || '';
  $('eLink').value = l.code ? linkUrl(l) : 'Wird beim Speichern erstellt';
  $('eKopieren').disabled = !l.code;
  $('ePw').value = ''; $('ePw').placeholder = l.passwort ? 'Unverändert lassen oder neues eingeben' : 'Passwort';
  $('eDatum').value = LINK.datum || '';
  document.querySelectorAll('#pEdit .sw').forEach(s => s.classList.toggle('an', !!LINK[s.dataset.k]));
  $('pwFeld').hidden = !LINK.passwort; $('abFeld').hidden = !LINK.ablauf;
  $('eLoeschen').hidden = !l.code;
}
$('lNeu').onclick = () => bearbeite({ name: '', passwort: false, download: true, bewertung: true, ablauf: true, datum: heute(30), aktiv: true });
document.querySelectorAll('#pEdit .sw').forEach(s => {
  s.onclick = () => {
    const k = s.dataset.k; LINK[k] = !LINK[k]; s.classList.toggle('an');
    if (k === 'ablauf' && LINK.ablauf && !LINK.datum) { LINK.datum = heute(30); $('eDatum').value = LINK.datum; }
    $('pwFeld').hidden = !LINK.passwort; $('abFeld').hidden = !LINK.ablauf;
  };
});
document.querySelectorAll('.chips button').forEach(b => { b.onclick = () => { LINK.datum = heute(+b.dataset.t); $('eDatum').value = LINK.datum; }; });
$('eName').oninput = function () { LINK.name = this.value; };
$('ePw').oninput = function () { LINK.pw = this.value; };
$('eDatum').oninput = function () { LINK.datum = this.value; };
$('eKopieren').onclick = () => kopiere($('eLink').value);
$('eZurueck').onclick = async () => {
  if (LINK.passwort && !LINK.pw && !LINKS.some(l => l.code === LINK.code && l.passwort)) return toast('Bitte ein Passwort eingeben');
  if (LINK.ablauf && !LINK.datum) return toast('Bitte ein Ablaufdatum wählen');
  $('eZurueck').disabled = true;
  try {
    const neu = !LINK.code;
    const l = await api('linkSpeichern', { id: AKTIV.id, link: Object.assign({}, LINK, { name: LINK.name || 'Kund:in' }) });
    LINKS = LINKS.filter(x => x.code !== l.code).concat([l]);
    if (neu) { bearbeite(l); kopiere(linkUrl(l)); toast('Link erstellt und kopiert'); }
    else { $('pEdit').hidden = true; $('pListe').hidden = false; zeigeLinks(); toast('Gespeichert'); }
  } catch (e) { fehler(e); } finally { $('eZurueck').disabled = false; }
};
$('eLoeschen').onclick = async () => {
  if ($('eLoeschen').dataset.sicher !== '1') { $('eLoeschen').dataset.sicher = '1'; $('eLoeschen').textContent = 'Wirklich löschen?'; return; }
  $('eLoeschen').dataset.sicher = ''; $('eLoeschen').textContent = 'Link löschen';
  try {
    await api('linkLoeschen', { id: AKTIV.id, code: LINK.code });
    LINKS = LINKS.filter(x => x.code !== LINK.code);
    $('pEdit').hidden = true; $('pListe').hidden = false; zeigeLinks(); toast('Link gelöscht, Zugang gesperrt');
  } catch (e) { fehler(e); }
};
$('tVorschau').onclick = () => {
  const l = LINKS.find(x => x.status === 'ok');
  if (!l) return toast('Kein aktiver Link vorhanden');
  window.open(linkUrl(l), '_blank');
};
$('btnTeilen').onclick = teilen;

/* ---------- Privat / Freigabe ---------- */
$('btnFrei').onclick = async () => {
  $('btnFrei').disabled = true;
  try { await api('freigabe', { id: AKTIV.id, an: true }); toast('Fotos sind wieder freigegeben'); ladeOrdner(ORD.id); }
  catch (e) { fehler(e); } finally { $('btnFrei').disabled = false; }
};

/* ---------- Export ---------- */
let EXP = null;
$('btnExport').onclick = async () => {
  $('xText').value = 'Lade …'; $('xInfo').textContent = ''; auf('dExport');
  try {
    EXP = await api('export', { id: AKTIV.id });
    const v = $('xVon'); v.innerHTML = '';
    v.appendChild(Object.assign(el('option', null, 'Allen Links'), { value: '' }));
    EXP.links.forEach(l => v.appendChild(Object.assign(el('option', null, l.name), { value: l.code })));
    const mit = EXP.links.find(l => EXP.fotos.some(f => f.bewertungen.some(b => b.code === l.code)));
    if (mit && EXP.links.length > 1) v.value = mit.code;
    if (!EXP.fotos.some(f => f.bewertungen.some(b => b.sterne === 5))) $('xMin').value = '0';
    exportieren();
  } catch (e) { fehler(e); }
};
function exportieren() {
  if (!EXP) return;
  const von = $('xVon').value, min = $('xMin').value, fmtx = $('xFormat').value;
  const liste = EXP.fotos.map(f => {
    const b = f.bewertungen.filter(x => !von || x.code === von), k = f.kommentare.filter(x => !von || x.code === von);
    return { f, b, k, s: b.reduce((m, x) => Math.max(m, x.sterne), 0) };
  }).filter(x => min === 'k' ? x.k.length : min === '0' ? (x.s || x.k.length) : x.s >= +min)
    .sort((a, b) => b.s - a.s || a.f.name.localeCompare(b.f.name, 'de', { numeric: true }));
  const ohne = n => n.replace(/\.[^.]+$/, '');
  const csv = v => '"' + String(v).replace(/"/g, '""') + '"';
  let text = '';
  if (fmtx === 'lr') text = liste.map(x => ohne(x.f.name)).join(', ');
  else if (fmtx === 'zeilen') text = liste.map(x => x.f.name).join('\n');
  else text = ['Datei;Untergalerie;Sterne;Von;Kommentar'].concat(liste.map(x =>
    [x.f.name, x.f.ordner || '', x.s || '', [...new Set(x.b.map(y => y.von).concat(x.k.map(y => y.von)))].join(', '), x.k.map(y => (von ? '' : y.von + ': ') + y.text).join(' | ')].map(csv).join(';'))).join('\n');
  $('xText').value = text;
  $('xInfo').textContent = liste.length + (liste.length === 1 ? ' Foto' : ' Fotos');
  $('xHilfe').hidden = fmtx !== 'lr';
}
['xVon', 'xMin', 'xFormat'].forEach(id => $(id).addEventListener('change', exportieren));
$('xKopieren').onclick = () => {
  (navigator.clipboard ? navigator.clipboard.writeText($('xText').value) : Promise.reject()).then(() => toast('Kopiert'), () => { $('xText').select(); toast('Bitte manuell kopieren'); });
};
$('xLaden').onclick = () => {
  const csv = $('xFormat').value === 'csv';
  const blob = new Blob([(csv ? '\ufeff' : '') + $('xText').value], { type: csv ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = AKTIV.name.replace(/[\\/:*?"<>|]+/g, '-') + ' – Auswahl.' + (csv ? 'csv' : 'txt');
  document.body.appendChild(a); a.click(); a.remove();
};

/* ---------- Einstellungen ---------- */
let EIN = null;
async function einstellungenOeffnen() {
  auf('dEinst');
  try {
    EIN = await api('einstellungenLesen');
    $('sMail').value = EIN.mailAn || '';
    $('sSofort').classList.toggle('an', !!EIN.sofort);
    $('sPrivat').classList.toggle('an', !!EIN.privatNachAblauf);
    $('sDigest').value = EIN.digest || 'tag';
    $('sHinweis').hidden = !!EIN.eingerichtet;
  } catch (e) { fehler(e); }
}
$('navEinst').onclick = einstellungenOeffnen; $('tabEinst').onclick = einstellungenOeffnen;
$('sSofort').onclick = function () { this.classList.toggle('an'); };
$('sPrivat').onclick = function () { this.classList.toggle('an'); };
$('sOk').onclick = async () => {
  $('sOk').disabled = true;
  try {
    EIN = await api('einstellungenSpeichern', { daten: { mailAn: $('sMail').value, sofort: $('sSofort').classList.contains('an'), digest: $('sDigest').value, privatNachAblauf: $('sPrivat').classList.contains('an') } });
    $('dEinst').hidden = true; toast('Einstellungen gespeichert');
  } catch (e) { fehler(e); } finally { $('sOk').disabled = false; }
};

/* ---------- Navigation ---------- */
$('filter').oninput = zeigeListe;
$('tListe').onclick = function () { ANSICHT = 'liste'; this.classList.add('an'); $('tKacheln').classList.remove('an'); zeigeListe(); };
$('tKacheln').onclick = function () { ANSICHT = 'kacheln'; this.classList.add('an'); $('tListe').classList.remove('an'); zeigeListe(); };
$('topSuche').onclick = () => { if (AKTIV) zurUebersicht(); setTimeout(() => $('filter').focus(), 50); };
document.querySelectorAll('[data-nav]').forEach(b => { b.onclick = () => { if (AKTIV) zurUebersicht(); }; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.dim').forEach(d => d.hidden = true); });

if (FOTR.demo) { const s = document.querySelector('.lead'); if (s) s.textContent = 'Demo-Modus mit Beispieldaten. Sobald das Apps Script verbunden ist, siehst du hier deine Galerien aus Google Drive.'; }
if (TOKEN || FOTR.demo) { if (FOTR.demo) TOKEN = TOKEN || 'demo-admin'; ladeListe(); } else zeigeLogin();
}
