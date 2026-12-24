import type { Metadata } from "next";
import { metaDescription, pageMetadata } from "../../seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles } from "../../articles";
import { Publication } from "../../site-shell";
import { JsonLd } from "../../json-ld";
import { articleJsonLd, breadcrumbJsonLd, longDate } from "../../seo";
export function generateStaticParams() { return articles.map(({slug}) => ({slug})); }
export async function generateMetadata({ params }: { params: Promise<{slug: string}> }): Promise<Metadata> { const {slug} = await params; const article = articles.find(a => a.slug === slug); return article ? pageMetadata({ title: article.title, description: metaDescription(article.summary), path: `/analysis/${slug}`, type: "article", publishedTime: article.published, modifiedTime: article.modified, authors: [article.author], useDynamicOg: true }) : {}; }

const isInternal = (href: string) => href.startsWith("/") && !href.startsWith("/research/") && !href.startsWith("/analysis/shapecast/");

/** Up to three other pieces: the same kind first (research with research, explainers with explainers), then the rest in index order. */
function relatedTo(slug: string) {
  const current = articles.find(a => a.slug === slug);
  const others = articles.filter(a => a.slug !== slug);
  const explainer = (category?: string) => category === "Explainer" || category === "Model guide";
  const same = others.filter(a => explainer(a.category) === explainer(current?.category));
  const rest = others.filter(a => !same.includes(a));
  return [...same, ...rest].slice(0, 3);
}

/** The dated status callout. A leading "Status, October 16, 2026:" becomes the label. */
function StatusNote({ text }: { text: string }) {
  const split = text.indexOf(": ");
  const hasLabel = /^Status\b/.test(text) && split > 0 && split < 60;
  return <div className="article-status" role="note"><p>{hasLabel ? <><strong>{text.slice(0, split + 1)}</strong> {text.slice(split + 2)}</> : text}</p></div>;
}

export default async function ArticlePage({ params }: { params: Promise<{slug: string}> }) {
  const {slug} = await params;
  const article = articles.find(a => a.slug === slug);
  if (!article) notFound();
  const { relatedTool, evidence } = article;
  return <Publication active="analysis"><JsonLd data={[articleJsonLd(article), breadcrumbJsonLd([["Analysis", "/analysis"], [article.title, `/analysis/${slug}`]])]}/><article className="longform"><Link className="back-link" href="/analysis">← All analysis</Link><header><h1>{article.title}</h1>{article.slug === "what-trade-value-measures" && <aside className="historical-note" role="note"><strong>Historical example: July 31, 2026 inputs, October 17 model settings.</strong> These figures are preserved from model 2026-10-17.1, not current rankings. <Link href="/methods/surplus-value">How to read today’s surplus values</Link>.</aside>}<p className="article-deck">{article.summary}</p><div className="byline"><Link className="author" href="/about">{article.author}</Link><time dateTime={article.published}>{article.dateLabel}</time>{article.modified && <time dateTime={article.modified}>Updated {longDate(article.modified)}</time>}<span>{article.readTime}</span></div>{article.status && <StatusNote text={article.status}/>}</header><div className="article-body">{article.body}{(relatedTool || evidence) && <aside className="article-links" aria-label="Related tool and evidence">{relatedTool && <div className="article-tool-cta">{isInternal(relatedTool.href) ? <Link className="solid-link" href={relatedTool.href}>{relatedTool.label} <span aria-hidden="true">→</span></Link> : <a className="solid-link" href={relatedTool.href}>{relatedTool.label} <span aria-hidden="true">→</span></a>}</div>}{evidence && <p className="source-line">Evidence: <a href={evidence.href}>{evidence.label}</a></p>}</aside>}</div><aside className="related-reading"><h2>Keep reading</h2>{relatedTo(slug).map(a => <Link key={a.slug} href={`/analysis/${a.slug}`}>{a.title} <span aria-hidden="true">→</span></Link>)}</aside></article></Publication>;
}
