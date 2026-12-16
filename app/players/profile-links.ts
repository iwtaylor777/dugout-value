import playerProfileSlugs from "../data/player-profile-slugs.json";
import { playerProfileHref } from "../../lib/tool-links.mjs";

const slugById = playerProfileSlugs as Record<string, string>;

export function getPlayerProfileSlug(playerId: string | null | undefined): string | null {
  if (!playerId) return null;
  return Object.hasOwn(slugById, playerId) ? slugById[playerId] : null;
}

export function getPlayerHref(playerId: string | null | undefined): string {
  return playerProfileHref(playerId, slugById);
}
