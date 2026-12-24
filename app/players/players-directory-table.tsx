"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { filterDirectoryPlayers } from "../../lib/site-search.mjs";

export type DirectoryRow = {
  id: string;
  slug: string;
  name: string;
  team: string | null;
  teamName: string;
  position: string;
  war2027: number | null;
  surplusFormatted: string;
  controlLabel: string;
  isFreeAgent: boolean;
};

type PlayersDirectoryTableProps = {
  rows: DirectoryRow[];
  teams: { abbr: string; name: string }[];
  positions: string[];
};

export function PlayersDirectoryTable({ rows, teams, positions }: PlayersDirectoryTableProps) {
  const [query, setQuery] = useState("");
  const [team, setTeam] = useState("ALL");
  const [position, setPosition] = useState("ALL");

  const filtered = useMemo(
    () => filterDirectoryPlayers(rows, { query, team, position }),
    [rows, query, team, position],
  );

  const hasActiveFilters = query.trim().length > 0 || team !== "ALL" || position !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setTeam("ALL");
    setPosition("ALL");
  };

  return (
    <div className="directory-board">
      <div className="directory-controls" role="search" aria-label="Filter player directory">
        <label>
          <span>Search players</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, team, or position…"
            autoComplete="off"
          />
        </label>
        <label>
          <span>Team</span>
          <select value={team} onChange={(event) => setTeam(event.target.value)}>
            <option value="ALL">All teams</option>
            {teams.map((t) => (
              <option key={t.abbr} value={t.abbr}>
                {t.abbr} · {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Position</span>
          <select value={position} onChange={(event) => setPosition(event.target.value)}>
            <option value="ALL">All positions</option>
            {positions.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="directory-meta">
        <p aria-live="polite">
          Showing <strong>{filtered.length}</strong> of {rows.length} players
        </p>
        {hasActiveFilters && (
          <button type="button" className="directory-reset" onClick={resetFilters}>
            Reset filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="directory-empty" role="status">
          <p>No players match your current filters.</p>
          <button type="button" className="directory-reset" onClick={resetFilters}>
            Reset filters
          </button>
        </div>
      ) : (
        <div className="article-table-wrap row-links">
          <table>
            <thead>
              <tr>
                <th scope="col">Player</th>
                <th scope="col">Team</th>
                <th scope="col">Position</th>
                <th scope="col" className="num">2027 WAR</th>
                <th scope="col" className="num">Surplus value</th>
                <th scope="col" className="num">Controlled through</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <th scope="row"><Link href={`/players/${p.slug}`}>{p.name}</Link></th>
                  <td>{p.teamName}</td>
                  <td>{p.position}</td>
                  <td className="num">{p.war2027 != null ? p.war2027.toFixed(1) : "—"}</td>
                  <td className="num">{p.surplusFormatted}</td>
                  <td className="num">{p.controlLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
