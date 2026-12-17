import test from 'node:test';
import assert from 'node:assert/strict';
import { expectedMarket, offerPresets, prospectBrief, ownedRoster, couldFitBudget, alternativeRole, isUsefulAlternative, resultImpact, tradeRosterImpact } from '../lib/gm-experience.mjs';
import { GLOSSARY, getGlossaryEntry } from '../lib/glossary.mjs';
import { allocate } from '../lib/depth-chart.mjs';
import { playerContract } from '../lib/gm-sim.mjs';

test('trade fit separates two-way workloads and reports a retained player losing all playing time', () => {
  const bat = { i:'two-bat', pid:'two', n:'Two-way', k:'b', e:['DH'], r:4, x:700 };
  const pit = { i:'two-pit', pid:'two', n:'Two-way', k:'p', e:['SP'], r:4, x:150 };
  const incumbent = { i:'inc', pid:'inc', n:'Incumbent', k:'b', e:['DH'], r:1, x:300 };
  const outgoing = { i:'out', pid:'out', n:'Outgoing', k:'b', e:['LF'], r:1, x:300 };
  const before=allocate([incumbent,outgoing]),after=allocate([incumbent,bat,pit]);
  const impact=tradeRosterImpact(before,after,['two','prospect']);
  assert.equal(impact.warChange,after.total-before.total);
  assert.ok(Math.abs(impact.positions.reduce((n,p)=>n+p.change,0)-impact.warChange)<1e-8);
  assert.deepEqual(impact.incoming.map(row=>row.unit).sort(),['IP','PA']);
  assert.ok(impact.displaced.some(row=>row.name==='Incumbent'));
  assert.equal(impact.displaced.find(row=>row.name==='Incumbent').loss, 300);
  assert.ok(!impact.displaced.some(row=>row.name==='Outgoing'));
  assert.ok(!impact.incoming.some(row=>row.pid==='prospect'));
  assert.ok(!('need' in impact)&&!('received' in impact));
});

test('expected market uses broad public ranges, never a private asking threshold', () => {
  const row = { years: 2, aav: 13, marketForecast: { reference: { years: 2, aav: 13 } } };
  const range = expectedMarket(row);
  assert.deepEqual(range, { lowYears: 1, highYears: 3, lowAav: 10, highAav: 16, basis: 'Based on public contract forecasts' });
  assert.deepEqual(expectedMarket({ ...row, seed: 901, privateAsk: 15.2 }), range);
  const uncertain = expectedMarket({ years: 2, aav: 13 });
  assert.ok(uncertain.highAav - uncertain.lowAav > range.highAav - range.lowAav);
  assert.equal(uncertain.highYears, range.highYears, 'the displayed term range stays within accepted negotiation terms');
});

test('range covers disagreement in public forecasts and handles thin markets', () => {
  const range = expectedMarket({ years: 5, aav: 25, marketForecast: { reference: { years: 5, aav: 25 }, forecasts: [{ aav: 20 }, { aav: 30 }] } });
  assert.ok(range.lowAav < 20 && range.highAav > 30);
  assert.deepEqual(expectedMarket({ aav: .8, years: 1 }), { lowYears: 1, highYears: 1, lowAav: .8, highAav: 2, basis: 'Minimum-salary / depth market' });
  assert.equal(expectedMarket({}).lowAav, null);
  assert.equal(expectedMarket({ years: 13, aav: 40 }).highYears, 13);
});

test('prospect description only shows known scouting information', () => {
  assert.equal(prospectBrief({ pos: 'OF', age: 22 }), 'OF · age 22');
  assert.equal(prospectBrief({ pos: 'SS', age: 20, fv: '45+', eta: 2028 }), 'SS · age 20 · 45+ FV · ETA 2028');
});

test('signed players without trade valuations remain on the roster with their actual contract', () => {
  const ctx = { players: [{ pid: 'leo', n: 'Leo Jimenez', e: ['SS', '2B'] }], tracker: { players: [{ id: 'leo', name: 'Leo Jimenez', pos: 'SS/2B', age: 26 }] }, sim: { players: { known: { n: 'Known prospect', pos: 'OF', k: 'p', age: 21, fv: 45, v20: 1, v10: 1, v05: 1 } } } };
  const league = { owner: new Map([['leo', 'PIT'], ['known', 'PIT'], ['other', 'BOS']]), newContracts: new Map([['leo', { years: 1, total: 6 }]]) };
  const roster = ownedRoster(ctx, league.owner, 'PIT');
  assert.equal(roster.length, 2);
  const leo = roster.find(player => player.pid === 'leo');
  assert.equal(leo.v.n, 'Leo Jimenez');
  assert.equal(leo.v.pos, 'SS/2B');
  assert.equal(leo.priced, false);
  assert.equal('v10' in leo.v, false);
  assert.equal(roster.find(player => player.pid === 'known').priced, true);
  assert.equal(playerContract(ctx, league, 'leo').hit, 6);
  assert.deepEqual(playerContract(ctx, league, 'leo').seasons, [{ year: 2027, salary: 6, type: 'fixed' }]);
});

test('budget discovery uses public low range, preserves pending bids and unknown markets', () => {
  assert.equal(couldFitBudget({ aav: 10, years: 1 }, 16.3), true);
  assert.equal(couldFitBudget({ aav: 10, years: 1 }, 16.3 - 9 - 6), false);
  assert.equal(couldFitBudget({ aav: 10, years: 1 }, 1.3, true), true);
  assert.equal(couldFitBudget({}, 1.3), true);
  assert.equal(couldFitBudget({}, .3), false);
  assert.equal(couldFitBudget({}, .8), true);
  assert.equal(couldFitBudget({}, -1, true), true);
  assert.equal(couldFitBudget({ aav: .8, years: 1 }, -1), false);
});

test('alternatives preserve the intended Sosa shortstop role instead of listed third base', () => {
  const sosa = { eligible: ['3B', 'SS', '2B'], projectedPositions: ['3B'] };
  assert.equal(alternativeRole({ ...sosa, selectedRole: 'SS' }), 'SS');
  assert.equal(alternativeRole({ ...sosa, selectedRole: 'All', rememberedRole: 'SS' }), 'SS');
  // Restored saves derive fit even when the original target signed elsewhere.
  assert.equal(alternativeRole({ ...sosa, projectedPositions: ['SS'] }), 'SS');
  assert.equal(alternativeRole({ ...sosa, projectedPositions: [] }), '3B');
  assert.equal(alternativeRole({ eligible: [] }), 'All');
  assert.equal(isUsefulAlternative({ gain: 0, positions: ['SS'] }, 'SS'), false);
  assert.equal(isUsefulAlternative({ gain: 1, positions: ['DH'] }, 'SS'), false);
  assert.equal(isUsefulAlternative({ gain: 1, positions: ['SS'] }, 'SS'), true);
});

test('result headline describes positive, negative and effectively unchanged outcomes honestly', () => {
  assert.deepEqual(resultImpact(1.4, .052), { headline: '1.4 more projected wins', playoffs: 'Playoff odds 5.2 points higher' });
  assert.deepEqual(resultImpact(-1.4, -.052), { headline: '1.4 fewer projected wins', playoffs: 'Playoff odds 5.2 points lower' });
  assert.deepEqual(resultImpact(-.001, -.00001), { headline: 'No change in projected wins', playoffs: 'Playoff odds unchanged' });
});

test('offerPresets computes valid public Low/Mid/High presets without exceeding highAav or exposing private asks', () => {
  const row = { years: 5, aav: 28, marketForecast: { reference: { years: 5, aav: 28 }, consensus: { minYears: 4, maxYears: 6 } } };
  const presets = offerPresets(row);
  assert.equal(presets.length, 3);
  assert.deepEqual(presets.map(p => p.label), ['Low', 'Mid', 'High']);
  assert.deepEqual(offerPresets({ ...row, seed: 42, privateAsk: 39.5 }), presets);
  const { highAav } = expectedMarket(row);
  for (const preset of presets) {
    assert.ok(preset.years >= 1 && preset.years <= 13);
    assert.ok(preset.total >= preset.years * 0.8);
    assert.ok(preset.total / preset.years <= highAav + 1e-9);
  }
  assert.ok(presets[0].total < presets[1].total && presets[1].total < presets[2].total);
  const unknown = offerPresets({});
  assert.equal(unknown.length, 3);
  assert.ok(unknown.every(p => p.years >= 1 && p.total >= p.years * 0.8));
});

test('central glossary covers every required baseball and model acronym', () => {
  for (const term of ['WAR', 'fWAR', 'DV WAR', 'CBT', 'AAV', 'QO', 'FV', 'wOBA', 'NPB', 'ZiPS', 'PA', 'IP', 'PA + IP', 'Balls in play', 'model value', 'Home-run carry', 'secondary role']) {
    const entry = getGlossaryEntry(term);
    assert.ok(entry && entry.title && entry.definition.length > 15, term);
    assert.equal(GLOSSARY[term], entry);
  }
  assert.equal(getGlossaryEntry('UNKNOWN_TERM'), null);
});
