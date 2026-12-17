import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { toolCards } from "./editorial-content";
import { articles, isExplainer, type Article } from "./articles";
import { Publication, SnapshotNotice } from "./site-shell";
import { pageMetadata } from "./seo";
import { NavArrow } from "./nav-arrow";
import { SrOnly } from "./a11y-label";

export const metadata: Metadata = pageMetadata({
  title: "Dugout Value: Baseball analysis & tools",
  absoluteTitle: true,
  description: "Free MLB trade simulator, 2027 player projections, ballpark fit replay, free-agent tracker, and offseason GM mode—backed by transparent baseball research.",
  path: "/",
});

const HOME_TOOL_HREFS = [
  "/tools/gm",
  "/tools/free-agents",
  "/tools/trade",
  "/tools/park-fit",
  "/tools/projections",
  "/tools/depth-chart",
] as const;

function StoryCard({ article }: { article: Article }) {
  return <article className="story-card"><p className="eyebrow">{article.category}</p><h3><Link href={`/analysis/${article.slug}`}>{article.title}</Link></h3><p>{article.summary}</p><span className="story-meta">{article.dateLabel}<span>·</span>{article.readTime}</span></article>;
}

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const trade = Array.isArray(params.trade) ? params.trade[0] : params.trade;
  if (trade) redirect(`/tools/trade?trade=${encodeURIComponent(trade)}`);
  // The home page leads with the first article marked `featured` and shows that article's own evidence panel.
  const feature = articles.find(article => article.featured && article.featurePanel) ?? articles[0];
  const research = articles.filter(article => article !== feature && !isExplainer(article));
  const explainers = articles.filter(isExplainer);
  const homeTools = HOME_TOOL_HREFS.map(href => toolCards.find(t => t.href === href)!);
  return <Publication active="home">
    <section className="home-intro">
      <div>
        <h1>Baseball analysis and tools for fans.</h1>
        <p className="home-subhead">Free MLB trade simulator, 2027 projections, ballpark replay, and offseason GM mode—backed by transparent research.</p>
      </div>
      <span className="free-label">Free to use</span>
    </section>
    <section className="tools-section home-tools" aria-labelledby="tools-heading">
      <div className="section-heading">
        <h2 id="tools-heading">Explore the tools</h2>
        <Link href="/tools">All 9 tools <NavArrow/></Link>
      </div>
      <div className="tool-grid home-tool-grid">
        {homeTools.map(tool => <Link className="tool-card" href={tool.href} key={tool.href}><h3>{tool.title}<NavArrow/></h3><p>{tool.shortDescription}</p></Link>)}
      </div>
      <SnapshotNotice compact/>
    </section>
    <section className="feature-story" aria-labelledby="feature-title"><div className="feature-copy"><p className="eyebrow">Featured {feature.category === "Analysis" ? "analysis" : "research"} <span>{feature.dateLabel}</span></p><h2 id="feature-title"><Link href={`/analysis/${feature.slug}`}>{feature.title}</Link></h2><p>{feature.summary}</p><div className="story-meta">By {feature.author}<span>·</span>{feature.readTime}</div><Link className="solid-link" href={`/analysis/${feature.slug}`}>Read the {feature.category === "Analysis" ? "analysis" : "research"}<SrOnly> for {feature.title}</SrOnly> <NavArrow/></Link></div>{feature.featurePanel}</section>
    <section className="reading-section" aria-labelledby="research-heading"><div className="section-heading"><h2 id="research-heading">More research</h2><Link href="/analysis">All analysis <NavArrow/></Link></div><div className="story-grid">{research.map(article => <StoryCard article={article} key={article.slug}/>)}</div></section>
    <section className="reading-section" aria-labelledby="model-heading"><div className="section-heading"><h2 id="model-heading">How to read the trade model</h2><Link href="/methods#trade-model">Methods & data <NavArrow/></Link></div><div className="story-grid">{explainers.map(article => <StoryCard article={article} key={article.slug}/>)}</div></section>
    <aside className="editorial-principle"><h2>About the trade estimates</h2><p>The model combines public projections with contract and team-control data. Its default value per win, discount rate, and value ranges are choices you can inspect in the methods notes and change in the trade builder.</p><Link className="text-link" href="/methods">Methods and data <NavArrow/></Link></aside>
  </Publication>;
}
