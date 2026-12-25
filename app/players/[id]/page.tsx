import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { breadcrumbJsonLd, longDate, metaDescription, pageMetadata, webPageJsonLd } from "../../seo";
import { JsonLd } from "../../json-ld";
import { Publication } from "../../site-shell";
import { getCaseStudy, money, percent, sotoOptionValues } from "../profiles";
import { getDirectoryPlayerBySlug, getPlayerDirectory, type DirectoryPlayer } from "../directory";
import { getTeamByAbbr, teamDataMeta } from "../../teams/team-data";
import { freeAgentsUrl, gmModeUrl, projectionsUrl, tradeBuilderUrl } from "../../../lib/tool-links.mjs";

export function generateStaticParams() {
  return getPlayerDirectory().map((p) => ({ id: p.slug }));
}

const years = (n: number) => `${n} year${n === 1 ? "" : "s"}`;
const title = (p: DirectoryPlayer) => `${p.name} 2027 projection, contract and trade value`;

/** The page's answer in two or three plain sentences. It leads the page and supplies the search description. */
function answer(p: DirectoryPlayer): string {
  const team = getTeamByAbbr(p.team)?.name;
  const war = p.war2027 != null ? `${p.name} projects for ${p.war2027.toFixed(1)} WAR in 2027${p.playingTime ? ` over ${p.playingTime}` : ""}, according to ${p.source}.` : "";
  const fa = p.freeAgent;
  if (fa?.status === "signed" && fa.years && fa.total != null) {
    const deal = `He signed with the ${team} for ${years(fa.years)} and ${money(fa.total)}${fa.date ? ` on ${longDate(fa.date)}` : ""}.`;
    const value = fa.gap != null ? ` Dugout Value puts his production over those years at ${money(fa.total - fa.gap)}, ${money(Math.abs(fa.gap))} ${fa.gap > 0 ? "less" : "more"} than the contract.` : "";
    return `${war} ${deal}${value}`.trim();
  }
  if (fa?.status === "available") {
    const value = fa.modelTotal != null && fa.modelYears ? ` Dugout Value puts his production over ${years(fa.modelYears)} at ${money(fa.modelTotal)}.` : "";
    const market = fa.marketTotal != null ? ` Published contract forecasts average ${money(fa.marketTotal)} over ${fa.marketYears}.` : "";
    return `${war} He is a free agent.${value}${market}`.trim();
  }
  if (p.kind === "prospect") return `${p.name} is a ${team ? `${team} ` : ""}prospect. Dugout Value estimates his surplus value at ${money(p.surplus)}, based on his scouting grade.`;
  const control = p.controlThrough ? `${team ? `The ${team} control` : "His team controls"} him through ${p.controlThrough}, and his` : "His";
  return `${war} ${control} estimated surplus value is ${money(p.surplus)}, within a range of ${money(p.low)} to ${money(p.high)}.`.trim();
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const player = getDirectoryPlayerBySlug(id);
  return player ? pageMetadata({ title: title(player), description: metaDescription(answer(player)), path: `/players/${id}` }) : {};
}

/** Extra sections for two players whose contracts show how the model works. */
function caseStudy(id: string): ReactNode {
  const study = getCaseStudy(id);
  if (!study) return null;
  const { estimate, player } = study;
  if (id === "mlb-665742") {
    const paths = sotoOptionValues();
    return paths && <>
      <h2>How Soto’s opt-out changes his surplus value</h2>
      <p>Soto can leave after 2029. The Mets can void that opt-out by adding $40 million to the final ten years of his deal. His surplus value depends on which happens:</p>
      <ul>
        <li><strong>He decides after 2029 (the default):</strong> {money(paths.option.total)}</li>
        <li><strong>He leaves after 2029:</strong> {money(paths.walks.total)}</li>
        <li><strong>The Mets void the opt-out:</strong> {money(paths.voided.total)}</li>
      </ul>
      <p><Link href="/ledger/soto-mets-contract-2024">Contract terms and sources</Link></p>
    </>;
  }
  return <>
    <h2>Why McGonigle ranks so high</h2>
    <p>The model counts {estimate.totalWar?.toFixed(1)} projected wins through {estimate.controlThrough} against {money(estimate.totalSalary ?? 0)} in salary. Seasons after {player.agingModel?.anchorYear} extend his projection with an aging curve and supply {`${money(estimate.extrapolatedValue)}, or `}{percent(estimate.extrapolatedShare ?? 0)} of the total. Those years are the least certain part of the estimate.</p>
  </>;
}

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const player = getDirectoryPlayerBySlug(id);
  if (!player) notFound();

  const team = getTeamByAbbr(player.team);
  const facts = [player.position, player.freeAgent?.status === "available" ? "free agent" : null, player.age != null ? `age ${player.age}` : null].filter(Boolean).join(", ");
  const mlbam = player.id.startsWith("mlb-") ? player.id.slice(4) : null;
  const showSalary = player.seasons.some((s) => s.salary != null);

  return (
    <Publication>
      <JsonLd
        data={[
          webPageJsonLd({
            type: "ProfilePage",
            title: title(player),
            description: answer(player),
            path: `/players/${player.slug}`,
            dateModified: teamDataMeta.updated,
            about: {
              "@type": "Person",
              name: player.name,
              jobTitle: "Baseball player",
              ...(team ? { memberOf: { "@type": "SportsTeam", name: team.name, sport: "Baseball" } } : {}),
              ...(mlbam ? { identifier: `MLBAM:${mlbam}`, sameAs: `https://www.mlb.com/player/${mlbam}` } : {}),
            },
          }),
          breadcrumbJsonLd([["Players", "/players"], [player.name, `/players/${player.slug}`]]),
        ]}
      />
      <article className="longform">
        <Link className="back-link" href="/players">← All players</Link>
        <header>
          <h1>{player.name}</h1>
          <p className="page-facts">{team && <Link href={`/teams/${team.slug}`}>{team.name}</Link>}<span>{facts}</span></p>
        </header>
        <div className="article-body">
          <p className="article-lead">{answer(player)}</p>
          {player.freeAgent?.source && <p className="source-line"><a href={player.freeAgent.source}>Contract report</a></p>}

          {player.seasons.length > 0 && <>
            <h2>Projections by season</h2>
            <div className="article-table-wrap">
              <table>
                <thead><tr><th scope="col">Season</th><th scope="col" className="num">Projected WAR</th>{showSalary && <th scope="col" className="num">Salary</th>}</tr></thead>
                <tbody>
                  {player.seasons.map((s) => (
                    <tr key={s.year}>
                      <th scope="row">{s.year}</th>
                      <td className="num">{s.war.toFixed(1)}</td>
                      {showSalary && <td className="num">{s.salary != null ? money(s.salary) : "—"}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>}

          {caseStudy(player.id)}

          <p className="section-links">
            <Link className="solid-link" href={tradeBuilderUrl({ team: player.team ?? undefined, add: player.id })}>Build a trade</Link>
            <Link className="text-link" href={projectionsUrl({ player: player.id })}>Compare in player projections</Link>
            {player.freeAgent && <Link className="text-link" href={freeAgentsUrl({ fa: player.id })}>Open free-agent tracker</Link>}
            <Link className="text-link" href={gmModeUrl({ team: player.team ?? undefined, ...(player.freeAgent ? { fa: player.id } : { player: player.id }) })}>Try {player.name} in GM mode</Link>
            <Link className="text-link" href="/methods/surplus-value">What surplus value means</Link>
          </p>
          <p className="source-line">{`Signings and trades through ${longDate(teamDataMeta.updated)}.`}</p>
        </div>
      </article>
    </Publication>
  );
}
