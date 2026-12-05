import depth from "../data/depth-chart.json";
import gmSim from "../data/gm-sim.json";
import payrollData from "../data/team-payroll.json";
import database from "../data/player-database.json";
import { allocate } from "../../lib/depth-chart.mjs";
import { initialSettings, valuePlayer } from "../../lib/value-model.mjs";

export type TeamSummary = {
  abbr: string;
  slug: string;
  name: string;
  league: string;
  division: string;
  projectedWar: number;
  projectedWins: number;
  warRank: number;
  cbt2026: number;
  cbt2027: number;
  guaranteedAav2027: number;
  arb2027: number;
  topWarPlayers: { id: string; name: string; pos: string; war2027: number }[];
  topSurplusAssets: { id: string; name: string; pos: string; surplus: number; controlThrough: number | null; kind: string }[];
};

export const teamSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type GmTeamInfo = { name: string; league: string; division: string; cbt2026: number; cbt2027: number };
type PayrollInfo = { cbt2026: number; cbt2027: number; guaranteedAav2027: number; arb2027: number };

const gmTeams = gmSim.teams as Record<string, GmTeamInfo>;
const payrollTeams = payrollData.cbt.teams as Record<string, PayrollInfo>;

let cachedTeams: TeamSummary[] | null = null;

export function getAllTeams(): TeamSummary[] {
  if (cachedTeams) return cachedTeams;

  const byTeam = new Map<string, typeof depth.players>();
  for (const p of depth.players) {
    if (!p.t || p.fa) continue;
    const arr = byTeam.get(p.t) ?? [];
    arr.push(p);
    byTeam.set(p.t, arr);
  }

  const raw = Object.entries(gmTeams).map(([abbr, info]) => {
    const roster = byTeam.get(abbr) ?? [];
    const alloc = allocate(roster as Parameters<typeof allocate>[0]);
    const projectedWar = alloc.total;
    const projectedWins = Math.round(47.7 + projectedWar);
    const pay = payrollTeams[abbr] ?? { cbt2026: info.cbt2026, cbt2027: info.cbt2027, guaranteedAav2027: 0, arb2027: 0 };

    const teamDbPlayers = database.players.filter((p) => p.team === abbr);

    const topWarPlayers = teamDbPlayers
      .map((p) => {
        const s27 = p.seasons?.find((s) => s.year === 2027);
        return { id: p.id, name: p.name, pos: p.position || p.depthPosition || "—", war2027: s27?.war ?? 0 };
      })
      .filter((p) => p.war2027 > 0)
      .sort((a, b) => b.war2027 - a.war2027)
      .slice(0, 8);

    const topSurplusAssets = teamDbPlayers
      .map((p) => {
        const est = valuePlayer(p, initialSettings, database);
        return {
          id: p.id,
          name: p.name,
          pos: p.kind === "prospect" ? `Prospect (${p.position || "—"})` : p.position || "—",
          surplus: est.total ?? 0,
          controlThrough: est.controlThrough ?? null,
          kind: p.kind,
        };
      })
      .sort((a, b) => b.surplus - a.surplus)
      .slice(0, 8);

    return {
      abbr,
      slug: teamSlug(info.name),
      name: info.name,
      league: info.league,
      division: info.division,
      projectedWar,
      projectedWins,
      warRank: 0,
      cbt2026: pay.cbt2026,
      cbt2027: pay.cbt2027,
      guaranteedAav2027: pay.guaranteedAav2027,
      arb2027: pay.arb2027,
      topWarPlayers,
      topSurplusAssets,
    };
  });

  const sorted = [...raw].sort((a, b) => b.projectedWar - a.projectedWar);
  sorted.forEach((team, index) => {
    team.warRank = index + 1;
  });

  cachedTeams = sorted;
  return cachedTeams;
}

export function getTeamBySlug(slug: string): TeamSummary | null {
  return getAllTeams().find((t) => t.slug === slug) ?? null;
}

export function getTeamSlugByAbbr(abbr: string | null | undefined): string | null {
  if (!abbr) return null;
  const team = getAllTeams().find((t) => t.abbr === abbr);
  return team?.slug ?? null;
}

export const teamDataMeta = {
  depthBuilt: depth.meta.built,
  payrollChecked: payrollData.cbt.checked,
  dbRefreshed: database.meta.refreshed,
};
