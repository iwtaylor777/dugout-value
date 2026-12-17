import { POSITIONS, PITCHING, isInferredPosition } from './depth-chart.mjs';

/** Public roster consequences only. Never consults the rival's trade valuation. */
export function tradeRosterImpact(before, after, incomingIds = []) {
  const incoming = new Set(incomingIds);
  const workloads = allocation => {
    const players = new Map();
    for (const pos of POSITIONS) for (const { p, pt } of allocation.positions[pos].rows) {
      const key = p.i;
      if (!players.has(key)) players.set(key, { pid: p.pid, name: p.n, pt: 0, unit: PITCHING.includes(pos) ? 'IP' : 'PA', roles: [] });
      const row = players.get(key);
      row.pt += pt;
      row.roles.push({ pos, pt, inferred: isInferredPosition(p, pos) });
    }
    return players;
  };
  const old = workloads(before), next = workloads(after);
  const retained = new Set([...next.keys(), ...after.unused.map(p => p.i)]);
  return {
    warChange: after.total - before.total,
    positions: POSITIONS.map(pos => ({ pos, change: after.positions[pos].war - before.positions[pos].war })).sort((a,b) => b.change - a.change),
    incoming: [...next.values()].filter(row => incoming.has(row.pid)).map(row => ({ ...row, roles: row.roles.sort((a,b) => b.pt - a.pt) })),
    displaced: [...old].filter(([key,row]) => retained.has(key) && !incoming.has(row.pid) && row.pt - (next.get(key)?.pt ?? 0) >= (row.unit === 'IP' ? 10 : 40)).map(([key,row]) => ({ name: row.name, unit: row.unit, loss: row.pt - (next.get(key)?.pt ?? 0) })).sort((a,b) => b.loss - a.loss),
  };
}

/** Public, deliberately broad guidance. Never uses a seed or a private asking price. */
export function expectedMarket(row) {
  const { reference, consensus } = row.marketForecast ?? {};
  const publicForecasts = (row.marketForecast?.forecasts ?? []).filter(f => Number.isFinite(f.aav) && f.aav > 0);
  if (reference?.aav > 0 && !publicForecasts.length) publicForecasts.push(reference);
  const publicMarket = publicForecasts.length > 0;
  const term = Math.max(1, Math.round(reference?.years ?? row.years ?? 1));
  const annual = reference?.aav ?? row.aav;
  if (!Number.isFinite(annual) || annual <= 0) return { lowYears: 1, highYears: 2, lowAav: null, highAav: null, basis: 'Limited market information' };
  if (annual < 1) return { lowYears: 1, highYears: 1, lowAav: .8, highAav: 2, basis: 'Minimum-salary / depth market' };
  const step = annual >= 25 ? 5 : annual >= 6 ? 2 : 1;
  const baseLow = publicMarket ? Math.min(...publicForecasts.map(f => f.aav), annual) : annual;
  const baseHigh = publicMarket ? Math.max(...publicForecasts.map(f => f.aav), annual) : annual;
  const lowAav = Math.max(1, Math.floor(baseLow * (publicMarket ? .8 : .65) / step) * step);
  const highAav = Math.max(lowAav + step, Math.ceil(baseHigh * (publicMarket ? 1.2 : 1.4) / step) * step);
  const referenceYears = row.years ?? term;
  return { lowYears: Math.max(1, Math.min(referenceYears - 1, consensus?.minYears ?? referenceYears)), highYears: Math.min(13, Math.max(referenceYears + 1, consensus?.maxYears ?? referenceYears)), lowAav, highAav, basis: publicMarket ? 'Based on public contract forecasts' : 'Broad model-based guide; limited public forecasts' };
}

/** Public Low / Mid / High free-agent offer presets derived solely from expectedMarket(row). */
export function offerPresets(row) {
  const guidance = expectedMarket(row);
  const consensus = row.marketForecast?.consensus;
  const lowYears = Math.max(1, Math.min(13, Math.round(consensus?.minYears ?? guidance.lowYears)));
  const highYears = Math.max(lowYears, Math.min(13, Math.round(consensus?.maxYears ?? guidance.highYears)));
  const midYears = Math.max(lowYears, Math.min(highYears, Math.round((lowYears + highYears) / 2)));
  const lowAav = guidance.lowAav ?? 0.8;
  const highAav = guidance.highAav ?? 2;
  const midAav = (lowAav + highAav) / 2;
  const formatTotal = (years, aav, capAav) => {
    const raw = Math.max(years * 0.8, years * aav);
    const rounded = raw >= 10 ? Math.round(raw) : Math.round(raw * 10) / 10;
    if (capAav != null && rounded / years > capAav) {
      const capped = Math.floor(years * capAav * 10) / 10;
      return Math.max(Number((years * 0.8).toFixed(1)), capped);
    }
    return Number(rounded.toFixed(1));
  };
  const lowTotal = formatTotal(lowYears, lowAav, highAav);
  const midTotal = formatTotal(midYears, midAav, highAav);
  const highTotal = formatTotal(highYears, highAav, highAav);
  return [
    { key: 'low', label: 'Low', years: lowYears, total: lowTotal, aav: Number((lowTotal / lowYears).toFixed(2)) },
    { key: 'mid', label: 'Mid', years: midYears, total: midTotal, aav: Number((midTotal / midYears).toFixed(2)) },
    { key: 'high', label: 'High', years: highYears, total: highTotal, aav: Number((highTotal / highYears).toFixed(2)) },
  ];
}

export function prospectBrief(player) {
  return [player.pos, Number.isFinite(player.age) ? `age ${player.age}` : null, player.fv != null ? `${player.fv} FV` : null, player.eta != null ? `ETA ${player.eta}` : null].filter(Boolean).join(' · ');
}

/** Ownership is authoritative; valuation coverage is not a roster membership test. */
export function ownedRoster(ctx, owner, team) {
  const depth = new Map(ctx.players.map(player => [player.pid, player]));
  const publicRows = new Map(ctx.tracker.players.map(player => [player.id, player]));
  return [...owner].filter(([, club]) => club === team).map(([pid]) => {
    const canonical = ctx.sim.players[pid];
    const player = depth.get(pid), row = publicRows.get(pid);
    const v = canonical ?? { n: row?.name ?? player?.n ?? pid, pos: row?.pos ?? player?.e?.join('/') ?? 'Position unavailable', k: 'm', ...(row?.age != null ? { age: row.age } : {}) };
    return { pid, v, priced: !!canonical && [canonical.v20, canonical.v10, canonical.v05].every(Number.isFinite) };
  }).sort((a, b) => a.v.n.localeCompare(b.v.n));
}

export function couldFitBudget(row, available, pending = false) {
  if (pending) return true;
  if (available < .8) return false;
  const { lowAav } = expectedMarket(row);
  return lowAav == null || lowAav <= available;
}

export function alternativeRole({ selectedRole, rememberedRole, eligible = [], projectedPositions = [] }) {
  const eligibleRole = role => role && role !== 'All' && (eligible.includes(role) || (role === 'OF' && eligible.some(p => ['LF', 'CF', 'RF'].includes(p))));
  if (eligibleRole(selectedRole)) return selectedRole;
  if (eligibleRole(rememberedRole)) return rememberedRole;
  return projectedPositions[0] ?? eligible[0] ?? 'All';
}

export function isUsefulAlternative(candidate, role) {
  return candidate.gain > .05 && (role === 'All' || candidate.positions.includes(role) || (role === 'OF' && candidate.positions.some(p => ['LF', 'CF', 'RF'].includes(p))));
}

export function resultImpact(wins, playoffDelta) {
  const headline = Math.abs(wins) < .05 ? 'No change in projected wins' : `${Math.abs(wins).toFixed(1)} ${wins > 0 ? 'more' : 'fewer'} projected wins`;
  const points = playoffDelta * 100;
  const playoffs = Math.abs(points) < .05 ? 'Playoff odds unchanged' : `Playoff odds ${Math.abs(points).toFixed(1)} points ${points > 0 ? 'higher' : 'lower'}`;
  return { headline, playoffs };
}

/** Do not award a comparable letter for different constraints or an infeasible baseline. */
export function gradeContext(budget, standardBudget, startingPayroll, mode) {
  if (Math.abs(budget - standardBudget) > .01) return 'Custom-budget sandbox: results are shown without a letter grade. A larger spending limit is a different challenge.';
  if (startingPayroll > budget + .01) return 'Payroll-cut challenge: the opening roster was over budget. Standing pat is only a no-moves comparison, not a feasible plan, so no letter grade is assigned.';
  if (mode === 'rebuild') return 'Rebuilding sandbox: a one-season win score cannot fairly judge a rebuild. Compare payroll, future talent and roster changes instead of a letter grade.';
  return null;
}
