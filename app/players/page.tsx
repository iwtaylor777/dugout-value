import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import { Publication } from "../site-shell";
import { getProfile, modelContext, money, profiles } from "./profiles";
import { getPlayerDirectory } from "./directory";
import { getAllTeams, getTeamSlugByAbbr } from "../teams/team-data";
import { PlayersDirectoryTable, type DirectoryRow } from "./players-directory-table";

const title = "MLB player projections & trade values";
const description = "2027 MLB projections, estimated trade surplus values, and free-agent contract valuations for 150 top players, plus in-depth model case studies.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/players" });

export default function Players() {
  const directory = getPlayerDirectory();
  const teamNameByAbbr = new Map(getAllTeams().map((t) => [t.abbr, t.name]));

  const rows: DirectoryRow[] = directory.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    team: p.team,
    teamSlug: getTeamSlugByAbbr(p.team),
    position: p.position,
    war2027: p.war2027,
    surplusFormatted: money(p.surplus),
    controlLabel: p.isFreeAgent ? "2026–27 FA" : (p.controlThrough ? `Thru ${p.controlThrough}` : "—"),
    isFreeAgent: p.isFreeAgent,
  }));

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
          ...webPageJsonLd({ type: "CollectionPage", title, description, path: "/players" }),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: directory.slice(0, 50).map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${SITE_URL}/players/${p.slug}`,
              name: `${p.name} 2027 projection & trade value`,
            })),
          },
        }}
      />
      <header className="section-intro">
        <p className="eyebrow">Player directory &amp; case studies</p>
        <h1>MLB player projections &amp; trade values</h1>
        <p>
          Explore 2027 projections, contract control, and estimated trade surplus value across 150 top MLB players and free agents, plus three in-depth model case studies. Player data refreshed {modelContext.playerDataAsOf} · Model {modelContext.modelVersion}.
        </p>
      </header>

      <section aria-labelledby="case-studies-heading">
        <div className="section-heading">
          <h2 id="case-studies-heading">Featured model case studies</h2>
          <Link href="/methods">Methods &amp; data →</Link>
        </div>
        <div className="article-index" style={{ paddingBottom: "24px" }}>
          {profiles.map((profile) => {
            const entry = getProfile(profile.id);
            if (!entry) return null;
            return (
              <article key={profile.id}>
                <div>
                  <h2><Link href={`/players/${profile.id}`}>{profile.name}</Link></h2>
                  <p>{profile.deck}</p>
                  <p className="story-meta">Default offseason estimate: {money(entry.estimate.total)} · 2027 onward</p>
                </div>
                <Link className="index-arrow" href={`/players/${profile.id}`} aria-label={`Read ${profile.name} case study`}>↗</Link>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="directory-heading" style={{ marginTop: "24px" }}>
        <div className="section-heading">
          <h2 id="directory-heading">Top 150 players &amp; free agents</h2>
          <Link href="/tools/rankings">Full value rankings →</Link>
        </div>
        <PlayersDirectoryTable rows={rows} teams={teams} positions={positions} />
      </section>

      <aside className="editorial-principle">
        <p>The model’s dollar values are estimates derived from public projections and contract schedules, not club valuations. You can adjust every assumption in the trade builder.</p>
        <p className="section-links">
          <Link className="text-link" href="/tools/trade">Open trade builder →</Link>
          <Link className="text-link" href="/tools/projections">All 1,447 projections →</Link>
          <Link className="text-link" href="/methods">Read the methods →</Link>
        </p>
      </aside>
    </Publication>
  );
}
