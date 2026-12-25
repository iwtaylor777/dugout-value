import databaseJson from "../../data/player-database.json";
import seedIndex from "../../data/workspace-seed-index.json";
import type { DiscoveryNeed, DiscoveryPosition } from "../../../lib/trade-discovery.mjs";

type ActiveTab = "trade" | "discover" | "projections" | "rankings";
type AnyPlayer = (typeof databaseJson.players)[number];
type SeedDvEntry = (typeof seedIndex.dvProjections)[keyof typeof seedIndex.dvProjections];

export type ProspectRankBandStub = {
  kind: "prospect";
  fv: string;
  rank: number;
};

export type WorkspaceSeed = {
  teams: Array<{ abbr: string; name: string }>;
  players: AnyPlayer[];
  dvProjections: Record<string, SeedDvEntry>;
  dvDetailIds?: string[];
  prospectRankBands: ProspectRankBandStub[];
  initialDiscoveryPosition: DiscoveryPosition;
  initialDiscoveryNeeds?: DiscoveryNeed[];
  totalProjectedCount?: number;
};

const playersById = new Map(
  (databaseJson.players as AnyPlayer[]).map((player) => [player.id, player]),
);
const allSeedDv = seedIndex.dvProjections as Record<string, SeedDvEntry>;
const seedCache = new Map<ActiveTab, WorkspaceSeed>();

export function buildWorkspaceSeed(tab: ActiveTab): WorkspaceSeed {
  const cached = seedCache.get(tab);
  if (cached) return cached;

  const tabConfig = seedIndex.tabs[tab];
  const players = tabConfig.playerIds
    .map((id) => playersById.get(id))
    .filter((player): player is AnyPlayer => Boolean(player));

  const dvProjections: Record<string, SeedDvEntry> = {};
  for (const player of players) {
    const dv = allSeedDv[player.id];
    if (dv) dvProjections[player.id] = dv;
  }

  const seed: WorkspaceSeed = {
    teams: databaseJson.teams,
    players,
    dvProjections,
    prospectRankBands: seedIndex.prospectRankBands as ProspectRankBandStub[],
    initialDiscoveryPosition: seedIndex.initialDiscoveryPosition as DiscoveryPosition,
    ...(tab === "projections"
      ? {
          dvDetailIds: seedIndex.tabs.projections.dvDetailIds,
          totalProjectedCount: seedIndex.totalProjectedCount,
        }
      : {}),
    ...(tab === "discover"
      ? {
          initialDiscoveryNeeds: seedIndex.initialDiscoveryNeeds as DiscoveryNeed[],
        }
      : {}),
  };

  seedCache.set(tab, seed);
  return seed;
}
