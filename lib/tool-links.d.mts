export declare const TOOL_QUERY_PARAMS: Readonly<{
  team: "team";
  player: "player";
  add: "add";
  fa: "fa";
}>;

export type ParsedToolQuery = {
  team: string | null;
  player: string | null;
  add: string | null;
  fa: string | null;
};

export declare function normalizeTeamParam(
  value: string | null | undefined,
  validTeams?: Set<string> | readonly string[] | Record<string, unknown>,
): string | null;

export declare function normalizeIdParam(value: string | null | undefined): string | null;

export declare function parseToolQuery(search: string | URLSearchParams | null | undefined): ParsedToolQuery;

export declare function tradeBuilderUrl(params?: {
  team?: string | null;
  add?: string | null;
  player?: string | null;
}): string;

export declare function projectionsUrl(params?: {
  player?: string | null;
  team?: string | null;
}): string;

export declare function rankingsUrl(params?: {
  player?: string | null;
  team?: string | null;
}): string;

export declare function finderUrl(params?: { team?: string | null }): string;

export declare function depthChartUrl(params?: {
  team?: string | null;
  add?: string | null;
}): string;

export declare function freeAgentsUrl(params?: {
  fa?: string | null;
  player?: string | null;
  team?: string | null;
}): string;

export declare function gmModeUrl(params?: {
  team?: string | null;
  fa?: string | null;
  player?: string | null;
}): string;

export declare function dvWarUrl(params?: {
  player?: string | null;
  team?: string | null;
}): string;

export declare function playerProfileHref(
  playerId: string | null | undefined,
  slugById: Record<string, string>,
): string;
