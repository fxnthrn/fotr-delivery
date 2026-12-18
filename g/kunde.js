/* Fox on the Run – Delivery · Kundenansicht */
{
const $ = s => document.querySelector(s);
const STAR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>';
const fmt = s => new Date(s + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const toast = t => { const x = document.createElement('div'); x.className = 'toast'; x.textContent = t; document.body.append(x); setTimeout(() => x.remove(), 2200); };

const CODE = decodeURIComponent(location.hash.slice(1) || (FOTR.demo ? 'demo' : ''));
let TOKEN = null; try { TOKEN = sessionStorage.getItem('fotr-k:' + CODE); } catch (e) {}
let G = null, TABS = [], TAB = 0, FILTER = 'alle', LISTE = [], POS = 0, BEW = {};

/* ---------- Zugang ---------- */
function tor(text) {
  $('#vTor').hidden = false; $('#torLaden').hidden = true;
  if (text != null) { $('#torPw').hidden = true; $('#torGesperrt').hidden = false; $('#torGesperrt').textContent = text; }
}
async function start() {
  if (!CODE) { $('#torTitel').textContent = 'Galerie'; return tor('Dieser Link ist unvollständig. Bitte kopiere ihn noch einmal komplett aus der Nachricht.'); }
  $('#vTor').hidden = false;
  if (TOKEN) { try { return await lade(); } catch (e) { TOKEN = null; } }
  try {
    const i = await FOTR.api('linkInfo', { code: CODE });
    $('#torTitel').textContent = i.galerie;
    document.title = i.galerie + ' · Fox on the Run';
    if (i.cover) $('#torBg').style.backgroundImage = 'url("' + FOTR.bild(i.cover, 1600) + '")';
    if (i.status === 'abgelaufen') return tor('Dieser Link ist am ' + fmt(i.gueltigBis) + ' abgelaufen. Schreib mir gern, wenn du die Bilder noch brauchst: moin@foxontherun.photography');
    if (i.status !== 'ok') return tor('Dieser Link ist nicht mehr aktiv. Bei Fragen: moin@foxontherun.photography');
    if (i.token) { TOKEN = i.token; merke(); return lade(); }
    $('#torLaden').hidden = true; $('#torPw').hidden = false; $('#demoHint').hidden = !FOTR.demo;
    if (matchMedia('(hover:hover)').matches) $('#pw').focus();
  } catch (e) { $('#torTitel').textContent = 'Galerie'; tor(e.message); }
}
function merke() { try { sessionStorage.setItem('fotr-k:' + CODE, TOKEN); } catch (e) {} }
$('#pwForm').addEventListener('submit', async e => {
  e.preventDefault(); $('#pwFehler').textContent = '';
  const b = e.target.querySelector('button'); b.disabled = true;
  try { const r = await FOTR.api('linkLogin', { code: CODE, pw: $('#pw').value }); TOKEN = r.token; merke(); await lade(); }
  catch (err) { $('#pwFehler').textContent = err.message; $('#pw').select(); }
  finally { b.disabled = false; }
});

/* ---------- Galerie ---------- */
async function lade() {
  G = await FOTR.api('galerie', { token: TOKEN });
  BEW = G.bewertungen || {};
  // Alle Ordner mit Fotos als Reiter, Unterordner mit Pfad
  TABS = [];
  (function lauf(o, pfad) {
    if (o.fotos.length) TABS.push({ id: o.id, name: pfad.length ? pfad.join(' › ') : (o.unter.length ? 'Übersicht' : o.name), fotos: o.fotos });
    o.unter.forEach(u => lauf(u, pfad.concat(u.name)));
  })(G.ordner, []);
  $('#vTor').hidden = true; $('#vGal').hidden = false;
  document.title = G.name + ' · Fox on the Run';
  zeigeGalerie();
}
function zeigeGalerie() {
  const l = G.link, gesamt = TABS.reduce((s, t) => s + t.fotos.length, 0);
  $('#galTitel').textContent = G.name;
  const cover = G.cover || (TABS[0] && TABS[0].fotos[0] && TABS[0].fotos[0].id);
  if (cover) $('#heroBild').style.backgroundImage = 'url("' + FOTR.bild(cover, 2000) + '")';
  $('#galMeta').innerHTML = '';
  [G.datum, gesamt + ' Fotos', l.gueltigBis ? 'Verfügbar bis ' + fmt(l.gueltigBis) : ''].filter(Boolean)
    .forEach(t => { const s = document.createElement('span'); s.textContent = t; $('#galMeta').append(s); });
  $('#gueltig').textContent = l.gueltigBis ? 'Link gültig bis ' + fmt(l.gueltigBis) : '';
  $('#dlAll').hidden = !l.download;
  $('#seg').hidden = !l.bewertung;
  $('#info').textContent = (l.bewertung ? 'Vergib Sterne für deine Lieblingsbilder. Ich sehe deine Auswahl direkt. ' : '') + (l.download ? 'Über den Pfeil lädst du Bilder in voller Auflösung herunter.' : '');
  const t = $('#tabs'); t.innerHTML = '';
  t.parentElement.parentElement.hidden = false;
  TABS.forEach((x, i) => {
    const b = document.createElement('button'); b.setAttribute('role', 'tab'); b.textContent = x.name;
    const sm = document.createElement('small'); sm.textContent = x.fotos.length; b.append(sm);
    b.onclick = () => { TAB = i; zeichne(); b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); };
    t.append(b);
  });
  if (TABS.length < 2) t.style.visibility = 'hidden';
  zeichne();
}
function zeichne() {
  [...$('#tabs').children].forEach((b, i) => { b.classList.toggle('an', i === TAB); b.setAttribute('aria-selected', i === TAB); });
  [...$('#seg').children].forEach(b => b.classList.toggle('an', b.dataset.f === FILTER));
  const r = $('#raster'); r.innerHTML = '';
  if (!TABS.length) { const p = document.createElement('p'); p.className = 'leer'; p.textContent = 'Hier sind noch keine Fotos. Schau bald wieder vorbei.'; r.append(p); return; }
  const alle = TABS[TAB].fotos;
  LISTE = FILTER === 'bewertet' ? alle.filter(f => BEW[f.id]) : alle;
  if (!LISTE.length) { const p = document.createElement('p'); p.className = 'leer'; p.textContent = 'Hier hast du noch nichts bewertet.'; r.append(p); return; }
  LISTE.forEach((f, i) => {
    const k = document.createElement('div'); k.className = 'kachel';
    k.style.backgroundImage = 'url("' + FOTR.bild(f.id, 700) + '")';
    k.setAttribute('role', 'button'); k.tabIndex = 0; k.setAttribute('aria-label', 'Foto ' + (alle.indexOf(f) + 1) + ' öffnen');
    const nr = document.createElement('span'); nr.className = 'nr lbl'; nr.textContent = String(alle.indexOf(f) + 1).padStart(3, '0'); k.append(nr);
    if (G.link.bewertung) {
      const st = document.createElement('div'); st.className = 'st' + (BEW[f.id] ? ' hat' : '');
      for (let n = 1; n <= 5; n++) {
        const b = document.createElement('button'); b.innerHTML = STAR; b.setAttribute('aria-label', n + ' Sterne');
        b.classList.toggle('an', n <= (BEW[f.id] || 0));
        b.onclick = e => { e.stopPropagation(); bewerte(f, n); };
        st.append(b);
      }
      k.append(st);
      if (BEW[f.id]) { const bd = document.createElement('span'); bd.className = 'badge'; bd.textContent = '★'.repeat(BEW[f.id]); k.append(bd); }
    }
    k.onclick = () => oeffne(i);
    k.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffne(i); } };
    r.append(k);
  });
}
function bewerte(f, n) {
  const vorher = BEW[f.id] || 0, neu = vorher === n ? 0 : n;
  if (neu) BEW[f.id] = neu; else delete BEW[f.id];
  if ($('#lb').hidden) zeichne();
  sterneLb();
  FOTR.api('bewerten', { token: TOKEN, fileId: f.id, sterne: neu }).catch(e => {
    if (vorher) BEW[f.id] = vorher; else delete BEW[f.id];
    if ($('#lb').hidden) zeichne(); sterneLb();
    toast('Bewertung nicht gespeichert: ' + e.message);
  });
}
$('#seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; FILTER = b.dataset.f; zeichne(); });
$('#runter').onclick = () => $('#leiste').scrollIntoView({ behavior: 'smooth' });
$('#dlAll').onclick = () => {
  if (!TABS.length) return;
  // Drive bietet für freigegebene Ordner „Alle herunterladen“ als ZIP an
  window.open(FOTR.ordnerLink(TABS[TAB].id), '_blank');
};
$('#dlAll').title = 'Ordner in Google Drive öffnen und dort alle als ZIP herunterladen';

/* ---------- Vollbild ---------- */
const spur = $('#spur');
function oeffne(i) {
  spur.innerHTML = '';
  LISTE.forEach((f, j) => {
    const s = document.createElement('div'); s.className = 'slide';
    const im = document.createElement('img'); im.alt = 'Foto ' + (j + 1); im.loading = 'lazy'; im.decoding = 'async';
    im.dataset.src = FOTR.bild(f.id, Math.min(2400, Math.round(innerWidth * (devicePixelRatio || 1))));
    s.append(im); spur.append(s);
  });
  $('#lb').hidden = false; document.body.style.overflow = 'hidden';
  $('#lbDl').hidden = !G.link.download; $('#lbSterne').hidden = !G.link.bewertung;
  requestAnimationFrame(() => { spur.scrollLeft = i * spur.clientWidth; POS = i; aktual(); });
}
function vorladen() {
  for (let j = POS - 1; j <= POS + 2; j++) {
    const im = spur.children[j] && spur.children[j].firstChild;
    if (im && !im.src) im.src = im.dataset.src;
  }
}
function aktual() {
  const f = LISTE[POS]; if (!f) return;
  vorladen();
  $('#lbZahl').textContent = (POS + 1) + ' / ' + LISTE.length;
  $('#lbDl').href = FOTR.original(f.id);
  $('#lbDl').setAttribute('download', f.name || 'foto.jpg');
  sterneLb();
}
function sterneLb() {
  const f = LISTE[POS], box = $('#lbSterne'); if (!f || $('#lb').hidden) return; box.innerHTML = '';
  for (let n = 1; n <= 5; n++) {
    const b = document.createElement('button'); b.innerHTML = STAR.replace('width="20" height="20"', 'width="26" height="26"');
    b.setAttribute('aria-label', n + ' Sterne'); b.classList.toggle('an', n <= (BEW[f.id] || 0)); b.onclick = () => bewerte(f, n);
    box.append(b);
  }
}
let tmr; spur.addEventListener('scroll', () => { clearTimeout(tmr); tmr = setTimeout(() => { const p = Math.round(spur.scrollLeft / spur.clientWidth); if (p !== POS) { POS = p; aktual(); } }, 60); }, { passive: true });
const geh = d => { const p = Math.max(0, Math.min(LISTE.length - 1, POS + d)); spur.scrollTo({ left: p * spur.clientWidth, behavior: 'smooth' }); };
$('#lbL').onclick = () => geh(-1); $('#lbR').onclick = () => geh(1);
function zu() { $('#lb').hidden = true; document.body.style.overflow = ''; zeichne(); }
$('#lbZu').onclick = zu;
document.addEventListener('keydown', e => {
  if ($('#lb').hidden) return;
  if (e.key === 'Escape') zu(); if (e.key === 'ArrowRight') geh(1); if (e.key === 'ArrowLeft') geh(-1);
  if (/^[1-5]$/.test(e.key) && G.link.bewertung) bewerte(LISTE[POS], +e.key);
});
addEventListener('resize', () => { if (!$('#lb').hidden) spur.scrollLeft = POS * spur.clientWidth; });
addEventListener('hashchange', () => location.reload());

start();
}
