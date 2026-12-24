import type { Metadata } from "next";
import { metaDescription, pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import Link from "next/link";
import { articles } from "../articles";
import { Publication } from "../site-shell";
export const metadata: Metadata = pageMetadata({ title: "MLB analysis and baseball research", description: "Baseball research by Ian Taylor on projections, WAR, bullpens, defense, free agency and trades, with the data and code behind each study.", path: "/analysis" });
export default function Analysis() { return <Publication active="analysis"><JsonLd data={{ ...webPageJsonLd({ type: "CollectionPage", title: "Analysis", description: "Baseball research on pitching, hitting, projections, and trade value.", path: "/analysis" }), mainEntity: { "@type": "ItemList", itemListElement: articles.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/analysis/${a.slug}`, name: a.title })) } }}/><header className="section-intro"><h1>Analysis</h1><p className="section-links"><Link href="/research">Data and code</Link><Link href="/ledger">Transaction ledger</Link></p></header><div className="article-index">{articles.map(article => <article key={article.slug}><div><h2><Link href={`/analysis/${article.slug}`}>{article.title}</Link></h2><p>{metaDescription(article.summary)}</p></div><time dateTime={article.published}>{article.dateLabel}</time></article>)}</div></Publication>; }
