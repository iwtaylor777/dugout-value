"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { parkPlayers } from "../park-fit/data";
import data from "../../data/free-agent-tracker.json";
import signingsData from "../../data/free-agent-signings.json";
import { signedContractGap } from "../../../lib/free-agent-signing-gap.mjs";
import { compareTableValues } from "../../../lib/table-sort.mjs";
import { getPlayerHref } from "../../players/profile-links";
import { normalizeTeamParam, parseToolQuery } from "../../../lib/tool-links.mjs";

const parkPlayerIds = new Set(parkPlayers.map(player => `mlb-${player.id}`));

type ContractValue = { years: number; total: number; aav: number };
type Player = {
  name: string; id: string; pos: string; team: string | null; age: number; role: string; fwar2026: number | null; option: string | null;
  basis: "scored" | "live" | "none"; rank?: number; war2027?: number | null; warPath?: Record<string, number | null>;
  years?: number | null; total?: number | null; aav?: number | null; market: "expected" | "option" | "stays" | "qo" | "unmodeled"; flag: string | null; source?: string;
  publishedForecast?: { date: string; years: number; total: number; aav: number; war2027: number; flag?: string | null } | null;
  marketForecast?: {
    forecasts: (ContractValue & { label: string; url: string })[];
    consensus: { total: number; minYears: number; maxYears: number; sourceCount: number; singleSource: string | null } | null;
    alternateValues: ContractValue[];
  } | null;
};
type Outcome = "signed" | "re-signed" | "extension" | "qo-accepted" | "option-exercised" | "option-declined" | "opted-out" | "opted-in" | "retired";
type Signing = { player: string; outcome: Outcome; team?: string | null; years?: number | null; total_musd?: number | null; opt_out_after?: number; date: string; source?: string };
type Status = "available" | "signed" | "pending" | "all";
type Sort = "total" | "marketTotal" | "aav" | "war2027" | "war5" | "fwar" | "age" | "name" | "status";
type Direction = "ascending" | "descending";
const SORT_LABELS: Record<Sort, string> = { total: "Model value", marketTotal: "Market forecasts", aav: "Model AAV", war2027: "DV WAR 2027", war5: "DV WAR 2027–31", fwar: "fWAR 2026", age: "Age", name: "Player", status: "Status" };

const players = data.players as Player[];
const signings = (signingsData.entries ?? []) as Signing[];
const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/gi, "").toLowerCase();
const outcomes = new Map(signings.map((s) => [key(s.player), s]));
const qoInfo = signingsData.qualifying_offers;
const qualifyingOffers = new Map(qoInfo.players.map((o) => [key(o.player), o]));
const qoAmount = `$${qoInfo.amount_musd}M`;
const qoDeadline = new Date(qoInfo.respond_by + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const OFF_MARKET: Outcome[] = ["signed", "re-signed", "extension", "qo-accepted", "option-exercised", "opted-in", "retired"];
const ON_MARKET: Outcome[] = ["option-declined", "opted-out"];
// Only contracts negotiated on the open market are compared with our estimates.
const MARKET_DEALS: Outcome[] = ["signed", "re-signed", "extension"];
const outcomeLabel: Record<Outcome, string> = {
  signed: "Signed", "re-signed": "Re-signed", extension: "Extended", "qo-accepted": "Accepted QO", "option-exercised": "Option exercised",
  "option-declined": "Option declined", "opted-out": "Opted out", "opted-in": "Stayed (opted in)", retired: "Retired",
};
const POS_GROUPS = ["All", "C", "1B", "2B", "3B", "SS", "OF", "DH", "SP", "RP"] as const;
const inGroup = (pos: string, g: string) => g === "All" || (g === "OF" ? ["LF", "CF", "RF", "OF"].includes(pos) : pos === g);
const war5 = (p: Player) => p.warPath && Object.values(p.warPath).some((v) => v != null) ? Object.values(p.warPath).reduce<number>((a, b) => a + (b ?? 0), 0) : null;
const fmt = (v: number | null | undefined, d = 1) => v == null ? "—" : v.toFixed(d);
const money = (v: number | null | undefined) => v == null ? "—" : `$${v >= 100 ? v.toFixed(0) : v.toFixed(1)}M`;
const marketMoney = (v: number) => `$${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}M`;
const signedNum = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v) >= 100 ? Math.abs(v).toFixed(0) : Math.abs(v).toFixed(1)}`;
const yrs = (n: number) => `${n} yr${n === 1 ? "" : "s"}`;

function stateOf(p: Player): { status: Exclude<Status, "all">; signing?: Signing } {
  const s = outcomes.get(key(p.name));
  if (s && OFF_MARKET.includes(s.outcome)) return { status: "signed", signing: s };
  if (s && ON_MARKET.includes(s.outcome)) return { status: "available", signing: s };
  if (qualifyingOffers.get(key(p.name))?.status === "pending") return { status: "pending" };
  if (qualifyingOffers.has(key(p.name))) return { status: "available" };
  if (p.market === "option" || p.market === "stays" || p.market === "qo") return { status: "pending" };
  return { status: "available" };
}
const pendingLabel = (p: Player) => p.market === "option" ? "Option likely exercised" : p.market === "stays" ? "Likely stays under contract" : p.market === "qo" ? "Expected to accept QO" : "";
const qoStatus = (p: Player) => qualifyingOffers.get(key(p.name))?.status;
const qoPendingLabel = (p: Player) => `${qoAmount} offer from ${p.team} · decision due ${qoDeadline}${p.market === "qo" ? " · we expect him to accept" : ""}`;
const statusText = (p: Player) => {
  const { status, signing } = stateOf(p);
  return signing ? outcomeLabel[signing.outcome] : qoStatus(p) === "pending" ? "QO pending" : status === "pending" ? "Decision pending" : p.market === "unmodeled" ? "Not estimated" : "Available";
};

export function FreeAgentTracker() {
  const [status, setStatus] = useState<Status>("all");
  const [group, setGroup] = useState<string>("All");
  const [sort, setSort] = useState<Sort>("total");
  const [direction, setDirection] = useState<Direction>("descending");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const { fa, player, team } = parseToolQuery(window.location.search);
        const targetId = fa ?? player;
        if (targetId) {
          const match = players.find((p) => p.id === targetId || p.id === `mlb-${targetId}`);
          if (match) {
            setStatus("all");
            setGroup("All");
            setQuery(match.name);
          }
          return;
        }
        if (team) {
          const validTeams = new Set(players.map((p) => p.team).filter((t): t is string => Boolean(t)));
          const normalizedTeam = normalizeTeamParam(team, validTeams);
          if (normalizedTeam) {
            setStatus("all");
            setGroup("All");
            setQuery(normalizedTeam);
          }
        }
      } catch { /* ignore */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const filtered = status !== "all" || group !== "All" || Boolean(query.trim());
  const clearFilters = () => { setStatus("all"); setGroup("All"); setQuery(""); };
  const sortBy = (field: Sort) => {
    setDirection(sort === field ? direction === "ascending" ? "descending" : "ascending" : ["name", "age", "status"].includes(field) ? "ascending" : "descending");
    setSort(field);
  };
  const sortHeader = (field: Sort, numeric = true) => <th scope="col" className={numeric ? "num" : undefined} aria-sort={sort === field ? direction : "none"}>
    <button type="button" onClick={() => sortBy(field)} aria-label={`Sort by ${SORT_LABELS[field]}`}>
      {SORT_LABELS[field]} <span aria-hidden="true">{sort === field ? direction === "ascending" ? "↑" : "↓" : "↕"}</span>
    </button>
  </th>;
  const counts = useMemo(() => {
    const c = { available: 0, signed: 0, pending: 0, all: players.length };
    for (const p of players) c[stateOf(p).status]++;
    return c;
  }, []);
  const rows = useMemo(() => {
    const q = key(query);
    const list = players.filter((p) => inGroup(p.pos, group) && (status === "all" || stateOf(p).status === status) && (!q || key(`${p.name}${p.team ?? ""}${p.pos}`).includes(q)));
    const value: Record<Sort, (p: Player) => string | number | null | undefined> = {
      total: (p) => p.total, marketTotal: (p) => p.marketForecast?.consensus?.total, aav: (p) => p.aav, war2027: (p) => p.war2027,
      war5, fwar: (p) => p.fwar2026, age: (p) => p.age, name: (p) => p.name, status: statusText,
    };
    return [...list].sort((a, b) => compareTableValues(value[sort](a), value[sort](b), direction) || a.name.localeCompare(b.name));
  }, [status, group, sort, direction, query]);
  const signedRows = players.map((p) => ({ p, s: stateOf(p).signing })).filter((x) => x.s && x.s.total_musd != null && x.p.publishedForecast && MARKET_DEALS.includes(x.s.outcome));

  return (
    <section className="dv-war-board fa-board">
      <div className="fa-summary" aria-label="Class summary">
        <p className="fa-count-all"><strong>{counts.all}</strong><span>in the whole class</span></p>
        <p className="fa-count-available"><strong>{counts.available}</strong><span>available or expected</span></p>
        <p className="fa-count-signed"><strong>{counts.signed}</strong><span>signed / off market</span></p>
        <p className="fa-count-pending"><strong>{counts.pending}</strong><span>decisions pending</span></p>
      </div>
      <div className="dv-war-controls fa-controls">
        <label>
          <span>Find a player</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, team or position…" />
        </label>
        <label>
          <span>Show</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            <option value="all">Whole class</option>
            <option value="available">Available</option>
            <option value="signed">Off market</option>
            <option value="pending">Pending</option>
          </select>
        </label>
        <label>
          <span>Position</span>
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            {POS_GROUPS.map((g) => <option key={g} value={g}>{g === "All" ? "All positions" : g}</option>)}
          </select>
        </label>
      </div>
      <div className="fa-results-bar"><p role="status"><strong>{rows.length} {rows.length === 1 ? "player" : "players"}</strong> · {SORT_LABELS[sort]}, {sort === "name" || sort === "status" ? direction === "ascending" ? "A to Z" : "Z to A" : direction === "ascending" ? "low to high" : "high to low"}</p>{filtered && <button type="button" onClick={clearFilters}>Clear filters</button>}<span>Click a column to sort. Scroll sideways for more.</span></div>
      <div className="article-table-wrap" tabIndex={0} role="region" aria-label="Free-agent tracker">
        <table className="fa-table">
          <caption>Current DV production values at the terms shown and an average of available editorial market forecasts. AAV is average annual value.</caption>
          <thead>
            <tr>
              {sortHeader("name", false)}{sortHeader("fwar")}{sortHeader("war2027")}{sortHeader("war5")}{sortHeader("total")}{sortHeader("aav")}{sortHeader("marketTotal")}{sortHeader("age")}{sortHeader("status", false)}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className="fa-empty">{status === "signed" && counts.signed === 0 ? "No signings have been recorded yet." : "No players match these filters."} <button type="button" onClick={clearFilters}>Show the whole class</button></td></tr>}
            {rows.map((p) => {
              const st = stateOf(p), s = st.signing, w5 = war5(p);
              const market = p.marketForecast;
              const consensus = market?.consensus;
              const values = p.total != null && p.years != null && p.aav != null
                ? [{ years: p.years, total: p.total, aav: p.aav }, ...(market?.alternateValues ?? [])]
                : [];
              const isMarketDeal = s != null && MARKET_DEALS.includes(s.outcome);
              const diff = isMarketDeal ? signedContractGap(s, values) : null;
              return (
                <tr key={p.id} className={st.status === "signed" ? "fa-signed" : st.status === "pending" ? "fa-pending" : undefined}>
                  <th scope="row">
                    <Link className="player-name-link" href={getPlayerHref(p.id)}>{p.name}</Link>
                    <small className="dv-war-sub">{p.pos} · {p.team ?? "—"}</small>
                    {parkPlayerIds.has(p.id) && <Link className="fa-park-link" href={`/tools/park-fit?p=${p.id.slice(4)}`}>Ballpark fit<span className="sr-only"> for {p.name}</span></Link>}
                    {(p.flag || p.option || p.publishedForecast) && <details className="fa-player-note"><summary>Player note</summary>{p.option && <p>{p.option}</p>}{p.flag && <p>{p.flag}</p>}{p.publishedForecast && <><p>October 29 forecast: {yrs(p.publishedForecast.years)}, {money(p.publishedForecast.total)}. Preserved for scoring; the table uses current projections.</p>{p.publishedForecast.flag && p.publishedForecast.flag !== p.flag && <p>Original note: {p.publishedForecast.flag}</p>}</>}</details>}
                  </th>
                  <td className="num">{fmt(p.fwar2026)}</td>
                  <td className="num"><strong>{fmt(p.war2027)}</strong></td>
                  <td className="num">{fmt(w5)}</td>
                  <td className="num fa-estimate">{values.length ? values.map(value => (
                    <div key={value.years} className="fa-term">
                      {value.aav < 1 ? "Minimum" : money(value.total)}
                      {(value.aav >= 1 || values.length > 1) && <small className="dv-war-sub">{yrs(value.years)}</small>}
                    </div>
                  )) : "—"}</td>
                  <td className="num">{values.length ? values.map(value => (
                    <div key={value.years} className="fa-term">
                      {value.aav < 1 ? "<$1M" : money(value.aav)}
                      {values.length > 1 && <small className="dv-war-sub">{yrs(value.years)}</small>}
                    </div>
                  )) : "—"}</td>
                  <td className="num fa-market-estimate">
                    {consensus ? (() => {
                      const modelGap = p.total != null ? p.total - consensus.total : null;
                      const gapPct = modelGap != null && consensus.total > 0 ? Math.abs(modelGap) / consensus.total : 0;
                      const tone = modelGap == null || gapPct < 0.05 ? "neutral" : modelGap > 0 ? "higher" : "lower";
                      return <>
                        <strong>{marketMoney(consensus.total)}</strong>
                        <small className="dv-war-sub">
                          {consensus.minYears === consensus.maxYears ? yrs(consensus.minYears) : `${consensus.minYears}–${consensus.maxYears} yrs`}
                          {" · "}{consensus.singleSource ?? `${consensus.sourceCount} sources`}
                        </small>
                        {modelGap != null && Math.abs(modelGap) >= 1 && (
                          <span className={`fa-market-delta fa-market-delta-${tone}`}>
                            Model {signedNum(modelGap)}M
                          </span>
                        )}
                      </>;
                    })() : "—"}
                    {market && <details className="fa-player-note">
                      <summary>Sources</summary>
                      {market.forecasts.map(f => <p key={f.label}><a href={f.url}>{f.label}</a> · {yrs(f.years)}, {marketMoney(f.total)} ({money(f.aav)} a year).</p>)}
                    </details>}
                  </td>
                  <td className="num">{p.age}</td>
                  <td className="fa-status">
                    {s ? (
                      <>
                        <strong className={`fa-status-chip ${st.status}`}>{outcomeLabel[s.outcome]}</strong>
                        {s.team && <> · {s.team}</>}
                        {s.total_musd != null && s.years != null && <small className="dv-war-sub">{yrs(s.years)}, {money(s.total_musd)}{diff != null ? <> · <span className={diff >= 0 ? "fa-over" : "fa-under"}>{signedNum(diff)}M vs {yrs(s.years)} model value</span></> : isMarketDeal ? " · No model value for this term" : null}</small>}
                        {s.opt_out_after != null && <small className="dv-war-sub">Player opt-out after {s.opt_out_after}</small>}
                      </>
                    ) : qoStatus(p) === "pending" ? <><span className="fa-status-chip pending">QO pending</span><small className="dv-war-sub">{qoPendingLabel(p)}</small></>
                      : qoStatus(p) === "rejected" ? <><span className="fa-status-chip available">Available</span><small className="dv-war-sub">Rejected {qoAmount} QO from {p.team}</small></>
                      : st.status === "pending" ? <><span className="fa-status-chip pending">Decision pending</span><small className="dv-war-sub">{pendingLabel(p)}</small></>
                      : p.market === "unmodeled" ? <span className="fa-status-chip unmodeled">Not estimated</span>
                      : <span className="fa-status-chip available">Available</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="fa-updated">Signings checked {new Date(signingsData.updated + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}. Estimates built {new Date(data.meta.built + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })} with {data.meta.projections}.</p>
      <p className="fa-updated">Market forecasts captured {new Date(data.meta.marketAsOf + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}. The market column averages the two editorial guarantees where both are available. Open Sources for the individual forecasts and the FanGraphs crowd estimate.</p>
      <p className="fa-updated">Signed contracts are compared with DV production value over the same guaranteed term. Player opt-outs can change the value to the signing team.</p>
      {signedRows.length > 0 && <p className="fa-updated">Recorded contracts total {signedNum(signedRows.reduce((a, x) => a + (x.s!.total_musd! - x.p.publishedForecast!.total), 0))} million dollars versus the original October 29 forecasts, across {signedRows.length} originally forecast players.</p>}
    </section>
  );
}
