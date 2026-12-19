/* Fox on the Run – Delivery · Kundenansicht (Deutsch / Englisch) */
{
const $ = s => document.querySelector(s);
const STAR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>';
const DL_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>';
const HAKEN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5 9-10"/></svg>';
const KOM_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v11H9l-5 4z"/></svg>';
const MAIL = 'moin@foxontherun.photography';

/* ---------- Sprache ---------- */
const TEXTE = {
  de: {
    passwortText: 'Diese Galerie ist geschützt. Gib das Passwort ein, das du von mir bekommen hast.',
    passwort: 'Passwort', oeffnen: 'Galerie öffnen', lade: 'Lade Galerie …', galerie: 'Galerie',
    unvollstaendig: 'Dieser Link ist unvollständig. Bitte kopiere ihn noch einmal komplett aus der Nachricht.',
    abgelaufen: d => 'Dieser Link ist am ' + d + ' abgelaufen. Schreib mir gern, wenn du die Bilder noch brauchst: ' + MAIL,
    gesperrt: 'Dieser Link ist nicht mehr aktiv. Bei Fragen: ' + MAIL,
    fotos: n => n + (n === 1 ? ' Foto' : ' Fotos'), verfuegbar: d => 'Verfügbar bis ' + d, gueltig: d => 'Link gültig bis ' + d,
    uebersicht: 'Übersicht', alle: 'Alle', bewertet: 'Bewertet', auswaehlen: 'Auswählen', fertig: 'Fertig', alleLaden: 'Alle laden',
    keine: 'Keine', herunterladen: 'Herunterladen', schliessen: 'Schließen',
    infoBew: 'Vergib Sterne für deine Lieblingsbilder und schreib mir zu einzelnen Bildern einen Kommentar. Ich sehe deine Auswahl direkt. ',
    infoDl: 'Der Pfeil auf jedem Bild lädt es in voller Auflösung herunter. Mit „Auswählen“ lädst du mehrere auf einmal.',
    leer: 'Hier sind noch keine Fotos. Schau bald wieder vorbei.', nichtsBewertet: 'Hier hast du noch nichts bewertet.',
    fotoOeffnen: n => 'Foto ' + n + ' öffnen', fotoLaden: n => 'Foto ' + n + ' herunterladen', sterne: n => n + (n === 1 ? ' Stern' : ' Sterne'),
    nichtGespeichert: m => 'Nicht gespeichert: ' + m, dlFehler: m => 'Download fehlgeschlagen: ' + m,
    ausgewaehlt: n => n === 1 ? 'Foto ausgewählt' : 'Fotos ausgewählt', ladeVon: (a, b) => 'Lade ' + a + ' von ' + b + ' …', packe: 'Packe ZIP …',
    zipBereit: n => n + ' Fotos als ZIP bereit', zipTeil: (a, b) => a + ' Fotos gepackt, ' + b + ' fehlgeschlagen', keineDatei: 'Keine Datei geladen',
    bereit: 'Fertig geladen', inFotos: 'In Fotos sichern', sichern: 'Sichern oder teilen', alsDatei: 'Als Datei laden',
    kommentar: 'Kommentar', komPlatz: 'Was möchtest du mir zu diesem Bild sagen? Zum Beispiel „bitte etwas heller“ oder „für die Karte“.',
    speichern: 'Speichern', abbrechen: 'Abbrechen', loeschen: 'Löschen', komGespeichert: 'Kommentar gespeichert', komGeloescht: 'Kommentar gelöscht',
    abschicken: 'Auswahl abschicken', abschickenTitel: 'Auswahl abschicken',
    abschickenText: 'Danach kannst du nichts mehr ändern. Ich bekomme eine Nachricht mit deiner Auswahl.',
    nachrichtPlatz: 'Möchtest du mir noch etwas dazu schreiben? (optional)',
    zusammen: (b, k) => b + (b === 1 ? ' Foto bewertet' : ' Fotos bewertet') + (k ? ' · ' + k + (k === 1 ? ' Kommentar' : ' Kommentare') : ''),
    nochNichts: 'Du hast noch kein Foto bewertet. Möchtest du trotzdem abschicken?',
    abgeschickt: 'Auswahl abgeschickt', abgeschicktAm: d => 'Danke! Du hast deine Auswahl am ' + d + ' abgeschickt. Wenn du noch etwas ändern möchtest, schreib mir: ' + MAIL,
    danke: 'Danke, deine Auswahl ist bei mir angekommen!', diashow: 'Diashow', datenschutz: 'Datenschutz', andereSprache: 'English',
  },
  en: {
    passwortText: 'This gallery is protected. Please enter the password I sent you.',
    passwort: 'Password', oeffnen: 'Open gallery', lade: 'Loading gallery …', galerie: 'Gallery',
    unvollstaendig: 'This link is incomplete. Please copy the full link from the message again.',
    abgelaufen: d => 'This link expired on ' + d + '. Feel free to get in touch if you still need the photos: ' + MAIL,
    gesperrt: 'This link is no longer active. Questions? ' + MAIL,
    fotos: n => n + (n === 1 ? ' photo' : ' photos'), verfuegbar: d => 'Available until ' + d, gueltig: d => 'Link valid until ' + d,
    uebersicht: 'Overview', alle: 'All', bewertet: 'Rated', auswaehlen: 'Select', fertig: 'Done', alleLaden: 'Download all',
    keine: 'None', herunterladen: 'Download', schliessen: 'Close',
    infoBew: 'Give stars to your favourites and leave a comment on individual photos. I see your selection right away. ',
    infoDl: 'The arrow on each photo downloads it in full resolution. Use “Select” to download several at once.',
    leer: 'No photos here yet. Check back soon.', nichtsBewertet: 'You haven’t rated anything here yet.',
    fotoOeffnen: n => 'Open photo ' + n, fotoLaden: n => 'Download photo ' + n, sterne: n => n + (n === 1 ? ' star' : ' stars'),
    nichtGespeichert: m => 'Not saved: ' + m, dlFehler: m => 'Download failed: ' + m,
    ausgewaehlt: n => n === 1 ? 'photo selected' : 'photos selected', ladeVon: (a, b) => 'Loading ' + a + ' of ' + b + ' …', packe: 'Packing ZIP …',
    zipBereit: n => n + ' photos ready as ZIP', zipTeil: (a, b) => a + ' photos packed, ' + b + ' failed', keineDatei: 'No file loaded',
    bereit: 'Ready', inFotos: 'Save to Photos', sichern: 'Save or share', alsDatei: 'Save as file',
    kommentar: 'Comment', komPlatz: 'Anything you’d like to tell me about this photo? E.g. “a bit brighter please” or “for the card”.',
    speichern: 'Save', abbrechen: 'Cancel', loeschen: 'Delete', komGespeichert: 'Comment saved', komGeloescht: 'Comment deleted',
    abschicken: 'Send selection', abschickenTitel: 'Send selection',
    abschickenText: 'You can’t make changes afterwards. I’ll get a message with your selection.',
    nachrichtPlatz: 'Anything else you’d like to tell me? (optional)',
    zusammen: (b, k) => b + (b === 1 ? ' photo rated' : ' photos rated') + (k ? ' · ' + k + (k === 1 ? ' comment' : ' comments') : ''),
    nochNichts: 'You haven’t rated any photos yet. Send anyway?',
    abgeschickt: 'Selection sent', abgeschicktAm: d => 'Thank you! You sent your selection on ' + d + '. If you’d like to change anything, write to me: ' + MAIL,
    danke: 'Thank you, I’ve received your selection!', diashow: 'Slideshow', datenschutz: 'Privacy', andereSprache: 'Deutsch',
  }
};
// Fehlermeldungen vom Server übersetzen
const FEHLER_EN = {
  'Das Passwort stimmt nicht.': 'The password is not correct.',
  'Zu viele Versuche. Bitte in 15 Minuten erneut probieren.': 'Too many attempts. Please try again in 15 minutes.',
  'Diesen Link gibt es nicht.': 'This link does not exist.',
  'Dieser Link ist nicht mehr gültig.': 'This link is no longer valid.',
  'Deine Auswahl ist schon abgeschickt.': 'Your selection has already been sent.',
  'Bitte neu anmelden.': 'Please sign in again.',
};
let SPRACHE = 'de';
try { SPRACHE = localStorage.getItem('fotr-sprache') || ''; } catch (e) {}
if (!SPRACHE) SPRACHE = /^de\b/i.test(navigator.language || 'de') ? 'de' : 'en';
const T = k => TEXTE[SPRACHE][k];
const fehlerText = e => (SPRACHE === 'en' && FEHLER_EN[e.message]) || e.message;
const fmt = s => new Date(s + 'T12:00:00').toLocaleDateString(SPRACHE === 'de' ? 'de-DE' : 'en-GB', { day: '2-digit', month: SPRACHE === 'de' ? '2-digit' : 'short', year: 'numeric' });
const toast = t => { const x = document.createElement('div'); x.className = 'toast'; x.textContent = t; document.body.append(x); setTimeout(() => x.remove(), 2400); };

function texteSetzen() {
  document.documentElement.lang = SPRACHE;
  const set = (sel, k, attr) => { const e = $(sel); if (!e) return; if (attr) e.setAttribute(attr, T(k)); else e.textContent = T(k); };
  set('#torPw p', 'passwortText'); set('#pw', 'passwort', 'placeholder'); set('#pw', 'passwort', 'aria-label');
  set('.go', 'oeffnen'); set('#torLaden', 'lade');
  set('#seg [data-f=alle]', 'alle'); set('#seg [data-f=bewertet]', 'bewertet');
  set('#btnWahl span', WAHL ? 'fertig' : 'auswaehlen'); set('#dlAll span', 'alleLaden'); set('#btnFertig span', 'abschicken');
  set('#wbAlle', 'alle'); set('#wbKeine', 'keine'); set('#wbDl span', 'herunterladen');
  set('#shTitel', 'bereit'); set('#shDatei', 'alsDatei'); set('#shZu', 'schliessen');
  set('#lbKom', 'kommentar', 'aria-label'); set('#lbPlay', 'diashow', 'aria-label'); set('#lbDl', 'herunterladen', 'aria-label'); set('#lbZu', 'schliessen', 'aria-label');
  set('#komText', 'komPlatz', 'placeholder'); set('#komSpeichern', 'speichern'); set('#komAbbrechen', 'abbrechen'); set('#komLoeschen', 'loeschen');
  set('#fTitel', 'abschickenTitel'); set('#fText', 'abschickenText'); set('#fNachricht', 'nachrichtPlatz', 'placeholder'); set('#fOk', 'abschicken'); set('#fZu', 'abbrechen');
  set('#lnkDs', 'datenschutz'); set('#sprache', 'andereSprache');
  $('#lnkDs').href = 'datenschutz.html' + (SPRACHE === 'en' ? '#en' : '');
}
$('#sprache').onclick = () => {
  SPRACHE = SPRACHE === 'de' ? 'en' : 'de';
  try { localStorage.setItem('fotr-sprache', SPRACHE); } catch (e) {}
  texteSetzen(); if (G) zeigeGalerie();
};

/* ---------- Zustand ---------- */
const CODE = decodeURIComponent(location.hash.slice(1) || (FOTR.demo ? 'demo' : ''));
let TOKEN = null; try { TOKEN = sessionStorage.getItem('fotr-k:' + CODE); } catch (e) {}
let G = null, TABS = [], TAB = 0, FILTER = 'alle', LISTE = [], POS = 0, BEW = {}, KOM = {}, WAHL = false, FERTIG = null;
const AUSWAHL = new Set();
const darf = () => G && G.link.bewertung && !FERTIG;

/* Bildgröße passend zu Kachel und Bildschirm, in Stufen (gut für den Zwischenspeicher) */
function groesse(px) {
  const w = px * Math.min(devicePixelRatio || 1, 2.5);
  return [400, 600, 800, 1200, 1600, 2000, 2400].find(s => s >= w) || 2400;
}

/* ---------- Zugang ---------- */
function tor(text) {
  $('#vTor').hidden = false; $('#torLaden').hidden = true;
  if (text != null) { $('#torPw').hidden = true; $('#torGesperrt').hidden = false; $('#torGesperrt').textContent = text; }
}
async function start() {
  texteSetzen();
  if (!CODE) { $('#torTitel').textContent = T('galerie'); return tor(T('unvollstaendig')); }
  // Sofort aus dem Zwischenspeicher zeigen, im Hintergrund aktualisieren
  if (TOKEN) {
    let alt = null; try { alt = JSON.parse(sessionStorage.getItem('fotr-g:' + CODE) || 'null'); } catch (e) {}
    if (alt) { uebernehme(alt); zeigeGalerie(); lade(true).catch(() => {}); return; }
    $('#vTor').hidden = false;
    try { return await lade(); } catch (e) { TOKEN = null; }
  }
  $('#vTor').hidden = false;
  try {
    const i = await FOTR.api('linkInfo', { code: CODE });
    $('#torTitel').textContent = i.galerie;
    document.title = i.galerie + ' · Fox on the Run';
    if (i.cover) $('#torBg').style.backgroundImage = 'url("' + FOTR.bild(i.cover, groesse(innerWidth)) + '")';
    if (i.status === 'abgelaufen') return tor(T('abgelaufen')(fmt(i.gueltigBis)));
    if (i.status !== 'ok') return tor(T('gesperrt'));
    if (i.token) { TOKEN = i.token; merke(); return lade(); }
    $('#torLaden').hidden = true; $('#torPw').hidden = false; $('#demoHint').hidden = !FOTR.demo;
    if (matchMedia('(hover:hover)').matches) $('#pw').focus();
  } catch (e) { $('#torTitel').textContent = T('galerie'); tor(fehlerText(e)); }
}
function merke() { try { sessionStorage.setItem('fotr-k:' + CODE, TOKEN); } catch (e) {} }
$('#pwForm').addEventListener('submit', async e => {
  e.preventDefault(); $('#pwFehler').textContent = '';
  const b = e.target.querySelector('button'); b.disabled = true;
  try { const r = await FOTR.api('linkLogin', { code: CODE, pw: $('#pw').value }); TOKEN = r.token; merke(); await lade(); }
  catch (err) { $('#pwFehler').textContent = fehlerText(err); $('#pw').select(); }
  finally { b.disabled = false; }
});

/* ---------- Galerie ---------- */
function uebernehme(d) {
  G = d; BEW = d.bewertungen || {}; KOM = d.kommentare || {}; FERTIG = d.abgeschlossen || null;
  TABS = [];
  (function lauf(o, pfad) {
    if (o.fotos.length) TABS.push({ id: o.id, name: pfad.length ? pfad.join(' › ') : null, fotos: o.fotos, hatUnter: !!o.unter.length, eigen: o.name });
    o.unter.forEach(u => lauf(u, pfad.concat(u.name)));
  })(G.ordner, []);
  if (TAB >= TABS.length) TAB = 0;
  $('#vTor').hidden = true; $('#vGal').hidden = false;
  document.title = G.name + ' · Fox on the Run';
}
async function lade(still) {
  const d = await FOTR.api('galerie', { token: TOKEN });
  try { sessionStorage.setItem('fotr-g:' + CODE, JSON.stringify(d)); } catch (e) {}
  const vorher = G && JSON.stringify([G.ordner, G.abgeschlossen]);
  uebernehme(d);
  if (!still || vorher !== JSON.stringify([d.ordner, d.abgeschlossen])) zeigeGalerie();
}
function zeigeGalerie() {
  const l = G.link, gesamt = TABS.reduce((s, t) => s + t.fotos.length, 0);
  $('#galTitel').textContent = G.name;
  const cover = G.cover || (TABS[0] && TABS[0].fotos[0] && TABS[0].fotos[0].id);
  if (cover) $('#heroBild').style.backgroundImage = 'url("' + FOTR.bild(cover, groesse(innerWidth)) + '")';
  $('#galMeta').innerHTML = '';
  [G.datum, T('fotos')(gesamt), l.gueltigBis ? T('verfuegbar')(fmt(l.gueltigBis)) : ''].filter(Boolean)
    .forEach(t => { const s = document.createElement('span'); s.textContent = t; $('#galMeta').append(s); });
  $('#gueltig').textContent = l.gueltigBis ? T('gueltig')(fmt(l.gueltigBis)) : '';
  $('#dlAll').hidden = !l.download;
  $('#btnWahl').hidden = !l.download;
  $('#seg').hidden = !l.bewertung;
  $('#btnFertig').hidden = !darf();
  $('#info').textContent = (darf() ? T('infoBew') : '') + (l.download ? T('infoDl') : '');
  const fb = $('#fertigBox');
  fb.hidden = !FERTIG;
  if (FERTIG) { fb.querySelector('b').textContent = T('abgeschickt'); fb.querySelector('span').textContent = T('abgeschicktAm')(fmt(FERTIG.zeit)); }
  const t = $('#tabs'); t.innerHTML = '';
  TABS.forEach((x, i) => {
    const b = document.createElement('button'); b.setAttribute('role', 'tab');
    b.textContent = x.name || (x.hatUnter ? T('uebersicht') : x.eigen);
    const sm = document.createElement('small'); sm.textContent = x.fotos.length; b.append(sm);
    b.onclick = () => { TAB = i; zeichne(); b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); };
    t.append(b);
  });
  t.style.visibility = TABS.length < 2 ? 'hidden' : '';
  texteSetzen();
  zeichne();
}
function zeichne() {
  [...$('#tabs').children].forEach((b, i) => { b.classList.toggle('an', i === TAB); b.setAttribute('aria-selected', i === TAB); });
  [...$('#seg').children].forEach(b => b.classList.toggle('an', b.dataset.f === FILTER));
  const r = $('#raster'); r.innerHTML = '';
  const leer = t => { const p = document.createElement('p'); p.className = 'leer'; p.textContent = t; r.append(p); };
  if (!TABS.length) return leer(T('leer'));
  const alle = TABS[TAB].fotos;
  LISTE = FILTER === 'bewertet' ? alle.filter(f => BEW[f.id] || KOM[f.id]) : alle;
  if (!LISTE.length) return leer(T('nichtsBewertet'));
  r.classList.toggle('waehlen', WAHL);
  const breite = r.clientWidth / (innerWidth <= 700 ? 2 : Math.max(1, Math.floor(r.clientWidth / 240)));
  const px = groesse(breite);
  LISTE.forEach((f, i) => {
    const nr = alle.indexOf(f) + 1;
    const k = document.createElement('div'); k.className = 'kachel' + (AUSWAHL.has(f.id) ? ' gewaehlt' : '');
    k.style.backgroundImage = 'url("' + FOTR.bild(f.id, px) + '")';
    k.setAttribute('role', 'button'); k.tabIndex = 0; k.setAttribute('aria-label', T('fotoOeffnen')(nr));
    const n = document.createElement('span'); n.className = 'nr lbl'; n.textContent = String(nr).padStart(3, '0'); k.append(n);
    if (G.link.bewertung) {
      if (darf()) {
        const st = document.createElement('div'); st.className = 'st' + (BEW[f.id] ? ' hat' : '');
        for (let s = 1; s <= 5; s++) {
          const b = document.createElement('button'); b.innerHTML = STAR; b.setAttribute('aria-label', T('sterne')(s));
          b.classList.toggle('an', s <= (BEW[f.id] || 0));
          b.onclick = e => { e.stopPropagation(); bewerte(f, s); };
          st.append(b);
        }
        k.append(st);
      }
      if (BEW[f.id]) { const bd = document.createElement('span'); bd.className = 'badge'; bd.textContent = '★'.repeat(BEW[f.id]); k.append(bd); }
      if (KOM[f.id]) { const km = document.createElement('span'); km.className = 'kom'; km.innerHTML = KOM_ICON; km.title = KOM[f.id]; k.append(km); }
    }
    if (G.link.download) {
      const d = document.createElement('button'); d.className = 'dl'; d.innerHTML = DL_ICON;
      d.setAttribute('aria-label', T('fotoLaden')(nr));
      d.onclick = e => { e.stopPropagation(); einzeln(f, d); };
      k.append(d);
      const h = document.createElement('span'); h.className = 'haken'; h.innerHTML = HAKEN; k.append(h);
    }
    k.onclick = () => { if (WAHL) waehle(f, k); else oeffne(i); };
    k.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); k.onclick(); } };
    r.append(k);
  });
}
function cacheAktualisieren() {
  try {
    const d = JSON.parse(sessionStorage.getItem('fotr-g:' + CODE) || 'null');
    if (d) { d.bewertungen = BEW; d.kommentare = KOM; d.abgeschlossen = FERTIG; sessionStorage.setItem('fotr-g:' + CODE, JSON.stringify(d)); }
  } catch (e) {}
}
function bewerte(f, n) {
  if (!darf()) return;
  const vorher = BEW[f.id] || 0, neu = vorher === n ? 0 : n;
  if (neu) BEW[f.id] = neu; else delete BEW[f.id];
  if ($('#lb').hidden) zeichne();
  sterneLb(); cacheAktualisieren();
  FOTR.api('bewerten', { token: TOKEN, fileId: f.id, sterne: neu }).catch(e => {
    if (vorher) BEW[f.id] = vorher; else delete BEW[f.id];
    if ($('#lb').hidden) zeichne(); sterneLb(); cacheAktualisieren();
    toast(T('nichtGespeichert')(fehlerText(e)));
  });
}
$('#seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; FILTER = b.dataset.f; zeichne(); });
$('#runter').onclick = () => $('#leiste').scrollIntoView({ behavior: 'smooth' });

/* ---------- Auswahl abschicken ---------- */
$('#btnFertig').onclick = () => {
  const b = Object.keys(BEW).length, k = Object.keys(KOM).length;
  $('#fZahl').textContent = T('zusammen')(b, k);
  $('#fText').textContent = b ? T('abschickenText') : T('nochNichts');
  $('#fNachricht').value = '';
  $('#dFertig').hidden = false;
};
$('#fZu').onclick = () => { $('#dFertig').hidden = true; };
$('#dFertig').addEventListener('click', e => { if (e.target.id === 'dFertig') $('#dFertig').hidden = true; });
$('#fOk').onclick = async () => {
  $('#fOk').disabled = true;
  try {
    FERTIG = await FOTR.api('abschliessen', { token: TOKEN, nachricht: $('#fNachricht').value });
    FERTIG.nachricht = $('#fNachricht').value;
    $('#dFertig').hidden = true; cacheAktualisieren(); zeigeGalerie(); toast(T('danke'));
    scrollTo({ top: $('#leiste').offsetTop, behavior: 'smooth' });
  } catch (e) { toast(fehlerText(e)); } finally { $('#fOk').disabled = false; }
};

/* ---------- Download ---------- */
const istTouch = matchMedia('(hover:none)').matches;
let BEREIT = null;
function sichern(blob, name) {
  const file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
  if (istTouch && navigator.canShare && navigator.canShare({ files: [file] })) {
    BEREIT = file;
    $('#shName').textContent = name;
    $('#shTeilen').textContent = /^image\//.test(file.type) ? T('inFotos') : T('sichern');
    $('#sheet').hidden = false;
    return;
  }
  alsDatei(blob, name);
}
function alsDatei(blob, name) {
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
$('#shTeilen').onclick = () => {
  const f = BEREIT; $('#sheet').hidden = true;
  navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') alsDatei(f, f.name); });
};
$('#shDatei').onclick = () => { $('#sheet').hidden = true; if (BEREIT) alsDatei(BEREIT, BEREIT.name); };
$('#shZu').onclick = () => { $('#sheet').hidden = true; };
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') $('#sheet').hidden = true; });

async function einzeln(f, knopf) {
  if (knopf && knopf.classList.contains('laedt')) return;
  if (knopf) knopf.classList.add('laedt');
  try { const d = await FOTR.datei(TOKEN, f.id); sichern(d.blob, d.name || f.name || 'foto.jpg'); }
  catch (e) { toast(T('dlFehler')(fehlerText(e))); }
  finally { if (knopf) knopf.classList.remove('laedt'); }
}

/* Auswahl zum Herunterladen */
function auswahlModus(an) {
  WAHL = an; if (!an) AUSWAHL.clear();
  $('#btnWahl').classList.toggle('an', an);
  $('#btnWahl span').textContent = an ? T('fertig') : T('auswaehlen');
  $('#wahlBar').hidden = !an; document.body.classList.toggle('mitbar', an);
  zeichne(); leiste();
}
function waehle(f, k) {
  if (AUSWAHL.has(f.id)) AUSWAHL.delete(f.id); else AUSWAHL.add(f.id);
  k.classList.toggle('gewaehlt', AUSWAHL.has(f.id)); leiste();
}
let LAEDT = false;
function leiste() {
  $('#wbZahl').textContent = AUSWAHL.size;
  if (!LAEDT) $('#wbText').textContent = T('ausgewaehlt')(AUSWAHL.size);
  $('#wbDl').disabled = !AUSWAHL.size || LAEDT;
}
$('#btnWahl').onclick = () => auswahlModus(!WAHL);
$('#wbZu').onclick = () => auswahlModus(false);
$('#wbAlle').onclick = () => { LISTE.forEach(f => AUSWAHL.add(f.id)); zeichne(); leiste(); };
$('#wbKeine').onclick = () => { AUSWAHL.clear(); zeichne(); leiste(); };
$('#wbDl').onclick = () => mehrere(TABS.flatMap(t => t.fotos).filter(f => AUSWAHL.has(f.id)));
$('#dlAll').onclick = () => {
  if (!TABS.length) return;
  if (!WAHL) auswahlModus(true);
  TABS[TAB].fotos.forEach(f => AUSWAHL.add(f.id)); zeichne(); leiste();
  mehrere(TABS[TAB].fotos);
};
async function mehrere(liste) {
  if (!liste.length || LAEDT) return;
  if (liste.length === 1) return einzeln(liste[0]);
  LAEDT = true; leiste(); $('#wahlBar').classList.add('laedt');
  const spur = $('#wbSpur'); spur.hidden = false; $('#wbBar').style.width = '0%';
  const dateien = {}, namen = new Set(); let fertig = 0, fehl = 0, i = 0;
  const eindeutig = n => { let x = n, k = 2; while (namen.has(x.toLowerCase())) x = n.replace(/(\.[^.]+)?$/, ' (' + k++ + ')$1'); namen.add(x.toLowerCase()); return x; };
  $('#wbText').textContent = T('ladeVon')(0, liste.length);
  async function arbeiter() {
    while (i < liste.length) {
      const f = liste[i++];
      try {
        const d = await FOTR.datei(TOKEN, f.id);
        dateien[eindeutig(d.name || f.name || ('foto-' + i + '.jpg'))] = [new Uint8Array(await d.blob.arrayBuffer()), { level: 0 }];
      } catch (e) { fehl++; console.error(e); }
      fertig++;
      $('#wbBar').style.width = (fertig / liste.length * 100) + '%';
      $('#wbText').textContent = T('ladeVon')(fertig, liste.length);
    }
  }
  try {
    await Promise.all([arbeiter(), arbeiter(), arbeiter()]);
    if (!Object.keys(dateien).length) throw new Error(T('keineDatei'));
    $('#wbText').textContent = T('packe');
    await new Promise(r => setTimeout(r, 30));
    const zip = fflate.zipSync(dateien);
    const name = (G.name + (TABS.length > 1 && TABS[TAB].name ? ' – ' + TABS[TAB].name : '')).replace(/[\\/:*?"<>|]+/g, '-') + '.zip';
    sichern(new Blob([zip], { type: 'application/zip' }), name);
    toast(fehl ? T('zipTeil')(liste.length - fehl, fehl) : T('zipBereit')(liste.length));
  } catch (e) { toast(T('dlFehler')(fehlerText(e))); }
  finally { LAEDT = false; spur.hidden = true; $('#wahlBar').classList.remove('laedt'); leiste(); }
}

/* ---------- Vollbild ---------- */
const spur = $('#spur');
function oeffne(i) {
  spur.innerHTML = '';
  const px = groesse(innerWidth);
  LISTE.forEach((f, j) => {
    const s = document.createElement('div'); s.className = 'slide';
    const im = document.createElement('img'); im.alt = T('fotoOeffnen')(j + 1); im.decoding = 'async';
    im.dataset.src = FOTR.bild(f.id, px);
    s.append(im); spur.append(s);
  });
  $('#lb').hidden = false; document.body.style.overflow = 'hidden';
  $('#lbDl').hidden = !G.link.download; $('#lbSterne').hidden = !darf(); $('#lbKom').hidden = !G.link.bewertung;
  komZu();
  requestAnimationFrame(() => { spur.scrollLeft = i * spur.clientWidth; POS = i; aktual(); });
}
function vorladen() {
  for (let j = POS - 1; j <= POS + 3; j++) {
    const im = spur.children[j] && spur.children[j].firstChild;
    if (im && !im.src) im.src = im.dataset.src;
  }
}
function aktual() {
  const f = LISTE[POS]; if (!f) return;
  vorladen();
  $('#lbZahl').textContent = (POS + 1) + ' / ' + LISTE.length;
  $('#lbKom').classList.toggle('hat', !!KOM[f.id]);
  if (!$('#komBox').hidden) komAuf();
  sterneLb();
  if (DIA) diaNaechster();
}
function sterneLb() {
  const f = LISTE[POS], box = $('#lbSterne'); if (!f || $('#lb').hidden) return; box.innerHTML = '';
  for (let n = 1; n <= 5; n++) {
    const b = document.createElement('button'); b.innerHTML = STAR.replace('width="20" height="20"', 'width="26" height="26"');
    b.setAttribute('aria-label', T('sterne')(n)); b.classList.toggle('an', n <= (BEW[f.id] || 0)); b.onclick = () => { diaStop(); bewerte(f, n); };
    box.append(b);
  }
}
let tmr; spur.addEventListener('scroll', () => { clearTimeout(tmr); tmr = setTimeout(() => { const p = Math.round(spur.scrollLeft / spur.clientWidth); if (p !== POS) { POS = p; aktual(); } }, 60); }, { passive: true });
const geh = d => { const p = Math.max(0, Math.min(LISTE.length - 1, POS + d)); spur.scrollTo({ left: p * spur.clientWidth, behavior: 'smooth' }); };
$('#lbDl').onclick = () => { const f = LISTE[POS]; if (f) einzeln(f, $('#lbDl')); };
$('#lbL').onclick = () => { diaStop(); geh(-1); }; $('#lbR').onclick = () => { diaStop(); geh(1); };
function zu() { diaStop(); komZu(); $('#lb').hidden = true; document.body.style.overflow = ''; zeichne(); }
$('#lbZu').onclick = zu;
spur.addEventListener('touchstart', () => diaStop(), { passive: true });

/* Kommentar */
function komAuf() {
  const f = LISTE[POS]; if (!f) return;
  diaStop();
  $('#komBox').hidden = false;
  $('#komText').value = KOM[f.id] || '';
  $('#komText').readOnly = !darf();
  $('#komSpeichern').hidden = $('#komLoeschen').hidden = !darf();
  $('#komLoeschen').style.visibility = KOM[f.id] ? '' : 'hidden';
  if (matchMedia('(hover:hover)').matches) $('#komText').focus();
}
function komZu() { $('#komBox').hidden = true; }
$('#lbKom').onclick = () => { if ($('#komBox').hidden) komAuf(); else komZu(); };
$('#komAbbrechen').onclick = komZu;
async function komSpeichern(text) {
  const f = LISTE[POS]; if (!f || !darf()) return;
  const vorher = KOM[f.id];
  if (text) KOM[f.id] = text; else delete KOM[f.id];
  $('#lbKom').classList.toggle('hat', !!text); komZu(); cacheAktualisieren();
  try { await FOTR.api('kommentieren', { token: TOKEN, fileId: f.id, text: text }); toast(text ? T('komGespeichert') : T('komGeloescht')); }
  catch (e) { if (vorher) KOM[f.id] = vorher; else delete KOM[f.id]; $('#lbKom').classList.toggle('hat', !!vorher); cacheAktualisieren(); toast(T('nichtGespeichert')(fehlerText(e))); }
}
$('#komSpeichern').onclick = () => komSpeichern($('#komText').value.trim());
$('#komLoeschen').onclick = () => komSpeichern('');
$('#komText').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('#komSpeichern').click(); e.stopPropagation(); });

/* Diashow */
let DIA = null;
const DIA_MS = 4000;
function diaNaechster() {
  clearTimeout(DIA);
  const bar = $('#diaSpur i'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
  DIA = setTimeout(() => {
    if (POS >= LISTE.length - 1) spur.scrollTo({ left: 0, behavior: 'smooth' }); else geh(1);
  }, DIA_MS);
}
function diaStart() {
  if (LISTE.length < 2) return;
  komZu(); $('#lb').classList.add('dia'); $('#diaSpur').hidden = false;
  document.documentElement.style.setProperty('--dia', DIA_MS / 1000 + 's');
  DIA = 1; diaNaechster();
}
function diaStop() { if (!DIA) return; clearTimeout(DIA); DIA = null; $('#lb').classList.remove('dia'); $('#diaSpur').hidden = true; }
$('#lbPlay').onclick = () => { if (DIA) diaStop(); else diaStart(); };

document.addEventListener('keydown', e => {
  if ($('#lb').hidden || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'Escape') zu();
  if (e.key === 'ArrowRight') { diaStop(); geh(1); }
  if (e.key === 'ArrowLeft') { diaStop(); geh(-1); }
  if (e.key === ' ') { e.preventDefault(); $('#lbPlay').click(); }
  if (e.key.toLowerCase() === 'k' && G.link.bewertung) { e.preventDefault(); komAuf(); }
  if (/^[1-5]$/.test(e.key) && darf()) bewerte(LISTE[POS], +e.key);
});
addEventListener('resize', () => { if (!$('#lb').hidden) spur.scrollLeft = POS * spur.clientWidth; });
addEventListener('hashchange', () => location.reload());

start();
}
