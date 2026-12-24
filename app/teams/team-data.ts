import gmSim from "../data/gm-sim.json";
import { allocate, POSITIONS, rosterChanges } from "../../lib/depth-chart.mjs";
import type { RosterChange } from "../../lib/depth-chart.mjs";
import { cbt, changes, depthPlayers, payrollMoves, rosterOf, rostersUpdated, teamOf, teamPayroll } from "../current-rosters";
import { getAllPlayers } from "../players/directory";

export type TeamMove = { id: string; name: string; text: string; date: string | null; source: string | null };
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
  arrivals: TeamMove[];
  departures: TeamMove[];
  /** The main projected players at each position, with the group's total. */
  positions: { pos: string; rank: number; war: number; leaders: { id: string; name: string }[] }[];
  topSurplusAssets: { id: string; name: string; pos: string; surplus: number; controlThrough: number | null }[];
};

export const teamSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type GmTeamInfo = { name: string; league: string; division: string };
const gmTeams = gmSim.teams as Record<string, GmTeamInfo>;
const nameOf = (abbr: string | null) => (abbr ? gmTeams[abbr]?.name ?? abbr : "");

const moveText = (c: RosterChange, joined: boolean) =>
  c.kind === "signed" ? (joined ? "Signed as a free agent" : `Signed with the ${nameOf(c.to)}`)
  : c.kind === "dfa" ? "Designated for assignment"
  : c.kind === "waiver-claim" ? (joined ? `Claimed off waivers from the ${nameOf(c.from)}` : `Claimed off waivers by the ${nameOf(c.to)}`)
  : joined ? `Acquired from the ${nameOf(c.from)}` : `Traded to the ${nameOf(c.to)}`;
const describe = (rows: (RosterChange & { p: { pid: string; n: string } })[], joined: boolean): TeamMove[] =>
  rows.map((m) => ({ id: m.p.pid, name: m.p.n, text: moveText(m, joined), date: m.date ?? null, source: m.source ?? null }));

let cachedTeams: TeamSummary[] | null = null;

export function getAllTeams(): TeamSummary[] {
  if (cachedTeams) return cachedTeams;
  const allocations = new Map(Object.keys(gmTeams).map((abbr) => [abbr, allocate(rosterOf(abbr))]));
  const leagueMean = [...allocations.values()].reduce((sum, a) => sum + a.total, 0) / allocations.size;
  const players = getAllPlayers();

  const raw = Object.entries(gmTeams).map(([abbr, info]) => {
    const alloc = allocations.get(abbr)!;
    const pay = teamPayroll[abbr];
    const moves = rosterChanges(depthPlayers, abbr, teamOf, changes);
    return {
      abbr,
      slug: teamSlug(info.name),
      name: info.name,
      league: info.league,
      division: info.division,
      projectedWar: alloc.total,
      // The same scale GM mode uses: 81 wins for an average roster, so the league adds up to a .500 record.
      projectedWins: Math.round(81 + alloc.total - leagueMean),
      warRank: 0,
      cbt2026: pay.cbt2026,
      cbt2027: pay.cbt2027 + payrollMoves(abbr),
      arrivals: describe(moves.arrivals, true),
      departures: describe(moves.departures, false),
      positions: POSITIONS.map((pos) => {
        const slot = alloc.positions[pos];
        const count = pos === "SP" ? 5 : pos === "RP" ? 3 : 1;
        // Starters who also cover relief innings are listed with the rotation only.
        const rows = pos === "RP" ? slot.rows.filter((r) => r.p.e.includes("RP")) : slot.rows;
        const order = pos === "SP" || pos === "RP" ? "war" : "pt";
        return {
          pos,
          war: slot.war,
          rank: 1 + [...allocations.values()].filter((a) => a.positions[pos].war > slot.war).length,
          leaders: [...rows].sort((a, b) => b[order] - a[order]).slice(0, count).map((r) => ({ id: r.p.pid, name: r.p.n })),
        };
      }),
      topSurplusAssets: players.filter((p) => p.team === abbr && p.surplus > 0).sort((a, b) => b.surplus - a.surplus).slice(0, 8)
        .map((p) => ({ id: p.id, name: p.name, pos: p.position, surplus: p.surplus, controlThrough: p.controlThrough })),
    };
  });
  cachedTeams = raw.sort((a, b) => b.projectedWar - a.projectedWar);
  cachedTeams.forEach((team, index) => { team.warRank = index + 1; });
  return cachedTeams;
}

export const getTeamBySlug = (slug: string) => getAllTeams().find((t) => t.slug === slug) ?? null;
export const getTeamByAbbr = (abbr: string | null | undefined) => (abbr ? getAllTeams().find((t) => t.abbr === abbr) ?? null : null);

export const teamDataMeta = { updated: rostersUpdated, payrollChecked: cbt.checked };
