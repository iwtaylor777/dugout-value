import Link from "next/link";
import { Publication } from "../../site-shell";
import { JsonLd } from "../../json-ld";
import { breadcrumbJsonLd, pageMetadata, webPageJsonLd } from "../../seo";
import { getPlayerDirectory } from "../../players/directory";
import { money } from "../../players/profiles";

const title = "What is surplus value in baseball?";
const description = "Surplus value is what a player’s projected production is worth, minus what his team will pay him, over the years the team controls him.";
export const metadata = pageMetadata({ title, description, path: "/methods/surplus-value" });

export default function SurplusValueGuide() {
  const [top] = getPlayerDirectory();
  const judge = getPlayerDirectory().find((p) => p.id === "mlb-592450");
  return <Publication active="methods">
    <JsonLd data={[webPageJsonLd({ title, description, path: "/methods/surplus-value", about: { "@id": "https://www.dugoutvalue.com/methods#surplus-value" } }), breadcrumbJsonLd([["Methods", "/methods"], [title, "/methods/surplus-value"]])]}/>
    <article className="longform">
      <Link className="back-link" href="/methods">← Methods</Link>
      <header><h1>{title}</h1></header>
      <div className="article-body">
        <p className="article-lead">{description}</p>
        <h2>How to calculate surplus value</h2>
        <p>For each season of team control, take the player’s projected WAR, multiply by the price of a win, and subtract his salary. Discount later seasons, then add them up. If a season’s production is worth $30 million and the salary is $10 million, that season has $20 million of surplus.</p>
        <p>Dugout Value uses $11 million per win and a 10% yearly discount. <Link href="/methods#model">See every assumption</Link>.</p>
        <h2>Why can a better player have less surplus value?</h2>
        {judge && <p>Salary and years of control count as much as talent. {judge.name} projects for {judge.war2027?.toFixed(1)} WAR in 2027 and {top.name} for {top.war2027?.toFixed(1)}, but {top.name}’s surplus value is {money(top.surplus)} and {judge.name}’s is {money(judge.surplus)}. {top.name} is paid far less and is under control through {top.controlThrough}.</p>}
        <h2>Is surplus value the same as trade value?</h2>
        <p>No. Surplus value is not an asking price. Teams also weigh roster fit, payroll, no-trade clauses and how hard a star is to replace.</p>
        <h2>What does the range mean?</h2>
        <p>The range is a set allowance for uncertainty around the estimate. It is not a confidence interval, and overlapping ranges don’t make a trade fair.</p>
        <p className="section-links"><Link className="solid-link" href="/tools/rankings">See the value rankings</Link></p>
      </div>
    </article>
  </Publication>;
}
