import type { MetadataRoute } from "next";
import { toolCards } from "./editorial-content";
import { articles } from "./articles";
import { SITE_URL } from "./seo";
import ledger from "./data/ledger.json";
import { profiles } from "./players/profiles";
import { getPrerenderedPlayerDirectory } from "./players/directory";
import { getAllTeams, teamDataMeta } from "./teams/team-data";

/** Every public route: the pages, each article, each tool, 30 team outlooks, and top 150 player pages. */
export default function sitemap(): MetadataRoute.Sitemap {
  const newest = articles.map(a => a.published).sort().at(-1);
  const index = (path: string, priority: number, lastModified?: string) => ({ url: `${SITE_URL}${path}`, priority, changeFrequency: "weekly" as const, ...(lastModified ? { lastModified } : {}) });
  const pages = [
    index("", 1, newest),
    index("/analysis", 0.9, newest),
    index("/research", 0.8, newest),
    index("/tools", 0.8, ledger.capturedAt),
    index("/teams", 0.8, teamDataMeta.depthBuilt),
    index("/players", 0.7, teamDataMeta.dbRefreshed),
    index("/methods", 0.6),
    index("/about", 0.5),
    index("/ledger", 0.5, ledger.capturedAt),
    { url: `${SITE_URL}/privacy`, priority: 0.2 },
  ];
  const posts = articles.map(a => ({ url: `${SITE_URL}/analysis/${a.slug}`, lastModified: a.published, priority: 0.9, changeFrequency: "monthly" as const }));
  const tools = toolCards.map(t => ({ url: `${SITE_URL}${t.href}`, lastModified: ledger.capturedAt, priority: 0.8 }));
  const teams = getAllTeams().map(team => ({ url: `${SITE_URL}/teams/${team.slug}`, lastModified: teamDataMeta.depthBuilt, priority: 0.7, changeFrequency: "weekly" as const }));
  const records = ledger.records.map(record => ({ url: `${SITE_URL}/ledger/${record.slug}`, lastModified: ledger.capturedAt, priority: 0.4 }));
  const caseStudies = profiles.map(profile => ({ url: `${SITE_URL}/players/${profile.id}`, lastModified: ledger.capturedAt, priority: 0.5 }));
  const playerPages = getPrerenderedPlayerDirectory().map(player => ({ url: `${SITE_URL}/players/${player.slug}`, lastModified: teamDataMeta.dbRefreshed, priority: 0.6, changeFrequency: "weekly" as const }));
  return [...pages, index("/methods/surplus-value", 0.6), ...posts, ...tools, ...teams, ...records, ...caseStudies, ...playerPages];
}
