/**
 * Shapes of the YAML content files. Keep in sync with src/data/*.yaml and with
 * the content-model table in CLAUDE.md.
 *
 * Nullable fields are deliberate: a field we do not know yet is `null`, never a
 * guessed value. Templates render nulls as nothing (or as a visible placeholder),
 * so an unknown date can't turn into a fake one.
 */

export interface SiteConfig {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  url: string;
  email: string | null;
  address: string | null;
  parentOrganization: string | null;
  logo: string | null;
  ogImage: string | null;
  /** The 7 main sections (old site's "Explore COBRA" order). */
  nav: NavItem[];
  /** Pages outside the main sections; rendered in the footer. */
  secondaryNav: NavItem[];
  /** Title, h1 and description per page path (see site.yaml). */
  pages: Record<string, PageMeta>;
  banner?: ImageRef | null;
  /** Shared, text-free background image of the homepage Explore tiles. */
  exploreImage?: string | null;
  /** Homepage story chapters (order, labels, pictures); texts come from the section files. */
  story?: StoryChapter[];
  /** Audience shortcuts in the homepage hero. */
  audiences?: { label: string; path: string; icon?: string }[];
  /** Topics of the contact form; `id` is used in /contact/?topic=<id>. */
  contactTopics?: { id: string; label: string }[];
  legalNav: NavItem[];
  social: {
    linkedin: string | null;
    x: string | null;
    bluesky: string | null;
    googleScholar: string | null;
    youtube: string | null;
  };
  /** GoatCounter site code; null keeps analytics off entirely. */
  goatcounter: string | null;
}

export interface StoryChapter {
  id: 'data' | 'research' | 'impact' | 'people';
  label: string;
  /** Own heading; otherwise the section's heading is used. */
  title?: string | null;
  path: string | null;
  linkLabel: string | null;
  image: string | null;
}

export interface Podcast {
  name: string;
  language: string;
  tagline: string;
  description: string;
  source: string;
  host: { name: string; page: string };
  platforms: { label: string; url: string }[];
}

/** Written by scripts/fetch-podcast.mjs from the podcast's RSS feed. */
export interface PodcastFeed {
  source: string;
  /** Date of the last successful feed read (YYYY-MM-DD). */
  fetched: string;
  cover: string | null;
  /** Newest video of the YouTube playlist (thumbnail saved locally). */
  latestVideo: { title: string; number: string | null; date: string | null; url: string; image: string } | null;
  episodes: {
    title: string;
    date: string;
    link: string;
    duration: string | null;
    number: string | null;
    /** Local 16:9 picture from the YouTube video, or null (then the cover is shown). */
    image: string | null;
    teaser: string | null;
    youtube?: string;
  }[];
}

export interface Newsletter {
  intro: string | null;
  signupUrl: string | null;
  signupLabel: string | null;
  privacyNote: string | null;
}

/** A data table in YAML, rendered by DataTable.astro. */
export interface DataTableData {
  caption: string;
  columns: string[];
  /** Cell values as text, one array per row. */
  rows: string[][];
  /** First cell of each row is a row header. */
  rowHeaders?: boolean;
  /** Allow sideways scrolling inside the table box (many columns). */
  wide?: boolean;
  /** Visible source line. */
  source: string | null;
  /** Who cleared the data for publication (required for licensed sources). */
  cleared_by: string | null;
}

export interface PageMeta {
  title: string;
  heading: string | null;
  description: string | null;
  /** Paths of related sections, shown as "Continue exploring" at the end. */
  related?: string[];
}

export interface NavItem {
  label: string;
  path: string;
  /** Tile text on the homepage "Explore" grid (verbatim from the old site). */
  blurb?: string | null;
  /** Tile image on the homepage "Explore" grid. */
  image?: string | null;
  /** Header dropdown; items typically link to anchors on the target page. */
  /** Picture on homepage and "Related pages" cards (decorative). */
  photo?: string;
  submenu?: NavItem[];
  /** Language of the label if it is not English (e.g. 'de' for legal pages). */
  lang?: string;
}

export interface AboutCard {
  term: string;
  description: string;
  /** Decorative round picture beside the card (alt=""). */
  image?: string | null;
}

export interface AboutSection {
  /** Anchor id; must match the About dropdown paths in site.yaml. */
  id: string;
  title: string;
  paragraphs: string[];
  /** Label above a plain bullet list, e.g. "Its core activities include:". */
  listLabel?: string | null;
  bullets?: string[];
  /** Term + description items rendered as cards. */
  cards?: AboutCard[];
  /** Decorative picture beside the list (alt=""). */
  image?: string | null;
  /** How the cards are laid out: 'flow' = zig-zag joined by a dashed curve,
      'grid' (default) = a grid of cards. */
  layout?: 'flow' | 'grid';
}

export interface About {
  /** Homepage "What We Do" teaser. */
  intro: string | null;
  hero: { title: string; intro: string; image?: string | null };
  sections: AboutSection[];
}

export interface Person {
  name: string;
  role: string | null;
  affiliation: string | null;
  photo: string | null;
  url: string | null;
  email: string | null;
  bio: string | null;
  /** Further links on the profile page (LinkedIn, Google Scholar …). */
  links?: { label: string; url: string }[];
  /** Selected CV entries, word for word from the person's published CV. */
  cv?: PersonCv | null;
}

export interface PersonCv {
  /** URL of the published CV the entries come from. */
  source: string;
  /** Date of that CV (YYYY-MM-DD). */
  asOf: string;
  /** Shown in the source line, e.g. the website the CV is linked from. */
  sourceName?: string | null;
  /** The source shows no date: asOf is the day it was read. */
  undated?: boolean;
  sections: { title: string; entries: { title: string; org: string | null; period: string | null }[] }[];
}

export interface PeopleGroup {
  title: string;
  /** Group photo from the old site (there are no individual portraits). */
  image?: string | null;
  /** Alt text of the group photo; null renders alt="" (TODO in YAML). */
  imageAlt?: string | null;
  intro?: string | null;
  members: Person[];
}

export interface People {
  intro: string | null;
  groups: PeopleGroup[];
}

/** The center's own research-insight write-up (verbatim from the old site). */
export interface PaperInsight {
  quote: string | null;
  question: string | null;
  analysis: string | null;
  impact: string | null;
  /** e.g. "Published in The Journal of Finance (04/2026)" — verbatim. */
  publishedNote: string | null;
  /** Self-hosted one-pager PDF, if the old site offered one. */
  pdf: string | null;
  /** Self-hosted round author photo(s) composite (from the old site), or null. */
  authorsImage?: string | null;
  authorsImageAlt?: string | null;
}

export interface Paper {
  title: string;
  authors: string[];
  /** Journal for publications; outlet/series for working papers. */
  outlet: string | null;
  year: number | null;
  /** Abstract must be VERBATIM from the publisher/SSRN, or null. Never paraphrased. */
  abstract: string | null;
  link: string | null;
  doi: string | null;
  /** true -> featured on the homepage. */
  selected?: boolean;
  /** Decorative picture for the topic (alt=""), scripts/make-photos.mjs. */
  image?: string | null;
  insight?: PaperInsight | null;
}

/** An image with its alt text and rights information. */
export interface ImageRef {
  src: string;
  /** null = not written yet (TODO); "" = decorative on purpose. */
  alt: string | null;
  /** Visible credit line, e.g. photographer. */
  credit?: string | null;
  /** Licence / rights status (internal note, nothing confidential). */
  license?: string | null;
}

export interface NewsItem {
  /** YYYY-MM or YYYY-MM-DD. */
  date: string | null;
  title: string;
  body: string | null;
  link: string | null;
  /** Photo gallery (paths under public/). alt null renders alt="" and is
      reported at build time as missing. */
  images?: ImageRef[];
  /** Decorative picture for the homepage card only (never shown as a gallery photo). */
  teaserImage?: string | null;
  /** Photographer credit, shown under the gallery. */
  credit?: string | null;
}

export interface EventItem {
  /** YYYY-MM-DD. Drives the upcoming/past split; null is treated as past. */
  date: string | null;
  endDate: string | null;
  /** Display-only date when the exact date is unknown, e.g. "July 2026". */
  dateText?: string | null;
  /** Forces the entry into "Upcoming" when its exact date is not yet known. */
  upcoming?: boolean;
  title: string;
  kind: string | null;
  location: string | null;
  /** Short status flag shown next to the title, e.g. "fully booked". */
  note?: string | null;
  description: string | null;
  image?: string | null;
  /** Alt text of the event image; null renders alt="" (TODO in YAML). */
  imageAlt?: string | null;
  link: string | null;
  /** Self-hosted downloads (slides, materials). */
  materials?: { label: string; file: string }[];
  /** External video links (never embedded — no third-party requests). */
  /** preview: YouTube's picture (saved locally); tile: text of a drawn tile instead. */
  recordings?: { label: string; url: string; preview?: boolean; tile?: string | null }[];
}

export interface DataToolItem {
  /** Anchor on the page and in the sub-navigation. */
  id?: string;
  /** Short label (sub-navigation, comparison). */
  short?: string;
  title: string;
  tagline: string | null;
  /** Paragraphs separated by blank lines. */
  description: string;
  access: string | null;
  link: string | null;
  /** Visible link text; default "Open <title>". */
  linkLabel?: string | null;
  status?: string | null;
  /** Key figures shown large (from the description). */
  stats?: { value: string; label: string }[];
  compare?: { public: string | null; researchers: string | null } | null;
}

export interface DataTools {
  intro: string | null;
  note: string | null;
  items: DataToolItem[];
}

export interface PolicyContent {
  title: string;
  intro: string;
  areasIntro: string | null;
  /** Second intro line above the areas (verbatim from the old "Policy Insights"). */
  areasNote?: string | null;
  areas: PolicyArea[];
  discuss: { title: string; body: string };
  /** Public policy roles and contributions of COBRA people, with sources. */
  engagement?: { title: string; intro: string | null; items: PolicyItem[] } | null;
  /** COBRA's own policy briefs, statements and events (none yet). */
  cobraItems?: PolicyItem[] | null;
}

export interface PolicyItem {
  kind: 'hearing' | 'talk' | 'advisory' | 'commentary';
  title: string;
  people: string;
  venue: string | null;
  date: string;
  /** Language of the title when it is not English. */
  lang?: string;
  featured?: boolean;
  /** Slugs of the policy areas this item belongs to (draft, see policy.yaml). */
  areas?: string[];
  source: string;
  sourceName: string;
}

/** A policy area with its own page /policy/<slug>/. */
export interface PolicyArea {
  slug: string;
  title: string;
  description: string;
  /** Header photo key: public/assets/photos/area-<photo>-{1200,2400}.jpg. */
  photo: string;
  photoAlt: string;
  /** Titles of papers (publications.yaml / working-papers.yaml) in this area. */
  papers?: string[];
}

export interface BusinessContent {
  title: string;
  intro: string;
  insights: { title: string; paragraphs: string[]; listLabel: string; items: string[] };
  collaborate: { title: string; paragraphs: string[]; listLabel: string; items: string[] };
  /** Links between COBRA people and practice, with sources. */
  practice?: { title: string; intro: string | null; items: PracticeItem[] } | null;
}

export interface PracticeItem {
  kind: 'partnership' | 'advisory' | 'education' | 'talk';
  title: string;
  people: string;
  venue?: string | null;
  date: string | null;
  /** Internal page with more (e.g. /data-tools/#text). */
  link?: string | null;
  source: string | null;
  sourceName: string | null;
}

export interface MediaContent {
  title: string;
  intro: string;
  inTheNews: {
    title: string;
    intro: string | null;
    items: { outlet?: string | null; logo?: string | null; look?: string | null; text: string; link: string | null; date: string | null }[];
  };
  forJournalists: { title: string; intro: string | null; listLabel: string; items: string[] };
}

export interface ResearchContent {
  title: string;
  intro: string[];
  /** Decorative picture in the page header (alt=""). */
  image?: string | null;
  /** Heading of the insights section. */
  insightsTitle?: string | null;
  insightsBlurb: string | null;
  support: { title: string; intro: string | null; items: { title: string; description: string }[] };
  predoc: {
    title: string;
    intro: string | null;
    programTitle: string;
    programBody: string;
    opportunitiesLabel: string;
    opportunities: string[];
    placementsIntro: string | null;
    /** Placements: university, field, decorative round picture (alt=""). */
    placements: { name: string; field?: string | null; image?: string | null }[];
    internshipsTitle: string;
    internshipsBody: string[];
    internshipOpportunities: string[];
  };
  seminars: { title: string; paragraphs: string[]; image?: string | null };
  publicationsBlurb: { title: string; paragraphs: string[] };
}

export interface PartnerItem {
  name: string;
  url: string | null;
  logo: string | null;
  note: string | null;
}

export interface Partners {
  intro: string | null;
  partners: PartnerItem[];
  funders: PartnerItem[];
}

export interface Legal {
  /** Everything here is bracketed placeholder until someone supplies the real details. */
  operator: string | null;
  represented_by: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  vat_id: string | null;
  supervisory_authority: string | null;
  responsible_for_content: string | null;
  data_protection_officer: string | null;
  hosting_note: string | null;
  accessibility: AccessibilityStatement;
}

/** Erklärung zur Barrierefreiheit — every field is filled by the team, never by Claude. */
export interface AccessibilityStatement {
  /** Legal basis / template (L-BGG BW or BFSG), see E-8. */
  regime: string | null;
  /** Conformity status (fully / partially / not compliant). */
  status: string | null;
  prepared_on: string | null;
  last_reviewed: string | null;
  /** How the assessment was made (self-assessment, external test …). */
  method: string | null;
  feedback_email: string | null;
  /** Text inviting feedback; supplied by the team. */
  feedback_note: string | null;
  /** Enforcement / conciliation body and how to reach it. */
  enforcement: string | null;
  /** Known non-accessible content, one entry per issue. */
  known_issues: string[];
}

/** Logo tile for CV entries (institutions.yaml). */
export interface Institution {
  match: string;
  name: string;
  logo: string;
}
