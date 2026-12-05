import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import { Publication } from "../site-shell";
import { getProfile, modelContext, money, profiles } from "./profiles";
import { getPlayerDirectory } from "./directory";
import { getTeamSlugByAbbr } from "../teams/team-data";

const title = "MLB player projections & trade values";
const description = "2027 MLB projections, estimated trade surplus values, and free-agent contract valuations for 150 top players, plus in-depth model case studies.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/players" });

export default function Players() {
  const directory = getPlayerDirectory();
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
          Explore 2027 projections, contract control, and estimated trade surplus value across 150 top MLB players and free agents, plus three in-depth model case studies. Player data refreshed {modelContext.playerDataAsOf}.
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
        <div className="article-table-wrap">
          <table>
            <caption>2027 projected fWAR and estimated surplus value (2027 onward) under default Dugout Value settings.</caption>
            <thead>
              <tr>
                <th scope="col">Player</th>
                <th scope="col">Team</th>
                <th scope="col">Pos</th>
                <th scope="col" className="num">2027 WAR</th>
                <th scope="col" className="num">Est. surplus</th>
                <th scope="col" className="num">Control / status</th>
              </tr>
            </thead>
            <tbody>
              {directory.map((p) => {
                const tSlug = getTeamSlugByAbbr(p.team);
                return (
                  <tr key={p.id}>
                    <th scope="row"><Link href={`/players/${p.slug}`}>{p.name}</Link></th>
                    <td>{tSlug ? <Link href={`/teams/${tSlug}`}>{p.team}</Link> : (p.team ?? "—")}</td>
                    <td>{p.position}</td>
                    <td className="num">{p.war2027 != null ? p.war2027.toFixed(1) : "—"}</td>
                    <td className="num"><strong>{money(p.surplus)}</strong></td>
                    <td className="num">{p.isFreeAgent ? "2026–27 FA" : (p.controlThrough ? `Thru ${p.controlThrough}` : "—")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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
