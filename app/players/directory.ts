import database from "../data/player-database.json";
import faTracker from "../data/free-agent-tracker.json";
import { initialSettings, valuePlayer } from "../../lib/value-model.mjs";

export type DirectoryPlayer = {
  slug: string;
  id: string;
  name: string;
  team: string | null;
  position: string;
  age: number | null;
  kind: string;
  war2027: number | null;
  war2028: number | null;
  surplus: number;
  low: number;
  high: number;
  totalWar: number;
  totalSalary: number;
  controlThrough: number | null;
  isFreeAgent: boolean;
  faModelTotal: number | null;
  faModelYears: number | null;
  faMarketTotal: number | null;
  faMarketYears: string | null;
};

type FaEntry = {
  id: string;
  name: string;
  pos: string;
  team: string | null;
  age: number;
  war2027?: number | null;
  warPath?: Record<string, number | null>;
  years?: number | null;
  total?: number | null;
  marketForecast?: {
    consensus?: { total: number; minYears: number; maxYears: number } | null;
  } | null;
};

const toSlug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

let cachedDirectory: DirectoryPlayer[] | null = null;
let cachedPrerendered: DirectoryPlayer[] | null = null;
let cachedSlugById: Map<string, string> | null = null;

export function getPlayerDirectory(): DirectoryPlayer[] {
  if (cachedDirectory) return cachedDirectory;

  const faMap = new Map<string, FaEntry>((faTracker.players as FaEntry[]).map((p) => [p.id, p]));

  const valued = database.players.map((p) => {
    const est = valuePlayer(p, initialSettings, database);
    const s27 = p.seasons?.find((s) => s.year === 2027)?.war ?? null;
    const s28 = p.seasons?.find((s) => s.year === 2028)?.war ?? null;
    return { p, est, s27, s28 };
  });

  // Sort the full 2,636-player pool by estimated surplus value descending so top
  // players keep clean base slugs and any duplicate names disambiguate cleanly.
  const ordered = [...valued].sort(
    (a, b) =>
      (b.est.total ?? 0) - (a.est.total ?? 0) ||
      (b.s27 ?? -99) - (a.s27 ?? -99) ||
      a.p.name.localeCompare(b.p.name),
  );

  const usedSlugs = new Set<string>();
  const slugById = new Map<string, string>();

  const directory: DirectoryPlayer[] = ordered.map(({ p, est, s27, s28 }) => {
    const base = toSlug(p.name);
    let slug = base;
    if (usedSlugs.has(slug)) {
      slug = `${base}-${(p.team || p.id).toLowerCase()}`;
    }
    if (usedSlugs.has(slug)) {
      slug = `${base}-${p.id.replace(/[^a-z0-9]/gi, "")}`;
    }
    usedSlugs.add(slug);
    slugById.set(p.id, slug);

    const fa = faMap.get(p.id);
    const consensus = fa?.marketForecast?.consensus ?? null;
    const faMarketYears = consensus
      ? consensus.minYears === consensus.maxYears
        ? `${consensus.minYears} yr${consensus.minYears === 1 ? "" : "s"}`
        : `${consensus.minYears}–${consensus.maxYears} yrs`
      : null;

    return {
      slug,
      id: p.id,
      name: p.name,
      team: p.team || fa?.team || null,
      position: p.position || p.depthPosition || fa?.pos || "—",
      age: p.age ?? fa?.age ?? null,
      kind: p.kind,
      war2027: fa?.war2027 ?? s27,
      war2028: fa?.warPath?.["2028"] ?? s28,
      surplus: est.total ?? 0,
      low: est.low ?? 0,
      high: est.high ?? 0,
      totalWar: est.totalWar ?? 0,
      totalSalary: est.totalSalary ?? 0,
      controlThrough: est.controlThrough ?? null,
      isFreeAgent: Boolean(fa),
      faModelTotal: fa?.total ?? null,
      faModelYears: fa?.years ?? null,
      faMarketTotal: consensus?.total ?? null,
      faMarketYears,
    };
  });

  // Select top 150 players + free agents for static pre-rendering & sitemap
  // while keeping all 2,636 slugs dynamically resolvable on demand.
  const dirById = new Map(directory.map((entry) => [entry.id, entry]));
  const pickedIds = new Set<string>();
  const prerendered: DirectoryPlayer[] = [];
  for (const item of directory) {
    if (prerendered.length >= 90) break;
    pickedIds.add(item.id);
    prerendered.push(item);
  }
  const byWar = [...directory].sort((a, b) => (b.war2027 ?? -99) - (a.war2027 ?? -99));
  for (const item of byWar) {
    if (prerendered.length >= 120) break;
    if (!pickedIds.has(item.id)) {
      pickedIds.add(item.id);
      prerendered.push(item);
    }
  }
  const topFAs = [...(faTracker.players as FaEntry[])]
    .sort((a, b) => (b.total ?? 0) - (a.total ?? 0))
    .slice(0, 45);
  for (const fa of topFAs) {
    if (prerendered.length >= 150) break;
    if (pickedIds.has(fa.id)) continue;
    const match = dirById.get(fa.id);
    if (match) {
      pickedIds.add(match.id);
      prerendered.push(match);
    }
  }

  cachedDirectory = directory;
  cachedPrerendered = prerendered;
  cachedSlugById = slugById;
  return directory;
}

export function getPrerenderedPlayerDirectory(): DirectoryPlayer[] {
  if (!cachedPrerendered) getPlayerDirectory();
  return cachedPrerendered ?? [];
}

export function getDirectoryPlayerBySlug(slug: string): DirectoryPlayer | null {
  return getPlayerDirectory().find((p) => p.slug === slug) ?? null;
}

export function getPlayerSlugById(id: string): string | null {
  if (!cachedSlugById) getPlayerDirectory();
  return cachedSlugById?.get(id) ?? null;
}
