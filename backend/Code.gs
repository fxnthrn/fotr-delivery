/**
 * Fox on the Run – Delivery · Backend (Google Apps Script)
 *
 * Schnittstelle zwischen der Web-App (GitHub Pages) und deinem Google Drive.
 * Gebunden an das Sheet "Fotogalerie-Verwaltung".
 *
 * Einrichtung: setup() einmal ausführen, dann als Web-App bereitstellen
 * (Ausführen als: Ich · Zugriff: Jeder). Details in der README.
 */

const DRIVE_ROOT = '115nC_bCBoonBd7vQxj0VErz8J7be01u9'; // Ordner "Fox On The Run - Delivery Tool"
const ADMIN_TAGE = 90;      // so lange bleibst du in der Verwaltung angemeldet
const KUNDE_STUNDEN = 24;   // so lange bleibt ein Kunden-Login gültig
const MAX_FEHL = 10;        // falsche Passwörter pro Link ...
const SPERRE_S = 900;       // ... sperren für 15 Minuten

const T_GAL = 'Galerien', T_LINK = 'Links', T_BEW = 'Bewertungen', T_ORD = 'Reihenfolge';
const T_KOM = 'Kommentare', T_EVT = 'Ereignisse', T_STAT = 'Status';
const KOPF = {
  Galerien: ['id', 'name', 'folderId', 'erstellt', 'geaendert', 'anzahl', 'cover'],
  Links: ['code', 'galerieId', 'name', 'pwHash', 'salt', 'download', 'bewertung', 'ablauf', 'aktiv', 'erstellt'],
  Bewertungen: ['code', 'fileId', 'sterne', 'zeit'],
  Reihenfolge: ['folderId', 'ids'],
  Kommentare: ['code', 'fileId', 'text', 'zeit'],
  Ereignisse: ['code', 'typ', 'anzahl', 'zeit'],
  Status: ['code', 'abgeschlossen', 'nachricht'],
};

// ===========================================================================
// Einrichtung (im Editor ausführen)
// ===========================================================================

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(KOPF).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (sh && sh.getRange(1, 1, 1, KOPF[name].length).getValues()[0].join() !== KOPF[name].join()) {
      sh.setName(name + '_alt_' + Date.now());   // alte Version aus dem ersten Prototyp aufheben
      sh = null;
    }
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.appendRow(KOPF[name]);
      sh.setFrozenRows(1);
    }
  });
  const alt = ss.getSheetByName('Auswahl');
  if (alt) alt.setName('Auswahl_alt_' + Date.now());

  const P = PropertiesService.getScriptProperties();
  if (!P.getProperty('SECRET')) P.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  if (!P.getProperty('GALERIEN_ORDNER')) {
    const f = DriveApp.getFolderById(DRIVE_ROOT).createFolder('Galerien');
    P.setProperty('GALERIEN_ORDNER', f.getId());
  }
  if (!P.getProperty('ADMIN_HASH')) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    P.setProperty('EINRICHTUNG', code);
    Logger.log('Einrichtungscode für die erste Anmeldung: ' + code);
  } else {
    Logger.log('Setup fertig. Ein Admin-Passwort ist bereits gesetzt.');
  }
}

/** Falls du dein Admin-Passwort vergessen hast: ausführen, dann neuen Einrichtungscode nutzen. */
function adminPasswortZuruecksetzen() {
  const P = PropertiesService.getScriptProperties();
  P.deleteProperty('ADMIN_HASH');
  P.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid()); // meldet alle Geräte ab
  const code = String(Math.floor(100000 + Math.random() * 900000));
  P.setProperty('EINRICHTUNG', code);
  Logger.log('Neuer Einrichtungscode: ' + code);
}

/**
 * Einmal im Editor ausführen: richtet die stündliche Pflege ein
 * (Zusammenfassungs-Mail, Freigaben nach Ablauf). Fragt beim ersten Mal
 * nach der Berechtigung, Mails zu senden.
 */
function benachrichtigungenEinrichten() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'pflege') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pflege').timeBased().everyHours(1).create();
  const P = PropertiesService.getScriptProperties();
  if (!P.getProperty('LETZTE_MAIL')) P.setProperty('LETZTE_MAIL', String(Date.now()));
  Logger.log('Fertig. Mails gehen an ' + einstellungen().mailAn + '. Kontingent heute: ' + MailApp.getRemainingDailyQuota());
}

// ===========================================================================
// HTTP
// ===========================================================================

function doGet() {
  return json({ ok: true, dienst: 'Fox on the Run – Delivery API' });
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    const fn = OEFFENTLICH[req.aktion] || ADMIN[req.aktion];
    if (!fn) throw new Error('Unbekannte Aktion.');
    if (ADMIN[req.aktion]) pruefeToken(req.token, 'a');
    return json({ ok: true, daten: fn(req) });
  } catch (err) {
    return json({ ok: false, fehler: err.message || String(err) });
  }
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ===========================================================================
// Öffentliche Aktionen (Kund:innen)
// ===========================================================================

const OEFFENTLICH = {
  /** Was die Passwortseite braucht. */
  linkInfo(r) {
    const { link, gal } = linkUndGalerie(r.code);
    const status = linkStatus(link);
    return {
      galerie: gal.name,
      cover: gal.cover || '',
      passwort: !!link.pwHash,
      status: status,
      gueltigBis: link.ablauf || '',
      // ohne Passwort direkt ein Token ausgeben
      token: status === 'ok' && !link.pwHash ? signiere({ t: 'k', c: link.code }, KUNDE_STUNDEN * 3600) : null,
    };
  },

  linkLogin(r) {
    const cache = CacheService.getScriptCache();
    const key = 'fehl:' + r.code;
    const fehl = Number(cache.get(key) || 0);
    if (fehl >= MAX_FEHL) throw new Error('Zu viele Versuche. Bitte in 15 Minuten erneut probieren.');
    const { link } = linkUndGalerie(r.code);
    if (linkStatus(link) !== 'ok') throw new Error('Dieser Link ist nicht mehr gültig.');
    if (link.pwHash && hash(link.salt, r.pw) !== link.pwHash) {
      cache.put(key, String(fehl + 1), SPERRE_S);
      throw new Error('Das Passwort stimmt nicht.');
    }
    cache.remove(key);
    return { token: signiere({ t: 'k', c: link.code }, KUNDE_STUNDEN * 3600) };
  },

  /** Ganze Galerie für die Kundenansicht. */
  galerie(r) {
    const { link, gal } = kundeAus(r.token);
    const baum = baumVon(gal);
    const bew = {}, kom = {};
    zeilen(T_BEW).forEach(b => { if (b.code === link.code) bew[b.fileId] = Number(b.sterne); });
    zeilen(T_KOM).forEach(k => { if (k.code === link.code) kom[k.fileId] = k.text; });
    zaehleAufruf(link, r.token);
    const st = statusVon(link.code);
    return {
      name: gal.name,
      datum: datumText(gal.erstellt),
      cover: gal.cover || '',
      link: { name: link.name, download: link.download, bewertung: link.bewertung, gueltigBis: link.ablauf || '' },
      ordner: baum,
      bewertungen: bew,
      kommentare: kom,
      abgeschlossen: st ? { zeit: isoTag(st.abgeschlossen), nachricht: st.nachricht } : null,
    };
  },

  /** Original eines Fotos für den Download direkt auf der Seite (nur wenn der Link Download erlaubt). */
  datei(r) {
    const { link, gal } = kundeAus(r.token);
    if (!link.download) throw new Error('Download ist für diesen Link ausgeschaltet.');
    if (!inBaum(baumVon(gal), String(r.fileId)) && !istDateiInGalerie(r.fileId, gal)) throw new Error('Foto gehört nicht zur Galerie.');
    const f = DriveApp.getFileById(r.fileId);
    const b = f.getBlob();
    ereignis(link.code, 'download', 1);
    return { name: f.getName(), typ: b.getContentType(), daten: Utilities.base64Encode(b.getBytes()) };
  },

  bewerten(r) {
    const { link, gal } = kundeAus(r.token);
    if (!link.bewertung) throw new Error('Bewerten ist für diesen Link ausgeschaltet.');
    const sterne = Math.max(0, Math.min(5, Number(r.sterne) || 0));
    if (statusVon(link.code)) throw new Error('Deine Auswahl ist schon abgeschickt.');
    if (!inBaum(baumVon(gal), String(r.fileId)) && !istDateiInGalerie(r.fileId, gal)) throw new Error('Foto gehört nicht zur Galerie.');
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sh = blatt(T_BEW);
      const werte = sh.getDataRange().getValues();
      for (let i = werte.length - 1; i >= 1; i--) {
        if (werte[i][0] === link.code && werte[i][1] === r.fileId) sh.deleteRow(i + 1);
      }
      if (sterne > 0) sh.appendRow([link.code, r.fileId, sterne, new Date()]);
    } finally { lock.releaseLock(); }
    ereignis(link.code, 'bewertung', 1);
    return { sterne: sterne };
  },

  /** Kommentar zu einem Foto (leer = löschen). Ein Kommentar pro Link und Foto. */
  kommentieren(r) {
    const { link, gal } = kundeAus(r.token);
    if (!link.bewertung) throw new Error('Kommentare sind für diesen Link ausgeschaltet.');
    if (statusVon(link.code)) throw new Error('Deine Auswahl ist schon abgeschickt.');
    if (!inBaum(baumVon(gal), String(r.fileId))) throw new Error('Foto gehört nicht zur Galerie.');
    const text = String(r.text || '').trim().slice(0, 1000);
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      loescheZeilen(T_KOM, z => z.code === link.code && z.fileId === String(r.fileId));
      if (text) blatt(T_KOM).appendRow([link.code, String(r.fileId), text, new Date()]);
    } finally { lock.releaseLock(); }
    ereignis(link.code, 'kommentar', 1);
    return { text: text };
  },

  /** Kund:in schickt die Auswahl ab: Bewertungen werden gesperrt, du bekommst eine Mail. */
  abschliessen(r) {
    const { link, gal } = kundeAus(r.token);
    if (statusVon(link.code)) throw new Error('Deine Auswahl ist schon abgeschickt.');
    const nachricht = String(r.nachricht || '').trim().slice(0, 2000);
    blatt(T_STAT).appendRow([link.code, new Date(), nachricht]);
    ereignis(link.code, 'abschluss', 1);
    const E = einstellungen();
    if (E.sofort) { try { auswahlMail(link, gal, nachricht); } catch (e) { console.error(e); } }
    return { zeit: isoTag(new Date()) };
  },
};

// ===========================================================================
// Admin-Aktionen (nur mit Admin-Token)
// ===========================================================================

const ADMIN = {
  liste() {
    const links = zeilen(T_LINK);
    const bew = zeilen(T_BEW);
    return zeilen(T_GAL).map(g => {
      const ls = links.filter(l => l.galerieId === g.id);
      const codes = ls.map(l => l.code);
      const ok = ls.filter(l => linkStatus(l) === 'ok');
      return {
        id: g.id, name: g.name, folderId: g.folderId, cover: g.cover || '',
        erstellt: isoTag(g.erstellt), geaendert: isoTag(g.geaendert), anzahl: Number(g.anzahl) || 0,
        bewertet: new Set(bew.filter(b => codes.indexOf(b.code) >= 0).map(b => b.fileId)).size,
        privat: PropertiesService.getScriptProperties().getProperty('frei:' + g.id) === '0',
        abgeschickt: ls.filter(l => statusVon(l.code)).length,
        flags: {
          passwort: ok.some(l => !!l.pwHash), download: ok.some(l => l.download),
          bewertung: ok.some(l => l.bewertung), ablauf: ok.some(l => !!l.ablauf),
        },
      };
    });
  },

  erstelle(r) {
    const name = String(r.name || '').trim();
    if (!name) throw new Error('Bitte einen Namen eingeben.');
    const ordner = DriveApp.getFolderById(galerienOrdner()).createFolder(name);
    freigeben(ordner);
    const id = kurzId();
    const jetzt = new Date();
    blatt(T_GAL).appendRow([id, name, ordner.getId(), jetzt, jetzt, 0, '']);
    neuerLink(id, { name: 'Für mich', download: true, bewertung: false });
    return { id: id, folderId: ordner.getId() };
  },

  umbenennen(r) {
    const g = galerie(r.id);
    const name = String(r.name || '').trim();
    if (!name) throw new Error('Bitte einen Namen eingeben.');
    setzeFeld(T_GAL, 'id', g.id, 'name', name);
    DriveApp.getFolderById(g.folderId).setName(name);
    beruehre(g.id);
    return true;
  },

  loeschen(r) {
    const g = galerie(r.id);
    DriveApp.getFolderById(g.folderId).setTrashed(true); // Drive-Papierkorb, 30 Tage wiederherstellbar
    loescheZeilen(T_GAL, z => z.id === g.id);
    const codes = zeilen(T_LINK).filter(l => l.galerieId === g.id).map(l => l.code);
    loescheZeilen(T_LINK, z => z.galerieId === g.id);
    loescheZeilen(T_BEW, z => codes.indexOf(z.code) >= 0);
    [T_KOM, T_EVT, T_STAT].forEach(t => loescheZeilen(t, z => codes.indexOf(z.code) >= 0));
    return true;
  },

  /** Inhalt eines Ordners in der Verwaltung. */
  ordner(r) {
    const g = galerie(r.id);
    const fid = r.folderId || g.folderId;
    if (!istInnerhalb(fid, g.folderId)) throw new Error('Ordner gehört nicht zur Galerie.');
    const cache = CacheService.getScriptCache(), ck = 'ord:' + fid + ':' + version(g.id);
    let liste = null;
    try { liste = JSON.parse(cache.get(ck) || 'null'); } catch (e) {}
    if (!liste) {
      const f = DriveApp.getFolderById(fid);
      const u0 = [];
      const it = f.getFolders();
      while (it.hasNext()) { const u = it.next(); u0.push({ id: u.getId(), name: u.getName(), anzahl: zaehle(u) }); }
      u0.sort(nachName);
      liste = { unter: u0, fotos: fotosVon(f) };
      try { cache.put(ck, JSON.stringify(liste), 21600); } catch (e) {}
    }
    const unter = liste.unter, fotos = liste.fotos;
    const lsAlle = zeilen(T_LINK).filter(l => l.galerieId === g.id);
    const codes = lsAlle.map(l => l.code);
    const linkName = {}; lsAlle.forEach(l => (linkName[l.code] = l.name));
    const kom = {};
    zeilen(T_KOM).forEach(k => {
      if (codes.indexOf(k.code) < 0) return;
      (kom[k.fileId] = kom[k.fileId] || []).push({ von: linkName[k.code], text: k.text, zeit: isoTag(k.zeit) });
    });
    const bew = {};
    zeilen(T_BEW).forEach(b => {
      if (codes.indexOf(b.code) < 0) return;
      const s = Number(b.sterne);
      const x = bew[b.fileId] || (bew[b.fileId] = { s: 0, n: 0 });
      x.s = Math.max(x.s, s); x.n++;
    });
    if (fid === g.folderId) {
      const gesamt = fotos.length + unter.reduce((s, u) => s + u.anzahl, 0);
      if (gesamt !== Number(g.anzahl)) setzeFeld(T_GAL, 'id', g.id, 'anzahl', gesamt);
    }
    return { id: fid, pfad: pfadVon(fid, g.folderId), unter: unter, fotos: fotos, bewertungen: bew, kommentare: kom,
      privat: PropertiesService.getScriptProperties().getProperty('frei:' + g.id) === '0' };
  },

  unterordner(r) {
    const g = galerie(r.id);
    const parent = r.parentId || g.folderId;
    if (!istInnerhalb(parent, g.folderId)) throw new Error('Ordner gehört nicht zur Galerie.');
    const name = String(r.name || '').trim();
    if (!name) throw new Error('Bitte einen Namen eingeben.');
    const u = DriveApp.getFolderById(parent).createFolder(name);
    freigeben(u);
    beruehre(g.id);
    return { id: u.getId() };
  },

  reihenfolge(r) {
    const g = galerie(r.id);
    if (!istInnerhalb(r.folderId, g.folderId)) throw new Error('Ordner gehört nicht zur Galerie.');
    const ids = (r.ids || []).map(String);
    const sh = blatt(T_ORD);
    const werte = sh.getDataRange().getValues();
    let zeile = -1;
    for (let i = 1; i < werte.length; i++) if (werte[i][0] === r.folderId) { zeile = i + 1; break; }
    if (zeile < 0) sh.appendRow([r.folderId, JSON.stringify(ids)]);
    else sh.getRange(zeile, 2).setValue(JSON.stringify(ids));
    beruehre(g.id);
    return true;
  },

  /**
   * Kurzlebiger Zugang (ca. 1 Stunde), damit dein Browser die Fotos direkt
   * zu Drive hochladen kann. Nur mit Admin-Anmeldung abrufbar.
   */
  uploadToken() {
    return { token: ScriptApp.getOAuthToken() };
  },

  uploadZiel(r) {
    const g = galerie(r.id);
    if (!istInnerhalb(r.folderId, g.folderId)) throw new Error('Ordner gehört nicht zur Galerie.');
    return true;
  },

  /** Nach dem Upload: freigeben, Titelbild setzen, Zähler aktualisieren. */
  uploadFertig(r) {
    const g = galerie(r.id);
    const file = DriveApp.getFileById(r.fileId);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    if (!g.cover) setzeFeld(T_GAL, 'id', g.id, 'cover', r.fileId);
    setzeFeld(T_GAL, 'id', g.id, 'anzahl', (Number(g.anzahl) || 0) + 1);
    beruehre(g.id);
    return true;
  },

  fotoLoeschen(r) {
    const g = galerie(r.id);
    if (!istDateiInGalerie(r.fileId, g)) throw new Error('Foto gehört nicht zur Galerie.');
    DriveApp.getFileById(r.fileId).setTrashed(true);
    if (g.cover === r.fileId) setzeFeld(T_GAL, 'id', g.id, 'cover', '');
    beruehre(g.id);
    return true;
  },

  titelbild(r) {
    const g = galerie(r.id);
    if (!istDateiInGalerie(r.fileId, g)) throw new Error('Foto gehört nicht zur Galerie.');
    setzeFeld(T_GAL, 'id', g.id, 'cover', r.fileId);
    beruehre(g.id);
    return true;
  },

  links(r) {
    galerie(r.id);
    const evt = zeilen(T_EVT), bew = zeilen(T_BEW), kom = zeilen(T_KOM);
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    return zeilen(T_LINK).filter(l => l.galerieId === r.id).map(l => {
      const a = linkFuerAdmin(l), es = evt.filter(e => e.code === l.code);
      const tage = new Array(14).fill(0);
      let zuletzt = 0;
      es.forEach(e => {
        const t = e.zeit instanceof Date ? e.zeit : new Date(e.zeit);
        if (t.getTime() > zuletzt) zuletzt = t.getTime();
        if (e.typ !== 'aufruf') return;
        const d = Math.floor((heute - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5);
        if (d >= 0 && d < 14) tage[13 - d] += Number(e.anzahl) || 1;
      });
      const summe = typ => es.filter(e => e.typ === typ).reduce((s, e) => s + (Number(e.anzahl) || 1), 0);
      const st = statusVon(l.code);
      a.statistik = {
        aufrufe: summe('aufruf'), downloads: summe('download'), tage: tage,
        bewertet: bew.filter(b => b.code === l.code).length, kommentare: kom.filter(k => k.code === l.code).length,
        zuletzt: zuletzt ? new Date(zuletzt).toISOString() : '',
      };
      a.abgeschlossen = st ? { zeit: isoTag(st.abgeschlossen), nachricht: st.nachricht } : null;
      return a;
    });
  },

  linkSpeichern(r) {
    const g = galerie(r.id);
    const d = r.link || {};
    if (!d.code) { const neu = linkFuerAdmin(neuerLink(g.id, d)); pruefeFreigabe(g); return neu; }
    const sh = blatt(T_LINK);
    const werte = sh.getDataRange().getValues();
    for (let i = 1; i < werte.length; i++) {
      if (werte[i][0] !== d.code || werte[i][1] !== g.id) continue;
      let salt = werte[i][4], pwHash = werte[i][3];
      if (!d.passwort) { pwHash = ''; }
      else if (d.pw) { salt = Utilities.getUuid(); pwHash = hash(salt, d.pw); }
      else if (!pwHash) throw new Error('Bitte ein Passwort eingeben.');
      sh.getRange(i + 1, 3, 1, 7).setValues([[
        String(d.name || 'Kund:in'), pwHash, salt, !!d.download, !!d.bewertung,
        d.ablauf && d.datum ? String(d.datum) : '', d.aktiv !== false,
      ]]);
      pruefeFreigabe(g);
      return linkFuerAdmin(zeilen(T_LINK).find(l => l.code === d.code));
    }
    throw new Error('Link nicht gefunden.');
  },

  linkLoeschen(r) {
    loescheZeilen(T_LINK, z => z.code === r.code && z.galerieId === r.id);
    [T_BEW, T_KOM, T_EVT, T_STAT].forEach(t => loescheZeilen(t, z => z.code === r.code));
    return true;
  },

  /** Abgeschickte Auswahl wieder zum Bearbeiten öffnen. */
  auswahlOeffnen(r) {
    galerie(r.id);
    loescheZeilen(T_STAT, z => z.code === r.code);
    return true;
  },

  /** Alle bewerteten oder kommentierten Fotos einer Galerie für den Export. */
  export(r) {
    const g = galerie(r.id);
    const ls = zeilen(T_LINK).filter(l => l.galerieId === g.id);
    const name = {}; ls.forEach(l => (name[l.code] = l.name));
    const fotos = {};
    (function lauf(o, pfad) {
      o.fotos.forEach(f => (fotos[f.id] = { id: f.id, name: f.name, ordner: pfad.join(' › ') }));
      o.unter.forEach(u => lauf(u, pfad.concat(u.name)));
    })(baumVon(g), []);
    const erg = {};
    const hol = id => erg[id] || (erg[id] = Object.assign({ bewertungen: [], kommentare: [] }, fotos[id]));
    zeilen(T_BEW).forEach(b => { if (name[b.code] != null && fotos[b.fileId]) hol(b.fileId).bewertungen.push({ code: b.code, von: name[b.code], sterne: Number(b.sterne) }); });
    zeilen(T_KOM).forEach(k => { if (name[k.code] != null && fotos[k.fileId]) hol(k.fileId).kommentare.push({ code: k.code, von: name[k.code], text: k.text }); });
    return { links: ls.map(l => ({ code: l.code, name: l.name })), fotos: Object.keys(erg).map(k => erg[k]) };
  },

  einstellungenLesen() { return einstellungen(); },

  einstellungenSpeichern(r) {
    const P = PropertiesService.getScriptProperties(), d = r.daten || {};
    if (d.mailAn != null) P.setProperty('MAIL_AN', String(d.mailAn).trim());
    if (d.sofort != null) P.setProperty('MAIL_SOFORT', d.sofort ? '1' : '0');
    if (d.digest != null) P.setProperty('MAIL_DIGEST', ['aus', 'stunde', 'tag'].indexOf(d.digest) >= 0 ? d.digest : 'tag');
    if (d.privatNachAblauf != null) P.setProperty('PRIVAT_NACH_ABLAUF', d.privatNachAblauf ? '1' : '0');
    return einstellungen();
  },

  /** Freigabe einer Galerie von Hand an- oder ausschalten. */
  freigabe(r) {
    const g = galerie(r.id);
    setzeFreigabe(g, !!r.an);
    return true;
  },
};

// Admin-Login ist öffentlich erreichbar, prüft aber das Passwort.
OEFFENTLICH.adminLogin = function (r) {
  const P = PropertiesService.getScriptProperties();
  const cache = CacheService.getScriptCache();
  const fehl = Number(cache.get('fehl:admin') || 0);
  if (fehl >= MAX_FEHL) throw new Error('Zu viele Versuche. Bitte in 15 Minuten erneut probieren.');
  const gespeichert = P.getProperty('ADMIN_HASH');
  if (!gespeichert) {
    // Ersteinrichtung: Einrichtungscode aus dem Ausführungsprotokoll + neues Passwort
    if (!r.code || r.code !== P.getProperty('EINRICHTUNG')) {
      cache.put('fehl:admin', String(fehl + 1), SPERRE_S);
      throw new Error('Einrichtungscode stimmt nicht.');
    }
    if (!r.pw || String(r.pw).length < 8) throw new Error('Das Passwort braucht mindestens 8 Zeichen.');
    const salt = Utilities.getUuid();
    P.setProperty('ADMIN_HASH', salt + ':' + hash(salt, r.pw));
    P.deleteProperty('EINRICHTUNG');
  } else {
    const [salt, h] = gespeichert.split(':');
    if (hash(salt, r.pw) !== h) {
      cache.put('fehl:admin', String(fehl + 1), SPERRE_S);
      throw new Error('Das Passwort stimmt nicht.');
    }
  }
  cache.remove('fehl:admin');
  return { token: signiere({ t: 'a' }, ADMIN_TAGE * 86400) };
};

OEFFENTLICH.adminStatus = function () {
  return { eingerichtet: !!PropertiesService.getScriptProperties().getProperty('ADMIN_HASH') };
};

// ===========================================================================
// Drive
// ===========================================================================

function galerienOrdner() {
  const id = PropertiesService.getScriptProperties().getProperty('GALERIEN_ORDNER');
  if (!id) throw new Error('Bitte zuerst setup() ausführen.');
  return id;
}

function freigeben(ordner) {
  ordner.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
}

function fotosVon(folder) {
  const fotos = [];
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (f.getMimeType().indexOf('image/') === 0) fotos.push({ id: f.getId(), name: f.getName() });
  }
  const reihe = reihenfolgeVon(folder.getId());
  const pos = {};
  reihe.forEach((id, i) => (pos[id] = i));
  fotos.sort((a, b) => {
    const pa = a.id in pos ? pos[a.id] : 1e9, pb = b.id in pos ? pos[b.id] : 1e9;
    return pa !== pb ? pa - pb : nachName(a, b);
  });
  return fotos;
}

function reihenfolgeVon(folderId) {
  const z = zeilen(T_ORD).find(r => r.folderId === folderId);
  try { return z ? JSON.parse(z.ids) : []; } catch (e) { return []; }
}

function zaehle(folder) {
  let n = 0;
  const it = folder.getFiles();
  while (it.hasNext()) if (it.next().getMimeType().indexOf('image/') === 0) n++;
  const u = folder.getFolders();
  while (u.hasNext()) n += zaehle(u.next());
  return n;
}

/** Ganze Galerie als Baum, mit Cache. */
function baumVon(gal) {
  const cache = CacheService.getScriptCache();
  const key = 'baum:' + gal.id + ':' + version(gal.id);
  const c = cache.get(key);
  if (c) return JSON.parse(c);
  const bau = (folder, tiefe) => {
    const unter = [];
    if (tiefe < 6) {
      const it = folder.getFolders();
      while (it.hasNext()) unter.push(bau(it.next(), tiefe + 1));
      unter.sort(nachName);
    }
    return { id: folder.getId(), name: folder.getName(), fotos: fotosVon(folder), unter: unter };
  };
  const baum = bau(DriveApp.getFolderById(gal.folderId), 0);
  try { cache.put(key, JSON.stringify(baum), 21600); } catch (e) { /* zu groß für den Cache */ }
  return baum;
}

function inBaum(o, id) {
  return o.fotos.some(f => f.id === id) || o.unter.some(u => inBaum(u, id));
}

function version(id) {
  return PropertiesService.getScriptProperties().getProperty('v:' + id) || '0';
}

function beruehre(id) {
  PropertiesService.getScriptProperties().setProperty('v:' + id, String(Date.now()));
  setzeFeld(T_GAL, 'id', id, 'geaendert', new Date());
}

function istInnerhalb(fid, rootId) {
  let id = String(fid);
  for (let i = 0; i < 10; i++) {
    if (id === String(rootId)) return true;
    const p = DriveApp.getFolderById(id).getParents();
    if (!p.hasNext()) return false;
    id = p.next().getId();
  }
  return false;
}

function istDateiInGalerie(fileId, gal) {
  const p = DriveApp.getFileById(fileId).getParents();
  while (p.hasNext()) if (istInnerhalb(p.next().getId(), gal.folderId)) return true;
  return false;
}

function pfadVon(fid, rootId) {
  const pfad = [];
  let id = String(fid);
  for (let i = 0; i < 10; i++) {
    const f = DriveApp.getFolderById(id);
    pfad.unshift({ id: id, name: f.getName() });
    if (id === String(rootId)) break;
    const p = f.getParents();
    if (!p.hasNext()) break;
    id = p.next().getId();
  }
  return pfad;
}

// ===========================================================================
// Ereignisse, Auswahl, Benachrichtigungen, Freigaben
// ===========================================================================

function ereignis(code, typ, anzahl) {
  try { blatt(T_EVT).appendRow([code, typ, anzahl || 1, new Date()]); } catch (e) { console.error(e); }
}

/** Aufruf höchstens alle 30 Minuten pro Gerät zählen; erster Aufruf eines Links meldet sich sofort. */
function zaehleAufruf(link, token) {
  const cache = CacheService.getScriptCache();
  const key = 'auf:' + link.code + ':' + String(token || '').slice(-12);
  if (cache.get(key)) return;
  cache.put(key, '1', 1800);
  const erster = !zeilen(T_EVT).some(e => e.code === link.code && e.typ === 'aufruf');
  ereignis(link.code, 'aufruf', 1);
  if (erster && link.name !== 'Für mich' && einstellungen().sofort) {
    const gal = zeilen(T_GAL).find(g => g.id === link.galerieId);
    try { sendeMail('„' + link.name + '“ hat „' + (gal ? gal.name : '') + '“ geöffnet',
      '<p><b>' + esc(link.name) + '</b> hat die Galerie <b>' + esc(gal ? gal.name : '') + '</b> zum ersten Mal geöffnet.</p>'); } catch (e) { console.error(e); }
  }
}

function statusVon(code) {
  return zeilen(T_STAT).find(s => s.code === code) || null;
}

function einstellungen() {
  const P = PropertiesService.getScriptProperties();
  return {
    mailAn: P.getProperty('MAIL_AN') || Session.getEffectiveUser().getEmail(),
    sofort: P.getProperty('MAIL_SOFORT') !== '0',
    digest: P.getProperty('MAIL_DIGEST') || 'tag',
    privatNachAblauf: P.getProperty('PRIVAT_NACH_ABLAUF') === '1',
    eingerichtet: ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'pflege'),
  };
}

function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function sendeMail(betreff, html) {
  const E = einstellungen();
  if (!E.mailAn || MailApp.getRemainingDailyQuota() < 1) return;
  MailApp.sendEmail({
    to: E.mailAn, name: 'Fox on the Run Delivery', subject: betreff,
    htmlBody: '<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#161614">' + html +
      '<p style="color:#7d7970;font-size:12px;margin-top:24px">Fox on the Run · Delivery · <a href="https://fxnthrn.github.io/fotr-delivery/">Verwaltung öffnen</a></p></div>',
  });
}

function auswahlMail(link, gal, nachricht) {
  const name = {};
  (function lauf(o, pfad) { o.fotos.forEach(f => (name[f.id] = { n: f.name, o: pfad.join(' › ') })); o.unter.forEach(u => lauf(u, pfad.concat(u.name))); })(baumVon(gal), []);
  const bew = zeilen(T_BEW).filter(b => b.code === link.code && name[b.fileId]).sort((a, b) => b.sterne - a.sterne);
  const kom = {}; zeilen(T_KOM).forEach(k => { if (k.code === link.code) kom[k.fileId] = k.text; });
  const ohneEndung = n => n.replace(/\.[^.]+$/, '');
  let html = '<p><b>' + esc(link.name) + '</b> hat die Auswahl für <b>' + esc(gal.name) + '</b> abgeschickt: ' + bew.length + ' bewertete Fotos.</p>';
  if (nachricht) html += '<blockquote style="border-left:3px solid #E8622C;margin:0;padding:4px 12px">' + esc(nachricht).replace(/\n/g, '<br>') + '</blockquote>';
  [5, 4, 3, 2, 1].forEach(s => {
    const l = bew.filter(b => Number(b.sterne) === s);
    if (!l.length) return;
    html += '<h3 style="margin:18px 0 6px">' + '★'.repeat(s) + ' (' + l.length + ')</h3><ul style="margin:0;padding-left:18px">' +
      l.map(b => '<li>' + esc(name[b.fileId].n) + (name[b.fileId].o ? ' <span style="color:#7d7970">· ' + esc(name[b.fileId].o) + '</span>' : '') + (kom[b.fileId] ? '<br><i>„' + esc(kom[b.fileId]) + '“</i>' : '') + '</li>').join('') + '</ul>';
  });
  const nurKom = Object.keys(kom).filter(id => !bew.some(b => b.fileId === id) && name[id]);
  if (nurKom.length) html += '<h3 style="margin:18px 0 6px">Kommentare</h3><ul>' + nurKom.map(id => '<li>' + esc(name[id].n) + ': <i>„' + esc(kom[id]) + '“</i></li>').join('') + '</ul>';
  if (bew.length) html += '<p style="margin-top:18px"><b>Für Lightroom</b> (Bibliotheksfilter › Text › Dateiname › Enthält):<br><code>' + esc(bew.map(b => ohneEndung(name[b.fileId].n)).join(', ')) + '</code></p>';
  sendeMail('Auswahl von ' + link.name + ': ' + gal.name, html);
}

/** Stündlich per Trigger: Zusammenfassung und Freigaben pflegen. */
function pflege() {
  const P = PropertiesService.getScriptProperties();
  const E = einstellungen();
  // Freigaben
  const links = zeilen(T_LINK);
  zeilen(T_GAL).forEach(g => {
    const aktiv = links.some(l => l.galerieId === g.id && linkStatus(l) === 'ok');
    const frei = P.getProperty('frei:' + g.id) !== '0';
    if (E.privatNachAblauf && !aktiv && frei) setzeFreigabe(g, false);
  });
  // Zusammenfassung
  if (E.digest === 'aus') return;
  const letzte = Number(P.getProperty('LETZTE_MAIL') || 0);
  const jetzt = new Date();
  if (E.digest === 'tag' && (jetzt.getHours() !== 19 || Date.now() - letzte < 20 * 3600e3)) return;
  const evt = zeilen(T_EVT).filter(e => (e.zeit instanceof Date ? e.zeit.getTime() : 0) > letzte && e.typ !== 'abschluss');
  P.setProperty('LETZTE_MAIL', String(Date.now()));
  if (!evt.length) return;
  const lk = {}; links.forEach(l => (lk[l.code] = l));
  const gal = {}; zeilen(T_GAL).forEach(g => (gal[g.id] = g));
  const proLink = {};
  evt.forEach(e => {
    const x = proLink[e.code] || (proLink[e.code] = { aufruf: 0, download: 0, bewertung: 0, kommentar: 0 });
    x[e.typ] = (x[e.typ] || 0) + (Number(e.anzahl) || 1);
  });
  const zeilenHtml = Object.keys(proLink).filter(c => lk[c]).map(c => {
    const x = proLink[c], l = lk[c], g = gal[l.galerieId];
    const teile = [];
    if (x.aufruf) teile.push(x.aufruf + '× geöffnet');
    if (x.bewertung) teile.push(x.bewertung + ' Bewertungen');
    if (x.kommentar) teile.push(x.kommentar + ' Kommentare');
    if (x.download) teile.push(x.download + ' Downloads');
    return '<li><b>' + esc(l.name) + '</b> · ' + esc(g ? g.name : '') + '<br>' + teile.join(' · ') + '</li>';
  });
  if (!zeilenHtml.length) return;
  sendeMail('Aktivität in deinen Galerien', '<p>Das ist seit der letzten Zusammenfassung passiert:</p><ul>' + zeilenHtml.join('') + '</ul>');
}

/** Schaltet die Freigabe aller Dateien einer Galerie ein oder aus. */
function setzeFreigabe(g, an) {
  const lauf = folder => {
    folder.setSharing(an ? DriveApp.Access.ANYONE_WITH_LINK : DriveApp.Access.PRIVATE, an ? DriveApp.Permission.VIEW : DriveApp.Permission.NONE);
    const f = folder.getFiles();
    while (f.hasNext()) f.next().setSharing(an ? DriveApp.Access.ANYONE_WITH_LINK : DriveApp.Access.PRIVATE, an ? DriveApp.Permission.VIEW : DriveApp.Permission.NONE);
    const u = folder.getFolders();
    while (u.hasNext()) lauf(u.next());
  };
  lauf(DriveApp.getFolderById(g.folderId));
  PropertiesService.getScriptProperties().setProperty('frei:' + g.id, an ? '1' : '0');
}

/** Ist ein Link wieder aktiv, Galerie wieder freigeben. */
function pruefeFreigabe(g) {
  if (PropertiesService.getScriptProperties().getProperty('frei:' + g.id) !== '0') return;
  if (zeilen(T_LINK).some(l => l.galerieId === g.id && linkStatus(l) === 'ok')) setzeFreigabe(g, true);
}

// ===========================================================================
// Links und Tokens
// ===========================================================================

function neuerLink(galerieId, d) {
  let salt = '', pwHash = '';
  if (d.passwort && d.pw) { salt = Utilities.getUuid(); pwHash = hash(salt, d.pw); }
  const code = kurzId() + kurzId().slice(0, 4);
  const zeile = [code, galerieId, String(d.name || 'Kund:in'), pwHash, salt,
    d.download !== false, d.bewertung !== false, d.ablauf && d.datum ? String(d.datum) : '', d.aktiv !== false, new Date()];
  blatt(T_LINK).appendRow(zeile);
  return zeilen(T_LINK).find(l => l.code === code);
}

function linkFuerAdmin(l) {
  return {
    code: l.code, name: l.name, passwort: !!l.pwHash, download: l.download, bewertung: l.bewertung,
    ablauf: !!l.ablauf, datum: l.ablauf || '', aktiv: l.aktiv, status: linkStatus(l),
  };
}

function linkStatus(l) {
  if (!l.aktiv) return 'gesperrt';
  if (l.ablauf && new Date(l.ablauf + 'T23:59:59') < new Date()) return 'abgelaufen';
  return 'ok';
}

function linkUndGalerie(code) {
  const link = zeilen(T_LINK).find(l => l.code === String(code || ''));
  if (!link) throw new Error('Diesen Link gibt es nicht.');
  const gal = zeilen(T_GAL).find(g => g.id === link.galerieId);
  if (!gal) throw new Error('Diese Galerie gibt es nicht mehr.');
  return { link: link, gal: gal };
}

function kundeAus(token) {
  const d = pruefeToken(token, 'k');
  const x = linkUndGalerie(d.c);
  if (linkStatus(x.link) !== 'ok') throw new Error('Dieser Link ist nicht mehr gültig.');
  return x;
}

function signiere(daten, sekunden) {
  daten.e = Date.now() + sekunden * 1000;
  const teil = Utilities.base64EncodeWebSafe(JSON.stringify(daten));
  return teil + '.' + sig(teil);
}

function pruefeToken(token, typ) {
  const [teil, s] = String(token || '').split('.');
  if (!teil || s !== sig(teil)) throw new Error('Bitte neu anmelden.');
  const d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(teil)).getDataAsString());
  if (d.t !== typ || d.e < Date.now()) throw new Error('Bitte neu anmelden.');
  return d;
}

function sig(teil) {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(teil, secret)).replace(/=+$/, '');
}

function hash(salt, pw) {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + String(pw));
  return b.map(x => (x + 256).toString(16).slice(-2)).join('');
}

// ===========================================================================
// Sheet-Hilfen
// ===========================================================================

function blatt(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh && KOPF[name] && [T_KOM, T_EVT, T_STAT].indexOf(name) >= 0) {
    sh = ss.insertSheet(name); sh.appendRow(KOPF[name]); sh.setFrozenRows(1);
  }
  if (!sh) throw new Error('Bitte zuerst setup() ausführen.');
  return sh;
}

function zeilen(name) {
  const werte = blatt(name).getDataRange().getValues();
  const kopf = werte[0];
  return werte.slice(1).filter(z => z[0] !== '').map(z => {
    const o = {};
    kopf.forEach((k, j) => {
      let v = z[j];
      if (k === 'ablauf' && v instanceof Date) v = Utilities.formatDate(v, 'Europe/Berlin', 'yyyy-MM-dd');
      if (k === 'download' || k === 'bewertung' || k === 'aktiv') v = v === true || v === 'TRUE';
      o[k] = typeof v === 'number' || typeof v === 'boolean' || v instanceof Date ? v : String(v);
    });
    return o;
  });
}

function galerie(id) {
  const g = zeilen(T_GAL).find(x => x.id === String(id));
  if (!g) throw new Error('Galerie nicht gefunden.');
  return g;
}

function setzeFeld(name, schluessel, wert, feld, neu) {
  const sh = blatt(name);
  const werte = sh.getDataRange().getValues();
  const ks = werte[0].indexOf(schluessel), kf = werte[0].indexOf(feld);
  for (let i = 1; i < werte.length; i++) {
    if (String(werte[i][ks]) === String(wert)) { sh.getRange(i + 1, kf + 1).setValue(neu); return; }
  }
}

function loescheZeilen(name, test) {
  const sh = blatt(name);
  const werte = sh.getDataRange().getValues();
  const kopf = werte[0];
  for (let i = werte.length - 1; i >= 1; i--) {
    const o = {};
    kopf.forEach((k, j) => (o[k] = String(werte[i][j])));
    if (test(o)) sh.deleteRow(i + 1);
  }
}

function kurzId() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 12);
}

function nachName(a, b) {
  return a.name.localeCompare(b.name, 'de', { numeric: true });
}

function isoTag(d) {
  return d instanceof Date ? Utilities.formatDate(d, 'Europe/Berlin', 'yyyy-MM-dd') : '';
}

function datumText(d) {
  return d instanceof Date ? Utilities.formatDate(d, 'Europe/Berlin', 'dd.MM.yyyy') : '';
}
