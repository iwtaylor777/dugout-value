import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, webPageJsonLd } from "../../seo";
import { JsonLd } from "../../json-ld";
import { Publication } from "../../site-shell";
import { ParkFit } from "./park-fit";
import { parkPlayers } from "./data";
import "./park-fit.css";

const path = "/tools/park-fit";
const title = "Ballpark fit";
const description = `See how ${parkPlayers.length} MLB hitters’ batted balls would play in any of the 30 ballparks, including home runs gained and lost.`;

export const metadata: Metadata = pageMetadata({ title: "Ballpark fit: how a hitter’s stats change in another park", description, path });

export default function ParkFitPage() {
  return (
    <Publication active="tools">
      <JsonLd data={webPageJsonLd({ type: "WebApplication", title, description, path })} />
      <header className="section-intro roster-tool-intro">
        <h1>{title}</h1>
        <p>See how a hitter’s batted balls would play in another park.</p>
        <nav className="roster-tool-links" aria-label="Related reading">
          <Link href="/analysis/what-a-new-ballpark-changes">How ballpark fit is tested</Link>
          <Link href="/tools/free-agents">Free-agent tracker</Link>
        </nav>
      </header>
      <ParkFit />
    </Publication>
  );
}
