"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import data from "../../data/dv-war-hitters.json";
import { getPlayerHref } from "../../players/profile-links";
import { normalizeTeamParam, parseToolQuery } from "../../../lib/tool-links.mjs";

type Row = { id: number; name: string; team: string; pos: string; pa: number; fwar: number; dvwar: number; bip: number };
type Sort = "dvwar" | "diff" | "gain" | "fwar";
const seasons = data.seasons as Record<string, Row[]>;
const years = Object.keys(seasons).sort().reverse();
const signed = (v: number) => {
  const magnitude = Math.abs(v).toFixed(1);
  return Number(magnitude) === 0 ? "0.0" : `${v > 0 ? "+" : "−"}${magnitude}`;
};

export function DvWarLeaderboard() {
  const [year, setYear] = useState(years[0]);
  const [sort, setSort] = useState<Sort>("dvwar");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const { player, team } = parseToolQuery(window.location.search);
        if (player) {
          const mlbam = player.startsWith("mlb-") ? player.slice(4) : player;
          for (const y of years) {
            const match = seasons[y].find((r) => String(r.id) === mlbam);
            if (match) {
              setYear(y);
              setQuery(match.name);
              return;
            }
          }
          return;
        }
        if (team) {
          const validTeams = new Set(seasons[years[0]].map((r) => r.team));
          const normalizedTeam = normalizeTeamParam(team, validTeams);
          if (normalizedTeam) setQuery(normalizedTeam);
        }
      } catch { /* ignore */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = seasons[year].filter((r) => !q || `${r.name} ${r.team} ${r.pos}`.toLowerCase().includes(q));
    const diff = (r: Row) => r.dvwar - r.fwar;
    return [...list].sort((a, b) =>
      sort === "dvwar" ? b.dvwar - a.dvwar : sort === "fwar" ? b.fwar - a.fwar : sort === "gain" ? diff(b) - diff(a) : diff(a) - diff(b),
    );
  }, [year, sort, query]);
  return (
    <section className="dv-war-board">
      <div className="dv-war-controls">
        <label>
          <span>Season</span>
          <select value={year} onChange={(e) => setYear(e.target.value)}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label>
          <span>Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="dvwar">DV WAR</option>
            <option value="fwar">fWAR</option>
            <option value="gain">Gains most vs fWAR</option>
            <option value="diff">Loses most vs fWAR</option>
          </select>
        </label>
        <label>
          <span>Find a player</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, team or position…" />
        </label>
      </div>
      <div className="article-table-wrap" tabIndex={0} role="region" aria-label={`DV WAR leaderboard, ${year}`}>
        <table>
          <caption>{year} hitters with 300+ PA · {rows.length} players</caption>
          <thead>
            <tr>
              <th scope="col" className="num">#</th>
              <th scope="col">Player</th>
              <th scope="col" className="num">PA</th>
              <th scope="col" className="num">DV WAR</th>
              <th scope="col" className="num">fWAR</th>
              <th scope="col" className="num">Difference</th>
              <th scope="col" className="num">Balls in play</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td className="num">{i + 1}</td>
                <th scope="row"><Link className="player-name-link" href={getPlayerHref(`mlb-${r.id}`)}>{r.name}</Link><small className="dv-war-sub">{r.team} · {r.pos}</small></th>
                <td className="num">{r.pa}</td>
                <td className="num"><strong>{r.dvwar.toFixed(1)}</strong></td>
                <td className="num">{r.fwar.toFixed(1)}</td>
                <td className="num">{signed(r.dvwar - r.fwar)}</td>
                <td className="num">{signed(r.bip)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
