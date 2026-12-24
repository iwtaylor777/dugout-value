import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { allocate, teamsFor } from '../lib/depth-chart.mjs';
import { withDvProjection } from '../lib/dv-overlay.mjs';
import { initialSettings, valuePlayer } from '../lib/value-model.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL(`../app/data/${f}`, import.meta.url)));
const worker = (await import(new URL('../dist/server/index.js', import.meta.url).href)).default;
const page = async path => {
  const response = await worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: 'text/html' } }), { ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(response.status, 200, path);
  return (await response.text()).replaceAll('<!-- -->', '');
};

test('player pages publish the Dugout Value projection and value the tools show, not the raw database numbers', async () => {
  const database = read('player-database.json'), dv = read('dv-projections.json').players;
  for (const [id, slug] of [['mlb-805808', 'kevin-mcgonigle'], ['mlb-592450', 'aaron-judge'], ['mlb-691718', 'pete-crow-armstrong']]) {
    const player = database.players.find(p => p.id === id);
    const value = valuePlayer(withDvProjection(player, dv[id], player, database.meta.baseYear), initialSettings, database);
    const html = await page(`/players/${slug}`);
    assert.ok(html.includes(`projects for ${dv[id].three['2027'].toFixed(1)} WAR in 2027`), slug);
    assert.ok(html.includes(`$${Math.abs(value.total).toFixed(1)}M`), slug);
  }
});

test('team pages apply reported signings and trades, like the depth chart tool', async () => {
  const depth = read('depth-chart.json');
  const { team } = teamsFor(depth.players, read('free-agent-tracker.json'), read('free-agent-signings.json').entries, read('trades.json').trades);
  const totals = depth.teams.map(t => ({ ...t, war: allocate(depth.players.filter(p => team.get(p.i) === t.abbr)).total })).sort((a, b) => b.war - a.war);
  for (const name of ['Atlanta Braves', 'San Diego Padres', 'Boston Red Sox']) {
    const row = totals.find(t => t.name === name), rank = totals.indexOf(row) + 1;
    const html = await page(`/teams/${name.toLowerCase().replaceAll(' ', '-')}`);
    assert.ok(html.includes(`project for ${row.war.toFixed(1)} WAR`), name);
    assert.match(html, new RegExp(`${rank}(st|nd|rd|th) of 30 teams`), name);
  }
});

test('a signed free agent’s page gives his contract', async () => {
  assert.match(await page('/players/tarik-skubal'), /signed with the New York Mets for 9 years and \$450\.0M/);
});

test('tool pages serve their content, not a loading message, in the first main element', async () => {
  for (const tool of ['trade', 'finder', 'projections', 'rankings', 'free-agents', 'park-fit', 'depth-chart', 'gm', 'dv-war']) {
    const html = await page(`/tools/${tool}`);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    assert.ok(main.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').split(/\s+/).length > 200, tool);
    assert.doesNotMatch(html, /Loading baseball tools/, tool);
  }
});
