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
  const database = JSON.parse(
    fs.readFileSync(new URL("../app/data/player-database.json", import.meta.url), "utf8"),
  );
  const faTracker = JSON.parse(
    fs.readFileSync(new URL("../app/data/free-agent-tracker.json", import.meta.url), "utf8"),
  );
  const toSlug = (name) =>
    name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const valued = database.players.map((p) => ({
    p,
    est: valuePlayer(p, initialSettings, database),
    s27: p.seasons?.find((s) => s.year === 2027)?.war ?? null,
  }));
  const pickedIds = new Set();
  const picked = [];
  for (const item of [...valued].sort((a, b) => (b.est.total ?? 0) - (a.est.total ?? 0))) {
    if (picked.length >= 90) break;
    if (!pickedIds.has(item.p.id)) { pickedIds.add(item.p.id); picked.push(item); }
  }
  for (const item of [...valued].sort((a, b) => (b.s27 ?? 0) - (a.s27 ?? 0))) {
    if (picked.length >= 120) break;
    if (!pickedIds.has(item.p.id)) { pickedIds.add(item.p.id); picked.push(item); }
  }
  for (const fa of [...faTracker.players].sort((a, b) => (b.total ?? 0) - (a.total ?? 0)).slice(0, 45)) {
    if (picked.length >= 150) break;
    if (pickedIds.has(fa.id)) continue;
    const match = valued.find((v) => v.p.id === fa.id);
    if (match) { pickedIds.add(match.p.id); picked.push(match); }
  }
  const usedSlugs = new Set();
  const expected = {};
  for (const { p } of picked) {
    const base = toSlug(p.name);
    let slug = base;
    if (usedSlugs.has(slug)) slug = `${base}-${(p.team || p.id).toLowerCase()}`;
    if (usedSlugs.has(slug)) slug = `${base}-${p.id.replace(/[^a-z0-9]/gi, "")}`;
    usedSlugs.add(slug);
    expected[p.id] = slug;
  }
  for (const id of ["mlb-665742", "mlb-805808", "mlb-592450"]) {
    if (!expected[id]) expected[id] = id;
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

  const sotoCaseHtml = await (await render("/players/mlb-665742")).text();
  assert.match(sotoCaseHtml, /href="\/tools\/trade\?team=NYM&amp;add=mlb-665742"/);

  const skubalHtml = await (await render("/players/tarik-skubal")).text();
  assert.match(skubalHtml, /href="\/tools\/free-agents\?fa=mlb-669373"/);
  assert.match(skubalHtml, /href="\/tools\/gm\?team=LAD&amp;fa=mlb-669373"/);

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
