import Link from "next/link";
import type { ReactNode } from "react";
import { getSearchIndex } from "./search-index";
import { SiteSearch } from "./site-search";
import { ToolsNavigation } from "./tools-navigation";

export function SiteHeader({ active }: { active?: "home" | "analysis" | "tools" | "methods" | "about" }) {
  const searchIndex = getSearchIndex();
  return <header className="publication-header">
    <Link className="publication-brand" href="/" aria-label="Dugout Value home"><span className="brand-diamond" aria-hidden="true">D</span><span>Dugout Value</span></Link>
    <SiteSearch items={searchIndex} variant="header" enableShortcut />
    <nav aria-label="Main navigation">
      <Link href="/" aria-current={active === "home" ? "page" : undefined}>Home</Link>
      <Link href="/analysis" aria-current={active === "analysis" ? "page" : undefined}>Analysis</Link>
      <ToolsNavigation active={active === "tools"}/>
      <Link href="/methods" aria-current={active === "methods" ? "page" : undefined}>Methods</Link>
      <Link href="/about" aria-current={active === "about" ? "page" : undefined}>About</Link>
    </nav>
  </header>;
}

export function SiteFooter() {
  return <footer className="publication-footer"><Link className="footer-brand" href="/">Dugout Value</Link><nav aria-label="Footer navigation"><Link href="/analysis">Analysis</Link><Link href="/tools">Tools</Link><Link href="/teams">Teams</Link><Link href="/players">Players</Link><Link href="/research">Research files</Link><Link href="/ledger">Transaction ledger</Link><Link href="/methods">Methods</Link><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><a href="/feed.xml">RSS</a></nav><p className="footer-note">By Ian Taylor. Not affiliated with MLB, any club, or FanGraphs.</p></footer>;
}

export function Publication({ active, children }: { active?: "home" | "analysis" | "tools" | "methods" | "about"; children: ReactNode }) {
  return <div className="publication"><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader active={active}/><main id="main-content" className="publication-main">{children}</main><SiteFooter/></div>;
}
