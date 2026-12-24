import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import { Publication } from "../site-shell";
import { getAllPlayers } from "./directory";
import { getTeamByAbbr, teamDataMeta } from "../teams/team-data";
import { PlayerDirectoryTable } from "./player-directory-table";

const title = "2027 MLB player projections and trade values";
const description = "2027 WAR projections and estimated surplus value across the full MLB player and prospect pool, ranked by surplus value.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/players" });

export default function Players() {
  const directory = [...getAllPlayers()].sort((a, b) => b.surplus - a.surplus || (b.war2027 ?? -99) - (a.war2027 ?? -99) || a.name.localeCompare(b.name));
  const rows = directory.map((p) => {
    const teamInfo = getTeamByAbbr(p.team);
    return {
      slug: p.slug,
      id: p.id,
      name: p.name,
      team: p.freeAgent?.status === "available" ? "Free agent" : (teamInfo?.name ?? p.team),
      teamSlug: p.freeAgent?.status === "available" ? null : (teamInfo?.slug ?? null),
      position: p.position,
      kind: p.kind,
      war2027: p.war2027,
      surplus: p.freeAgent && p.freeAgent.status !== "staying" ? null : p.surplus,
      controlThrough: p.freeAgent ? null : p.controlThrough,
      isFreeAgent: p.freeAgent?.status === "available",
    };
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
        <p>2027 projections and <Link href="/methods/surplus-value">surplus value</Link> across all {directory.length.toLocaleString("en-US")} MLB players, prospects, and free agents.</p>
      </header>
      <PlayerDirectoryTable players={rows} />
      <p className="page-end-link"><Link className="text-link" href="/tools/projections">Search all player projections →</Link></p>
    </Publication>
  );
}
