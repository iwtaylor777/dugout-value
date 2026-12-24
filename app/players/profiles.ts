import database from "../data/player-database.json";
import { initialSettings, valuePlayer } from "../../lib/value-model.mjs";
import { valuedPlayer } from "./directory";

/** Players whose page carries an extra section on how the model treats their contract. */
export const caseStudies = [
  { id: "mlb-665742", slug: "juan-soto" },
  { id: "mlb-805808", slug: "kevin-mcgonigle" },
] as const;

export function getCaseStudy(id: string) {
  const player = database.players.find((item) => item.id === id);
  if (!player || !caseStudies.some((c) => c.id === id)) return null;
  return valuedPlayer(player);
}

export function sotoOptionValues() {
  const player = getCaseStudy("mlb-665742")?.player;
  if (!player?.contractScenario) return null;
  return Object.fromEntries(player.contractScenario.options.map((option) => [
    option.id,
    valuePlayer({ ...player, contractScenario: { ...player.contractScenario, selectedId: option.id } }, initialSettings, database),
  ]));
}

export const money = (value: number) => `${value < 0 ? "−" : ""}$${Math.abs(value).toFixed(1)}M`;
export const percent = (value: number) => `${Math.round(value * 100)}%`;
