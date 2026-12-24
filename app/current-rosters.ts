import data from "./data/depth-chart.json";
import tracker from "./data/free-agent-tracker.json";
import signingsData from "./data/free-agent-signings.json";
import payrollData from "./data/team-payroll.json";
import tradesData from "./data/trades.json";
import { payrollAdjustment, teamsFor } from "../lib/depth-chart.mjs";
import type { TradeRecord } from "../lib/depth-chart.mjs";

/**
 * Who is on each team today: the end-of-season rosters with every reported signing, option decision, trade and waiver
 * claim applied. The depth chart tool, the team pages and the player pages all read from here.
 */
export type DepthPlayer = { i: string; pid: string; n: string; t: string | null; e: string[]; k: "b" | "p"; r: number; x: number; s: string; fa?: number; cb?: number; co?: number; ex?: number; d?: number; mp?: string; fs?: Record<string, number>; rd?: number };
export type SigningOutcome = "signed" | "re-signed" | "extension" | "qo-accepted" | "option-exercised" | "option-declined" | "opted-out" | "opted-in" | "retired";
export type Signing = { player: string; outcome: SigningOutcome; team?: string | null; years?: number | null; total_musd?: number | null; date?: string; source?: string };

export const nameKey = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/gi, "").toLowerCase();

export const depthPlayers = data.players as DepthPlayer[];
export const depthTeams = data.teams as { abbr: string; name: string }[];
export const trades = tradesData.trades as TradeRecord[];
const signings = signingsData.entries as Signing[];
export const signingByName = new Map(signings.map((s) => [nameKey(s.player), s]));
/** Last day the signings and trades were checked. */
export const rostersUpdated = [signingsData.updated, tradesData.updated].sort().at(-1)!;

export const { team: teamOf, freeAgents, changes } = teamsFor(depthPlayers, tracker, signings, trades);
export const rosterOf = (abbr: string) => depthPlayers.filter((p) => teamOf.get(p.i) === abbr);

const trackerRows = new Map((tracker.players as { id: string; aav?: number | null }[]).map((r) => [r.id, r]));
/** A free agent's yearly salary: his signed average once reported, otherwise the site's estimate. */
export const faSalary = (p: DepthPlayer) => {
  const s = signingByName.get(nameKey(p.n));
  if (s?.years && s.total_musd != null) return s.total_musd / s.years;
  return trackerRows.get(p.pid)?.aav ?? null;
};
const STAYED: SigningOutcome[] = ["signed", "re-signed", "extension", "qo-accepted", "option-exercised", "opted-in"];
const movedIds = new Set([
  ...depthPlayers.filter((p) => p.fa && STAYED.includes(signingByName.get(nameKey(p.n))?.outcome as SigningOutcome)).map((p) => p.i),
  ...[...changes].filter(([, c]) => c.kind !== "signed").map(([i]) => i),
]);
export const payrollMoves = (abbr: string) => payrollAdjustment(depthPlayers, abbr, teamOf, movedIds, faSalary);
type TeamPayroll = { cbt2026: number; cbt2027: number; guaranteedAav2027: number; arb2027: number };
export const cbt = payrollData.cbt;
export const teamPayroll = cbt.teams as Record<string, TeamPayroll>;
