import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_PAGE_SIZE,
  getPaginationPages,
  matchesPositionGroup,
  PAGE_SIZE_OPTIONS,
  paginateItems,
  RANKING_POSITION_GROUPS,
} from "../lib/leaderboard-pagination.mjs";

test("paginateItems slices pages accurately, clamps bounds, and handles empty lists", () => {
  const items = Array.from({ length: 2516 }, (_, index) => index + 1);
  assert.deepEqual(PAGE_SIZE_OPTIONS, [50, 100, 250]);
  assert.equal(DEFAULT_PAGE_SIZE, 50);

  const page1 = paginateItems(items, 1, 50);
  assert.equal(page1.items.length, 50);
  assert.equal(page1.startRow, 1);
  assert.equal(page1.endRow, 50);
  assert.equal(page1.currentPage, 1);
  assert.equal(page1.totalPages, 51);
  assert.equal(page1.totalItems, 2516);
  assert.equal(page1.items[0], 1);
  assert.equal(page1.items[49], 50);

  const lastPage = paginateItems(items, 999, 50);
  assert.equal(lastPage.currentPage, 51);
  assert.equal(lastPage.items.length, 16);
  assert.equal(lastPage.startRow, 2501);
  assert.equal(lastPage.endRow, 2516);

  const page250 = paginateItems(items, 2, 250);
  assert.equal(page250.items.length, 250);
  assert.equal(page250.startRow, 251);
  assert.equal(page250.endRow, 500);
  assert.equal(page250.totalPages, 11);

  const empty = paginateItems([], 3, 50);
  assert.equal(empty.items.length, 0);
  assert.equal(empty.currentPage, 1);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.startRow, 0);
  assert.equal(empty.endRow, 0);
});

test("getPaginationPages emits compact numbered tokens with ellipsis gaps", () => {
  assert.deepEqual(getPaginationPages(1, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(getPaginationPages(1, 51), [1, 2, 3, 4, "ellipsis", 51]);
  assert.deepEqual(getPaginationPages(3, 51), [1, 2, 3, 4, "ellipsis", 51]);
  assert.deepEqual(getPaginationPages(10, 51), [1, "ellipsis", 9, 10, 11, "ellipsis", 51]);
  assert.deepEqual(getPaginationPages(50, 51), [1, "ellipsis", 48, 49, 50, 51]);
  assert.deepEqual(getPaginationPages(51, 51), [1, "ellipsis", 48, 49, 50, 51]);
});

test("matchesPositionGroup covers standard positions, outfield grouping, pitchers, and multi-position players", () => {
  assert.deepEqual(RANKING_POSITION_GROUPS, ["ALL", "C", "1B", "2B", "3B", "SS", "OF", "DH", "SP", "RP"]);
  assert.equal(matchesPositionGroup({ position: "SS" }, "ALL"), true);
  assert.equal(matchesPositionGroup({ position: "2B/SS" }, "SS"), true);
  assert.equal(matchesPositionGroup({ position: "2B/SS" }, "3B"), false);
  assert.equal(matchesPositionGroup({ position: "CF" }, "OF"), true);
  assert.equal(matchesPositionGroup({ position: "LF/RF" }, "OF"), true);
  assert.equal(matchesPositionGroup({ position: "P", role: "starter" }, "SP"), true);
  assert.equal(matchesPositionGroup({ position: "P", role: "starter" }, "RP"), false);
  assert.equal(matchesPositionGroup({ position: "P", role: "reliever" }, "RP"), true);
  assert.equal(matchesPositionGroup({ position: "SIRP", kind: "prospect" }, "RP"), true);
  assert.equal(matchesPositionGroup({ position: "TWP", role: "two-way" }, "SP"), true);
  assert.equal(matchesPositionGroup({ position: "TWP", role: "two-way" }, "DH"), true);
});
