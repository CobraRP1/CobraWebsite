# CLAUDE.md – COBRA Website

Diese Datei enthält die festen Regeln für jede Arbeitssitzung in diesem Projekt.
Der vollständige Plan steht in `BRIEFING.md`. Aufträge stehen in `AUFTRAG_*.md`.

> Hinweis: Falls es in diesem Ordner bereits eine `CLAUDE.md` gab, wurde sie nicht
> überschrieben, sondern als `CLAUDE.alt.md` gesichert. Inhalte daraus, die weiterhin
> gelten, hier unten unter „Übernommen aus alter CLAUDE.md“ eintragen.

## Projekt in einem Satz
Relaunch der Website des COBRA-Projekts (Universität Mannheim / MBS-Umfeld):
mobile first, barrierefrei nach deutschem Recht, datenschutzkonform, visuell angelehnt an wellcome.org und stripe.com.

## Arbeitsweise
- Sprache im Chat: Deutsch. Sprache der Website: Englisch (DE/EN noch offen, siehe BRIEFING.md).
- Vor jeder größeren Änderung: kurz sagen, was geändert wird, und auf Freigabe warten.
- Kleine, nachvollziehbare Commits mit aussagekräftiger Nachricht.
- Punkte, die in BRIEFING.md als **[OFFEN]** markiert sind, NICHT selbst entscheiden. Nachfragen oder Platzhalter setzen.
- Gibt es mehrere Lösungswege oder kollidieren Wünsche mit Vorgaben: **Entscheidungs-Pipeline** aus BRIEFING.md Abschnitt 7 verwenden (Analyse → 2 Bewerter mit unterschiedlichem Kontext → Kritiker → Protokoll → Freigabe).
- Keine Inhalte erfinden (Namen, Zahlen, Zitate, Personen, Rechtstexte). Platzhalter verwenden: `[TODO: …]`.

## Harte Vorgaben (gelten immer)
1. **Mobile first.** Erst für 360 px Breite bauen, dann größer. Jede Seite muss auf dem Handy perfekt funktionieren.
2. **Schriftgröße nie unter 16 px**, auch nicht für Fußnoten, Labels, Captions oder Navigation.
3. **Barrierefreiheit WCAG 2.2 AA** (Minimum nach EN 301 549: 2.1 AA): semantisches HTML, Alt-Texte, Kontrast ≥ 4.5:1 (Text) bzw. 3:1 (große Schrift/UI), sichtbarer Fokus, vollständig per Tastatur bedienbar, `lang`-Attribut, Skip-Link, Zoom bis 200 % ohne Inhaltsverlust.
4. **Hover nur als Zusatz.** Informationen, die per Hover erscheinen, müssen auch per Tap und Tastatur erreichbar sein.
5. **Animationen** respektieren `prefers-reduced-motion`.
6. **Keine externen Ressourcen ohne Einwilligung:** keine Google Fonts per CDN (Fonts selbst hosten), keine YouTube-/Maps-/Social-Embeds ohne Zwei-Klick-Lösung, keine Tracker mit Cookies.
7. **Stil von Wellcome/Stripe nur als Inspiration** – keine Grafiken, Fonts, Texte oder Code von dort kopieren.
8. **Das Analytics-Dashboard ist ein separates, externes Projekt.** Nicht in die Website einbauen. Die Website liefert nur Tracking-Daten; der Export ins Dashboard läuft über die Schnittstelle des Analytics-Tools (siehe BRIEFING A-5 bis A-7).

## Sicherheit (gilt immer)
- **Niemals echte Zugangsdaten** (Passwörter, API-Keys, Tokens) in Code, Commits oder Chat. Nur Platzhalter, echte Werte gehören in `.env` (nicht versioniert).
- `.env`, `.vscode/sftp.json`, `*.pem`, `*.key` und ähnliche Dateien stehen in `.gitignore`.
- Geheime Schlüssel nur serverseitig verwenden, nie im Frontend-Bundle.
- Formulareingaben serverseitig prüfen.
- Findest du ein Geheimnis im Code oder in der Git-Historie: **Wert nicht ausgeben**, nur Datei, Zeile und Art melden und Rotation empfehlen.

## Übernommen aus alter CLAUDE.md
Vollständige alte Fassung: `CLAUDE.alt.md` (lokal, nicht versioniert). Bei Widerspruch zwischen
alter und neuer Regel gilt im Zweifel die alte (strengere) – Abweichungen sind unten markiert.

### Technik & Betrieb
- **Astro 5**, statische Ausgabe, kein Client-Framework. Lokal: `npm run dev` (localhost:4321);
  Build-Check: `npm run build`, dann `npm run preview`.
- **Deploy:** `git push` auf `main` → GitHub Actions (`.github/workflows/deploy.yml`, Node 24) →
  GitHub Pages, Repo `CobraRP1/CobraWebsite` (**öffentlich**). Live unter
  https://cobrarp1.github.io/CobraWebsite/ – ein **Unterpfad**: jeder interne Link und jeder
  Asset-Pfad MUSS über `href()` aus `src/lib/site.ts` laufen (ein führendes `/` geht lokal, 404 live).
- Domain **cobra-mannheim.com** ist reserviert, aber noch nicht umgestellt (Schritte in `WORKFLOWS.md`).
- YAML wird mit `CORE_SCHEMA` geladen, damit `2026-05-20` ein String bleibt – nicht entfernen.
- Alltags-Rezepte (Paper, Person, Event, News, Logo, Domain) stehen in **`WORKFLOWS.md`**; bei
  geänderten Abläufen mitpflegen.

### Inhalte
- **Alle Inhalte stehen in `src/data/*.yaml`** – nie Inhalte in Seiten/Komponenten hart codieren.
- Inhalte wurden im Juli 2026 **wörtlich** von der alten MBS-Seite übernommen; diese bleibt
  Quelle, bis das Zentrum die neue Seite selbst pflegt. Material der alten Seite nicht
  anderweitig neu veröffentlichen; nie Bilder/Dateien vom MBS-Server verlinken (selbst hosten).
- Abstracts nur **wörtlich** vom Verlag/SSRN oder `null`. Die `insight`-Texte sind Texte des
  Zentrums, keine Abstracts, und dürfen nicht als solche dargestellt werden.
- Unbekannte Werte in YAML: **`null` + Kommentar `TODO(Cobra)`** (nicht raten). In Texten und
  Dokumenten außerhalb der YAML gilt `[TODO: …]` aus dieser Datei.
- Stand der Navigation (bis E-10 entschieden ist): **About · Data & Tools · Research · Policy ·
  Business · Media · Events · People**; About und Research mit Dropdown; News im Footer.

### Externe Ressourcen, Analytics, Recht
- **Strenger als Regel 6 oben (alte Regel gilt):** gar keine Anfragen an Dritte – auch nicht
  mit Zwei-Klick-Lösung. Keine YouTube-iframes, Aufzeichnungen nur als ausgehende Links.
  Fonts selbst gehostet (fontsource). Nach Änderungen: bauen, `dist/` nach externen Hosts durchsuchen.
- **Einzige Ausnahme: GoatCounter** (cookiefrei, Skript selbst gehostet in `public/count.js`,
  Endpoint `cobra-mannheim.goatcounter.com`), offengelegt in `/datenschutz/`. Nicht auf `gc.zgo.at`
  zurückstellen. Jede Analytics-Änderung **im selben Commit** in `/datenschutz/` nachziehen;
  `goatcounter: null` in `site.yaml` schaltet es ab. Ein Wechsel zu Matomo ist E-7 (offen).
- Impressum/Datenschutzerklärung sind **ungeprüfte Claude-Entwürfe, keine Rechtsberatung**.
  Neue Rechtstexte formuliert Claude nicht mehr (R-6); ob die Entwürfe durch Platzhalter
  ersetzt werden, entscheidet das Team.
- MBS-Logo und Akkreditierungs-Siegel (AACSB/EQUIS/AMBA/LEA) gehören MBS und erscheinen
  hier nicht.

### Design
- **Design-Tokens nur in `src/styles/global.css`.** Die aktuelle Palette/Schrift ist ein
  neutraler Platzhalter; einzig übernommen ist das MBS-Dunkelblau `--color-primary-dark: #003056`.

### Nicht-öffentliche Dateien
- `resources/` ist per `.gitignore` ausgeschlossen (enthält u. a. das MBS-Stylesheet als PDF –
  das ist das in BRIEFING Abschnitt 0 genannte „MBS Corporate Stylesheet“).
- Ebenfalls nur lokal: `BRIEFING.md`, `AUFTRAG_*.md`, `AUDIT.md`, `*_ENTSCHEIDUNGEN.md`,
  `CLAUDE.alt.md` und die Referenznotiz zur Schwesterseite (siehe `.gitignore`). **Nie committen, keine Namen oder internen Daten in
  versionierte Dateien.**
- **Nie interne Dokumente in `public/`** – alles dort wird öffentlich ausgeliefert.

### Offene Punkte aus der alten Fassung (Launch-Blocker)
Kontakt-E-Mail (Adresse der alten Seite hat keinen MX-Eintrag), Bildrechte der Gruppen- und
Eventfotos, Zuständigkeit für Impressum/Datenschutz (→ E-8), Domain-Umstellung, Datum der
„In the News“-Einträge, genaue Termine der Summer School.
