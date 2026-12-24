"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { compareTableValues } from "../../lib/table-sort.mjs";
import {
  DEFAULT_PAGE_SIZE,
  matchesPositionGroup,
  paginateItems,
  RANKING_POSITION_GROUPS,
  type PageSizeOption,
  type RankingPositionGroup,
} from "../../lib/leaderboard-pagination.mjs";
import { PageSizeSelector, PaginationBar } from "../components/pagination-bar";

export type DirectoryRow = {
  slug: string;
  id: string;
  name: string;
  team: string | null;
  teamSlug: string | null;
  position: string;
  kind: string;
  war2027: number | null;
  surplus: number | null;
  controlThrough: number | null;
  isFreeAgent: boolean;
};

type SortField = "name" | "team" | "position" | "war2027" | "surplus" | "controlThrough";
type SortDirection = "ascending" | "descending";

const SORT_LABELS: Record<SortField, string> = {
  name: "Player",
  team: "Team",
  position: "Pos",
  war2027: "2027 WAR",
  surplus: "Est. surplus",
  controlThrough: "Control / status",
};

const money = (value: number) =>
  `${value < 0 ? "−" : ""}$${Math.abs(value) >= 100 ? Math.abs(value).toFixed(0) : Math.abs(value).toFixed(1)}M`;

export function PlayerDirectoryTable({ players }: { players: DirectoryRow[] }) {
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<RankingPositionGroup>("ALL");
  const [sortField, setSortField] = useState<SortField>("surplus");
  const [sortDirection, setSortDirection] = useState<SortDirection>("descending");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSizeOption>(DEFAULT_PAGE_SIZE);

  const filtered = Boolean(query.trim() || position !== "ALL");

  const clearFilters = () => {
    setQuery("");
    setPosition("ALL");
    setPage(1);
  };

  const sortBy = (field: SortField) => {
    const defaultDirection: SortDirection =
      field === "name" || field === "team" || field === "position" ? "ascending" : "descending";
    setSortDirection((current) =>
      sortField === field
        ? current === "ascending"
          ? "descending"
          : "ascending"
        : defaultDirection,
    );
    setSortField(field);
    setPage(1);
  };

  const sortedPlayers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sortValue = (p: DirectoryRow): string | number | null => {
      if (sortField === "name") return p.name;
      if (sortField === "team") return p.team;
      if (sortField === "position") return p.position;
      if (sortField === "war2027") return p.war2027;
      if (sortField === "controlThrough") return p.isFreeAgent ? 0 : p.controlThrough;
      return p.surplus;
    };

    return players
      .filter((p) => matchesPositionGroup(p, position))
      .filter((p) =>
        q ? `${p.name} ${p.team ?? ""} ${p.position} ${p.kind}`.toLowerCase().includes(q) : true,
      )
      .sort(
        (a, b) =>
          compareTableValues(sortValue(a), sortValue(b), sortDirection) ||
          a.name.localeCompare(b.name),
      );
  }, [players, position, query, sortDirection, sortField]);

  const paginated = useMemo(
    () => paginateItems(sortedPlayers, page, pageSize),
    [sortedPlayers, page, pageSize],
  );

  const renderSortHeader = (field: SortField, numeric = false) => {
    const active = sortField === field;
    return (
      <th
        scope="col"
        className={numeric ? "num" : undefined}
        aria-sort={active ? sortDirection : "none"}
      >
        <button
          type="button"
          className={`sort-header-button${numeric ? " is-numeric" : ""}${active ? " is-active" : ""}`}
          aria-label={`Sort by ${SORT_LABELS[field]}`}
          onClick={() => sortBy(field)}
        >
          <span>{SORT_LABELS[field]}</span>
          <span className="sort-indicator" aria-hidden="true">
            {active ? (sortDirection === "ascending" ? "↑" : "↓") : "↕"}
          </span>
        </button>
      </th>
    );
  };

  return (
    <div className="player-directory-board">
      <div className="directory-controls">
        <label>
          <span>Find a player</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Name, team, or position…"
          />
        </label>
        <label>
          <span>Position</span>
          <select
            value={position}
            onChange={(event) => {
              setPosition(event.target.value as RankingPositionGroup);
              setPage(1);
            }}
          >
            {RANKING_POSITION_GROUPS.map((group) => (
              <option key={group} value={group}>
                {group === "ALL" ? "All positions" : group}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="directory-results-bar">
        <p role="status">
          <strong>
            {paginated.totalItems > 0
              ? `Showing ${paginated.startRow.toLocaleString("en-US")}–${paginated.endRow.toLocaleString("en-US")} of ${paginated.totalItems.toLocaleString("en-US")} ${paginated.totalItems === 1 ? "player" : "players"}`
              : "0 matching players"}
          </strong>
          {" · "}
          <span>Sorted by {SORT_LABELS[sortField]}</span>
        </p>
        {filtered && (
          <button type="button" className="directory-clear-button" onClick={clearFilters}>
            Clear filters
          </button>
        )}
        <PageSizeSelector
          pageSize={pageSize}
          onChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          label="Players per page"
        />
      </div>

      <div className="article-table-wrap">
        <table className="directory-table">
          <caption>
            2027 projected fWAR and estimated surplus value (2027 onward) under default Dugout Value settings.
          </caption>
          <thead>
            <tr>
              {renderSortHeader("name")}
              {renderSortHeader("team")}
              {renderSortHeader("position")}
              {renderSortHeader("war2027", true)}
              {renderSortHeader("surplus", true)}
              {renderSortHeader("controlThrough", true)}
            </tr>
          </thead>
          <tbody>
            {paginated.items.map((p) => (
              <tr key={p.id}>
                <th scope="row">
                  <Link href={`/players/${p.slug}`}>{p.name}</Link>
                </th>
                <td>{p.teamSlug ? <Link href={`/teams/${p.teamSlug}`}>{p.team}</Link> : (p.team ?? "—")}</td>
                <td>{p.position}</td>
                <td className="num">{p.war2027 != null ? p.war2027.toFixed(1) : "—"}</td>
                <td className="num">{p.surplus != null ? <strong>{money(p.surplus)}</strong> : "—"}</td>
                <td className="num">
                  {p.isFreeAgent ? "Free agent" : p.controlThrough ?? "—"}
                </td>
              </tr>
            ))}
            {paginated.items.length === 0 && (
              <tr>
                <td colSpan={6} className="directory-empty-cell">
                  No players match these filters.{" "}
                  <button type="button" className="directory-clear-button" onClick={clearFilters}>
                    Clear filters
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {paginated.totalItems > 0 && (
        <PaginationBar
          currentPage={paginated.currentPage}
          totalPages={paginated.totalPages}
          onPageChange={(nextPage) => setPage(nextPage)}
          ariaLabel="Player directory pagination"
          rightSlot={
            <>
              Browse tools:{" "}
              <Link href="/tools/rankings">Value rankings</Link>
              {" · "}
              <Link href="/tools/projections">Player projections</Link>
            </>
          }
        />
      )}
    </div>
  );
}
