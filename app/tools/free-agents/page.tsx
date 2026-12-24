import type { Metadata } from "next";
import Link from "next/link";
import signings from "../../data/free-agent-signings.json";
import { longDate, pageMetadata, webPageJsonLd } from "../../seo";
import { JsonLd } from "../../json-ld";
import { Publication } from "../../site-shell";
import { FreeAgentTracker } from "./tracker";
import { DisclosureLink } from "../../disclosure-link";

const title = "Free-agent tracker";
const description = `Every 2026–27 MLB free agent: who signed, for how much, 2027 WAR projections and contract estimates. Signings through ${longDate(signings.updated)}.`;
export const metadata: Metadata = pageMetadata({ title: "MLB free-agent tracker 2026–27: signings and contract values", description, path: "/tools/free-agents" });

export default function FreeAgentsPage() {
  return <Publication active="tools">
    <JsonLd data={webPageJsonLd({ type: "CollectionPage", title, description, path: "/tools/free-agents", dateModified: signings.updated })} />
    <header className="section-intro roster-tool-intro"><h1>Free-agent tracker</h1><p>Signings through {longDate(signings.updated)}.</p><nav className="roster-tool-links" aria-label="Related tools and research"><Link href="/tools/depth-chart">Try a signing on your team</Link><Link href="/tools/park-fit">Compare ballpark fit</Link><Link href="/analysis/what-this-winters-free-agents-should-cost">Free-agent pricing study</Link><Link href="/analysis/teams-pay-less-for-defense">Defense pricing</Link><DisclosureLink target="tracker-method">How to read this</DisclosureLink></nav></header>
    <FreeAgentTracker />
    <details className="dv-war-notes roster-method" id="tracker-method">
      <summary>How to read the tracker</summary>
      <p><strong>DV WAR</strong> is the Dugout Value projection on a full-season scale: the model’s expected playing time or the player’s healthy workload, whichever is larger. The 2027–31 column adds the five seasons. <strong>fWAR 2026</strong> is FanGraphs WAR for the season just finished. A dash means he didn’t play in the majors. Teruaki Sato’s projection is a separate translation of his NPB record, and four relievers with too few recent innings for our model use ZiPS.</p>
      <p><strong>Model value</strong> prices the current production forecast over each quoted editorial term, or over a set comparison term when there’s no editorial forecast. Model value and Model AAV sort by the first term shown. Prices start at $11M per win after a roster allowance (0.5 WAR for hitters and starters, 0.2 for relievers), with a 20% premium above two net wins, 3% annual inflation and 10% discounting. Relievers above 0.8 WAR receive a 50% premium. <em>Minimum</em> means the modeled annual value is under $1M.</p>
      <p><strong>Market forecasts</strong> average the guaranteed dollars projected by MLB Trade Rumors and FanGraphs’ Ben Clemens. If their terms differ, the column shows the range of years they quoted. When only one editorial forecast is available, the column names its source. Open Sources for the individual quotes and the separate FanGraphs crowd estimate.</p>
      <p><strong>Options and opt-outs pending</strong> are players the model expects to stay put: a club option worth less than his projected 2027 value, or an opt-out leaving more guaranteed money than the market would pay. They move to available or signed when the decision is reported.</p>
      <p><strong>QO pending</strong> marks a player who received a qualifying offer and hasn’t answered yet. He has until the date shown to accept the one-year offer. Jake Bauers is the one recipient we expect to accept.</p>
      <p>Every production value and five-year WAR total uses the current forecast. The 31 original October 29 predictions remain in player notes and <Link href="/research#fa-predictions-2027">the research files</Link> for scoring; they do not replace the current values. <Link href="/analysis/what-this-winters-free-agents-should-cost">Read the valuation method</Link>.</p>
    </details>
  </Publication>;
}
