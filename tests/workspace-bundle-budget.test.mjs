import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { gzipSync } from "node:zlib";

const ROOT = new URL("..", import.meta.url).pathname;

test("trade-workspace client chunk stays within strict size budget and does not inline workspace JSON", async () => {
  const assetsDir = join(ROOT, "dist", "client", "assets");
  const files = await readdir(assetsDir);
  const workspaceChunks = files.filter(
    (name) => name.startsWith("trade-workspace-") && name.endsWith(".js"),
  );
  assert.ok(
    workspaceChunks.length >= 1,
    `Expected dist/client/assets/trade-workspace-*.js, found: ${files.join(", ")}`,
  );

  for (const chunkName of workspaceChunks) {
    const chunkPath = join(assetsDir, chunkName);
    const bytes = await readFile(chunkPath);
    const gzipBytes = gzipSync(bytes);
    const rawKiB = bytes.length / 1024;
    const gzipKiB = gzipBytes.length / 1024;

    assert.ok(
      rawKiB < 250,
      `Expected ${chunkName} raw size < 250 KiB, got ${rawKiB.toFixed(1)} KiB`,
    );
    assert.ok(
      gzipKiB < 75,
      `Expected ${chunkName} gzip size < 75 KiB, got ${gzipKiB.toFixed(1)} KiB`,
    );

    const text = bytes.toString("utf8");
    // Ensure the full player-database.json, dv-projections.json, and dv-detail-2027.json payloads are not inlined.
    assert.doesNotMatch(
      text,
      /mlb-660271.*mlb-592450|mlb-592450.*mlb-660271/,
      `${chunkName} must not inline player-database.json or dv-projections.json records`,
    );
    assert.doesNotMatch(
      text,
      /Dugout Value 2027 rate projections/,
      `${chunkName} must not inline dv-detail-2027.json`,
    );
  }
});

test("app/site-shell.tsx and app/methods/page.tsx import database-meta.json instead of player-database.json", async () => {
  const siteShell = await readFile(join(ROOT, "app", "site-shell.tsx"), "utf8");
  const methodsPage = await readFile(join(ROOT, "app", "methods", "page.tsx"), "utf8");
  const tradeWorkspace = await readFile(join(ROOT, "app", "trade-workspace.tsx"), "utf8");

  assert.doesNotMatch(siteShell, /player-database\.json/);
  assert.match(siteShell, /database-meta\.json/);

  assert.doesNotMatch(methodsPage, /player-database\.json/);
  assert.match(methodsPage, /database-meta\.json/);

  assert.doesNotMatch(tradeWorkspace, /import\s+\w+\s+from\s+["'][^"']*player-database\.json["']/);
  assert.doesNotMatch(tradeWorkspace, /import\s+\w+\s+from\s+["'][^"']*dv-projections\.json["']/);
  assert.doesNotMatch(tradeWorkspace, /import\s+\w+\s+from\s+["'][^"']*dv-detail-2027\.json["']/);
});

test("database-meta.json and public/data JSON assets stay in sync with app/data", async () => {
  const meta = JSON.parse(
    await readFile(join(ROOT, "app", "data", "database-meta.json"), "utf8"),
  );
  const db = JSON.parse(
    await readFile(join(ROOT, "app", "data", "player-database.json"), "utf8"),
  );
  assert.equal(meta.refreshed, db.meta.refreshed);
  assert.equal(meta.baseYear, db.meta.baseYear);
  assert.equal(meta.modelDate, db.meta.modelDate);
  assert.equal(meta.seasonPhase, db.meta.seasonPhase);
  assert.equal(meta.mlbCount, db.meta.mlbCount);
  assert.equal(meta.prospectCount, db.meta.prospectCount);

  for (const filename of [
    "player-database.json",
    "dv-projections.json",
    "dv-detail-2027.json",
  ]) {
    const src = await readFile(join(ROOT, "app", "data", filename));
    const pub = await readFile(join(ROOT, "public", "data", filename));
    assert.ok(src.equals(pub), `public/data/${filename} must match app/data/${filename}`);
  }
});
