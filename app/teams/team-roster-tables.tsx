"use client";

import { useState } from "react";
import Link from "next/link";

const INITIAL_ROSTER_LIMIT = 8;

const money = (v: number) =>
  `${v < 0 ? "−" : ""}$${Math.abs(v) >= 100 ? Math.abs(v).toFixed(0) : Math.abs(v).toFixed(1)}M`;

export type TeamWarRow = {
  id: string;
  name: string;
  pos: string;
  war2027: number;
  playerSlug: string | null;
};

export type TeamSurplusRow = {
  id: string;
  name: string;
  pos: string;
  surplus: number;
  controlThrough: number | null;
  playerSlug: string | null;
};

export function TeamWarTable({ rows }: { rows: TeamWarRow[] }) {
  const [expanded, setExpanded] = useState(false);
  const visibleRows = expanded ? rows : rows.slice(0, INITIAL_ROSTER_LIMIT);

  return (
    <div className="team-roster-table-block">
      <div className="article-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Player</th>
              <th scope="col">Pos</th>
              <th scope="col" className="num">2027 projected WAR</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((p) => (
              <tr key={p.id}>
                <th scope="row">
                  {p.playerSlug ? <Link href={`/players/${p.playerSlug}`}>{p.name}</Link> : p.name}
                </th>
                <td>{p.pos}</td>
                <td className="num"><strong>{p.war2027.toFixed(1)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > INITIAL_ROSTER_LIMIT && (
        <div className="roster-expand-bar">
          <p role="status">
            Showing {visibleRows.length} of {rows.length} projected contributors
          </p>
          <button
            type="button"
            className="roster-expand-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded
              ? `Show top ${INITIAL_ROSTER_LIMIT}`
              : `Show full roster (${rows.length} players)`}
          </button>
        </div>
      )}
    </div>
  );
}

export function TeamSurplusTable({ rows }: { rows: TeamSurplusRow[] }) {
  const [expanded, setExpanded] = useState(false);
  const visibleRows = expanded ? rows : rows.slice(0, INITIAL_ROSTER_LIMIT);

  return (
    <div className="team-roster-table-block">
      <div className="article-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Player</th>
              <th scope="col">Position</th>
              <th scope="col" className="num">Controlled through</th>
              <th scope="col" className="num"><Link href="/methods/surplus-value">Surplus value</Link></th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((p) => (
              <tr key={p.id}>
                <th scope="row">
                  {p.playerSlug ? <Link href={`/players/${p.playerSlug}`}>{p.name}</Link> : p.name}
                </th>
                <td>{p.pos}</td>
                <td className="num">{p.controlThrough ?? "—"}</td>
                <td className="num"><strong>{money(p.surplus)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > INITIAL_ROSTER_LIMIT && (
        <div className="roster-expand-bar">
          <p role="status">
            Showing {visibleRows.length} of {rows.length} organization assets
          </p>
          <button
            type="button"
            className="roster-expand-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded
              ? `Show top ${INITIAL_ROSTER_LIMIT}`
              : `Show full roster (${rows.length} players)`}
          </button>
        </div>
      )}
    </div>
  );
}
