"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import data from "../../data/depth-chart.json";
import tracker from "../../data/free-agent-tracker.json";
import signingsData from "../../data/free-agent-signings.json";
import payrollData from "../../data/team-payroll.json";
import tradesData from "../../data/trades.json";
import { allocate, bestAdditions, teamsFor, rosterChanges, payrollAdjustment, payrollChange, rateAt, POSITIONS, PITCHING, isInferredPosition } from "../../../lib/depth-chart.mjs";
import type { DepthEdit as Edit, RosterChange, TradeRecord } from "../../../lib/depth-chart.mjs";
import { getPlayerHref } from "../../players/profile-links";
import { normalizeTeamParam, parseToolQuery } from "../../../lib/tool-links.mjs";

type Entry = { i: string; pid: string; n: string; t: string | null; e: string[]; k: "b" | "p"; r: number; x: number; s: string; fa?: number; cb?: number; co?: number; ex?: number; d?: number; mp?: string; fs?: Record<string, number>; rd?: number };

const players = data.players as Entry[];
const teams = data.teams as { abbr: string; name: string }[];
const { team: teamOf, freeAgents, changes } = teamsFor(players, tracker, signingsData.entries as { player: string; outcome: string; team?: string | null; date?: string; source?: string }[], tradesData.trades as TradeRecord[]);
const faRows = new Map((tracker.players as { id: string; aav?: number | null; years?: number | null; total?: number | null; basis: string }[]).map((r) => [r.id, r]));
const rosterOf = (abbr: string) => players.filter((p) => teamOf.get(p.i) === abbr);
const signedAav = new Map((signingsData.entries as { player: string; outcome: string; years?: number | null; total_musd?: number | null }[])
  .filter((s) => s.years && s.total_musd != null).map((s) => [s.player.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/gi, "").toLowerCase(), s.total_musd! / s.years!]));
const faSalary = (p: Entry) => signedAav.get(p.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/gi, "").toLowerCase()) ?? faRows.get(p.pid)?.aav ?? null;
const cbt = payrollData.cbt;
const cbtTeams = cbt.teams as Record<string, { cbt2026: number; cbt2027: number; guaranteedAav2027: number; arb2027: number }>;
const nameKey = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/gi, "").toLowerCase();
const outcomes = new Map((signingsData.entries as { player: string; outcome: string }[]).map((s) => [nameKey(s.player), s.outcome]));
const signedIds = new Set(players.filter((p) => p.fa && ["signed", "re-signed", "extension", "qo-accepted", "option-exercised", "opted-in"].includes(outcomes.get(nameKey(p.n)) ?? "")).map((p) => p.i));
const movedIds = new Set([...signedIds, ...[...changes].filter(([, c]) => c.kind !== "signed").map(([i]) => i)]);
const teamNames = new Map(teams.map((t) => [t.abbr, t.name]));
const shortDate = (d?: string) => d ? new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
const howText = (c: RosterChange, joined: boolean) => c.kind === "signed" ? (joined ? `Signed as a free agent${c.from ? ` (2026: ${c.from})` : ""}` : `Signed with ${c.to}`)
  : c.kind === "dfa" ? "Designated for assignment"
  : c.kind === "waiver-claim" ? (joined ? `Claimed off waivers from ${c.from}` : `Claimed by ${c.to}`)
  : joined ? `Acquired by trade from ${c.from}` : `Traded to ${c.to}`;
const newTag = (c: RosterChange) => c.kind === "signed" ? "signed" : c.kind === "waiver-claim" ? "claimed" : "acquired";
const money = (v: number) => `$${v.toFixed(1)}M`;
const moneyDelta = (v: number) => `${v >= 0.05 ? "+" : v <= -0.05 ? "−" : ""}$${Math.abs(v).toFixed(1)}M`;
const defaults = new Map(teams.map((t) => [t.abbr, allocate(rosterOf(t.abbr)).total]));
const freeAgentPool = players.filter((p) => freeAgents.has(p.i));
const label = (p: Entry) => p.i.endsWith("-bat") ? `${p.n} (hitting)` : p.i.endsWith("-pit") ? `${p.n} (pitching)` : p.n;
const unitName = (pos: string) => (PITCHING.includes(pos) ? "IP" : "PA");
const fmt = (v: number, d = 1) => (Math.abs(v) < 0.05 && d === 1 ? "0.0" : v.toFixed(d));
const signed = (v: number) => `${v >= 0.05 ? "+" : v <= -0.05 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const aavText = (p: Entry) => {
  const r = faRows.get(p.pid);
  if (!r || r.aav == null) return null;
  return r.aav < 1 ? "minimum deal" : `est. $${r.aav.toFixed(1)}M a year`;
};
const POS_NAMES: Record<string, string> = { C: "Catcher", "1B": "First base", "2B": "Second base", "3B": "Third base", SS: "Shortstop", LF: "Left field", CF: "Center field", RF: "Right field", DH: "Designated hitter", SP: "Starting pitchers", RP: "Relief pitchers" };

export function DepthChart() {
  const [team, setTeam] = useState("NYY");
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [removed, setRemoved] = useState<string[]>([]);
  const [added, setAdded] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRoot = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const teamChosen = useRef(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const parsed = parseToolQuery(window.location.search);
        const validTeams = new Set(teams.map((x) => x.abbr));
        const t = normalizeTeamParam(parsed.team, validTeams);
        const activeTeam = !teamChosen.current && t ? t : "NYY";
        if (!teamChosen.current && t) setTeam(t);
        const addId = parsed.add;
        if (addId) {
          const matching = players.filter((p) => p.pid === addId || p.i === addId);
          const toAdd = matching.filter((p) => teamOf.get(p.i) !== activeTeam).map((p) => p.i);
          if (toAdd.length > 0) setAdded((prev) => Array.from(new Set([...prev, ...toAdd])));
        }
      } catch { /* ignore */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const chooseTeam = (abbr: string) => {
    teamChosen.current = true;
    setTeam(abbr); setEdits({}); setRemoved([]); setAdded([]); setQuery(""); setSearchOpen(false);
    try { const u = new URL(window.location.href); u.searchParams.set("team", abbr); window.history.replaceState(null, "", u); } catch { /* ignore */ }
  };
  const reset = () => { setEdits({}); setRemoved([]); setAdded([]); };

  const roster = useMemo(() => {
    const base = rosterOf(team).filter((p) => !removed.includes(p.i));
    const extra = players.filter((p) => added.includes(p.i) && !removed.includes(p.i) && !base.some((b) => b.i === p.i));
    return [...base, ...extra];
  }, [team, removed, added]);
  const result = useMemo(() => allocate(roster, edits), [roster, edits]);
  const suggestions = useMemo(() => {
    const onRoster = new Set(roster.map((p) => p.i));
    return bestAdditions(roster, edits, freeAgentPool.filter((p) => !onRoster.has(p.i)));
  }, [roster, edits]);
  const table = useMemo(() => teams.map((t) => ({ ...t, war: t.abbr === team ? result.total : defaults.get(t.abbr)! })).sort((a, b) => b.war - a.war), [team, result.total]);
  const rank = table.findIndex((t) => t.abbr === team) + 1;
  const base = defaults.get(team)!;
  const baseRank = [...defaults.values()].filter((v) => v > base).length + 1;
  const teamName = teams.find((t) => t.abbr === team)?.name ?? team;
  const changed = Object.keys(edits).length + removed.length + added.length > 0;
  const moves = useMemo(() => rosterChanges(players, team, teamOf, changes), [team]);
  const pay = cbtTeams[team];
  const adjustment = useMemo(() => payrollAdjustment(players, team, teamOf, movedIds, faSalary), [team]);
  const base2027 = pay ? pay.cbt2027 + adjustment : null;
  const payChange = useMemo(() => payrollChange(rosterOf(team), roster, freeAgents, faSalary), [team, roster]);

  const setPt = (p: Entry, pos: string, value: string) => {
    const v = Math.max(0, Math.round(Number(value)));
    if (!Number.isFinite(v)) return;
    setEdits((e) => ({ ...e, [p.i]: { pos, pt: v } }));
  };
  const unlock = (p: Entry) => setEdits((e) => { const n = { ...e }; delete n[p.i]; return n; });
  const move = (p: Entry, to: string) => {
    if (to === "remove") { setRemoved((r) => [...r, p.i]); unlock(p); return; }
    setEdits((e) => ({ ...e, [p.i]: { ...(e[p.i] ?? {}), pos: to } }));
  };
  const add = (p: Entry) => { setRemoved((r) => r.filter((x) => x !== p.i)); setAdded((a) => (a.includes(p.i) ? a : [...a, p.i])); setQuery(""); setSearchOpen(false); };

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const onRoster = new Set(roster.map((p) => p.i));
    return players.filter((p) => !onRoster.has(p.i) && p.n.toLowerCase().includes(q)).slice(0, 8);
  }, [query, roster]);
  const removedEntries = players.filter((p) => removed.includes(p.i));

  return (
    <section className="dc">
      <div className="dc-top">
        <div className="dc-team-controls">
        <label className="dc-team">
          <span>Team</span>
          <select value={team} onChange={(e) => chooseTeam(e.target.value)}>
            {[...teams].sort((a, b) => a.name.localeCompare(b.name)).map((t) => <option key={t.abbr} value={t.abbr}>{t.name}</option>)}
          </select>
        </label>
        <button type="button" className="dc-reset" onClick={reset} disabled={!changed}>Reset roster</button>
        <p className="dc-team-note">Changes are a local scenario. Choosing another team starts fresh.</p>
        </div>
        <div className="dc-score" aria-live="polite">
          <p><strong>{fmt(result.total)}</strong><span>projected 2027 WAR</span></p>
          <p><strong>{ordinal(rank)}</strong><span>of 30 teams</span></p>
          <p><strong>{fmt(result.hit)}</strong><span>hitters</span></p>
          <p><strong>{fmt(result.pit)}</strong><span>pitchers</span></p>
          {changed && <p className="dc-change" data-direction={result.total < base ? "negative" : "positive"}><strong>{signed(result.total - base)}</strong><span>WAR vs original roster ({ordinal(baseRank)})</span></p>}
        </div>
      </div>
      <div className="dc-payroll" aria-live="polite">
        <p><span>2027 CBT payroll so far</span><strong>{base2027 != null ? money(base2027) : "—"}</strong><small>{pay ? `${money(pay.guaranteedAav2027)} in guaranteed contracts and ${money(pay.arb2027)} projected for arbitration${Math.abs(adjustment) >= 0.05 ? `, ${moneyDelta(adjustment)} for signings and departures` : ""}` : ""}</small></p>
        <p className={changed ? "dc-change" : undefined}><span>Your changes</span><strong>{changed ? moneyDelta(payChange) : "—"}</strong><small>{changed && base2027 != null ? `2027 CBT payroll ${money(base2027 + payChange)}` : "Add or remove players to see the effect on 2027"}</small></p>
        <details className="dc-payroll-history"><summary>2026 luxury-tax context <span>{pay ? money(pay.cbt2026) : "Not available"}</span></summary><p>2026 CBT payroll{pay ? ` was ${money(pay.cbt2026)}, ${money(Math.abs(pay.cbt2026 - cbt.thresholdMusd2026))} ${pay.cbt2026 > cbt.thresholdMusd2026 ? "over" : "under"} the $${cbt.thresholdMusd2026}M threshold.` : " is not available for this team."} Historical context only. The 2027 tax threshold depends on the next labor agreement.</p></details>
      </div>

      {(moves.arrivals.length > 0 || moves.departures.length > 0) && (
        <section className="dc-moves" aria-label={`${teamName} roster changes since the 2026 season`}>
          <h2>Roster changes since the season</h2>
          <div>
            <div><h3>New ({moves.arrivals.length})</h3>{moves.arrivals.length ? <ul>{moves.arrivals.map((m) => <li key={m.p.i}><strong>{m.p.n}</strong> <span>{howText(m, true)}{result.unused.some((u) => u.i === m.p.i) ? " · no projected playing time yet" : ""}{m.date ? ` · ${shortDate(m.date)}` : ""}{m.source ? <> · <a href={m.source}>source</a></> : null}</span></li>)}</ul> : <p className="dc-note">None yet.</p>}</div>
            <div><h3>Gone ({moves.departures.length})</h3>{moves.departures.length ? <ul>{moves.departures.map((m) => <li key={m.p.i}><strong>{m.p.n}</strong> <span>{howText(m, false)}{m.to ? ` (${teamNames.get(m.to) ?? m.to})` : ""}{m.date ? ` · ${shortDate(m.date)}` : ""}</span></li>)}</ul> : <p className="dc-note">None yet.</p>}</div>
          </div>
          <p className="dc-note">Reported signings, trades, waiver claims and designations for assignment. New players are highlighted in the depth chart. Unsigned free agents are not listed as departures.</p>
        </section>
      )}
      <div className="dc-layout">
        <div className="dc-main">
          <div className="dc-add" ref={searchRoot}
            onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false); }}
            onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); searchInput.current?.focus(); setSearchOpen(false); } }}>
            <label>
              <span>Add a player</span>
              <input ref={searchInput} value={query} onFocus={() => setSearchOpen(true)} onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }} placeholder="Any MLB player or free agent…" aria-describedby="dc-search-help" onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); setSearchOpen(true); requestAnimationFrame(() => searchRoot.current?.querySelector<HTMLButtonElement>(".dc-matches button")?.focus()); } }} />
            </label>
            <p id="dc-search-help" className="dc-search-help">Search by name to try a signing or trade. This does not change the real roster.</p>
            {searchOpen && query.trim().length >= 2 && (
              <ul className="dc-matches" aria-label="Player search results">
                {matches.map((p) => (
                  <li key={p.i}>
                    <button type="button" onClick={() => add(p)}>
                      <strong>{label(p)}</strong> <span>{p.e.join("/")} · {freeAgents.has(p.i) ? "free agent" : teamOf.get(p.i) ?? "—"} · {fmt(p.r * p.x / (p.k === "p" ? 180 : 600))} WAR</span>
                    </button>
                  </li>
                ))}
                {matches.length === 0 && <li className="dc-no-matches" role="status">No matching players outside this roster. Try another name.</li>}
              </ul>
            )}
          </div>

          <div className="dc-grid">
            {POSITIONS.map((pos) => {
              const slot = result.positions[pos];
              const best = suggestions.find((s) => s.positions.includes(pos));
              return (
                <article key={pos} className={`dc-card ${PITCHING.includes(pos) ? "dc-pitching" : "dc-hitting"}`} aria-labelledby={`dc-${pos}`}>
                  <header>
                    <h3 id={`dc-${pos}`}><span className="dc-pos">{pos}</span> {POS_NAMES[pos]}</h3>
                    <p><strong>{fmt(slot.war)} WAR</strong> · {Math.round(slot.filled)} / {slot.target} {unitName(pos)}</p>
                  </header>
                  <table>
                    <thead><tr><th scope="col">Player</th><th scope="col" className="num">{unitName(pos)}</th><th scope="col" className="num">WAR</th><th scope="col"><span className="dc-sr">Move</span></th></tr></thead>
                    <tbody>
                      {slot.rows.map((row) => {
                        const locked = edits[row.p.i]?.pt != null;
                        return (
                          <tr key={row.p.i} className={changes.has(row.p.i) && teamOf.get(row.p.i) === team ? "dc-new-row" : undefined}>
                            <th scope="row"><Link className="player-name-link" href={getPlayerHref(row.p.pid)}>{label(row.p)}</Link>{(() => { const c = changes.get(row.p.i); return c && teamOf.get(row.p.i) === team ? <span className="dc-tag dc-new" title={`${howText(c, true)}${c.date ? `, ${shortDate(c.date)}` : ""}`}>new · {newTag(c)}</span> : null; })()}{added.includes(row.p.i) && <span className="dc-tag">added</span>}{row.p.s !== "dv" && <span className="dc-tag" title={row.p.s === "npb" ? "NPB translation" : "No DV projection; ZiPS rate at part-time playing time"}>{row.p.s === "npb" ? "NPB" : "ZiPS"}</span>}{(() => {
                              const adj = (rateAt(row.p, pos) - row.p.r) * row.pt / 600;
                              if (Math.abs(adj) < 0.1) return null;
                              const f = row.p.fs?.[pos];
                              const why = row.p.fs && row.p.rd != null
                                ? (pos === "DH" ? `At DH he has no fielding value and a DH's positional adjustment, compared with ${row.p.rd.toFixed(1)} runs of defense per 600 PA in his 2026 role.` : `Projected fielding at ${pos}: ${f != null ? `${f > 0 ? "+" : ""}${f.toFixed(1)}` : "average"} runs a season, plus the position's adjustment, compared with ${row.p.rd.toFixed(1)} runs of defense per 600 PA in his 2026 role.`)
                                : adj > 0 ? `Projected as a ${row.p.mp ?? row.p.e[0]}; credited at ${pos} as a slightly below-average fielder` : `Projected as a ${row.p.mp ?? row.p.e[0]}; loses positional value at ${pos}`;
                              return <span className="dc-tag dc-pos-adj" title={isInferredPosition(row.p,pos) ? `${why} Assumed secondary role: capped at his best known-role rate, then reduced by 2 runs per 600 PA for the transition.` : why}>{signed(adj)} at {pos}</span>;
                            })()}{isInferredPosition(row.p,pos) && <span className="dc-tag" title="Plausible conversion, not verified experience. A transition penalty is included in WAR.">secondary role</span>}</th>
                            <td className="num">
                              <input type="number" min={0} step={PITCHING.includes(pos) ? 5 : 10} aria-label={`${label(row.p)} ${unitName(pos)} at ${pos}`} value={Math.round(row.pt)} onChange={(e) => setPt(row.p, pos, e.target.value)} className={locked ? "dc-locked" : undefined} />
                              {locked && <button type="button" className="dc-unlock" onClick={() => unlock(row.p)} aria-label={`Return ${label(row.p)} to automatic playing time`} title="Return to automatic playing time">×</button>}
                            </td>
                            <td className="num">{fmt(row.war)}</td>
                            <td>
                              <select aria-label={`Move ${label(row.p)} from ${pos}`} value="" onChange={(e) => move(row.p, e.target.value)}>
                                <option value="" disabled>Move…</option>
                                {POSITIONS.filter((x) => x !== pos && (PITCHING.includes(x) === (row.p.k === "p"))).map((x) => <option key={x} value={x}>{x}</option>)}
                                <option value="remove">Remove</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                      {slot.replacement >= 1 && <tr className="dc-repl"><th scope="row">Replacement level</th><td className="num">{Math.round(slot.replacement)}</td><td className="num">0.0</td><td /></tr>}
                    </tbody>
                  </table>
                  {slot.over >= 1 && <p className="dc-warn">{Math.round(slot.over)} {unitName(pos)} over a full season. Lower someone’s playing time.</p>}
                  {best && (
                    <p className="dc-fa">
                      <span>Best free-agent fit</span>
                      <strong>{label(best.p)}</strong> {signed(best.gain)} WAR{aavText(best.p) ? ` · ${aavText(best.p)}` : ""}
                      <button type="button" onClick={() => add(best.p)} aria-label={`Add ${label(best.p)} for ${pos}`}>Add</button>
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          {(result.unused.length > 0 || removedEntries.length > 0) && (
            <div className="dc-extra">
              {result.unused.length > 0 && (
                <details className="dc-bench-details">
                  <summary>Players without projected playing time <span>{result.unused.length}</span></summary>
                  <p><strong>No projected playing time.</strong> Their positions are full with better projections. Place one to give him time.</p>
                  <ul className="dc-bench">
                    {result.unused.map((p) => (
                      <li key={p.i} className={changes.has(p.i) && teamOf.get(p.i) === team ? "dc-new-row" : undefined}>{label(p)}{changes.has(p.i) && teamOf.get(p.i) === team && <span className="dc-tag dc-new">new · {newTag(changes.get(p.i)!)}</span>} <span>{p.e.join("/")}</span>
                        <select aria-label={`Place ${label(p)}`} value="" onChange={(e) => move(p, e.target.value)}>
                          <option value="" disabled>Place at…</option>
                          {POSITIONS.filter((x) => PITCHING.includes(x) === (p.k === "p")).map((x) => <option key={x} value={x}>{x}</option>)}
                          <option value="remove">Remove</option>
                        </select>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {removedEntries.length > 0 && (
                <p><strong>Removed:</strong> {removedEntries.map((p, i) => <span key={p.i}>{i > 0 && ", "}{label(p)} <button type="button" className="dc-link" onClick={() => setRemoved((r) => r.filter((x) => x !== p.i))}>restore</button></span>)}</p>
              )}
            </div>
          )}
        </div>

        <aside className="dc-side">
          <section aria-labelledby="dc-fa-heading">
            <h2 id="dc-fa-heading">Free agents who add the most</h2>
            <p className="dc-note">Projected WAR added to {teamName} after replacing existing playing time. These are roster scenarios, not reports of availability.</p>
            <ol className="dc-fa-list">
              {suggestions.slice(0, 5).map((s) => (
                <li key={s.p.i}>
                  <div><strong>{label(s.p)}</strong><span>{s.positions.join(", ")}{aavText(s.p) ? ` · ${aavText(s.p)}` : ""}</span></div>
                  <b>{signed(s.gain)}</b>
                  <button type="button" onClick={() => add(s.p)} aria-label={`Add ${label(s.p)}`}>Add</button>
                </li>
              ))}
            </ol>
            {suggestions.length > 5 && <details className="dc-more-fits"><summary>More free-agent fits</summary><ol className="dc-fa-list" start={6}>{suggestions.slice(5, 10).map((s) => <li key={s.p.i}><div><strong>{label(s.p)}</strong><span>{s.positions.join(", ")}{aavText(s.p) ? ` · ${aavText(s.p)}` : ""}</span></div><b>{signed(s.gain)}</b><button type="button" onClick={() => add(s.p)} aria-label={`Add ${label(s.p)}`}>Add</button></li>)}</ol></details>}
          </section>
          <details className="dc-league">
            <summary>All 30 teams <span>Projected 2027 WAR</span></summary>
            <ol className="dc-rank">
              {table.map((t, i) => (
                <li key={t.abbr} className={t.abbr === team ? "dc-current" : undefined}>
                  <span>{i + 1}</span>
                  <button type="button" onClick={() => chooseTeam(t.abbr)}>{t.name}</button>
                  <b>{fmt(t.war)}</b>
                </li>
              ))}
            </ol>
            <p className="dc-note">Other teams are shown at their defaults.</p>
          </details>
        </aside>
      </div>
    </section>
  );
}
