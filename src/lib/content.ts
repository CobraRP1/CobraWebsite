/**
 * Content loader.
 *
 * ALL site content lives in src/data/*.yaml — never hardcode content into a
 * page or component. Files are read through Vite's glob import so that editing
 * a YAML file hot-reloads the dev server.
 */
import yaml from 'js-yaml';
import podcastFeedJson from '../data/podcast-feed.json';
import type {
  Institution,
  About,
  BusinessContent,
  DataTools,
  EventItem,
  MediaContent,
  NewsItem,
  Partners,
  Paper,
  People,
  PolicyContent,
  ResearchContent,
  SiteConfig,
  Legal,
  Newsletter,
  Podcast,
  PodcastFeed,
} from './types';

const files = import.meta.glob('../data/*.yaml', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function load<T>(name: string): T {
  const key = `../data/${name}.yaml`;
  const raw = files[key];
  if (raw === undefined) {
    throw new Error(
      `Missing content file src/data/${name}.yaml (found: ${Object.keys(files).join(', ')})`,
    );
  }
  // CORE_SCHEMA keeps dates as plain "YYYY-MM-DD" strings; the default schema
  // would turn them into JS Date objects and break formatDate/splitEvents.
  return yaml.load(raw, { schema: yaml.CORE_SCHEMA }) as T;
}

export const site = load<SiteConfig>('site');
export const about = load<About>('about');
export const people = load<People>('people');
export const publications = load<{ items: Paper[] }>('publications').items ?? [];
export const workingPapers = load<{ items: Paper[] }>('working-papers').items ?? [];
export const news = load<{ items: NewsItem[] }>('news').items ?? [];
export const events = load<{ items: EventItem[] }>('events').items ?? [];
export const dataTools = load<DataTools>('data-tools');
export const policy = load<PolicyContent>('policy');
export const business = load<BusinessContent>('business');
export const media = load<MediaContent>('media');
export const research = load<ResearchContent>('research');
export const partners = load<Partners>('partners');
export const legal = load<Legal>('legal');
export const newsletter = load<Newsletter>('newsletter');
export const podcast = load<Podcast>('podcast');
export const institutions = load<Institution[]>('institutions');
/** Latest episodes, written from the RSS feed by scripts/fetch-podcast.mjs. */
export const podcastFeed = podcastFeedJson as PodcastFeed;

/** Title / heading / description of a page from site.yaml `pages:` (by path). */
/** URL part of a person's profile page: "Juan Carlos Suárez Serrato" -> "juan-carlos-suarez-serrato". */
export function personSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Groups whose members get no profile page (compact list, own websites linked). */
export const compactGroups = ['Academic Advisory Board'];

/** People with a profile page: everyone with a bio outside the compact groups. */
export const profiles = people.groups
  .filter((g) => !compactGroups.includes(g.title))
  .flatMap((g) => g.members.filter((p) => p.bio).map((person) => ({ person, group: g.title, slug: personSlug(person.name) })));

export function pageMeta(path: string) {
  const meta = site.pages?.[path];
  if (!meta) throw new Error(`site.yaml: no pages entry for ${path}`);
  const fill = (text: string | null) =>
    text === null ? undefined : text.replaceAll('{shortName}', site.shortName).replaceAll('{name}', site.name);
  return { title: fill(meta.title) as string, heading: fill(meta.heading), description: fill(meta.description) };
}

/**
 * Build-time report of images whose alt text is still missing (null). They render
 * with alt="" so nothing breaks, but the list is printed on every build until the
 * team fills them in. "" in YAML means decorative on purpose and is not reported.
 */
{
  const missing: string[] = [];
  for (const item of news) for (const img of item.images ?? []) if (img.alt === null) missing.push(img.src);
  for (const ev of events) if (ev.image && (ev.imageAlt ?? null) === null) missing.push(ev.image);
  for (const g of people.groups ?? []) if (g.image && (g.imageAlt ?? null) === null) missing.push(g.image);
  if (missing.length > 0) {
    console.warn(`[alt-text] ${missing.length} image(s) without alt text (TODO(Cobra) in src/data): ${missing.join(', ')}`);
  }
}

/**
 * Split events into upcoming vs past against the build date.
 * Events without a parseable `date` are treated as past so a malformed entry
 * can never masquerade as an upcoming event — unless the entry explicitly sets
 * `upcoming: true` (for events whose exact date is not yet known; pair it with
 * `dateText` so visitors see e.g. "July 2026").
 */
export function splitEvents(items: EventItem[], now: Date = new Date()) {
  const upcoming: EventItem[] = [];
  const past: EventItem[] = [];

  for (const item of items) {
    const end = item.endDate ?? item.date;
    const when = end ? new Date(end) : null;
    const isUpcoming =
      item.upcoming === true ||
      (when !== null && !Number.isNaN(when.getTime()) && when >= startOfDay(now));
    (isUpcoming ? upcoming : past).push(item);
  }

  upcoming.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  past.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

  return { upcoming, past };
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** "2026-07" -> "July 2026"; "2026-07-14" -> "14 July 2026". Returns "" for null. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const parts = value.split('-');
  const [y, m, d] = parts;
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const monthIndex = Number(m) - 1;
  const month = monthNames[monthIndex] ?? '';
  if (!month) return value;
  if (d) return `${Number(d)} ${month} ${y}`;
  return `${month} ${y}`;
}

/** Papers already carry newest-first order in YAML; `selected` drives the homepage. */
export const selectedPapers = [...publications, ...workingPapers].filter((p) => p.selected);
