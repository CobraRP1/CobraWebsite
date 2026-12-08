# Maintaining the COBRA website

Everything on the site comes from the YAML files in `src/data/`. Editing the site means editing
those files — you never have to touch the page code. This file is the recipe book.

**The one rule that matters:** if you don't know something, leave it `null`. Never fill in a
plausible-looking date, title, or affiliation to make a page look finished. An empty spot shows
up as a visible "Placeholder" box, which is exactly what it should look like until the real
information exists.

---

## Everyday loop

```bash
npm run dev        # live preview at http://localhost:4321/CobraWebsite/
# edit a file in src/data/ — the browser reloads as you save
npm run build      # sanity check: must finish without errors
git add -A && git commit -m "Add ..." && git push
```

Pushing to `main` deploys automatically. The site is live 1–2 minutes later at
**https://cobrarp1.github.io/CobraWebsite/**. Watch the run under the repo's **Actions** tab; a
red X there means the site did *not* update.

If `npm` isn't found, close and reopen your terminal (Node was installed system-wide).

---

## Add a paper

Open `src/data/publications.yaml` (published) or `src/data/working-papers.yaml` (working paper)
and add an entry **at the top** of `items:`:

```yaml
items:
  - title: The exact title, as published
    authors: [Ada Lovelace, Alan Turing]
    outlet: Journal of Accounting Research     # or: SSRN Working Paper
    year: 2026
    abstract: >-
      Paste the abstract here, word for word from the publisher or SSRN.
    link: https://doi.org/10.1234/example
    doi: 10.1234/example
    selected: true                             # true = also show on the homepage
```

- **The abstract must be copied verbatim.** Don't summarize it, don't rewrite it. If you don't
  have it in front of you, write `abstract: null` — that's always the right answer.
- To feature a paper in the "Research Insights" section, add an `insight:` block
  (quote / question / analysis / impact / publishedNote / pdf) — see the existing entries
  for the shape. Insight PDFs go in `public/assets/`.
- Optionally add a line to `news.yaml` announcing it.

## Add a person

`src/data/people.yaml`. Find the right group and add to its `members:` list:

```yaml
  - title: Doctoral researchers
    members:
      - name: Ada Lovelace
        role: Doctoral researcher
        affiliation: University of Mannheim
        photo: /assets/ada-lovelace.jpg   # or null → initials are shown instead
        url: https://...                  # personal page; null is fine
        email: ada@uni-mannheim.de        # or null
        bio: >-
          One or two sentences.
```

Photos go in `public/assets/`. Resize to roughly 600×600 px before committing — don't commit a
5 MB camera file. Groups with no members are hidden automatically, so you can leave the empty
ones in place.

Everyone with a `bio` (except the advisory board) gets a profile page at
`/people/<name>/` automatically; "Read more" on /people/ leads there. It shows the bio, the
personal website, the podcast (for its host), the person's papers (matched by name in the
paper files) and any further links:

```yaml
        links:
          - { label: LinkedIn, url: https://... }
          - { label: Google Scholar, url: https://... }
```

## Add an event

`src/data/events.yaml`. Upcoming vs. past is worked out from the date **at build time** — you
never move an event by hand:

```yaml
items:
  - date: 2026-09-15        # YYYY-MM-DD
    endDate: 2026-09-16     # null for a single-day event
    title: COBRA Annual Conference
    kind: Conference
    location: Mannheim
    note: null              # short flag next to the title, e.g. "fully booked"
    description: >-
      One or two sentences.
    image: null             # optional photo in public/assets/
    link: https://...
    materials: []           # slides etc. — self-host the files in public/assets/
    recordings: []          # video links (YouTube etc.) — links only, NEVER embeds
```

- If the exact date isn't fixed yet, use `date: null`, `upcoming: true`, and
  `dateText: "July 2026"` — the event shows under Upcoming with that text. Remove the
  override once the real date exists (or once it's past).
- `materials` files must be **self-hosted** (`public/assets/`), not linked from another
  server. `recordings` stay external links — no embeds, ever (GDPR).
- The split happens when the site is *built*. An event that has just passed still shows as
  upcoming until the next push. Any push (or a manual run from the Actions tab) refreshes it.
- Recordings get a preview picture: add `preview: true` to a recording and run
  `node scripts/fetch-event-thumbs.mjs` (saves YouTube's picture locally — visitors never load
  anything from YouTube). Look at the picture first: no MBS logos or seals, no third-party
  images. If it is not usable, set `preview: false` and `tile: Session I` (any short text):
  the script draws a dark-blue tile with that text instead.

## Add a media mention ("In the News")

`src/data/media.yaml` → `inTheNews.items`, newest on top:

```yaml
    - text: Jane Doe on tax transparency in the Financial Times
      link: https://www.ft.com/...
      date: 2026-08          # or null if unknown — never guess
```

## Add a dataset or tool

`src/data/data-tools.yaml` → `items`. Fields: `title`, optional `tagline`, `description`
(paragraphs separated by a blank line — use `|-`), `access` (who can use it, status), and
optional `link` (dashboard/repository URL when live).

## Add news

`src/data/news.yaml`, newest **on top**. Keep 4–6 items and delete old ones — a stale news list
looks worse than a short one.

```yaml
items:
  - date: 2026-07           # YYYY-MM (or YYYY-MM-DD)
    title: Short headline
    body: >-
      One or two sentences.
    link: https://...       # optional
```

## Fill in the About page

`src/data/about.yaml`: `intro` (also used as the homepage headline paragraph), `mission`, and
any number of extra `sections`. Partners and funders live in `partners.yaml`.

## Add a table or chart

Tables are data, not pictures: use `src/components/DataTable.astro` with a YAML block

```yaml
tables:
  - caption: What the table shows   # required
    columns: [Country, Firms, Share]
    rows:
      - [Germany, "1,234", "12 %"]
    rowHeaders: true                # first column names the row
    wide: false                     # true = scrolls sideways inside its own box
    source: Where the numbers come from
    cleared_by: null # TODO(Cobra): who approved publication
```

- Never publish numbers from licensed sources (Orbis, financialreports.eu, FT …) unless
  `cleared_by` is filled in. Never put example values on a public page.
- Charts: an SVG plus the key message as HTML text plus the same data as a DataTable.
  No values that only appear on hover, no external chart scripts, series colours as tokens.

## Site search

Search runs on Pagefind (pinned version in `package.json`). The index is built automatically
after every `npm run build` (`postbuild`) into `dist/pagefind/` — nothing to maintain, no
third-party requests. `npm run dev` has no index; test search with
`npm run build && npm run preview`. Placeholders, the search page and the 404 page are not
indexed. A search query stays in the URL hash (`#q=`), so it is never sent to a server or counted.

## Change a page title, heading or description

Browser-tab titles, page headings (h1) and the short descriptions for search engines and
link previews live in `src/data/site.yaml` under `pages:`, keyed by path. `{name}` and
`{shortName}` are filled in automatically. A new page needs an entry there, or the build stops.

## Accessibility statement (Erklärung zur Barrierefreiheit)

`/barrierefreiheit/` is a frame only. All values live in the `accessibility:` block of
`src/data/legal.yaml` and show as visible placeholders while they are `null`. The text is a
legal text: the team (legal/DSB side) supplies and approves it, not Claude.

- After every accessibility fix or new feature, check whether `known_issues` needs an update,
  and have the change approved.
- Update `last_reviewed` whenever the statement is reviewed.

## Rules for every change (accessibility and mobile first)

These apply to every edit, including design changes:

- Build for 360 px first; add larger layouts with `@media (min-width: …em)`. Grid columns use
  `minmax(0, …)` or `minmax(min(…, 100%), 1fr)` so nothing scrolls sideways at 320 px.
- No font-size token below `1rem` (16 px). The smallest is `--text-meta`.
- Touch targets at least 44 × 44 px (buttons, menu items, footer links, carousel controls).
- Links in running text stay underlined. Hover effects go inside `@media (hover: hover)` and
  get a `:focus-visible` twin; nothing may be reachable by hover only.
- Colours and shadows only as tokens in `src/styles/global.css`. Text contrast ≥ 4.5:1,
  control outlines ≥ 3:1 (`--color-control`). No text on top of images or map graphics.
- Motion only inside `@media (prefers-reduced-motion: no-preference)`. Nothing moves on its own.
- Every `<img>` gets an `alt` (empty `alt=""` for pure decoration) and width/height
  (`imageSize()` from `src/lib/image-size.ts`).
- German text gets `lang="de"` (whole page via `<Base lang="de">`, single words via the
  attribute).

## Design guidelines (a common thread, not a rulebook)

These keep the pages consistent so a design change can be made once and shows everywhere.
Every page may deviate where it reads better — note the reason in a comment.

- **Shared building blocks** live in `src/styles/global.css` (`.chapter`, `.chapter--plane`
  mild green, `.chapter--band` light blue, `.edge-arch`, `.card-plane`, `.pull-up`,
  `.photo-card-grid`, `.dot-list`, `.round-img`) and in components (`PageHero`,
  `PaperList`, `PersonCard`, `ContactLine`, `RelatedPages`). Change them there, not per page.
- **Areas:** white, mild green and light blue take turns; an arched top only where the colour
  changes. Groups of items sit in white rounded boxes on the green.
- **Grids:** no single item alone in a row on wide screens (use 2 + 2, 3 + 2 centred, or fixed
  columns by count); links like "Read more" line up at the bottom of a row.
- **Headings:** plain — dark blue, optionally the short green bar above. No outlines, shadows
  or text on photos.
- **Photos:** real people (team, events) in their own colours; topic pictures for papers in
  their own colours; symbolic stock pictures with drawn green elements in the two-colour
  look (`TONES`/`NATURAL` in `scripts/make-photos.mjs`).
- **Page headers:** each page has its own `PageHero` variant (`backdrop`, `split`, `image`,
  `light`, `overlap` with a card reaching in); avoid two pages with the same look.

---

## Bigger, one-off jobs

### Add the official logo and corporate design

Everything visual is defined in **one file**, `src/styles/global.css`, in the token block at the
top. To adopt the real Uni Mannheim / MBS corporate design:

1. Put the logo in `public/assets/` (SVG preferred) and set `logo: /assets/cobra-logo.svg` in
   `site.yaml`. The header switches from the text wordmark to the image automatically.
2. Replace the color values under "Color (PLACEHOLDER)" with the official ones, and the two
   `--font-*` values if the CD prescribes typefaces.
3. If a CD font isn't on fontsource, self-host the files — **do not** add a Google Fonts link.
   Every request must stay first-party.
4. Replace `public/favicon.svg`.

No component changes are needed; nothing hardcodes a color.

### Analytics (GoatCounter) — ACTIVE

Analytics is on: `goatcounter: cobra-mannheim` in `site.yaml`. Stats live at
**https://cobra-mannheim.goatcounter.com** (log in with the center's GoatCounter account;
the site must exist there as an "additional site" with exactly that code).

How it's wired, and the rules:

- The counting script is **self-hosted** at `public/count.js` (downloaded from
  gc.zgo.at, ISC license). Don't replace it with the gc.zgo.at URL — the whole point is
  that the count ping to `cobra-mannheim.goatcounter.com` stays the site's only external
  request. To update the script occasionally: `curl https://gc.zgo.at/count.js -o public/count.js`.
- The GoatCounter section in `src/pages/datenschutz.astro` describes exactly this setup.
  **Any analytics change (off, new code, new provider) must update that page in the same
  commit.**
- To switch analytics off: set `goatcounter: null` in `site.yaml` AND replace the
  GoatCounter section in the Datenschutzerklärung — same commit.
- GoatCounter ignores visits from localhost by default, so `npm run dev` won't pollute
  the stats.

### Move to a custom domain

1. Buy the domain; decide it with the university if the name involves theirs.
2. Add a `public/CNAME` file containing just the domain, e.g. `cobra-mannheim.de`.
3. In `.github/workflows/deploy.yml`, change the build env to:
   ```yaml
   SITE_URL: https://cobra-mannheim.de
   BASE_PATH: /
   ```
4. Update `url:` in `site.yaml`.
5. At the registrar, point DNS at GitHub Pages (four A records for the apex domain, plus a
   `www` CNAME to `cobrarp1.github.io`). GitHub's docs have the current IPs.
6. In repo **Settings → Pages**, set the custom domain and tick **Enforce HTTPS** once the
   certificate has been issued (can take up to an hour).

Because every link goes through `href()`, changing `BASE_PATH` is all the code needs.

---

## Checks before a real launch

```bash
npm run build && npm run preview     # click through every page in the built site
```

Then, from a shell in the repo, confirm the site still makes **no third-party requests**:

```bash
grep -rEo 'https?://[a-z0-9.-]+' dist --include=*.html --include=*.css --include=*.js \
  | grep -vE 'cobrarp1\.github\.io|schema\.org|www\.w3\.org' | sort -u
```

That must print nothing. Anything it prints is a request a visitor's browser would make to a
third party — which is exactly what the GDPR-conscious setup is designed to avoid.

Still open before the site should be publicised: the Impressum and Datenschutzerklärung are
**unreviewed drafts** (see `CLAUDE.md` → Open questions), and the design is a placeholder.

## Podcast „Prof of Concept“ (/media/podcast/)

- Folgen und Cover pflegt niemand von Hand: `scripts/fetch-podcast.mjs` liest vor jedem
  Build den RSS-Feed (Adresse in `src/data/podcast.yaml`, Eintrag „RSS feed“) und schreibt
  `src/data/podcast-feed.json` und `public/assets/podcast/cover.jpg`.
- Zusätzlich baut GitHub Actions die Seite jeden Montag (06:00 UTC) neu – neue Folgen
  erscheinen so spätestens nach einer Woche, ohne Commit.
- Sofort aktualisieren: auf GitHub unter Actions → „Deploy to GitHub Pages“ → „Run workflow“.
- Ist der Feed nicht erreichbar, bleibt die zuletzt gespeicherte Liste stehen; der Build
  läuft weiter. Die beiden Dateien ab und zu mitcommitten, damit der Stand im Repo aktuell bleibt.
- Besucher laden nichts von Spotify/Anchor: Cover wird selbst ausgeliefert, Folgen sind
  normale Links. Folgenbeschreibungen werden bewusst nicht übernommen (Werbung, Tracking-Links).

## Porträts auf /people/

- Einzelporträts werden per `node scripts/make-portraits.mjs` aus den Gruppenbildern
  `public/assets/people-*.jpg` ausgeschnitten (Kreise werden automatisch erkannt; die
  Namensreihenfolge pro Bild steht im Skript). `photo:` in `people.yaml` zeigt auf
  `public/assets/people/<name>.jpg`.
- Neue Person mit eigenem Foto: quadratisches Bild (mind. 360 × 360 px) nach
  `public/assets/people/` legen und `photo:` setzen – das Skript ist dafür nicht nötig.

## Homepage photos (story chapters and "Who we work with")

- The photos are CC0 files from Wikimedia Commons, listed in `scripts/make-photos.mjs`
  (name → Commons file). The script refuses any file whose licence is not CC0.
- Run `node scripts/make-photos.mjs`: it downloads each file, gives it the site look
  (dark blue / light green two-colour filter plus a drawn green layer) and writes
  `public/assets/photos/<name>.jpg` and `SOURCES.txt` (source page and licence).
- To swap a photo: change the Commons file in `PHOTOS`, adjust the drawing in
  `OVERLAYS` if needed (canvas 1280 × 800; keep drawings between y 60 and 740 so the
  16:9 crop on the cards does not cut them), run the script, check, commit.
- Which picture goes where: `story[].image` and `nav[].photo` in `src/data/site.yaml`.
- Own photos of the center can replace these later (rights cleared first). Own photos are
  entries like `'name': 'local:public/assets/<file>.jpg'`.
- Colours: `TONES[name]` picks other ends for the two-colour filter (e.g. `SOFT_BLUE`, a
  darker pair for pictures behind white text), `NATURAL` keeps the original colours.
  `CROPS[name]` cuts a part of the finished picture.
- Run single pictures with `node scripts/make-photos.mjs name1 name2`.
