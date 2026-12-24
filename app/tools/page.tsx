import type { Metadata } from "next";
import { pageMetadata, SITE_URL, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import Link from "next/link";
import { toolCards } from "../editorial-content";
import { Publication } from "../site-shell";
import { NavArrow } from "../nav-arrow";
export const metadata: Metadata = pageMetadata({ title: "Free MLB tools: trades, projections and depth charts", description: "Nine free MLB tools: a trade simulator, GM mode, free-agent tracker, depth charts, 2027 projections, value rankings and ballpark fit.", path: "/tools" });
export default function Tools() { return <Publication active="tools"><JsonLd data={{ ...webPageJsonLd({ type: "CollectionPage", title: "Baseball tools", description: "Build trades, compare player projections, rank estimated surplus value, and find potential roster upgrades.", path: "/tools" }), mainEntity: { "@type": "ItemList", itemListElement: toolCards.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}${t.href}`, name: t.title })) } }}/><header className="section-intro"><h1>Baseball tools</h1></header><div className="tool-grid tools-directory">{toolCards.map(t => <Link className="tool-card" key={t.href} href={t.href}><h2>{t.title}<NavArrow/></h2><p>{t.shortDescription}</p></Link>)}</div></Publication>; }
