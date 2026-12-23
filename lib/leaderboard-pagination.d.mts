export const PAGE_SIZE_OPTIONS: readonly [50, 100, 250];
export const DEFAULT_PAGE_SIZE: 50;

export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number];
export type RankingPositionGroup = "ALL" | "C" | "1B" | "2B" | "3B" | "SS" | "OF" | "DH" | "SP" | "RP";
export const RANKING_POSITION_GROUPS: readonly RankingPositionGroup[];

export type PaginationToken = number | "ellipsis";

export type PaginatedResult<T> = {
  items: T[];
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  startRow: number;
  endRow: number;
};

export function matchesPositionGroup(
  player: { position?: string | null; depthPosition?: string | null; role?: string | null; kind?: string | null; type?: string | null },
  group: string,
): boolean;

export function paginateItems<T>(items: readonly T[], page: number, pageSize?: number): PaginatedResult<T>;

export function getPaginationPages(currentPage: number, totalPages: number): PaginationToken[];
