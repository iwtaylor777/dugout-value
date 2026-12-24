import type { Metadata } from "next";
import Link from "next/link";
import { Publication } from "./site-shell";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default function NotFound() {
  return <Publication>
    <title>Page not found | Dugout Value</title>
    <section className="section-intro not-found">
      <h1>Page not found</h1>
      <p className="not-found-links"><Link className="solid-link" href="/analysis">Read the analysis</Link><Link className="text-link" href="/tools">Open the tools →</Link></p>
    </section>
  </Publication>;
}
