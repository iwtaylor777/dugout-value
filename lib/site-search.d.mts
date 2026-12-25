export type SearchItemKind = "player" | "team" | "tool";

export type SearchItem = {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  kind: SearchItemKind;
  searchText: string;
};

export type SearchResultGroup<T extends SearchItem = SearchItem> = {
  kind: SearchItemKind;
  label: string;
  items: T[];
};

export const SEARCH_GROUPS: readonly { kind: SearchItemKind; label: string }[];

export function foldSearchText(value: string | null | undefined): string;

export function searchSiteIndex<T extends SearchItem>(
  items: readonly T[],
  query: string,
  limit?: number,
): T[];

export function groupSearchResults<T extends SearchItem>(
  items: readonly T[],
): { groups: SearchResultGroup<T>[]; flat: T[] };

export function filterDirectoryPlayers<
  T extends { name: string; team: string | null; position: string; isFreeAgent?: boolean },
>(
  rows: readonly T[],
  filters?: { query?: string; team?: string; position?: string },
): T[];
