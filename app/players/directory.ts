import database from "../data/player-database.json";
import faTracker from "../data/free-agent-tracker.json";
import dvProjections from "../data/dv-projections.json";
import { withDvProjection } from "../../lib/dv-overlay.mjs";
import type { DvOverlayEntry } from "../../lib/dv-overlay.mjs";
import { signedContractGap } from "../../lib/free-agent-signing-gap.mjs";
import { initialSettings, valuePlayer } from "../../lib/value-model.mjs";
import { depthPlayers, freeAgents, nameKey, signingByName, teamOf, trades } from "../current-rosters";
import { caseStudies } from "./profiles";

type Database = typeof database;
type DbPlayer = Database["players"][number];
type Contract = { years: number; total: number; aav: number };
type FaEntry = {
  id: string; name: string; team: string | null; pos: string; age: number;
  years?: number | null; total?: number | null;
  marketForecast?: { consensus?: { total: number; minYears: number; maxYears: number; sourceCount: number } | null; alternateValues?: Contract[] } | null;
};
type DvEntry = DvOverlayEntry & { rate?: Record<string, number>; pt?: Record<string, number>; unit?: string };

export type DirectoryPlayer = {
  slug: string;
  id: string;
  name: string;
  /** Current team, after signings and trades. Null for an unsigned free agent. */
  team: string | null;
  position: string;
  age: number | null;
  kind: string;
  war2027: number | null;
  /** Which system the WAR figures come from. */
  source: "Dugout Value" | "ZiPS";
  playingTime: string | null;
  surplus: number;
  low: number;
  high: number;
  controlThrough: number | null;
  seasons: { year: number; war: number; salary: number | null }[];
  freeAgent: null | {
    status: "available" | "signed" | "staying";
    outcome: string | null;
    years: number | null;
    total: number | null;
    date: string | null;
    source: string | null;
    /** Our value for the production over the listed term. */
    modelYears: number | null;
    modelTotal: number | null;
    /** Contract minus model value for the same number of years. */
    gap: number | null;
    marketTotal: number | null;
    marketYears: string | null;
  };
};

const toSlug = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const dv = dvProjections.players as unknown as Record<string, DvEntry>;
const faById = new Map((faTracker.players as unknown as FaEntry[]).map((p) => [p.id, p]));
const BASE_YEAR = database.meta.baseYear;

/** A player's current team. The database is an October snapshot; signings and trades since then come from current-rosters. */
const currentTeam = (() => {
  const byId = new Map(depthPlayers.map((p) => [p.pid, freeAgents.has(p.i) ? null : teamOf.get(p.i) ?? null]));
  const prospectMoves = new Map(trades.flatMap((t) => t.moves.map((m) => [m.pid ?? nameKey(m.player), m.to] as const)));
  return (p: DbPlayer): string | null =>
    byId.has(p.id) ? byId.get(p.id)! : prospectMoves.has(p.id) ? prospectMoves.get(p.id)! : p.kind === "prospect" && prospectMoves.has(nameKey(p.name)) ? prospectMoves.get(nameKey(p.name))! : p.team || null;
})();

/** The player with the same Dugout Value projections the tools use, and his value at the default settings. */
export function valuedPlayer(p: DbPlayer) {
  const player = withDvProjection(p, dv[p.id], p, BASE_YEAR);
  return { player, estimate: valuePlayer(player, initialSettings, database) };
}

function describeFreeAgent(id: string, name: string): DirectoryPlayer["freeAgent"] {
  const fa = faById.get(id);
  if (!fa) return null;
  const signing = signingByName.get(nameKey(name));
  const outcome = signing?.outcome ?? null;
  const consensus = fa.marketForecast?.consensus ?? null;
  const values = [...(fa.years && fa.total != null ? [{ years: fa.years, total: fa.total }] : []), ...(fa.marketForecast?.alternateValues ?? [])];
  const matched = signing?.years ? values.find((v) => v.years === signing.years) : undefined;
  const shown = matched ?? values[0];
  return {
    status: outcome && ["signed", "re-signed", "extension"].includes(outcome) ? "signed"
      : outcome && ["qo-accepted", "option-exercised", "opted-in"].includes(outcome) ? "staying" : "available",
    outcome,
    years: signing?.years ?? null,
    total: signing?.total_musd ?? null,
    date: signing?.date ?? null,
    source: signing?.source ?? null,
    modelYears: shown?.years ?? null,
    modelTotal: shown?.total ?? null,
    gap: signing ? signedContractGap(signing, values) : null,
    marketTotal: consensus && consensus.sourceCount > 0 ? consensus.total : null,
    marketYears: consensus ? (consensus.minYears === consensus.maxYears ? `${consensus.minYears} years` : `${consensus.minYears}–${consensus.maxYears} years`) : null,
  };
}

let cache: { all: DirectoryPlayer[]; featured: DirectoryPlayer[]; bySlug: Map<string, DirectoryPlayer>; byId: Map<string, DirectoryPlayer> } | null = null;

function build() {
  if (cache) return cache;
  const rows = database.players.map((p) => {
    const { estimate } = valuedPlayer(p);
    const projection = dv[p.id];
    const zips = Object.fromEntries((p.seasons ?? []).filter((s) => s.year > BASE_YEAR).map((s) => [s.year, s.war]));
    const war: Record<string, number> = projection?.war ?? zips;
    const freeAgent = describeFreeAgent(p.id, p.name);
    const salary = new Map((estimate.rows ?? []).filter((r) => !r.excluded).map((r) => [r.year, r.salary]));
    const pt = projection?.pt?.["2027"];
    return {
      slug: "",
      id: p.id,
      name: p.name,
      team: currentTeam(p),
      position: faById.get(p.id)?.pos || p.position || "—",
      age: faById.get(p.id)?.age ?? p.age ?? null,
      kind: p.kind,
      war2027: projection?.three?.["2027"] ?? war["2027"] ?? null,
      source: projection ? "Dugout Value" : "ZiPS",
      playingTime: pt && projection.unit ? `${Math.round(pt)} ${projection.unit.endsWith("IP") ? "innings" : "plate appearances"}` : null,
      surplus: estimate.total ?? 0,
      low: estimate.low ?? 0,
      high: estimate.high ?? 0,
      controlThrough: estimate.controlThrough ?? null,
      seasons: [2027, 2028, 2029, 2030, 2031].filter((year) => war[year] != null)
        // A signed free agent's salary schedule isn't in the database, so the page states his contract instead.
        .map((year) => ({ year, war: war[year], salary: freeAgent ? null : salary.get(year) ?? null })),
      freeAgent,
    } satisfies DirectoryPlayer;
  });

  // Listed: the 90 most valuable, then the best 2027 projections and the top free agents, 150 in all.
  const listed = new Set<DirectoryPlayer>(rows.filter((r) => caseStudies.some((c) => c.id === r.id)));
  const fill = (sorted: DirectoryPlayer[], limit: number) => { for (const r of sorted) { if (listed.size >= limit) break; listed.add(r); } };
  const bySurplus = [...rows].sort((a, b) => b.surplus - a.surplus);
  fill(bySurplus, 90);
  fill([...rows].sort((a, b) => (b.war2027 ?? 0) - (a.war2027 ?? 0)), 120);
  fill(rows.filter((r) => r.freeAgent).sort((a, b) => (b.freeAgent!.modelTotal ?? 0) - (a.freeAgent!.modelTotal ?? 0)), 150);
  const featured = [...listed].sort((a, b) => b.surplus - a.surplus);

  // Every player has a stable address. Listed players claim the plain slug first.
  const bySlug = new Map<string, DirectoryPlayer>();
  for (const row of [...featured, ...bySurplus.filter((r) => !listed.has(r))]) {
    const base = toSlug(row.name);
    row.slug = [base, `${base}-${(row.team ?? row.id).toLowerCase()}`, `${base}-${row.id.replace(/[^a-z0-9]/gi, "")}`].find((s) => !bySlug.has(s))!;
    bySlug.set(row.slug, row);
  }
  cache = { all: rows, featured, bySlug, byId: new Map(rows.map((r) => [r.id, r])) };
  return cache;
}

/** The 150 players listed at /players and in the sitemap. */
export const getPlayerDirectory = () => build().featured;
export const getAllPlayers = () => build().all;
export const getDirectoryPlayerBySlug = (slug: string) => build().bySlug.get(slug) ?? null;
export const getPlayerSlugById = (id: string) => build().byId.get(id)?.slug ?? null;
