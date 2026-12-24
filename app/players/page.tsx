import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import { Publication } from "../site-shell";
import { money } from "./profiles";
import { getPlayerDirectory } from "./directory";
import { getTeamByAbbr, teamDataMeta } from "../teams/team-data";

const title = "2027 MLB player projections and trade values";
const description = "2027 WAR projections and estimated surplus value for 150 MLB players and free agents, ranked by surplus value.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/players" });

export default function Players() {
  const directory = getPlayerDirectory();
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
      <div className="article-table-wrap row-links">
        <table>
          <thead>
            <tr>
              <th scope="col">Player</th>
              <th scope="col">Team</th>
              <th scope="col">Position</th>
              <th scope="col" className="num">2027 WAR</th>
              <th scope="col" className="num">Surplus value</th>
              <th scope="col" className="num">Controlled through</th>
            </tr>
          </thead>
          <tbody>
            {directory.map((p) => (
              <tr key={p.id}>
                <th scope="row"><Link href={`/players/${p.slug}`}>{p.name}</Link></th>
                <td>{p.freeAgent?.status === "available" ? "Free agent" : getTeamByAbbr(p.team)?.name ?? "—"}</td>
                <td>{p.position}</td>
                <td className="num">{p.war2027 != null ? p.war2027.toFixed(1) : "—"}</td>
                <td className="num">{p.freeAgent && p.freeAgent.status !== "staying" ? "—" : money(p.surplus)}</td>
                <td className="num">{p.freeAgent ? "—" : p.controlThrough ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="page-end-link"><Link className="text-link" href="/tools/projections">Search all player projections →</Link></p>
    </Publication>
  );
}
