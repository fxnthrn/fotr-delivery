# Fox on the Run – Delivery

Galerien für Kund:innen, gespeichert in Google Drive.

- **Verwaltung:** `https://fxnthrn.github.io/fotr-delivery/` (auf dem iPhone über „Teilen → Zum Home-Bildschirm“ als App)
- **Kundenlinks:** `https://fxnthrn.github.io/fotr-delivery/g/#CODE`
- **Backend:** Google Apps Script im Sheet „Fotogalerie-Verwaltung“ (Ordner „Fox On The Run - Delivery Tool“)

Im Repository liegt nur die Oberfläche. Fotos, Passwörter und Bewertungen liegen in deinem Google Drive bzw. im Sheet.

## Einrichtung Apps Script (einmalig)

1. Sheet „Fotogalerie-Verwaltung“ öffnen → Erweiterungen → Apps Script.
2. Alles in `Code.gs` löschen und den Inhalt von `backend/Code.gs` einfügen. Die alten HTML-Dateien `Index` und `Admin` löschen (Drei-Punkte-Menü neben der Datei).
3. Projekteinstellungen (Zahnrad) → „Manifestdatei appsscript.json im Editor anzeigen“ → Inhalt von `backend/appsscript.json` einfügen.
4. Speichern. Oben `setup` auswählen → Ausführen → Zugriff erlauben.
5. Im Ausführungsprotokoll steht ein **Einrichtungscode** (6 Ziffern). Notieren.
6. Bereitstellen → Neue Bereitstellung → Typ „Web-App“ → Ausführen als **Ich**, Zugriff **Jeder** → Bereitstellen. Die URL (endet auf `/exec`) kopieren.
7. Die URL in `config.js` eintragen (macht Claude für dich).
8. Verwaltung öffnen → Einrichtungscode + neues Admin-Passwort (mind. 8 Zeichen) eingeben. Fertig.

**Benachrichtigungen einrichten (einmalig):** Im Editor `benachrichtigungenEinrichten` auswählen → Ausführen → die neuen Berechtigungen (Mails senden, Trigger) erlauben. Danach laufen die Zusammenfassung und das automatische Privatschalten stündlich im Hintergrund. Einstellungen dazu in der Verwaltung unter „Einstellungen“.

**Nach Änderungen am Script:** Bereitstellen → Bereitstellungen verwalten → Stift → Version „Neue Version“ → Bereitstellen. Die URL bleibt gleich.

**Passwort vergessen:** Im Editor `adminPasswortZuruecksetzen` ausführen, neuen Einrichtungscode aus dem Protokoll verwenden.

## Funktionen für Kund:innen
- Sterne (1–5) und Kommentare pro Foto, „Auswahl abschicken“ mit optionaler Nachricht (danach gesperrt, du kannst sie in der Verwaltung wieder öffnen)
- Diashow im Vollbild (Leertaste oder ▶), Download einzeln, als Auswahl oder alles als ZIP
- Deutsch oder Englisch nach Browsersprache, umschaltbar unten auf der Seite
- Datenschutzseite unter `g/datenschutz.html` – **Adresse noch eintragen** und rechtlich prüfen lassen

## Gut zu wissen

- Jede Galerie ist ein Ordner in „Fox On The Run - Delivery Tool / Galerien“. Untergalerien sind Unterordner.
- Fotos sind in Drive „für jeden mit dem Link“ lesbar, damit sie ohne Google-Login angezeigt werden. Die Datei-Adressen sind zufällig und nicht erratbar; Passwort und Ablaufdatum schützen die Galerie-Seite.
- „Download aus“ blendet die Download-Knöpfe aus. Wer technisch versiert ist, kann Bilder trotzdem speichern (wie bei jeder Online-Galerie).
- „Alle laden“ öffnet den Ordner in Google Drive, dort gibt es „Alle herunterladen“ als ZIP.
- HEIC-Dateien zeigen viele Browser nicht an. Am besten JPG hochladen.
- Gelöschte Galerien und Fotos landen im Drive-Papierkorb (30 Tage wiederherstellbar).
