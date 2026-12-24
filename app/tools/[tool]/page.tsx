import type { Metadata } from "next";
import { pageMetadata } from "../../seo";
import { notFound } from "next/navigation";
import TradeWorkspace from "../../trade-workspace";
import { buildWorkspaceSeed } from "./workspace-seed";
import { Publication } from "../../site-shell";
import { JsonLd } from "../../json-ld";
import { breadcrumbJsonLd, toolJsonLd } from "../../seo";
const views = {
  trade: { tab: "trade", title: "Trade builder", searchTitle: "MLB trade simulator and value calculator", description: "Free MLB trade simulator. Put players on each side and compare their projected WAR, salary, years of control and surplus value." },
  finder: { tab: "discover", title: "Trade finder", searchTitle: "MLB trade finder: targets by team and position", description: "Pick an MLB team to see its weakest positions, the players who would improve them, and trade packages of similar value." },
  projections: { tab: "projections", title: "Player projections", searchTitle: "2027 MLB player projections", description: "2027 WAR projections for 1,447 MLB players from Dugout Value, compared with ZiPS, with 2028–31 forecasts." },
  rankings: { tab: "rankings", title: "Value rankings", searchTitle: "MLB trade value rankings for 2027", description: "The 100 most valuable MLB players and prospects by surplus value: projected production from 2027 on, minus salary." },
} as const;
function viewFor(tool: string) { return views[tool as keyof typeof views]; }
export function generateStaticParams() { return Object.keys(views).map(tool => ({tool})); }
export async function generateMetadata({ params }: { params: Promise<{tool: string}> }): Promise<Metadata> { const {tool} = await params; const view = viewFor(tool); return view ? pageMetadata({ title: view.searchTitle, description: view.description, path: `/tools/${tool}` }) : {}; }
export default async function ToolPage({ params }: { params: Promise<{tool: string}> }) { const {tool} = await params; const view = viewFor(tool); if (!view) notFound(); const seed = buildWorkspaceSeed(view.tab); return <Publication active="tools"><JsonLd data={[toolJsonLd({ title: view.title, description: view.description, path: `/tools/${tool}` }), breadcrumbJsonLd([["Tools", "/tools"], [view.title, `/tools/${tool}`]])]}/><TradeWorkspace initialTab={view.tab} seed={seed}/></Publication>; }
