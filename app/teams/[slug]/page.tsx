import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Publication } from "../../site-shell";
import { breadcrumbJsonLd, longDate, metaDescription, pageMetadata, webPageJsonLd } from "../../seo";
import { JsonLd } from "../../json-ld";
import { getAllTeams, getTeamBySlug, teamDataMeta, type TeamMove, type TeamSummary } from "../team-data";
import { getPlayerDirectory } from "../../players/directory";
import { getPlayerHref } from "../../players/profile-links";
import { depthChartUrl, finderUrl, freeAgentsUrl, gmModeUrl, tradeBuilderUrl } from "../../../lib/tool-links.mjs";

const money = (v: number) => `$${v.toFixed(0)}M`;
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const POSITION_NAMES: Record<string, string> = { C: "Catcher", "1B": "First base", "2B": "Second base", "3B": "Third base", SS: "Shortstop", LF: "Left field", CF: "Center field", RF: "Right field", DH: "Designated hitter", SP: "Rotation", RP: "Bullpen" };
const title = (team: TeamSummary) => `${team.name} 2027 projection, depth chart and offseason moves`;
const summary = (team: TeamSummary) =>
  `The ${team.name} project for ${team.projectedWar.toFixed(1)} WAR and about ${team.projectedWins} wins in 2027, ${ordinal(team.warRank)} of 30 teams. Their 2027 luxury-tax payroll is about ${money(team.cbt2027)}, compared with ${money(team.cbt2026)} in 2026.`;

export function generateStaticParams() {
  return getAllTeams().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const team = getTeamBySlug(slug);
  return team ? pageMetadata({ title: title(team), description: metaDescription(summary(team)), path: `/teams/${slug}`, useDynamicOg: true }) : {};
}

const listed = () => new Map(getPlayerDirectory().map((p) => [p.id, p.slug]));
function PlayerName({ id, name, slugs }: { id: string; name: string; slugs: Map<string, string> }) {
  const slug = slugs.get(id);
  return <Link href={slug ? `/players/${slug}` : getPlayerHref(id)}>{name}</Link>;
}

function Moves({ heading, moves, slugs }: { heading: string; moves: TeamMove[]; slugs: Map<string, string> }) {
  if (!moves.length) return null;
  return <>
    <h3>{heading}</h3>
    <div className="article-table-wrap">
      <table>
        <thead><tr><th scope="col">Player</th><th scope="col">Move</th><th scope="col">Date</th></tr></thead>
        <tbody>
          {moves.map((m) => (
            <tr key={m.id}>
              <th scope="row"><PlayerName id={m.id} name={m.name} slugs={slugs}/></th>
              <td>{m.text}</td>
              <td>{m.date ? (m.source ? <a href={m.source}>{longDate(m.date)}</a> : longDate(m.date)) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </>;
}

export default async function TeamDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const team = getTeamBySlug(slug);
  if (!team) notFound();
  const slugs = listed();
  const division = getAllTeams().filter((t) => t.division === team.division);

  return (
    <Publication>
      <JsonLd
        data={[
          webPageJsonLd({
            title: title(team),
            description: summary(team),
            path: `/teams/${slug}`,
            dateModified: teamDataMeta.updated,
            about: { "@type": "SportsTeam", name: team.name, sport: "Baseball", memberOf: { "@type": "SportsOrganization", name: team.division } },
          }),
          breadcrumbJsonLd([["Teams", "/teams"], [team.name, `/teams/${slug}`]]),
        ]}
      />
      <article className="longform">
        <Link className="back-link" href="/teams">← All teams</Link>
        <header><h1>{team.name}</h1></header>

        <div className="article-body">
          <p className="article-lead">{summary(team)}</p>
          <p className="section-links">
            <Link className="solid-link" href={depthChartUrl({ team: team.abbr })}>Edit the depth chart</Link>
            <Link className="text-link" href={gmModeUrl({ team: team.abbr })}>Play GM mode</Link>
            <Link className="text-link" href={tradeBuilderUrl({ team: team.abbr })}>Build a trade</Link>
            <Link className="text-link" href={finderUrl({ team: team.abbr })}>Find trade upgrades</Link>
            <Link className="text-link" href={freeAgentsUrl({ team: team.abbr })}>Free-agent tracker</Link>
          </p>

          <h2>Projected 2027 depth chart</h2>
          <div className="article-table-wrap">
            <table>
              <thead><tr><th scope="col">Position</th><th scope="col">Players</th><th scope="col" className="num">WAR</th><th scope="col" className="num">MLB rank</th></tr></thead>
              <tbody>
                {team.positions.map((p) => (
                  <tr key={p.pos}>
                    <th scope="row">{POSITION_NAMES[p.pos]}</th>
                    <td>{p.leaders.length ? p.leaders.map((l, i) => <span key={l.id}>{i > 0 && ", "}<PlayerName {...l} slugs={slugs}/></span>) : "—"}</td>
                    <td className="num">{p.war.toFixed(1)}</td>
                    <td className="num">{p.rank}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(team.arrivals.length > 0 || team.departures.length > 0) && <h2>2026–27 offseason moves</h2>}
          <Moves heading="Added" moves={team.arrivals} slugs={slugs}/>
          <Moves heading="Lost" moves={team.departures} slugs={slugs}/>

          {team.topSurplusAssets.length > 0 && <>
            <h2>Most valuable trade assets</h2>
            <div className="article-table-wrap">
              <table>
                <thead><tr><th scope="col">Player</th><th scope="col">Position</th><th scope="col" className="num">Controlled through</th><th scope="col" className="num"><Link href="/methods/surplus-value">Surplus value</Link></th></tr></thead>
                <tbody>
                  {team.topSurplusAssets.map((p) => (
                    <tr key={p.id}>
                      <th scope="row"><PlayerName id={p.id} name={p.name} slugs={slugs}/></th>
                      <td>{p.pos}</td>
                      <td className="num">{p.controlThrough ?? "—"}</td>
                      <td className="num">{money(p.surplus)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>}

          <h2>{team.division} projections</h2>
          <div className="article-table-wrap">
            <table>
              <thead><tr><th scope="col">Team</th><th scope="col" className="num">2027 WAR</th><th scope="col" className="num">Projected wins</th></tr></thead>
              <tbody>
                {division.map((peer) => (
                  <tr key={peer.abbr}>
                    <th scope="row">{peer.abbr === team.abbr ? peer.name : <Link href={`/teams/${peer.slug}`}>{peer.name}</Link>}</th>
                    <td className="num">{peer.projectedWar.toFixed(1)}</td>
                    <td className="num">{peer.projectedWins}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="source-line">Signings and trades through {longDate(teamDataMeta.updated)}. Payroll baseline from FanGraphs RosterResource, checked {longDate(teamDataMeta.payrollChecked)}.</p>
        </div>
      </article>
    </Publication>
  );
}
