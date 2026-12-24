import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  depthChartUrl,
  dvWarUrl,
  finderUrl,
  freeAgentsUrl,
  gmModeUrl,
  normalizeIdParam,
  normalizeTeamParam,
  parseToolQuery,
  playerProfileHref,
  projectionsUrl,
  rankingsUrl,
  tradeBuilderUrl,
} from "../lib/tool-links.mjs";
import { teamsFor } from "../lib/depth-chart.mjs";
import { withDvProjection } from "../lib/dv-overlay.mjs";
import { initialSettings, valuePlayer } from "../lib/value-model.mjs";

const slugMap = JSON.parse(
  fs.readFileSync(new URL("../app/data/player-profile-slugs.json", import.meta.url), "utf8"),
);

let workerPromise;
async function render(pathname) {
  workerPromise ??= import(new URL("../dist/server/index.js", import.meta.url).href).then((m) => m.default);
  const worker = await workerPromise;
  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("URL builders produce standardized query-parameter contracts", () => {
  assert.equal(tradeBuilderUrl({ team: "nyy", add: "mlb-592450" }), "/tools/trade?team=NYY&add=mlb-592450");
  assert.equal(tradeBuilderUrl({ team: "LAD" }), "/tools/trade?team=LAD");
  assert.equal(tradeBuilderUrl({}), "/tools/trade");
  assert.equal(projectionsUrl({ player: "mlb-665742" }), "/tools/projections?player=mlb-665742");
  assert.equal(rankingsUrl({ team: "bos" }), "/tools/rankings?team=BOS");
  assert.equal(finderUrl({ team: "sea" }), "/tools/finder?team=SEA");
  assert.equal(depthChartUrl({ team: "lad", add: "mlb-660271" }), "/tools/depth-chart?team=LAD&add=mlb-660271");
  assert.equal(freeAgentsUrl({ fa: "mlb-669373" }), "/tools/free-agents?fa=mlb-669373");
  assert.equal(freeAgentsUrl({ team: "nym" }), "/tools/free-agents?team=NYM");
  assert.equal(gmModeUrl({ team: "nyy", player: "mlb-592450" }), "/tools/gm?team=NYY&player=mlb-592450");
  assert.equal(gmModeUrl({ team: "det", fa: "mlb-669373" }), "/tools/gm?team=DET&fa=mlb-669373");
  assert.equal(dvWarUrl({ player: "mlb-592450" }), "/tools/dv-war?player=mlb-592450");
});

test("query-parameter parsers validate inputs and ignore malformed values safely", () => {
  const validTeams = new Set(["NYY", "BOS", "LAD"]);
  assert.equal(normalizeTeamParam(" lad ", validTeams), "LAD");
  assert.equal(normalizeTeamParam("XXX", validTeams), null);
  assert.equal(normalizeTeamParam("", validTeams), null);
  assert.equal(normalizeTeamParam(null, validTeams), null);

  assert.equal(normalizeIdParam(" mlb-592450 "), "mlb-592450");
  assert.equal(normalizeIdParam("   "), null);
  assert.equal(normalizeIdParam("a".repeat(65)), null);

  assert.deepEqual(parseToolQuery("?team=nyy&player=mlb-592450&add=mlb-665742&fa=mlb-669373"), {
    team: "NYY",
    player: "mlb-592450",
    add: "mlb-665742",
    fa: "mlb-669373",
  });
  assert.deepEqual(parseToolQuery(""), { team: null, player: null, add: null, fa: null });
});

test("playerProfileHref resolves directory players to /players/<slug> and falls back to /tools/projections?player=<id>", () => {
  assert.equal(playerProfileHref("mlb-592450", slugMap), "/players/aaron-judge");
  assert.equal(playerProfileHref("mlb-665742", slugMap), "/players/juan-soto");
  assert.equal(playerProfileHref("mlb-999999", slugMap), "/tools/projections?player=mlb-999999");
  assert.equal(playerProfileHref("", slugMap), "/tools/projections");
});

test("static player-profile-slugs.json stays in sync with player directory and profiles", () => {
  const read = (f) => JSON.parse(fs.readFileSync(new URL(`../app/data/${f}`, import.meta.url), "utf8"));
  const database = read("player-database.json");
  const faTracker = read("free-agent-tracker.json");
  const dv = read("dv-projections.json").players;
  const depth = read("depth-chart.json");
  const signings = read("free-agent-signings.json");
  const trades = read("trades.json").trades;
  const toSlug = (name) =>
    name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const nameKey = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/gi, "").toLowerCase();

  const { team: teamOf, freeAgents } = teamsFor(depth.players, faTracker, signings.entries, trades);
  const byIdTeam = new Map(depth.players.map((p) => [p.pid, freeAgents.has(p.i) ? null : teamOf.get(p.i) ?? null]));
  const prospectMoves = new Map(trades.flatMap((t) => t.moves.map((m) => [m.pid ?? nameKey(m.player), m.to])));
  const currentTeam = (p) =>
    byIdTeam.has(p.id) ? byIdTeam.get(p.id) : prospectMoves.has(p.id) ? prospectMoves.get(p.id) : p.kind === "prospect" && prospectMoves.has(nameKey(p.name)) ? prospectMoves.get(nameKey(p.name)) : p.team || null;

  const faById = new Map(faTracker.players.map((p) => [p.id, p]));
  const signingByName = new Map(signings.entries.map((s) => [nameKey(s.player), s]));
  const BASE_YEAR = database.meta.baseYear;

  const rows = database.players.map((p) => {
    const player = withDvProjection(p, dv[p.id], p, BASE_YEAR);
    const estimate = valuePlayer(player, initialSettings, database);
    const projection = dv[p.id];
    const zips = Object.fromEntries((p.seasons ?? []).filter((s) => s.year > BASE_YEAR).map((s) => [s.year, s.war]));
    const war = projection?.war ?? zips;
    const fa = faById.get(p.id);
    let modelTotal = null;
    if (fa) {
      const signing = signingByName.get(nameKey(p.name));
      const values = [...(fa.years && fa.total != null ? [{ years: fa.years, total: fa.total }] : []), ...(fa.marketForecast?.alternateValues ?? [])];
      const matched = signing?.years ? values.find((v) => v.years === signing.years) : undefined;
      const shown = matched ?? values[0];
      modelTotal = shown?.total ?? null;
    }
    return {
      id: p.id,
      name: p.name,
      team: currentTeam(p),
      war2027: projection?.three?.["2027"] ?? war["2027"] ?? null,
      surplus: estimate.total ?? 0,
      freeAgent: fa ? { modelTotal } : null,
    };
  });

  const caseStudyIds = new Set(["mlb-665742", "mlb-805808"]);
  const listed = new Set(rows.filter((r) => caseStudyIds.has(r.id)));
  const fill = (sorted, limit) => { for (const r of sorted) { if (listed.size >= limit) break; listed.add(r); } };
  const bySurplus = [...rows].sort((a, b) => b.surplus - a.surplus);
  fill(bySurplus, 90);
  fill([...rows].sort((a, b) => (b.war2027 ?? 0) - (a.war2027 ?? 0)), 120);
  fill(rows.filter((r) => r.freeAgent).sort((a, b) => (b.freeAgent.modelTotal ?? 0) - (a.freeAgent.modelTotal ?? 0)), 150);
  const featured = [...listed].sort((a, b) => b.surplus - a.surplus);

  const usedSlugs = new Set();
  const expected = {};
  for (const row of featured) {
    const base = toSlug(row.name);
    const slug = [base, `${base}-${(row.team ?? row.id).toLowerCase()}`, `${base}-${row.id.replace(/[^a-z0-9]/gi, "")}`].find((s) => !usedSlugs.has(s));
    usedSlugs.add(slug);
    expected[row.id] = slug;
  }
  assert.deepEqual(slugMap, expected);
});

test("client tool tables do not import the valuation engine from app/players/directory.ts", () => {
  const clientFiles = [
    "../app/players/profile-links.ts",
    "../app/tools/dv-war/leaderboard.tsx",
    "../app/tools/depth-chart/depth-chart.tsx",
    "../app/tools/free-agents/tracker.tsx",
    "../app/tools/gm/gm-mode.tsx",
    "../app/trade-workspace.tsx",
  ];
  for (const rel of clientFiles) {
    const src = fs.readFileSync(new URL(rel, import.meta.url), "utf8");
    assert.doesNotMatch(src, /players\/directory/, `${rel} must not import players/directory`);
  }
});

test("player and team pages emit deep-linked tool CTAs in rendered HTML", async () => {
  const judgeHtml = await (await render("/players/aaron-judge")).text();
  assert.match(judgeHtml, /href="\/tools\/trade\?team=NYY&amp;add=mlb-592450"/);
  assert.match(judgeHtml, /href="\/tools\/projections\?player=mlb-592450"/);
  assert.match(judgeHtml, /href="\/tools\/gm\?team=NYY&amp;player=mlb-592450"/);

  const sotoHtml = await (await render("/players/juan-soto")).text();
  assert.match(sotoHtml, /href="\/tools\/trade\?team=NYM&amp;add=mlb-665742"/);

  const skubalHtml = await (await render("/players/tarik-skubal")).text();
  assert.match(skubalHtml, /href="\/tools\/free-agents\?fa=mlb-669373"/);
  assert.match(skubalHtml, /href="\/tools\/gm\?team=NYM&amp;fa=mlb-669373"/);

  const dodgersHtml = await (await render("/teams/los-angeles-dodgers")).text();
  assert.match(dodgersHtml, /href="\/tools\/gm\?team=LAD"/);
  assert.match(dodgersHtml, /href="\/tools\/depth-chart\?team=LAD"/);
  assert.match(dodgersHtml, /href="\/tools\/trade\?team=LAD"/);
  assert.match(dodgersHtml, /href="\/tools\/finder\?team=LAD"/);
  assert.match(dodgersHtml, /href="\/tools\/free-agents\?team=LAD"/);
});

test("core tool tables render clickable player profile links with projection fallback", async () => {
  const hasPlayerLink = (html, hrefPattern) =>
    new RegExp(`<a\\b(?=[^>]*class="player-name-link")(?=[^>]*href="${hrefPattern}[^"]*")[^>]*>`).test(html);

  const dvWarHtml = await (await render("/tools/dv-war")).text();
  assert.ok(hasPlayerLink(dvWarHtml, "\\/players\\/bobby-witt-jr"), "dv-war links directory player");
  assert.ok(hasPlayerLink(dvWarHtml, "\\/tools\\/projections\\?player=mlb-"), "dv-war links non-directory player to projections");

  const depthChartHtml = await (await render("/tools/depth-chart")).text();
  assert.ok(hasPlayerLink(depthChartHtml, "\\/players\\/aaron-judge"), "depth-chart links directory player");
  assert.ok(hasPlayerLink(depthChartHtml, "\\/tools\\/projections\\?player=mlb-"), "depth-chart links non-directory player to projections");

  const faHtml = await (await render("/tools/free-agents")).text();
  assert.ok(hasPlayerLink(faHtml, "\\/players\\/tarik-skubal"), "free-agents links directory player");
  assert.ok(hasPlayerLink(faHtml, "\\/tools\\/projections\\?player="), "free-agents links non-directory player to projections");

  const projectionsHtml = await (await render("/tools/projections")).text();
  assert.ok(hasPlayerLink(projectionsHtml, "\\/players\\/"), "projections links directory player");

  const rankingsHtml = await (await render("/tools/rankings")).text();
  assert.ok(hasPlayerLink(rankingsHtml, "\\/players\\/"), "rankings links directory player");
});
