import type { Metadata } from "next";
import Link from "next/link";
import { Publication } from "../site-shell";
import { longDate, pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import { getAllTeams, teamDataMeta } from "./team-data";

const title = "2027 MLB team projections: WAR, wins and payroll";
const description = `Projected 2027 WAR, wins and luxury-tax payroll for all 30 MLB teams, with signings and trades through ${longDate(teamDataMeta.updated)}.`;

export const metadata: Metadata = pageMetadata({ title, description, path: "/teams" });

const money = (v: number) => `$${v.toFixed(0)}M`;

export default function TeamsIndexPage() {
  const teams = getAllTeams();
  const [first, second, third] = teams;
  return (
    <Publication>
      <JsonLd
        data={{
          ...webPageJsonLd({ type: "CollectionPage", title, description, path: "/teams", dateModified: teamDataMeta.updated }),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: teams.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/teams/${t.slug}`, name: t.name })),
          },
        }}
      />
      <header className="section-intro">
        <h1>2027 team projections</h1>
        <p>
          The {first.name} project as the best team in baseball, followed by the {second.name} and {third.name}. Includes signings and trades through {longDate(teamDataMeta.updated)}.
        </p>
      </header>
      <div className="article-table-wrap row-links">
        <table>
          <thead>
            <tr>
              <th scope="col" className="num">Rank</th>
              <th scope="col">Team</th>
              <th scope="col">Division</th>
              <th scope="col" className="num">2027 WAR</th>
              <th scope="col" className="num">Projected wins</th>
              <th scope="col" className="num">2027 luxury-tax payroll</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <tr key={team.abbr}>
                <td className="num">{team.warRank}</td>
                <th scope="row"><Link href={`/teams/${team.slug}`}>{team.name}</Link></th>
                <td>{team.division}</td>
                <td className="num">{team.projectedWar.toFixed(1)}</td>
                <td className="num">{team.projectedWins}</td>
                <td className="num">{money(team.cbt2027)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="page-end-link"><Link className="text-link" href="/tools/depth-chart">Change a team’s roster →</Link></p>
    </Publication>
  );
}
