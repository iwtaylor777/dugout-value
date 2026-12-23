import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  initialSettings as modelInitialSettings,
  valuePlayer,
} from "../lib/value-model.mjs";
import {
  findTradeTargets,
  rankTeamNeeds,
} from "../lib/trade-discovery.mjs";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const APP_DATA = join(ROOT, "app", "data");
const PUBLIC_DATA = join(ROOT, "public", "data");

const PUBLIC_FILES = [
  "player-database.json",
  "dv-projections.json",
  "dv-detail-2027.json",
];

async function writeIfChanged(targetPath, content) {
  const nextBytes = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
  try {
    const existing = await readFile(targetPath);
    if (existing.equals(nextBytes)) return false;
  } catch {
    // File does not exist yet.
  }
  await mkdir(dirname(targetPath), { recursive: true });
  await writeFile(targetPath, nextBytes);
  return true;
}

const hash = createHash("sha256");
const rawBuffers = {};

for (const filename of PUBLIC_FILES) {
  const sourcePath = join(APP_DATA, filename);
  const bytes = await readFile(sourcePath);
  rawBuffers[filename] = bytes;
  hash.update(filename);
  hash.update("\0");
  hash.update(bytes);
}

const playerDatabase = JSON.parse(rawBuffers["player-database.json"].toString("utf8"));
const dvProjections = JSON.parse(rawBuffers["dv-projections.json"].toString("utf8"));
const dvDetail = JSON.parse(rawBuffers["dv-detail-2027.json"].toString("utf8"));
const playoffOdds = JSON.parse(await readFile(join(APP_DATA, "playoff-odds.json"), "utf8"));

const meta = {
  refreshed: playerDatabase.meta.refreshed,
  baseYear: playerDatabase.meta.baseYear,
  modelDate: playerDatabase.meta.modelDate,
  seasonPhase: playerDatabase.meta.seasonPhase,
  mlbCount: playerDatabase.meta.mlbCount,
  prospectCount: playerDatabase.meta.prospectCount,
  seasonRemainingFraction: playerDatabase.meta.seasonRemainingFraction ?? 0,
  dvModel: dvProjections.meta.model,
  dvBuilt: dvProjections.meta.built,
  dvDetailBuilt: dvDetail.meta?.built ?? dvProjections.meta.built,
  assetVersion: `${playerDatabase.meta.refreshed}-${hash.digest("hex").slice(0, 10)}`,
};

// Precompute minimal per-route SSR seed index so the server bundle does not
// need to inline dv-projections.json or dv-detail-2027.json.
const BASE_YEAR = playerDatabase.meta.baseYear;
const PROJECTION_YEARS = [BASE_YEAR, BASE_YEAR + 1, BASE_YEAR + 2];
const SEASON_COMPLETE = (playerDatabase.meta.seasonRemainingFraction ?? 0) === 0;
const VISIBLE_PROJECTION_YEARS = SEASON_COMPLETE
  ? PROJECTION_YEARS.slice(1)
  : PROJECTION_YEARS;
const PROJECTION_PAGE = 50;
const DEFAULT_TRADE_IDS = ["mlb-677594", "mlb-694973"];

const dvPlayers = dvProjections.players;
const dvDetailPlayers = dvDetail.players;
const allPlayers = playerDatabase.players;

function withDvProjection(player) {
  if (player.kind !== "mlb") return player;
  const dv = dvPlayers[player.id];
  if (!dv) return player;
  return {
    ...player,
    dvProjection: true,
    agingModel: player.agingModel
      ? {
          ...player.agingModel,
          anchorYear: Math.max(Number(player.agingModel.anchorYear) || 0, BASE_YEAR + 5),
        }
      : player.agingModel,
    seasons: player.seasons.map((season) =>
      dv.seasons[String(season.year)] !== undefined && !season.ros
        ? { ...season, war: dv.seasons[String(season.year)] }
        : season,
    ),
    threeYearProjection: player.threeYearProjection?.map((season) =>
      dv.three[String(season.year)] !== undefined
        ? { ...season, war: dv.three[String(season.year)], inSeasonAdjustment: 0 }
        : season,
    ),
  };
}

const prospectRankBands = (() => {
  const bands = new Map();
  for (const candidate of allPlayers) {
    if (candidate.kind !== "prospect") continue;
    const rank = Number(candidate.rank);
    if (!(rank > 0)) continue;
    const fv = String(candidate.fv);
    const current = bands.get(fv) ?? { minimum: rank, maximum: rank };
    current.minimum = Math.min(current.minimum, rank);
    current.maximum = Math.max(current.maximum, rank);
    bands.set(fv, current);
  }
  const stubs = [];
  for (const [fv, band] of bands.entries()) {
    stubs.push({ kind: "prospect", fv, rank: band.minimum });
    if (band.maximum !== band.minimum) {
      stubs.push({ kind: "prospect", fv, rank: band.maximum });
    }
  }
  return stubs;
})();

const initialSettings = {
  ...modelInitialSettings,
  projectionSource: "dv",
};

const initialDiscoveryPosition =
  rankTeamNeeds(allPlayers, playerDatabase.teams, "SEA", BASE_YEAR, {
    valuationView: initialSettings.valuationView,
  })[0]?.id ?? "SP";

const sourcedList = allPlayers.map(withDvProjection);
const values = Object.fromEntries(
  sourcedList.map((player) => [
    player.id,
    valuePlayer(player, initialSettings, playerDatabase),
  ]),
);

// /tools/projections seed IDs (top 50 by 2027-28 total WAR)
const eligibleProjections = allPlayers.filter(
  (player) =>
    player.kind === "mlb" &&
    Array.isArray(player.threeYearProjection) &&
    player.threeYearProjection.length === PROJECTION_YEARS.length,
);
const projectionIds = eligibleProjections
  .map((original) => {
    const sourced = withDvProjection(original);
    const byYear = new Map(
      (sourced.threeYearProjection ?? []).map((s) => [s.year, s.war]),
    );
    const total = VISIBLE_PROJECTION_YEARS.reduce(
      (sum, year) => sum + Number(byYear.get(year) ?? 0),
      0,
    );
    return { id: original.id, total };
  })
  .sort((left, right) => right.total - left.total)
  .slice(0, PROJECTION_PAGE)
  .map((entry) => entry.id);

const projectionDvDetailIds = projectionIds.filter((id) =>
  Object.hasOwn(dvDetailPlayers, id),
);

// /tools/rankings seed IDs (top 100 by default surplus value)
const rankingIds = allPlayers
  .filter((player) => !values[player.id]?.pendingFreeAgent)
  .sort((left, right) => (values[right.id]?.total ?? 0) - (values[left.id]?.total ?? 0))
  .slice(0, 100)
  .map((player) => player.id);

// /tools/finder seed IDs (SEA roster + top targets for SEA's top need)
const initialDiscoveryNeeds = rankTeamNeeds(
  sourcedList,
  playerDatabase.teams,
  "SEA",
  BASE_YEAR,
  { valuationView: initialSettings.valuationView },
);
const finderTargets = findTradeTargets({
  players: sourcedList,
  values,
  buyerTeam: "SEA",
  position: initialDiscoveryPosition,
  playoffOdds: playoffOdds.odds,
  sellerThreshold: SEASON_COMPLETE ? 100 : 35,
  baseYear: BASE_YEAR,
  valuationView: initialSettings.valuationView,
});
const finderIdSet = new Set();
for (const player of allPlayers) {
  if (player.team === "SEA") finderIdSet.add(player.id);
}
for (const target of finderTargets) {
  finderIdSet.add(target.id);
}
const finderIds = Array.from(finderIdSet);

const allSeedIds = new Set([
  ...DEFAULT_TRADE_IDS,
  ...projectionIds,
  ...rankingIds,
  ...finderIds,
]);
const seedDvProjections = {};
for (const id of allSeedIds) {
  if (dvPlayers[id]) seedDvProjections[id] = dvPlayers[id];
}

const seedIndex = {
  prospectRankBands,
  initialDiscoveryPosition,
  initialDiscoveryNeeds,
  totalProjectedCount: eligibleProjections.length,
  tabs: {
    trade: { playerIds: DEFAULT_TRADE_IDS },
    projections: { playerIds: projectionIds, dvDetailIds: projectionDvDetailIds },
    rankings: { playerIds: rankingIds },
    discover: { playerIds: finderIds },
  },
  dvProjections: seedDvProjections,
};

const metaPath = join(APP_DATA, "database-meta.json");
const metaChanged = await writeIfChanged(metaPath, `${JSON.stringify(meta, null, 2)}\n`);

const seedIndexPath = join(APP_DATA, "workspace-seed-index.json");
const seedIndexChanged = await writeIfChanged(seedIndexPath, `${JSON.stringify(seedIndex)}\n`);

const copied = [];
for (const filename of PUBLIC_FILES) {
  const destPath = join(PUBLIC_DATA, filename);
  if (await writeIfChanged(destPath, rawBuffers[filename])) {
    copied.push(filename);
  }
}

console.log(
  `Synced workspace data: database-meta.json (${metaChanged ? "updated" : "unchanged"}), workspace-seed-index.json (${seedIndexChanged ? "updated" : "unchanged"}), public/data (${copied.length ? copied.join(", ") : "unchanged"}).`,
);
