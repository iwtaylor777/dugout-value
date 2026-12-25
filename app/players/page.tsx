import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import { Publication } from "../site-shell";
import { money } from "./profiles";
import { getPlayerDirectory } from "./directory";
import { getAllTeams, getTeamByAbbr, teamDataMeta } from "../teams/team-data";
import { PlayersDirectoryTable, type DirectoryRow } from "./players-directory-table";

const title = "2027 MLB player projections and trade values";
const description = "2027 WAR projections and estimated surplus value for 150 MLB players and free agents, ranked by surplus value.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/players" });

export default function Players() {
  const directory = getPlayerDirectory();
  const teamNameByAbbr = new Map(getAllTeams().map((t) => [t.abbr, t.name]));

  const rows: DirectoryRow[] = directory.map((p) => {
    const teamInfo = getTeamByAbbr(p.team);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      team: p.team,
      teamName: p.freeAgent?.status === "available" ? "Free agent" : teamInfo?.name ?? "—",
      position: p.position,
      war2027: p.war2027,
      surplusFormatted: p.freeAgent && p.freeAgent.status !== "staying" ? "—" : money(p.surplus),
      controlLabel: p.freeAgent ? "—" : (p.controlThrough != null ? String(p.controlThrough) : "—"),
      isFreeAgent: p.freeAgent?.status === "available",
    };
  });

  const teamAbbrs = Array.from(new Set(directory.map((p) => p.team).filter((t): t is string => Boolean(t)))).sort();
  const teams = teamAbbrs.map((abbr) => ({ abbr, name: teamNameByAbbr.get(abbr) ?? abbr }));
  const POSITION_ORDER = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "OF", "DH", "SP", "RP", "P", "TWP"];
  const positionSet = new Set<string>();
  for (const p of directory) {
    for (const part of p.position.split("/")) {
      const trimmed = part.trim();
      if (trimmed && trimmed !== "—") positionSet.add(trimmed);
    }
  }
  const positions = Array.from(positionSet).sort((a, b) => {
    const ia = POSITION_ORDER.indexOf(a);
    const ib = POSITION_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  return (
    <Publication>
      <JsonLd
        data={{
          ...webPageJsonLd({ type: "CollectionPage", title, description, path: "/players", dateModified: teamDataMeta.updated }),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: directory.slice(0, 50).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/players/${p.slug}`, name: p.name })),
          },
        }}
      />
      <header className="section-intro">
        <h1>Players</h1>
        <p>2027 projections and <Link href="/methods/surplus-value">surplus value</Link> for 150 players.</p>
      </header>
      <PlayersDirectoryTable rows={rows} teams={teams} positions={positions} />
      <p className="page-end-link"><Link className="text-link" href="/tools/projections">Search all player projections →</Link></p>
    </Publication>
  );
}
