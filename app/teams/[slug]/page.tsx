import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Publication } from "../../site-shell";
import { breadcrumbJsonLd, metaDescription, pageMetadata, webPageJsonLd } from "../../seo";
import { JsonLd } from "../../json-ld";
import { getAllTeams, getTeamBySlug, teamDataMeta } from "../team-data";
import { getPlayerSlugById } from "../../players/directory";

const money = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(v) >= 100 ? Math.abs(v).toFixed(0) : Math.abs(v).toFixed(1)}M`;

export function generateStaticParams() {
  return getAllTeams().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const team = getTeamBySlug(slug);
  if (!team) return {};
  return pageMetadata({
    title: `${team.name} 2027 outlook, depth chart & trade value`,
    description: metaDescription(
      `${team.name} 2027 MLB projection: ${team.projectedWar.toFixed(1)} roster WAR (No. ${team.warRank} in MLB, ~${team.projectedWins} wins), ${money(team.cbt2027)} estimated CBT payroll, and top trade-value assets.`
    ),
    path: `/teams/${slug}`,
    useDynamicOg: true,
  });
}

export default async function TeamDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const team = getTeamBySlug(slug);
  if (!team) notFound();

  const divisionPeers = getAllTeams()
    .filter((t) => t.division === team.division)
    .sort((a, b) => b.projectedWar - a.projectedWar);

  return (
    <Publication>
      <JsonLd
        data={[
          webPageJsonLd({
            type: "WebPage",
            title: `${team.name} 2027 outlook, depth chart & trade value`,
            description: `${team.name} projected 2027 WAR, estimated payroll, and top trade-value assets.`,
            path: `/teams/${slug}`,
            datePublished: teamDataMeta.depthBuilt,
            about: { "@type": "SportsTeam", name: team.name, sport: "Baseball" },
          }),
          breadcrumbJsonLd([
            ["Team outlooks", "/teams"],
            [team.name, `/teams/${slug}`],
          ]),
        ]}
      />
      <article className="longform">
        <Link className="back-link" href="/teams">← All 30 MLB teams</Link>
        <header>
          <p className="eyebrow">{team.division} · 2027 outlook</p>
          <h1>{team.name}</h1>
          <p className="article-deck">
            Projected for <strong>{team.projectedWar.toFixed(1)} roster WAR</strong> (No. {team.warRank} in MLB, roughly {team.projectedWins} wins) with an estimated{" "}
            <strong>{money(team.cbt2027)}</strong> in 2027 CBT payroll commitments.
          </p>
          <div className="story-meta">
            <span>Depth chart built {teamDataMeta.depthBuilt}</span>
            <span>·</span>
            <span>Payroll checked {teamDataMeta.payrollChecked}</span>
          </div>
        </header>

        <div className="article-body">
          <div className="article-tool-cta">
            <div>
              <p className="eyebrow">Interactive offseason tools</p>
              <p style={{ margin: "4px 0 0", fontSize: "var(--text-md)", color: "#42515a" }}>
                Run the {team.name}’s 2026–27 offseason or edit their 2027 depth chart.
              </p>
            </div>
            <Link className="solid-link" href="/tools/gm">Play GM mode →</Link>
          </div>

          <h2>Payroll &amp; roster snapshot</h2>
          <ul>
            <li><strong>2027 projected WAR:</strong> {team.projectedWar.toFixed(1)} WAR (No. {team.warRank} of 30 clubs).</li>
            <li><strong>2027 estimated CBT payroll:</strong> {money(team.cbt2027)} ({money(team.guaranteedAav2027)} guaranteed AAV, {money(team.arb2027)} projected arbitration).</li>
            <li><strong>2026 CBT payroll baseline:</strong> {money(team.cbt2026)}.</li>
          </ul>

          <h2>Top projected 2027 contributors</h2>
          <div className="article-table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Player</th>
                  <th scope="col">Pos</th>
                  <th scope="col" className="num">2027 projected WAR</th>
                </tr>
              </thead>
              <tbody>
                {team.topWarPlayers.map((p) => {
                  const playerSlug = getPlayerSlugById(p.id);
                  return (
                    <tr key={p.id}>
                      <th scope="row">
                        {playerSlug ? <Link href={`/players/${playerSlug}`}>{p.name}</Link> : p.name}
                      </th>
                      <td>{p.pos}</td>
                      <td className="num"><strong>{p.war2027.toFixed(1)}</strong></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2>Top trade-value assets (2027 onward)</h2>
          <p>
            Estimated surplus value compares projected production value against remaining salary commitments under Dugout Value’s default model settings.
          </p>
          <div className="article-table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Player</th>
                  <th scope="col">Role / Pos</th>
                  <th scope="col" className="num">Control through</th>
                  <th scope="col" className="num">Est. surplus value</th>
                </tr>
              </thead>
              <tbody>
                {team.topSurplusAssets.map((p) => {
                  const playerSlug = getPlayerSlugById(p.id);
                  return (
                    <tr key={p.id}>
                      <th scope="row">
                        {playerSlug ? <Link href={`/players/${playerSlug}`}>{p.name}</Link> : p.name}
                      </th>
                      <td>{p.pos}</td>
                      <td className="num">{p.controlThrough ?? "—"}</td>
                      <td className="num"><strong>{money(p.surplus)}</strong></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2>{team.division} projected standings</h2>
          <div className="article-table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Club</th>
                  <th scope="col" className="num">2027 WAR</th>
                  <th scope="col" className="num">MLB rank</th>
                  <th scope="col" className="num">2027 CBT payroll</th>
                </tr>
              </thead>
              <tbody>
                {divisionPeers.map((peer) => (
                  <tr key={peer.abbr}>
                    <th scope="row">
                      {peer.abbr === team.abbr ? <strong>{peer.name}</strong> : <Link href={`/teams/${peer.slug}`}>{peer.name}</Link>}
                    </th>
                    <td className="num">{peer.projectedWar.toFixed(1)}</td>
                    <td className="num">No. {peer.warRank}</td>
                    <td className="num">{money(peer.cbt2027)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="section-links">
            <Link className="text-link" href="/tools/depth-chart">Edit 2027 depth chart →</Link>
            <Link className="text-link" href="/tools/trade">Build a trade →</Link>
            <Link className="text-link" href="/tools/finder">Find trade upgrades →</Link>
            <Link className="text-link" href="/tools/free-agents">2026–27 free-agent tracker →</Link>
          </p>
          <p className="source-line">
            Projections and contract data refreshed {teamDataMeta.dbRefreshed}. Model values are estimates, not club valuations. <Link href="/methods">Methods &amp; data</Link>.
          </p>
        </div>
      </article>
    </Publication>
  );
}
