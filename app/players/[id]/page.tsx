import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbJsonLd, metaDescription, pageMetadata, webPageJsonLd } from "../../seo";
import { JsonLd } from "../../json-ld";
import { Publication } from "../../site-shell";
import { getProfile, modelContext, money, percent, profiles, sotoOptionValues } from "../profiles";
import { getDirectoryPlayerBySlug, getPlayerDirectory } from "../directory";
import { getTeamSlugByAbbr } from "../../teams/team-data";
import { freeAgentsUrl, gmModeUrl, projectionsUrl, tradeBuilderUrl } from "../../../lib/tool-links.mjs";

export function generateStaticParams() {
  const caseStudyParams = profiles.map((profile) => ({ id: profile.id }));
  const directoryParams = getPlayerDirectory().map((p) => ({ id: p.slug }));
  return [...caseStudyParams, ...directoryParams];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const entry = getProfile(id);
  if (entry) {
    return pageMetadata({
      title: `${entry.profile.name}: model case study`,
      description: metaDescription(entry.profile.deck),
      path: `/players/${id}`,
    });
  }
  const dirPlayer = getDirectoryPlayerBySlug(id);
  if (!dirPlayer) return {};
  const faClause = dirPlayer.isFreeAgent && dirPlayer.faModelTotal != null
    ? ` Free-agent model valuation: ${money(dirPlayer.faModelTotal)}${dirPlayer.faModelYears ? ` over ${dirPlayer.faModelYears} yrs` : ""}.`
    : ` Estimated trade surplus value: ${money(dirPlayer.surplus)} (range ${money(dirPlayer.low)} to ${money(dirPlayer.high)}).`;
  return pageMetadata({
    title: `${dirPlayer.name} 2027 projection, contract & trade value`,
    description: metaDescription(
      `${dirPlayer.name} (${dirPlayer.position}${dirPlayer.team ? `, ${dirPlayer.team}` : ""}) 2027 Dugout Value projection${dirPlayer.war2027 != null ? `: ${dirPlayer.war2027.toFixed(1)} WAR` : ""}.${faClause}`
    ),
    path: `/players/${id}`,
  });
}

export default async function PlayerProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = getProfile(id);

  if (entry) {
    const { profile, estimate } = entry;
    const sotoPaths = id === "mlb-665742" ? sotoOptionValues() : null;
    return (
      <Publication>
        <JsonLd
          data={[
            webPageJsonLd({
              type: "ProfilePage",
              title: `${profile.name}: model case study`,
              description: profile.deck,
              path: `/players/${id}`,
              about: { "@type": "Person", name: profile.name, ...(id.startsWith("mlb-") ? { identifier: `MLBAM:${id.slice(4)}` } : {}) },
            }),
            breadcrumbJsonLd([["Players", "/players"], [profile.name, `/players/${id}`]]),
          ]}
        />
        <article className="longform">
          <Link className="back-link" href="/players">← All players &amp; case studies</Link>
          <header>
            <h1>{profile.name}</h1>
            <p className="article-deck">{profile.deck}</p>
            <div className="story-meta">{modelContext.playerDataAsOf} player data · Model {modelContext.modelVersion} · Offseason view, 2027 onward</div>
          </header>
          <div className="article-body">
            <p className="article-lead">The default model estimates {money(estimate.total)} in surplus value from 2027 onward, with a sensitivity range of {money(estimate.low)} to {money(estimate.high)}. The range comes from model assumptions; it is not a measured trade-price interval.</p>
            {id === "mlb-665742" && sotoPaths && <>
              <h2>The opt-out changes the answer</h2><p>Soto can leave after 2029, while the Mets can void his opt-out by adding $40 million to the final ten years of his deal. The model treats 2030–39 as one option block. With the same projections and settings, his total remaining value changes by path:</p>
              <ul><li><strong>Default player option:</strong> {money(sotoPaths.option.total)} through 2039.</li><li><strong>Soto leaves after 2029:</strong> {money(sotoPaths.walks.total)} through 2029.</li><li><strong>Mets void the opt-out:</strong> {money(sotoPaths.voided.total)} through 2039.</li></ul>
              <p>These are contract scenarios rather than forecasts of either side’s decision. The model’s annual salary inputs allocate contract cost for its calculation; they do not reproduce the full cash schedule.</p>
              <p><Link href="/ledger/soto-mets-contract-2024">See the dated contract record and sources</Link>.</p>
            </>}
            {id === "mlb-805808" && <>
              <h2>The long horizon matters</h2><p>The model counts {estimate.totalWar?.toFixed(1)} projected wins through {estimate.controlThrough} and {money(estimate.totalSalary ?? 0)} in modeled salary over those years. Its estimate includes {money(estimate.extrapolatedValue)} from seasons after the {entry.player.agingModel?.anchorYear} projection anchor, about {percent(estimate.extrapolatedShare ?? 0)} of the total. Those later years come from an aging model, so the ranking depends heavily on how that extension holds up.</p>
              <p>McGonigle’s modeled salary and long team control raise his estimate. The later projection years are a large source of uncertainty in that figure.</p>
            </>}
            {id === "mlb-592450" && <>
              <h2>Salary offsets the projection</h2><p>The model counts {estimate.totalWar?.toFixed(1)} projected wins through {estimate.controlThrough}, alongside {money(estimate.totalSalary ?? 0)} in remaining modeled salary. Judge’s production still has substantial modeled market value, but the salary absorbs most of it in the surplus calculation.</p>
              <p>The result follows directly from the model’s use of projected wins minus salary. It is a surplus-value estimate, not a measure of Judge’s importance to the Yankees.</p>
            </>}
            <p><Link href={tradeBuilderUrl({ team: entry.player.team, add: entry.player.id })}>Open the trade builder</Link> to change the projection, contract, or model settings. <Link href="/analysis/what-trade-value-measures">Read what trade value measures</Link>.</p>
            <p className="source-line">Player database: {modelContext.playerDataAsOf}. Model version {modelContext.modelVersion}. Public projections and contract sources are listed in <Link href="/methods#data">Methods &amp; data</Link>.</p>
          </div>
        </article>
      </Publication>
    );
  }

  const player = getDirectoryPlayerBySlug(id);
  if (!player) notFound();

  const teamSlug = getTeamSlugByAbbr(player.team);
  const mlbam = player.id.startsWith("mlb-") ? player.id.slice(4) : null;

  return (
    <Publication>
      <JsonLd
        data={[
          webPageJsonLd({
            type: "ProfilePage",
            title: `${player.name} 2027 projection, contract & trade value`,
            description: `${player.name} 2027 Dugout Value projection, contract summary, and estimated trade surplus value.`,
            path: `/players/${player.slug}`,
            about: {
              "@type": "Person",
              name: player.name,
              ...(mlbam ? { identifier: `MLBAM:${mlbam}` } : {}),
            },
          }),
          breadcrumbJsonLd([["Players", "/players"], [player.name, `/players/${player.slug}`]]),
        ]}
      />
      <article className="longform">
        <Link className="back-link" href="/players">← All players</Link>
        <header>
          <p className="eyebrow">
            {player.position}
            {player.team ? ` · ${player.team}` : ""}
            {player.age != null ? ` · Age ${player.age}` : ""}
            {player.isFreeAgent ? " · 2026–27 Free Agent" : ""}
          </p>
          <h1>{player.name}</h1>
          <p className="article-deck">
            2027 projection, contract outlook, and estimated trade surplus value from Dugout Value’s default model.
          </p>
          <div className="story-meta">
            <span>Data refreshed {modelContext.playerDataAsOf}</span>
            <span>·</span>
            <span>Model {modelContext.modelVersion}</span>
            <span>·</span>
            <span>2027 onward</span>
          </div>
        </header>

        <div className="article-body">
          <p className="article-lead">
            {player.isFreeAgent && player.faModelTotal != null ? (
              <>
                Dugout Value’s free-agent pricing model values <strong>{player.name}</strong> at{" "}
                <strong>{money(player.faModelTotal)}</strong>
                {player.faModelYears ? ` over ${player.faModelYears} year${player.faModelYears === 1 ? "" : "s"}` : ""}
                {player.faMarketTotal != null ? `, compared with a public market consensus of ${money(player.faMarketTotal)}${player.faMarketYears ? ` (${player.faMarketYears})` : ""}` : ""}.
              </>
            ) : (
              <>
                The default trade model estimates <strong>{money(player.surplus)}</strong> in surplus value for{" "}
                <strong>{player.name}</strong> from 2027 onward (sensitivity range: {money(player.low)} to {money(player.high)}).
              </>
            )}
          </p>

          <h2>Projection &amp; valuation summary</h2>
          <ul>
            {player.war2027 != null && <li><strong>2027 projected WAR:</strong> {player.war2027.toFixed(1)} fWAR</li>}
            {player.war2028 != null && <li><strong>2028 projected WAR:</strong> {player.war2028.toFixed(1)} fWAR</li>}
            <li><strong>Modeled total WAR (2027+):</strong> {player.totalWar.toFixed(1)} WAR{player.controlThrough ? ` through ${player.controlThrough}` : ""}</li>
            <li><strong>Modeled remaining salary:</strong> {money(player.totalSalary)}</li>
            <li><strong>Estimated trade surplus value:</strong> {money(player.surplus)} (range {money(player.low)} to {money(player.high)})</li>
          </ul>

          <div className="article-tool-cta">
            <div>
              <p className="eyebrow">Test different assumptions</p>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#42515a" }}>
                Adjust {player.name}’s projection, contract, or win price in the interactive trade builder.
              </p>
            </div>
            <Link className="solid-link" href={tradeBuilderUrl({ team: player.team, add: player.id })}>Open trade builder →</Link>
          </div>

          <p className="section-links">
            {teamSlug && <Link className="text-link" href={`/teams/${teamSlug}`}>View {player.team} 2027 team outlook →</Link>}
            <Link className="text-link" href={projectionsUrl({ player: player.id })}>Compare in player projections →</Link>
            {player.isFreeAgent && <Link className="text-link" href={freeAgentsUrl({ fa: player.id })}>Open free-agent tracker →</Link>}
            <Link className="text-link" href={gmModeUrl({ team: player.team, ...(player.isFreeAgent ? { fa: player.id } : { player: player.id }) })}>Try {player.name} in GM mode →</Link>
          </p>
          <p className="source-line">
            Player database: {modelContext.playerDataAsOf}. Model version {modelContext.modelVersion}. Values are model estimates, not club valuations. <Link href="/methods#data">Methods &amp; data</Link>.
          </p>
        </div>
      </article>
    </Publication>
  );
}
