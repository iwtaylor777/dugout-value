export const PAGE_SIZE_OPTIONS = [50, 100, 250];
export const DEFAULT_PAGE_SIZE = 50;

export const RANKING_POSITION_GROUPS = [
  "ALL",
  "C",
  "1B",
  "2B",
  "3B",
  "SS",
  "OF",
  "DH",
  "SP",
  "RP",
];

const OUTFIELD_POSITIONS = new Set(["LF", "CF", "RF", "OF"]);
const PITCHER_GENERIC_POSITIONS = new Set(["P", "RHP", "LHP"]);

/**
 * Matches a player (MLB or prospect) against a standard position group filter.
 * Follows the FreeAgentTracker grouping pattern while handling multi-position
 * strings (e.g. "2B/SS", "LF/CF/RF"), pitcher roles ("P" + starter/reliever),
 * relief prospects ("SIRP"), and two-way players ("TWP").
 */
export function matchesPositionGroup(player, group) {
  if (!group || group === "ALL" || group === "All") return true;
  const raw = [player?.position, player?.depthPosition].filter(Boolean).join("/");
  const tokens = String(raw)
    .toUpperCase()
    .split(/[\s/,]+/)
    .filter(Boolean);
  const role = player?.role;

  if (group === "OF") {
    return tokens.some((pos) => OUTFIELD_POSITIONS.has(pos));
  }
  if (group === "SP") {
    if (tokens.includes("SP")) return true;
    if (role === "starter" || role === "two-way" || tokens.includes("TWP")) return true;
    if (tokens.some((pos) => PITCHER_GENERIC_POSITIONS.has(pos))) {
      if (role === "reliever" || tokens.includes("RP") || tokens.includes("SIRP")) return false;
      return true;
    }
    return false;
  }
  if (group === "RP") {
    if (tokens.includes("RP") || tokens.includes("SIRP")) return true;
    if (role === "reliever") return true;
    return false;
  }
  if (group === "DH") {
    if (tokens.includes("DH") || role === "two-way" || tokens.includes("TWP")) return true;
    return false;
  }
  return tokens.includes(group);
}

/**
 * Slices a list for the requested 1-indexed page and page size, clamping the
 * page to valid bounds and returning 1-indexed display row numbers.
 */
export function paginateItems(items, page, pageSize = DEFAULT_PAGE_SIZE) {
  const safePageSize = Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : DEFAULT_PAGE_SIZE;
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const numericPage = Number.isFinite(page) ? Math.floor(page) : 1;
  const currentPage = Math.min(Math.max(1, numericPage), totalPages);
  const startIndex = (currentPage - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalItems);
  return {
    items: items.slice(startIndex, endIndex),
    currentPage,
    totalPages,
    pageSize: safePageSize,
    totalItems,
    startRow: totalItems === 0 ? 0 : startIndex + 1,
    endRow: endIndex,
  };
}

/**
 * Builds compact numbered page tokens with ellipsis gaps (e.g. [1, 2, 3, 4, "ellipsis", 51]).
 */
export function getPaginationPages(currentPage, totalPages) {
  const total = Math.max(1, Math.floor(totalPages));
  const current = Math.min(Math.max(1, Math.floor(currentPage)), total);
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  if (current <= 3) {
    return [1, 2, 3, 4, "ellipsis", total];
  }
  if (current >= total - 2) {
    return [1, "ellipsis", total - 3, total - 2, total - 1, total];
  }
  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}
