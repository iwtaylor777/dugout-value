import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { toolCards } from "./editorial-content";
import { articles, isExplainer, type Article } from "./articles";
import { Publication } from "./site-shell";
import { metaDescription, pageMetadata } from "./seo";
import { NavArrow } from "./nav-arrow";
import { SrOnly } from "./a11y-label";

export const metadata: Metadata = pageMetadata({
  title: "Dugout Value: MLB trade simulator, projections and analysis",
  absoluteTitle: true,
  description: "Free MLB trade simulator, 2027 player projections, free-agent tracker, depth charts and GM mode, plus baseball research by Ian Taylor.",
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

const RECENT = 4;

function StoryCard({ article }: { article: Article }) {
  return <article className="story-card"><h3><Link href={`/analysis/${article.slug}`}>{article.title}</Link></h3><p>{metaDescription(article.summary)}</p><time dateTime={article.published}>{article.dateLabel}</time></article>;
}

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const trade = Array.isArray(params.trade) ? params.trade[0] : params.trade;
  if (trade) redirect(`/tools/trade?trade=${encodeURIComponent(trade)}`);
  // The home page leads with the first article marked `featured` and shows that article's own evidence panel.
  const feature = articles.find(article => article.featured && article.featurePanel) ?? articles[0];
  const recent = articles.filter(article => article !== feature && !isExplainer(article)).slice(0, RECENT);
  const homeTools = HOME_TOOL_HREFS.map(href => toolCards.find(t => t.href === href)!);
  return <Publication active="home">
    <section className="home-intro">
      <h1>Free baseball tools and analysis</h1>
    </section>
    <section className="tools-section home-tools" aria-label="Tools">
      <div className="tool-grid home-tool-grid" id="tools-heading">
        {homeTools.map(tool => <Link className="tool-card" href={tool.href} key={tool.href}><h2>{tool.title}<NavArrow/></h2><p>{tool.shortDescription}</p></Link>)}
      </div>
      <Link className="text-link" href="/tools">All {toolCards.length} tools <NavArrow/></Link>
    </section>
    <section className="feature-story" aria-labelledby="feature-title">
      <div className="feature-copy">
        <h2 id="feature-title"><Link href={`/analysis/${feature.slug}`}>{feature.title}</Link></h2>
        <p>{metaDescription(feature.summary)}</p>
        <time dateTime={feature.published}>{feature.dateLabel}</time>
        <Link className="solid-link" href={`/analysis/${feature.slug}`}>Read the analysis<SrOnly> for {feature.title}</SrOnly></Link>
      </div>
      {feature.featurePanel}
    </section>
    <section className="reading-section" aria-labelledby="research-heading">
      <div className="section-heading"><h2 id="research-heading">Recent analysis</h2><Link href="/analysis">All analysis <NavArrow/></Link></div>
      <div className="story-grid">{recent.map(article => <StoryCard article={article} key={article.slug}/>)}</div>
    </section>
  </Publication>;
}
