# AP1 Arcade

Zehn Lernspiele für die IT-Abschlussprüfung Teil 1. Reine HTML-Dateien, kein eigener Server nötig.
Mit Login (E-Mail + Passwort) und Online-Bestenliste über Supabase (kostenlos).

| Datei | Inhalt |
|---|---|
| `index.html` | Startseite mit Bestenlisten |
| `kritischer-pfad-rush.html` | Netzplan, kritischer Pfad, Gantt |
| `subnet-sniper.html` | IP-Adressen, Subnetting, IPv6 |
| `raid-stack.html` | RAID-Level und Nutzkapazität |
| `watt-the-cost.html` | Prüfungsrechnungen |
| `phishing-or-not.html` | Phishing erkennen |
| `sql-dungeon.html` | SQL-Abfragen |
| `backup-bunker.html` | Datensicherung: Rücksicherung, Archivbit, Speicher, Generationenprinzip |
| `struktogramm-puzzle.html` | Struktogramme, Schreibtischtest, Fehlersuche, Pseudocode |
| `nutzwert-duell.html` | Nutzwertanalyse, Angebotsvergleich, Bezugskalkulation |
| `schutzbedarf-schmiede.html` | Schutzziele, Schutzbedarf, Maximumprinzip, TOM, DSGVO |
| `shared/config.js` | Supabase-Zugangsdaten (hier eintragen) |
| `shared/arcade.js` | Login und Bestenliste |

Ohne Eintrag in `shared/config.js` laufen alle Spiele ganz normal, nur ohne Login und Online-Bestenliste.

## Schritt 1: Supabase einrichten (ca. 10 Minuten)

1. Auf supabase.com kostenlos registrieren und **New project** anlegen (Region z. B. Frankfurt).
2. Links **SQL Editor → New query**, den Inhalt von `backend/supabase-setup.sql` (liegt neben dem `site`-Ordner) einfügen, **Run**.
   Es erscheint „Success. No rows returned“.
3. **Project Settings → API** (bzw. „Data API“ und „API Keys“) öffnen und zwei Werte kopieren:
   - die Project URL, z. B. `https://abcdefghijkl.supabase.co`
   - den **anon / publishable** Key (den öffentlichen, NICHT den `service_role` / `secret` Key)
4. Beide Werte in `shared/config.js` eintragen.
5. **Authentication → Sign In / Providers → Email**:
   für eine Lerngruppe am einfachsten **Confirm email** ausschalten. Dann ist man nach der Registrierung sofort angemeldet.
   Der kostenlose Mailversand von Supabase schafft nur wenige E-Mails pro Stunde.
6. **Authentication → URL Configuration → Site URL** auf die Adresse deiner Website setzen
   (z. B. `https://<benutzername>.github.io/ap1-arcade/`), damit Bestätigungs- und „Passwort vergessen“-Links dorthin führen.

## Schritt 2: Website hochladen (GitHub Pages)

1. Neues öffentliches Repository anlegen, z. B. `ap1-arcade`.
2. „Add file → Upload files“ und den **Inhalt** dieses Ordners hochladen, inklusive Ordner `shared`
   (`index.html` muss im Hauptverzeichnis liegen).
3. Settings → Pages → Source: „Deploy from a branch“, Branch `main`, Ordner `/ (root)` → Save.
4. Nach ein bis zwei Minuten läuft die Seite unter `https://<benutzername>.github.io/ap1-arcade/`.

Alternativ: app.netlify.com/drop öffnen und diesen Ordner ins Browserfenster ziehen.

## Gut zu wissen

- **Was zählt:** bei neun Spielen der Endstand einer Rush-Runde (Training zählt nicht), beim SQL Dungeon das gesammelte Gold.
  Die Bestenliste zeigt den besten Wert je Person.
- **Nicht angemeldet?** Nach der Runde erscheinen Bestenliste und Anmelde-Knopf.
  Wer sich dann anmeldet oder registriert, bekommt die gerade gespielte Runde nachträglich eingetragen.
- **Datenschutz:** In der Bestenliste steht nur der selbst gewählte Anzeigename, nie die E-Mail.
- **Schummeln:** Die Punkte werden im Browser berechnet. Wer sich auskennt, kann über die Entwicklertools
  falsche Werte senden (die Datenbank nimmt nur 0 bis 50.000 an). Für eine Lerngruppe reicht das;
  einzelne Einträge löschst du in Supabase unter **Table Editor → scores**.
- **Pause:** Kostenlose Supabase-Projekte werden nach einer Woche ohne Nutzung pausiert.
  Im Supabase-Dashboard mit „Restore“ wieder starten.

Die Original-Prüfungen (PDFs) gehören nicht auf die Website, sie sind urheberrechtlich geschützt.
Die Spiele erzeugen eigene Aufgaben nach dem Muster der Prüfungen.
