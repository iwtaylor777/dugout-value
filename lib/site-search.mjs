/**
 * Pure, client-safe search and directory filtering utilities.
 * Keeps matching logic accent-folded, case-insensitive, and free of database imports.
 */

export const SEARCH_GROUPS = [
  { kind: "player", label: "Players" },
  { kind: "team", label: "Teams" },
  { kind: "tool", label: "Tools" },
];

/**
 * Normalize text for accent-folded, case-insensitive matching.
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function foldSearchText(value) {
  if (!value) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Compute match rank (lower is better) or -1 if the item does not match.
 * @param {{ label: string, sublabel: string, searchText: string, kind: string }} item
 * @param {string} foldedQuery
 * @param {string[]} tokens
 * @returns {number}
 */
function scoreItem(item, foldedQuery, tokens) {
  const haystack = item.searchText || foldSearchText(`${item.label} ${item.sublabel}`);
  for (const token of tokens) {
    if (!haystack.includes(token)) return -1;
  }

  const label = foldSearchText(item.label);
  const sublabel = foldSearchText(item.sublabel);
  const firstSubToken = sublabel.split(/[\s·/,-]+/)[0] || "";

  // Tier 0: Exact label match or exact team abbreviation match (e.g. "LAD")
  if (label === foldedQuery) return 0;
  if (item.kind === "team" && firstSubToken === foldedQuery) return 0;

  // Tier 1: Prefix match on label
  if (label.startsWith(foldedQuery)) return 1;

  // Tier 2: Word-boundary prefix match on label (e.g. "Rodriguez" in "Julio Rodríguez" or "Dodgers" in "Los Angeles Dodgers")
  // or prefix match on team abbreviation / searchText start
  const wordPrefix = new RegExp(`(?:^|\\s|-)${escapeRegExp(foldedQuery)}`);
  if (wordPrefix.test(label)) return 2;
  if (item.kind === "team" && firstSubToken.startsWith(foldedQuery)) return 2;
  if (haystack.startsWith(foldedQuery)) return 2;

  // Tier 3: Substring match inside label
  if (label.includes(foldedQuery)) return 3;

  // Tier 4: Substring / multi-token match in searchText (e.g. team name, position, description)
  return 4;
}

/**
 * Search and rank items with accent-folded prefix/substring matching, capped at `limit`.
 * @template {{ id: string, label: string, sublabel: string, href: string, kind: string, searchText: string }} T
 * @param {T[]} items
 * @param {string} query
 * @param {number} [limit=10]
 * @returns {T[]}
 */
export function searchSiteIndex(items, query, limit = 10) {
  const foldedQuery = foldSearchText(query);
  if (!foldedQuery) return [];
  const tokens = foldedQuery.split(" ").filter(Boolean);
  if (tokens.length === 0) return [];

  const scored = [];
  for (let i = 0; i < items.length; i += 1) {
    const score = scoreItem(items[i], foldedQuery, tokens);
    if (score >= 0) {
      scored.push({ item: items[i], score, index: i });
    }
  }

  scored.sort((a, b) => a.score - b.score || a.index - b.index);
  return scored.slice(0, limit).map((entry) => entry.item);
}

/**
 * Group ranked search items into Players, Teams, and Tools sections (omitting empty groups)
 * ordered by each group's top-ranked match so the best overall result is always first.
 * @template {{ id: string, label: string, sublabel: string, href: string, kind: string, searchText: string }} T
 * @param {T[]} items
 * @returns {{ groups: { kind: string, label: string, items: T[] }[], flat: T[] }}
 */
export function groupSearchResults(items) {
  const firstIndexByKind = new Map();
  for (let i = 0; i < items.length; i += 1) {
    if (!firstIndexByKind.has(items[i].kind)) {
      firstIndexByKind.set(items[i].kind, i);
    }
  }

  const orderedGroups = [...SEARCH_GROUPS]
    .filter((group) => firstIndexByKind.has(group.kind))
    .sort((a, b) => firstIndexByKind.get(a.kind) - firstIndexByKind.get(b.kind));

  const groups = [];
  const flat = [];

  for (const group of orderedGroups) {
    const matches = items.filter((item) => item.kind === group.kind);
    if (matches.length > 0) {
      groups.push({ kind: group.kind, label: group.label, items: matches });
      flat.push(...matches);
    }
  }

  return { groups, flat };
}

/**
 * Filter /players directory rows by text query, team, and position.
 * @template {{ name: string, team: string | null, position: string, isFreeAgent?: boolean }} T
 * @param {T[]} rows
 * @param {{ query?: string, team?: string, position?: string }} filters
 * @returns {T[]}
 */
export function filterDirectoryPlayers(rows, { query = "", team = "", position = "" } = {}) {
  const foldedQuery = foldSearchText(query);
  const tokens = foldedQuery ? foldedQuery.split(" ").filter(Boolean) : [];

  return rows.filter((row) => {
    if (team && team !== "ALL") {
      if (team === "FA") {
        if (!row.isFreeAgent && row.team) return false;
      } else if (row.team !== team) {
        return false;
      }
    }
    if (position && position !== "ALL") {
      const tokensPos = String(row.position || "")
        .split("/")
        .map((part) => part.trim())
        .filter(Boolean);
      if (!tokensPos.includes(position)) {
        return false;
      }
    }
    if (tokens.length > 0) {
      const haystack = foldSearchText(`${row.name} ${row.team ?? ""} ${row.position}`);
      for (const token of tokens) {
        if (!haystack.includes(token)) return false;
      }
    }
    return true;
  });
}
