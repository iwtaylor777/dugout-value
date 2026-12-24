import type { Metadata } from "next";
import Link from "next/link";
import { Publication } from "../site-shell";
import { pageMetadata, AUTHOR_ID, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description: "Dugout Value is a free baseball analysis site by Ian Taylor, with player projections, trade and roster tools, and research on public data.",
  path: "/about",
});

const REPO = "https://github.com/iwtaylor777/dugout-value";

export default function About() {
  return <Publication active="about"><JsonLd data={webPageJsonLd({ type: "AboutPage", title: "About Dugout Value", description: "Dugout Value is a free baseball analysis site by Ian Taylor, with player projections, trade and roster tools, and research on public data.", path: "/about", about: { "@id": AUTHOR_ID } })}/>
    <header className="section-intro">
      <h1>About Dugout Value</h1>
      <p>Dugout Value is a free baseball analysis site written and built by Ian Taylor. It publishes player projections, trade and roster tools, and research using public data.</p>
    </header>
    <div className="about-layout">
      <div className="article-body">
        <section>
          <h2>How it works</h2>
          <p>The tools use Dugout Value’s own projections, with ZiPS as an option. Contracts come from FanGraphs RosterResource and prospect grades from FanGraphs. <Link href="/methods">Methods</Link> explains each calculation and lists sources and dates.</p>
          <p>Where possible, I write down a study’s test before running it. Studies that find nothing stay published. The <Link href="/research">data and code</Link> are free to download.</p>
        </section>
        <section>
          <h2>Report an error</h2>
          <p><a href={`${REPO}/issues`} rel="noopener noreferrer">Open an issue on GitHub</a>. Include the page address, and the share link if it’s a tool.</p>
        </section>
      </div>
    </div>
  </Publication>;
}
