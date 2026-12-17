import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  filterDirectoryPlayers,
  foldSearchText,
  groupSearchResults,
  searchSiteIndex,
} from "../lib/site-search.mjs";

const sampleIndex = [
  {
    id: "player:julio-rodriguez",
    label: "Julio Rodríguez",
    sublabel: "SEA · CF",
    href: "/players/julio-rodriguez",
    kind: "player",
    searchText: foldSearchText("Julio Rodríguez SEA Seattle Mariners CF"),
  },
  {
    id: "player:jose-ramirez",
    label: "José Ramírez",
    sublabel: "CLE · 3B",
    href: "/players/jose-ramirez",
    kind: "player",
    searchText: foldSearchText("José Ramírez CLE Cleveland Guardians 3B"),
  },
  {
    id: "player:bobby-witt-jr",
    label: "Bobby Witt Jr.",
    sublabel: "KC · SS",
    href: "/players/bobby-witt-jr",
    kind: "player",
    searchText: foldSearchText("Bobby Witt Jr. KC Kansas City Royals SS"),
  },
  {
    id: "team:los-angeles-dodgers",
    label: "Los Angeles Dodgers",
    sublabel: "LAD · NL West",
    href: "/teams/los-angeles-dodgers",
    kind: "team",
    searchText: foldSearchText("LAD Los Angeles Dodgers NL NL West"),
  },
  {
    id: "team:boston-red-sox",
    label: "Boston Red Sox",
    sublabel: "BOS · AL East",
    href: "/teams/boston-red-sox",
    kind: "team",
    searchText: foldSearchText("BOS Boston Red Sox AL AL East"),
  },
  {
    id: "tool:/tools/trade",
    label: "Trade builder",
    sublabel: "Build a deal and see how the two sides stack up.",
    href: "/tools/trade",
    kind: "tool",
    searchText: foldSearchText("Trade builder Build a deal and see how the two sides stack up."),
  },
  {
    id: "tool:/tools/projections",
    label: "Player projections",
    sublabel: "Explore Dugout Value and ZiPS forecasts for your favorite players.",
    href: "/tools/projections",
    kind: "tool",
    searchText: foldSearchText("Player projections Explore Dugout Value and ZiPS forecasts"),
  },
];

test("foldSearchText strips diacritics and normalizes case and whitespace", () => {
  assert.equal(foldSearchText("  Julio Rodríguez "), "julio rodriguez");
  assert.equal(foldSearchText("José Ramírez"), "jose ramirez");
  assert.equal(foldSearchText(""), "");
});

test("searchSiteIndex matches accented player names with or without diacritics", () => {
  const withoutAccent = searchSiteIndex(sampleIndex, "Rodriguez");
  assert.equal(withoutAccent[0]?.href, "/players/julio-rodriguez");

  const withAccent = searchSiteIndex(sampleIndex, "Rodríguez");
  assert.equal(withAccent[0]?.href, "/players/julio-rodriguez");

  const jose = searchSiteIndex(sampleIndex, "jose ramirez");
  assert.equal(jose[0]?.href, "/players/jose-ramirez");
});

test("searchSiteIndex matches teams by abbreviation and city/nickname", () => {
  const indexWithVlad = [
    {
      id: "player:vladimir-guerrero-jr",
      label: "Vladimir Guerrero Jr.",
      sublabel: "TOR · 1B",
      href: "/players/vladimir-guerrero-jr",
      kind: "player",
      searchText: foldSearchText("Vladimir Guerrero Jr. TOR Toronto Blue Jays 1B"),
    },
    ...sampleIndex,
  ];
  const byAbbr = searchSiteIndex(indexWithVlad, "LAD");
  assert.equal(byAbbr[0]?.href, "/teams/los-angeles-dodgers");
  const groupedAbbr = groupSearchResults(byAbbr);
  assert.equal(groupedAbbr.groups[0]?.label, "Teams");
  assert.equal(groupedAbbr.flat[0]?.href, "/teams/los-angeles-dodgers");

  const byName = searchSiteIndex(indexWithVlad, "Dodgers");
  assert.equal(byName[0]?.href, "/teams/los-angeles-dodgers");
});

test("searchSiteIndex caps results at 10 and groupSearchResults preserves Players, Teams, Tools order", () => {
  const many = Array.from({ length: 15 }, (_, i) => ({
    id: `player:p-${i}`,
    label: `Player Test ${i}`,
    sublabel: "NYY · OF",
    href: `/players/player-test-${i}`,
    kind: "player",
    searchText: foldSearchText(`Player Test ${i} NYY OF`),
  }));
  const results = searchSiteIndex([...many, ...sampleIndex], "player");
  assert.equal(results.length, 10);

  const mixed = searchSiteIndex(sampleIndex, "o");
  const { groups, flat } = groupSearchResults(mixed);
  assert.deepEqual(
    groups.map((g) => g.label),
    ["Players", "Teams", "Tools"],
  );
  assert.equal(flat.length, mixed.length);
});

test("filterDirectoryPlayers filters by accent-folded query, team, and position", () => {
  const rows = [
    { name: "Julio Rodríguez", team: "SEA", position: "CF", isFreeAgent: false },
    { name: "Bobby Witt Jr.", team: "KC", position: "SS", isFreeAgent: false },
    { name: "Shohei Ohtani", team: "LAD", position: "DH", isFreeAgent: false },
    { name: "Mookie Betts", team: "LAD", position: "SS/2B", isFreeAgent: false },
  ];

  assert.equal(filterDirectoryPlayers(rows, { query: "rodriguez" }).length, 1);
  assert.equal(filterDirectoryPlayers(rows, { team: "LAD" }).length, 2);
  assert.equal(filterDirectoryPlayers(rows, { position: "SS" }).length, 2);
  assert.equal(filterDirectoryPlayers(rows, { position: "2B" }).length, 1);
  assert.equal(filterDirectoryPlayers(rows, { team: "LAD", position: "SS" }).length, 1);
  assert.equal(filterDirectoryPlayers(rows, { query: "zzzzzz" }).length, 0);
});

test("new client components never import player-database.json", () => {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
  for (const rel of ["app/site-search.tsx", "app/players/players-directory-table.tsx", "lib/site-search.mjs"]) {
    const source = fs.readFileSync(path.join(root, rel), "utf8");
    assert.doesNotMatch(source, /player-database\.json/, `${rel} must not import player-database.json`);
  }
});
