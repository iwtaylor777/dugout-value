export const TOOL_QUERY_PARAMS = Object.freeze({
  team: "team",
  player: "player",
  add: "add",
  fa: "fa",
});

function buildUrl(pathname, params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value == null) continue;
    const trimmed = String(value).trim();
    if (!trimmed) continue;
    search.set(key, trimmed);
  }
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function normalizeTeamParam(value, validTeams) {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toUpperCase();
  if (!normalized || normalized.length > 8) return null;
  if (validTeams) {
    if (validTeams instanceof Set) return validTeams.has(normalized) ? normalized : null;
    if (Array.isArray(validTeams)) return validTeams.includes(normalized) ? normalized : null;
    if (typeof validTeams === "object") return Object.hasOwn(validTeams, normalized) ? normalized : null;
  }
  return normalized;
}

export function normalizeIdParam(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 64) return null;
  return trimmed;
}

export function parseToolQuery(search) {
  try {
    const params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    return {
      team: normalizeIdParam(params.get(TOOL_QUERY_PARAMS.team))?.toUpperCase() ?? null,
      player: normalizeIdParam(params.get(TOOL_QUERY_PARAMS.player)),
      add: normalizeIdParam(params.get(TOOL_QUERY_PARAMS.add)),
      fa: normalizeIdParam(params.get(TOOL_QUERY_PARAMS.fa)),
    };
  } catch {
    return { team: null, player: null, add: null, fa: null };
  }
}

export function tradeBuilderUrl({ team, add, player } = {}) {
  return buildUrl("/tools/trade", {
    [TOOL_QUERY_PARAMS.team]: team ? String(team).trim().toUpperCase() : null,
    [TOOL_QUERY_PARAMS.add]: add ?? null,
    [TOOL_QUERY_PARAMS.player]: !add ? (player ?? null) : null,
  });
}

export function projectionsUrl({ player, team } = {}) {
  return buildUrl("/tools/projections", {
    [TOOL_QUERY_PARAMS.player]: player ?? null,
    [TOOL_QUERY_PARAMS.team]: team ? String(team).trim().toUpperCase() : null,
  });
}

export function rankingsUrl({ player, team } = {}) {
  return buildUrl("/tools/rankings", {
    [TOOL_QUERY_PARAMS.player]: player ?? null,
    [TOOL_QUERY_PARAMS.team]: team ? String(team).trim().toUpperCase() : null,
  });
}

export function finderUrl({ team } = {}) {
  return buildUrl("/tools/finder", {
    [TOOL_QUERY_PARAMS.team]: team ? String(team).trim().toUpperCase() : null,
  });
}

export function depthChartUrl({ team, add } = {}) {
  return buildUrl("/tools/depth-chart", {
    [TOOL_QUERY_PARAMS.team]: team ? String(team).trim().toUpperCase() : null,
    [TOOL_QUERY_PARAMS.add]: add ?? null,
  });
}

export function freeAgentsUrl({ fa, player, team } = {}) {
  return buildUrl("/tools/free-agents", {
    [TOOL_QUERY_PARAMS.fa]: fa ?? null,
    [TOOL_QUERY_PARAMS.player]: !fa ? (player ?? null) : null,
    [TOOL_QUERY_PARAMS.team]: team ? String(team).trim().toUpperCase() : null,
  });
}

export function gmModeUrl({ team, fa, player } = {}) {
  return buildUrl("/tools/gm", {
    [TOOL_QUERY_PARAMS.team]: team ? String(team).trim().toUpperCase() : null,
    [TOOL_QUERY_PARAMS.fa]: fa ?? null,
    [TOOL_QUERY_PARAMS.player]: !fa ? (player ?? null) : null,
  });
}

export function dvWarUrl({ player, team } = {}) {
  return buildUrl("/tools/dv-war", {
    [TOOL_QUERY_PARAMS.player]: player ?? null,
    [TOOL_QUERY_PARAMS.team]: team ? String(team).trim().toUpperCase() : null,
  });
}

export function playerProfileHref(playerId, slugById) {
  const id = normalizeIdParam(playerId);
  if (!id) return "/tools/projections";
  const slug = slugById && Object.hasOwn(slugById, id) ? slugById[id] : null;
  if (slug) return `/players/${slug}`;
  return projectionsUrl({ player: id });
}
