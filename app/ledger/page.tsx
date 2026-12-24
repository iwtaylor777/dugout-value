import type { Metadata } from "next";
import Link from "next/link";
import ledger from "../data/ledger.json";
import { pageMetadata, webPageJsonLd } from "../seo";
import { JsonLd } from "../json-ld";
import { Publication } from "../site-shell";

export const metadata: Metadata = pageMetadata({ title: "Transaction ledger", description: "Two sourced baseball transactions with their original terms and dates. Retrospective records captured October 17, 2026.", path: "/ledger" });

const dateLabel = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function Ledger() {
  return <Publication><JsonLd data={webPageJsonLd({ type: "CollectionPage", title: "Transaction ledger", description: "Sourced baseball transactions with their original terms and dates.", path: "/ledger" })}/><header className="section-intro"><h1>Transaction ledger</h1><p>Terms and sources for two past moves, recorded {dateLabel(ledger.capturedAt)}.</p></header><div className="article-index">{ledger.records.map(record => <article key={record.slug}><div><h2><Link href={`/ledger/${record.slug}`}>{record.title}</Link></h2><p>{record.summary}</p></div><time dateTime={record.date}>{dateLabel(record.date)}</time></article>)}</div><p className="source-line">Model {ledger.modelVersion}</p></Publication>;
}
