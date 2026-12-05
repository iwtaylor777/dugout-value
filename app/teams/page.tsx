import type { Metadata } from "next";
import Link from "next/link";
import { Publication } from "../site-shell";
import { pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import { getAllTeams, teamDataMeta } from "./team-data";

const title = "2027 MLB team outlooks & depth charts";
const description = "Projected 2027 WAR, estimated payroll commitments, and top trade-value assets for all 30 MLB teams, built from Dugout Value projections.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/teams" });

const money = (v: number) => `$${v >= 100 ? v.toFixed(0) : v.toFixed(1)}M`;

export default function TeamsIndexPage() {
  const teams = getAllTeams();
  return (
    <Publication>
      <JsonLd
        data={{
          ...webPageJsonLd({ type: "CollectionPage", title, description, path: "/teams", datePublished: teamDataMeta.depthBuilt }),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: teams.map((t, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${SITE_URL}/teams/${t.slug}`,
              name: `${t.name} 2027 outlook`,
            })),
          },
        }}
      />
      <header className="section-intro">
        <p className="eyebrow">2027 MLB outlooks</p>
        <h1>30 MLB team outlooks</h1>
        <p>
          Projected 2027 roster WAR, estimated CBT payroll commitments, and each club’s top trade-value assets. Open any team for its breakdown, or jump straight into{" "}
          <Link href="/tools/gm">GM mode</Link> or <Link href="/tools/depth-chart">Depth charts</Link>.
        </p>
      </header>
      <div className="article-table-wrap">
        <table>
          <caption>All 30 MLB clubs ranked by projected 2027 roster WAR (replacement baseline ≈ 48 wins).</caption>
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Team</th>
              <th scope="col">Division</th>
              <th scope="col" className="num">2027 WAR</th>
              <th scope="col" className="num">Est. wins</th>
              <th scope="col" className="num">2027 CBT payroll</th>
              <th scope="col">Top trade asset</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <tr key={team.abbr}>
                <td>{team.warRank}</td>
                <th scope="row">
                  <Link href={`/teams/${team.slug}`}>{team.name}</Link>
                </th>
                <td>{team.division}</td>
                <td className="num"><strong>{team.projectedWar.toFixed(1)}</strong></td>
                <td className="num">{team.projectedWins}</td>
                <td className="num">{money(team.cbt2027)}</td>
                <td>{team.topSurplusAssets[0] ? `${team.topSurplusAssets[0].name} (${money(team.topSurplusAssets[0].surplus)})` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <aside className="editorial-principle">
        <h2>Try your own offseason</h2>
        <p>
          Want to sign free agents, make trades, and simulate 10,000 seasons for any of these 30 clubs? Take over a front office in GM mode or tweak playing time in Depth charts.
        </p>
        <p className="section-links">
          <Link className="text-link" href="/tools/gm">Open GM mode →</Link>
          <Link className="text-link" href="/tools/depth-chart">Open depth charts →</Link>
          <Link className="text-link" href="/tools/finder">Open trade finder →</Link>
        </p>
      </aside>
    </Publication>
  );
}
