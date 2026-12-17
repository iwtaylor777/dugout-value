import { getPlayerDirectory } from "./players/directory";
import { profiles } from "./players/profiles";
import { getAllTeams } from "./teams/team-data";
import { toolCards } from "./editorial-content";
import { foldSearchText, type SearchItem } from "../lib/site-search.mjs";

let cachedSearchIndex: SearchItem[] | null = null;

/**
 * Server-side search index builder combining directory players, model case studies,
 * MLB teams, and interactive tools into compact serializable items.
 * Never import this file from a client component.
 */
export function getSearchIndex(): SearchItem[] {
  if (cachedSearchIndex) return cachedSearchIndex;

  const teams = getAllTeams();
  const teamNameByAbbr = new Map(teams.map((t) => [t.abbr, t.name]));

  const playerItems: SearchItem[] = getPlayerDirectory().map((p) => {
    const teamLabel = p.team ?? (p.isFreeAgent ? "FA" : null);
    const sublabel = [teamLabel, p.position].filter(Boolean).join(" · ");
    const teamName = p.team ? teamNameByAbbr.get(p.team) ?? "" : "";
    return {
      id: `player:${p.slug}`,
      label: p.name,
      sublabel,
      href: `/players/${p.slug}`,
      kind: "player",
      searchText: foldSearchText([p.name, p.team, teamName, p.position].filter(Boolean).join(" ")),
    };
  });

  const caseStudyItems: SearchItem[] = profiles.map((profile) => ({
    id: `case-study:${profile.id}`,
    label: profile.name,
    sublabel: "Model case study",
    href: `/players/${profile.id}`,
    kind: "player",
    searchText: foldSearchText(`${profile.name} case study`),
  }));

  const teamItems: SearchItem[] = teams.map((team) => ({
    id: `team:${team.slug}`,
    label: team.name,
    sublabel: `${team.abbr} · ${team.division}`,
    href: `/teams/${team.slug}`,
    kind: "team",
    searchText: foldSearchText(`${team.abbr} ${team.name} ${team.league} ${team.division}`),
  }));

  const toolItems: SearchItem[] = toolCards.map((tool) => ({
    id: `tool:${tool.href}`,
    label: tool.title,
    sublabel: tool.shortDescription,
    href: tool.href,
    kind: "tool",
    searchText: foldSearchText(`${tool.title} ${tool.shortDescription}`),
  }));

  cachedSearchIndex = [...playerItems, ...caseStudyItems, ...teamItems, ...toolItems];
  return cachedSearchIndex;
}
