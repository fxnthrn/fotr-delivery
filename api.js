/* Fox on the Run – Delivery · Verbindung zum Apps Script (oder Demo-Daten) */
(function () {
  var URL_API = (window.FOTR_API || '').trim();
  var DEMO = !URL_API || /[?&]demo\b/.test(location.search);

  // ---------- Bild-Adressen ----------
  var BASIS = (function () {           // Pfad zur Startseite, auch aus /g/ heraus
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/api\.js(\?.*)?$/, '') : './';
  })();
  function demoBild(id) { return BASIS + 'img/s' + ((parseInt(String(id).replace(/\D/g, ''), 10) || 0) % 6 + 1) + '.jpg'; }
  window.FOTR = {
    demo: DEMO,
    basis: BASIS,
    bild: function (id, w) { return DEMO ? demoBild(id) : 'https://lh3.googleusercontent.com/d/' + id + '=w' + (w || 800); },
    original: function (id) { return DEMO ? demoBild(id) : 'https://drive.google.com/uc?export=download&id=' + id; },
    ordnerLink: function (id) { return 'https://drive.google.com/drive/folders/' + id; },
    api: function (aktion, daten) {
      daten = Object.assign({ aktion: aktion }, daten || {});
      if (DEMO) return new Promise(function (ok, nein) {
        setTimeout(function () { try { ok(MOCK[aktion](daten)); } catch (e) { nein(e); } }, 120);
      });
      return fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(daten) })
        .then(function (r) { if (!r.ok) throw new Error('Server nicht erreichbar (' + r.status + ')'); return r.json(); })
        .then(function (j) { if (!j.ok) throw new Error(j.fehler || 'Unbekannter Fehler'); return j.daten; }, function (e) {
          if (e instanceof TypeError || /NetworkError|Failed to fetch|Load failed/i.test(e.message)) throw new Error('Keine Verbindung zum Apps Script. Ist die Web-App mit Zugriff „Jeder“ bereitgestellt?');
          throw e;
        });
    },
    // Holt ein Original über das Apps Script (Download direkt auf der Seite).
    datei: function (token, fileId) {
      if (DEMO) return fetch(demoBild(fileId)).then(function (r) { return r.blob(); })
        .then(function (b) { return { blob: b, name: 'FOTR-' + fileId + '.jpg' }; });
      return window.FOTR.api('datei', { token: token, fileId: fileId }).then(function (d) {
        var bin = atob(d.daten), n = bin.length, u = new Uint8Array(n);
        for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
        return { blob: new Blob([u], { type: d.typ || 'image/jpeg' }), name: d.name };
      });
    },
    // Lädt eine Datei direkt in einen Drive-Ordner. fortschritt(0..1)
    hochladen: function (datei, folderId, token, fortschritt) {
      if (DEMO) return new Promise(function (ok) {
        var p = 0, t = setInterval(function () { p += .2; fortschritt(Math.min(p, 1)); if (p >= 1) { clearInterval(t); ok({ id: 'up' + Date.now() + Math.floor(Math.random() * 1000), local: URL.createObjectURL(datei) }); } }, 150);
      });
      var typ = datei.type || 'image/jpeg';
      return fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': typ },
        body: JSON.stringify({ name: datei.name, parents: [folderId] })
      }).then(function (r) {
        if (r.status === 401) throw Object.assign(new Error('Upload-Zugang abgelaufen'), { abgelaufen: true });
        if (!r.ok) throw new Error('Upload konnte nicht starten (' + r.status + ')');
        var ziel = r.headers.get('Location');
        return new Promise(function (ok, nein) {
          var x = new XMLHttpRequest();
          x.open('PUT', ziel);
          x.setRequestHeader('Content-Type', typ);
          x.upload.onprogress = function (e) { if (e.lengthComputable) fortschritt(e.loaded / e.total); };
          x.onload = function () { x.status < 300 ? ok(JSON.parse(x.responseText)) : nein(new Error('Upload fehlgeschlagen (' + x.status + ')')); };
          x.onerror = function () { nein(new Error('Verbindung beim Upload abgebrochen')); };
          x.send(datei);
        });
      });
    }
  };

  // =====================================================================
  // Demo-Backend: gleiche Aktionen wie das Apps Script, nur im Speicher
  // =====================================================================
  if (!DEMO) return;
  var n = 0;
  function id(p) { return p + (++n); }
  function fotos(k) { var a = []; for (var i = 0; i < k; i++) a.push({ id: id('f'), name: 'IMG_' + (1000 + n) + '.jpg' }); return a; }
  function ordner(name, k, unter) { return { id: id('o'), name: name, fotos: fotos(k), unter: unter || [] }; }
  function tage(t) { var d = new Date(); d.setDate(d.getDate() + t); return d.toISOString().slice(0, 10); }
  function link(o) { return Object.assign({ code: id('L') + 'x7k', name: 'Kund:in', passwort: false, pw: '', download: true, bewertung: true, ablauf: false, datum: '', aktiv: true }, o); }
  var G = [
    { id: 'g1', name: '1. Mai Görli', erstellt: tage(-216), geaendert: tage(-216), baum: ordner('1. Mai Görli', 40), links: [link({ name: 'Crew Görli', passwort: true, pw: 'mai26', ablauf: true, datum: tage(-20) }), link({ name: 'Für mich', bewertung: false })] },
    { id: 'g2', name: 'Bandshooting Kiezkind', erstellt: tage(-40), geaendert: tage(-12), baum: ordner('Bandshooting Kiezkind', 12, [ordner('Auswahl', 14), ordner('Behind the Scenes', 20)]), links: [link({ name: 'Kiezkind', passwort: true, pw: 'kiez' }), link({ name: 'Für mich', bewertung: false })] },
    { id: 'g3', name: 'Hochzeit Lena & Tom', erstellt: tage(-20), geaendert: tage(-2), baum: ordner('Hochzeit Lena & Tom', 0, [ordner('Getting Ready', 18), ordner('Trauung', 30), ordner('Party', 42)]), links: [link({ code: 'demo', name: 'Lena & Tom', passwort: true, pw: 'lt2026', ablauf: true, datum: tage(70) }), link({ name: 'Gäste', download: false, bewertung: false, ablauf: true, datum: tage(30) }), link({ name: 'Für mich', bewertung: false })] },
    { id: 'g4', name: 'Portraits Studio Dezember', erstellt: tage(-6), geaendert: tage(-1), baum: ordner('Portraits Studio Dezember', 24), links: [link({ name: 'Studio', download: false })] }
  ];
  var BEW = {}, KOM = {}, FERTIG = {}, EVT = {}; // je Link-Code
  var EINST = { mailAn: 'alexanderschliephake@googlemail.com', sofort: true, digest: 'tag', privatNachAblauf: false, eingerichtet: false };
  G[2].baum.unter[1].fotos.slice(0, 9).forEach(function (f, i) { (BEW.demo = BEW.demo || {})[f.id] = (i % 5) + 1; });
  KOM.demo = {}; KOM.demo[G[2].baum.unter[1].fotos[0].id] = 'Das hier bitte etwas wärmer, ist für die Karte.';
  EVT.demo = { aufrufe: 14, downloads: 23, tage: [0, 0, 1, 0, 2, 0, 0, 3, 1, 0, 2, 4, 0, 1], zuletzt: new Date(Date.now() - 2 * 3600e3).toISOString() };
  var gaeste = G[2].links[1].code; FERTIG[gaeste] = null;

  function alle(o) { return o.fotos.length + o.unter.reduce(function (s, u) { return s + alle(u); }, 0); }
  function finde(o, fid, pfad) {
    pfad = (pfad || []).concat([{ id: o.id, name: o.name }]);
    if (o.id === fid) return { o: o, pfad: pfad };
    for (var i = 0; i < o.unter.length; i++) { var r = finde(o.unter[i], fid, pfad); if (r) return r; }
    return null;
  }
  function gal(gid) { var g = G.filter(function (x) { return x.id === gid; })[0]; if (!g) throw new Error('Galerie nicht gefunden.'); return g; }
  function status(l) { return !l.aktiv ? 'gesperrt' : (l.ablauf && l.datum && new Date(l.datum + 'T23:59:59') < new Date()) ? 'abgelaufen' : 'ok'; }
  function byCode(c) { for (var i = 0; i < G.length; i++) for (var j = 0; j < G[i].links.length; j++) if (G[i].links[j].code === c) return { g: G[i], l: G[i].links[j] }; throw new Error('Diesen Link gibt es nicht.'); }
  function cover(g) { var o = g.baum; while (o && !o.fotos.length && o.unter.length) o = o.unter[0]; return g.cover || (o && o.fotos[0] ? o.fotos[0].id : ''); }
  function adminLink(l) {
    var e = EVT[l.code] || { aufrufe: 0, downloads: 0, tage: new Array(14).fill(0), zuletzt: '' };
    return { code: l.code, name: l.name, passwort: l.passwort, download: l.download, bewertung: l.bewertung, ablauf: l.ablauf, datum: l.datum, aktiv: l.aktiv, status: status(l),
      statistik: { aufrufe: e.aufrufe, downloads: e.downloads, tage: e.tage, zuletzt: e.zuletzt, bewertet: Object.keys(BEW[l.code] || {}).length, kommentare: Object.keys(KOM[l.code] || {}).length },
      abgeschlossen: FERTIG[l.code] || null };
  }
  function touch(g) { g.geaendert = tage(0); }

  var MOCK = {
    adminStatus: function () { return { eingerichtet: true }; },
    adminLogin: function () { return { token: 'demo-admin' }; },
    liste: function () {
      return G.map(function (g) {
        var ok = g.links.filter(function (l) { return status(l) === 'ok'; });
        var any = function (k) { return ok.some(function (l) { return !!l[k]; }); };
        var bew = {}; g.links.forEach(function (l) { Object.keys(BEW[l.code] || {}).forEach(function (f) { bew[f] = 1; }); });
        return { privat: !!g.privat, abgeschickt: g.links.filter(function (l) { return FERTIG[l.code]; }).length, id: g.id, name: g.name, folderId: g.baum.id, cover: cover(g), erstellt: g.erstellt, geaendert: g.geaendert, anzahl: alle(g.baum), bewertet: Object.keys(bew).length,
          flags: { passwort: any('passwort'), download: any('download'), bewertung: any('bewertung'), ablauf: any('ablauf') } };
      });
    },
    erstelle: function (d) {
      var g = { id: id('g'), name: d.name, erstellt: tage(0), geaendert: tage(0), baum: { id: id('o'), name: d.name, fotos: [], unter: [] }, links: [link({ name: 'Für mich', bewertung: false })] };
      G.push(g); return { id: g.id, folderId: g.baum.id };
    },
    umbenennen: function (d) { var g = gal(d.id); g.name = g.baum.name = d.name; touch(g); return true; },
    loeschen: function (d) { G = G.filter(function (g) { return g.id !== d.id; }); return true; },
    ordner: function (d) {
      var g = gal(d.id), r = finde(g.baum, d.folderId || g.baum.id); if (!r) throw new Error('Ordner nicht gefunden.');
      var bew = {}; g.links.forEach(function (l) { var b = BEW[l.code] || {}; Object.keys(b).forEach(function (f) { var x = bew[f] || (bew[f] = { s: 0, n: 0 }); x.s = Math.max(x.s, b[f]); x.n++; }); });
      var kom = {}; g.links.forEach(function (l) { var k = KOM[l.code] || {}; Object.keys(k).forEach(function (f) { (kom[f] = kom[f] || []).push({ von: l.name, text: k[f], zeit: tage(0) }); }); });
      return { id: r.o.id, pfad: r.pfad, unter: r.o.unter.map(function (u) { return { id: u.id, name: u.name, anzahl: alle(u) }; }), fotos: r.o.fotos.slice(), bewertungen: bew, kommentare: kom, privat: !!g.privat };
    },
    unterordner: function (d) { var g = gal(d.id), r = finde(g.baum, d.parentId || g.baum.id); var u = { id: id('o'), name: d.name, fotos: [], unter: [] }; r.o.unter.push(u); touch(g); return { id: u.id }; },
    reihenfolge: function (d) { var g = gal(d.id), r = finde(g.baum, d.folderId), pos = {}; d.ids.forEach(function (x, i) { pos[x] = i; }); r.o.fotos.sort(function (a, b) { return pos[a.id] - pos[b.id]; }); touch(g); return true; },
    uploadToken: function () { return { token: 'demo' }; },
    uploadZiel: function () { return true; },
    uploadFertig: function (d) { var g = gal(d.id), r = finde(g.baum, d.folderId); r.o.fotos.unshift({ id: d.fileId, name: d.name || 'Upload.jpg' }); touch(g); return true; },
    fotoLoeschen: function (d) { var g = gal(d.id); (function weg(o) { o.fotos = o.fotos.filter(function (f) { return f.id !== d.fileId; }); o.unter.forEach(weg); })(g.baum); if (g.cover === d.fileId) g.cover = ''; touch(g); return true; },
    titelbild: function (d) { gal(d.id).cover = d.fileId; return true; },
    links: function (d) { return gal(d.id).links.map(adminLink); },
    linkSpeichern: function (d) {
      var g = gal(d.id), x = d.link, l;
      if (!x.code) { l = link({}); g.links.push(l); } else l = g.links.filter(function (y) { return y.code === x.code; })[0];
      if (x.passwort && !x.pw && !l.pw) throw new Error('Bitte ein Passwort eingeben.');
      ['name', 'passwort', 'download', 'bewertung', 'ablauf', 'datum', 'aktiv'].forEach(function (k) { if (k in x) l[k] = x[k]; });
      if (x.pw) l.pw = x.pw; if (!x.passwort) l.pw = '';
      return adminLink(l);
    },
    linkLoeschen: function (d) { var g = gal(d.id); g.links = g.links.filter(function (l) { return l.code !== d.code; }); return true; },

    linkInfo: function (d) {
      var x = byCode(d.code), s = status(x.l);
      return { galerie: x.g.name, cover: cover(x.g), passwort: !!x.l.passwort, status: s, gueltigBis: x.l.ablauf ? x.l.datum : '', token: s === 'ok' && !x.l.passwort ? 'k:' + x.l.code : null };
    },
    linkLogin: function (d) { var x = byCode(d.code); if (x.l.passwort && d.pw !== x.l.pw) throw new Error('Das Passwort stimmt nicht.'); return { token: 'k:' + x.l.code }; },
    galerie: function (d) {
      var x = byCode(String(d.token).slice(2));
      if (status(x.l) !== 'ok') throw new Error('Dieser Link ist nicht mehr gültig.');
      return { name: x.g.name, datum: x.g.erstellt.split('-').reverse().join('.'), cover: cover(x.g),
        link: { name: x.l.name, download: x.l.download, bewertung: x.l.bewertung, gueltigBis: x.l.ablauf ? x.l.datum : '' },
        ordner: JSON.parse(JSON.stringify(x.g.baum)), bewertungen: Object.assign({}, BEW[x.l.code] || {}),
        kommentare: Object.assign({}, KOM[x.l.code] || {}), abgeschlossen: FERTIG[x.l.code] || null };
    },
    kommentieren: function (d) { var x = byCode(String(d.token).slice(2)); if (FERTIG[x.l.code]) throw new Error('Deine Auswahl ist schon abgeschickt.'); var k = KOM[x.l.code] || (KOM[x.l.code] = {}); if (d.text) k[d.fileId] = d.text; else delete k[d.fileId]; return { text: d.text }; },
    abschliessen: function (d) { var x = byCode(String(d.token).slice(2)); FERTIG[x.l.code] = { zeit: tage(0), nachricht: d.nachricht || '' }; return FERTIG[x.l.code]; },
    auswahlOeffnen: function (d) { FERTIG[d.code] = null; return true; },
    export: function (d) {
      var g = gal(d.id), name = {}, erg = {};
      (function lauf(o, p) { o.fotos.forEach(function (f) { name[f.id] = { id: f.id, name: f.name, ordner: p.join(' › ') }; }); o.unter.forEach(function (u) { lauf(u, p.concat(u.name)); }); })(g.baum, []);
      var hol = function (id) { return erg[id] || (erg[id] = Object.assign({ bewertungen: [], kommentare: [] }, name[id])); };
      g.links.forEach(function (l) {
        Object.keys(BEW[l.code] || {}).forEach(function (f) { if (name[f]) hol(f).bewertungen.push({ code: l.code, von: l.name, sterne: BEW[l.code][f] }); });
        Object.keys(KOM[l.code] || {}).forEach(function (f) { if (name[f]) hol(f).kommentare.push({ code: l.code, von: l.name, text: KOM[l.code][f] }); });
      });
      return { links: g.links.map(function (l) { return { code: l.code, name: l.name }; }), fotos: Object.keys(erg).map(function (k) { return erg[k]; }) };
    },
    einstellungenLesen: function () { return Object.assign({}, EINST); },
    einstellungenSpeichern: function (d) { Object.assign(EINST, d.daten || {}); return Object.assign({}, EINST); },
    freigabe: function (d) { gal(d.id).privat = !d.an; return true; },
    bewerten: function (d) { var x = byCode(String(d.token).slice(2)); if (FERTIG[x.l.code]) throw new Error('Deine Auswahl ist schon abgeschickt.'); var b = BEW[x.l.code] || (BEW[x.l.code] = {}); if (d.sterne) b[d.fileId] = d.sterne; else delete b[d.fileId]; return { sterne: d.sterne }; }
  };
})();
