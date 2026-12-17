import assert from "node:assert/strict";
import test from "node:test";

let workerPromise;
async function render(pathname) {
  workerPromise ??= import(new URL("../dist/server/index.js", import.meta.url).href).then((module) => module.default);
  const worker = await workerPromise;
  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("cleaned-up tools retain projection controls and omit redundant completed-season comparisons", async () => {
  const trade = await (await render("/tools/trade")).text();
  assert.match(trade, /tool-workspace workspace-trade/);
  assert.match(trade, /Jump to comparison/);
  assert.doesNotMatch(trade, /class="trade-live-summary"/);
  const sensitivity = trade.match(/<p class="trade-sensitivity"[\s\S]*?<\/p>/)?.[0] ?? "";
  assert.ok(sensitivity.length > 0);
  assert.doesNotMatch(sensitivity, /Include 2026/);
  assert.doesNotMatch(trade, /class="ledger-row ledger-excluded"/);
  const projections = await (await render("/tools/projections")).text();
  assert.match(projections, /tool-workspace workspace-projections/);
  assert.match(projections, /class="projection-results-bar"/);
  assert.match(projections, /Explore projection for Shohei Ohtani/);
  assert.match(projections, /2027 details/);
  assert.match(projections, /2029–31/);
  assert.match(projections, /Position \/ role/);
  assert.match(projections.replace(/<!-- -->/g, ""), /<option value="C">C · Catcher/);
  assert.match(projections, /<option value="later">2029–31 total/);
  assert.match(projections, /prioritizing/);
});

test("the main banner offers a collapsed dropdown with all tools", async () => {
  const html = await (await render("/")).text();
  assert.match(html, /class="tools-navigation-trigger"[^>]*aria-expanded="false"[^>]*aria-controls=/);
  assert.match(html, /class="tools-navigation-panel"[^>]*hidden/);
  for (const path of ["trade", "projections", "rankings", "finder", "free-agents", "depth-chart", "gm", "dv-war", "park-fit"]) {
    assert.match(html, new RegExp(`href="/tools/${path}"`));
  }
  assert.match(html, /<a\b(?=[^>]*class="tools-navigation-all")(?=[^>]*href="\/tools")[^>]*>/);
});

test("the ballpark fit article and replay agree on the Suzuki scenario and cross-link", async () => {
  const tool = await render("/tools/park-fit");
  const article = await render("/analysis/what-a-new-ballpark-changes");
  assert.equal(tool.status, 200);
  assert.equal(article.status, 200);
  const toolHtml = (await tool.text()).replaceAll("<!-- -->", "");
  const articleHtml = (await article.text()).replaceAll("<!-- -->", "");
  assert.match(toolHtml, /href="\/analysis\/what-a-new-ballpark-changes"/);
  assert.match(toolHtml, /Fenway Park vs\. Wrigley Field/);
  assert.match(toolHtml, /0 HR gained and 6 lost/);
  assert.match(toolHtml, /−2\.8/);
  assert.match(toolHtml, /Brandon Lowe/);
  assert.match(toolHtml, /George Springer/);
  assert.match(toolHtml, /Victor Robles/);
  assert.match(articleHtml, /href="\/tools\/park-fit"/);
  assert.match(toolHtml, /Actual 2026 line/);
  assert.match(toolHtml, /\.270 \/ \.368 \/ \.473/);
  assert.match(toolHtml, /Total effect in wOBA/);
  assert.match(toolHtml, /Standard trajectory/);
  assert.match(articleHtml, /288 of 319/);
  assert.match(articleHtml, /five batting runs/i);
});

test("trade route presents the reviewed snapshot, the offseason default and the verdict", async () => {
  const response = await render("/tools/trade");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<h1>Trade builder<\/h1>/);
  assert.match(html, /Data checked <!-- -->October 18, 2026/);
  assert.match(html, /Off · 2026 season complete/);
  assert.match(html, /Pittsburgh Pirates give up \$40\.5M more at the midpoint/);
  assert.match(html, /49\.7% of the larger side/);
  assert.match(html, /The ranges don’t overlap/);
  assert.match(html, /Why this result\?/);
  assert.match(html, /href="\/analysis\/how-to-read-value-ranges"/);
  assert.match(html, /It isn’t a confidence interval/);
  assert.match(html, /Link saves players, cash, and any edits\./);
  assert.match(html, /<a class="skip-link" href="#main-content">/);
  assert.equal((html.match(/<main\b/g) ?? []).length, 1);
  assert.doesNotMatch(html, /tool-site-nav/);
  assert.doesNotMatch(html, /Baseball trade model/);
  assert.doesNotMatch(html, /receives .*’s package/);
  assert.match(html, /<details class="assumptions"/);
  assert.match(html, /<details class="editor-advanced"/);
  assert.match(html, /href="\/tools\/trade"[^>]*aria-current="page"/);
  assert.doesNotMatch(html, /Deadline trade lab/);
  assert.doesNotMatch(html, /On · current wins \+ October/);
  assert.doesNotMatch(html, /Pirates’s|\bis is\b|Baseline market/);
});

test("each tool route renders its own view and stable navigation", async () => {
  const routes = [
    ["/tools/finder", /Choose a need/],
    ["/tools/projections", /<h1>Player projections<\/h1>/],
    ["/tools/rankings", /Top 100 shown by default\. Search all players\./],
  ];
  for (const [path, heading] of routes) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, heading, path);
    assert.match(html, /Data checked <!-- -->October 18, 2026/, path);
    assert.match(html, new RegExp(`href="${path}"[^>]*aria-current="page"`), path);
    assert.match(html, /aria-label="Trade builder"/, path);
    assert.match(html, /href="\/tools\/trade"/, path);
  }
});


test("finder distinguishes club control from player-option years", async () => {
  const response = await render("/tools/trade");
  const html = await response.text();
  assert.match(html, /Club control through 2029 · player option through 2034/);
  assert.doesNotMatch(html, /Long-term control<!-- --> through <!-- -->2037/);
});

test("rankings have semantic headers, a compact default, and an evergreen guide", async () => {
  const html = await (await render("/tools/rankings")).text();
  assert.match(html, /<table class="rankings-table compact">/);
  assert.match(html, /<caption>Top 100 players/);
  assert.match(html, /<th scope="col"[^>]*>Player<\/th>/);
  assert.match(html, /<th scope="row" class="ranking-player ranking-name-column">/);
  assert.match(html, /League rank/);
  assert.match(html, /Control years/);
  assert.match(html, /aria-pressed="true"[^>]*>Compact/);
  assert.match(html, /href="\/methods\/surplus-value"/);
  assert.doesNotMatch(html, /Top 100 by surplus value/);
  assert.match(html, /Ranges are not confidence intervals/);
});

test("homepage arrows use SVG and historical context precedes the article figures", async () => {
  const home = await (await render("/")).text();
  assert.match(home, /<svg class="nav-arrow"/);
  assert.doesNotMatch(home, /↗/);
  const article = await (await render("/analysis/what-trade-value-measures")).text();
  assert.ok(article.indexOf('class="historical-note"') < article.indexOf('class="article-deck"'));
  const guide = await (await render("/methods/surplus-value")).text();
  assert.match(guide, /Illustrative example, not a current player or the full model/);
  assert.match(guide, /scenario allowances, not confidence intervals/);
});

test("published research separates scoring eligibility from evidence of improvement", async () => {
  const response = await render("/research");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /284/);
  assert.match(html, /registered tests remain unevaluated/);
  assert.match(html, /2026-forecast-results.tar.gz/);
  assert.match(html, /dugout-value-2026-10-17.tar.gz/);
  const article = await render("/analysis/shapecast-2026-forecast-results");
  assert.equal(article.status, 200);
  assert.match(await article.text(), /103 remain/);
});

test("case studies and ledger entries render and reject unknown records", async () => {
  for (const path of ["/ledger", "/ledger/devers-to-giants-2025", "/ledger/soto-mets-contract-2024", "/players", "/players/mlb-665742", "/players/mlb-805808", "/players/mlb-592450"]) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.equal((html.match(/<main\b/g) ?? []).length, 1, path);
    if (path.startsWith("/players")) {
      // Case studies are computed live with the current defaults and say so.
      assert.match(html, /2026-10-25\.1/, path);
      assert.doesNotMatch(html, /2026-10-17\.1/, path);
    } else {
      // The ledger is a pinned October 17 record.
      assert.match(html, /2026-10-17\.1/, path);
    }
  }
  for (const path of ["/ledger/unknown-record", "/players/unknown-player"]) {
    assert.equal((await render(path)).status, 404, path);
  }
});

test("frozen article figures are dated to the model that made them and methods states the current defaults", async () => {
  for (const slug of ["what-trade-value-measures", "how-to-read-value-ranges"]) {
    const html = await (await render(`/analysis/${slug}`)).text();
    assert.match(html, /model 2026-10-17\.1, the October 17 defaults of \$12 million per win and a 30% star premium/, slug);
    assert.match(html, /current tools use model 2026-10-25\.1/, slug);
  }
  const methods = await (await render("/methods")).text();
  assert.match(methods, /The default price is \$11 million a win, 20% higher for each net win past two/);
  assert.match(methods, /A reliever projected for more than 0.8 wins in a season is priced 50% higher/);
  assert.match(methods, /current tools use model 2026-10-25\.1/);
});

test("free-agent tracker defaults to the whole class with sortable headers", async () => {
  const response = await render("/tools/free-agents");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>Free-agent tracker<\/h1>/);
  assert.match(html, /href="\/tools\/park-fit\?p=673548"/);
  assert.match(html, /href="\/tools\/park-fit\?p=543807"/);
  assert.match(html, /Tarik Skubal/);
  assert.doesNotMatch(html, /Scored #|Scored prediction #/);
  assert.match(html, /<option value="all" selected="">Whole class/);
  assert.match(html, /aria-sort="descending"/);
  for (const label of ["Player", "Age", "fWAR 2026", "DV WAR 2027", "DV WAR 2027–31", "Model value", "Model AAV", "Market forecasts", "Status"]) {
    assert.ok(html.includes(`aria-label="Sort by ${label}"`), label);
  }
  assert.match(html, /Decision pending/);
  assert.match(html, /October 29 forecast/);
  assert.match(html, /Sources/);
  assert.match(html, /MLB Trade Rumors/);
  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g) ?? [];
  const suzuki = rows.find(row => row.includes("Seiya Suzuki"));
  const rogers = rows.find(row => row.includes("Trevor Rogers"));
  assert.match(suzuki ?? "", /\$73\.8M/);
  assert.match(suzuki ?? "", /\$106\.5M/);
  for (const text of ["$109.5M", "4–5 yrs", "$63.9M", "$74.2M", "FanGraphs — crowd median"]) {
    assert.ok(rogers?.includes(text), text);
  }
  assert.match(html, /href="\/tools\/free-agents"[^>]*aria-current="page"|href="\/tools"[^>]*aria-current="page"/);
});

test("free-agent article shows the same editorial averages and term-specific values as the tracker", async () => {
  const response = await render("/analysis/what-this-winters-free-agents-should-cost");
  assert.equal(response.status, 200);
  const html = (await response.text()).replaceAll("<!-- -->", "");
  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g) ?? [];
  const suzuki = rows.find(row => row.includes("Seiya Suzuki"));
  const rogers = rows.find(row => row.includes("Trevor Rogers"));
  assert.match(suzuki ?? "", /4 yrs \/ \$73\.8M.*4 yrs \/ \$106\.5M/);
  for (const quote of ["4 yrs / $63.9M", "5 yrs / $74.2M", "4–5 yrs / $109.5M"]) {
    assert.ok(rogers?.includes(quote), quote);
  }
});

test("depth chart renders a team with its total, rank and free-agent fits", async () => {
  const response = await render("/tools/depth-chart");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>Depth charts<\/h1>/);
  assert.match(html, /projected 2027 WAR/);
  assert.match(html, /of 30 teams/);
  assert.match(html, /Free agents who add the most/);
  assert.match(html, /Replacement level|Best free-agent fit/);
  assert.match(html, /2026 CBT payroll/);
  assert.match(html, /2027 CBT payroll so far/);
  assert.match(html, /FanGraphs RosterResource/);
});

test("home page features the free-agent tracker in place of value rankings", async () => {
  const response = await render("/");
  const html = await response.text();
  const tools = html.slice(html.indexOf('id="tools-heading"'));
  assert.match(tools, /href="\/tools\/free-agents"/);
  assert.doesNotMatch(tools.slice(0, tools.indexOf("</section>")), /href="\/tools\/rankings"/);
});

test("projection details start collapsed with a toggle on each row", async () => {
  const html = await (await render("/tools/projections")).text();
  assert.match(html, /class="projection-detail-toggle"[^>]*aria-expanded="false"/);
  assert.doesNotMatch(html, /class="projection-detail"/);
  assert.match(html, />2029–31</);
});

test("GM mode starts with browsing and bidding, not a premature simulation button", async () => {
  const response = await render("/tools/gm");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<h1>GM mode<\/h1>/);
  assert.match(html, /2027 budget \(payroll \+ trade cash\)/);
  assert.match(html, /Free agents/);
  assert.match(html, /Browse players/);
  assert.match(html, /Advance to round/);
  assert.doesNotMatch(html, /Finish offseason · simulate 2027/);
  assert.match(html, /Most WAR added/);
  assert.match(html, /aria-controls="gm-panel-fa"/);
  assert.match(html, /2027 budget in millions/);
  assert.match(html, /Game limits/);
});

test("repeated links, disclosures, buttons, and season inputs include visually hidden or scoped context", async () => {
  const stripComments = (html) => html.replaceAll("<!-- -->", "");

  const home = stripComments(await (await render("/")).text());
  assert.match(home, /class="solid-link"[^>]*>Read the (?:analysis|research)<span class="sr-only"> for [^<]+<\/span>/);

  const research = stripComments(await (await render("/research")).text());
  assert.match(research, />Read the analysis<span class="sr-only"> for Dugout Value projections against ZiPS and Steamer<\/span><\/a>/);
  assert.match(research, />Read the analysis<span class="sr-only"> for How free agency prices defense<\/span><\/a>/);
  assert.match(research, />Read the results<span class="sr-only"> for Decision skill against elite pitching: original study and holdout<\/span><\/a>/);
  assert.match(research, />Read the results<span class="sr-only"> for Roster and minor-league opportunity test<\/span><\/a>/);
  assert.match(research, />reproduction instructions<span class="sr-only"> for Dugout Value projections against ZiPS and Steamer<\/span><\/a>/);
  assert.match(research, />reproduction instructions<span class="sr-only"> for DV WAR with a contact adjustment and full fielding credit<\/span><\/a>/);

  const trade = stripComments(await (await render("/tools/trade")).text());
  assert.match(trade, /aria-label="Year for row 1 \(\d{4}\)"/);
  assert.match(trade, /aria-label="\d{4} Projected fWAR"/);
  assert.match(trade, /aria-label="\d{4} Salary type"/);
  assert.match(trade, /aria-label="\d{4} Salary in millions"/);

  const projections = stripComments(await (await render("/tools/projections")).text());
  assert.match(projections, /class="projection-detail-toggle"[^>]*>2027 details<span class="sr-only"> for [^<]+<\/span><\/button>/);

  const freeAgents = stripComments(await (await render("/tools/free-agents")).text());
  assert.match(freeAgents, /<summary>Player note<span class="sr-only"> for [^<]+<\/span><\/summary>/);
  assert.match(freeAgents, /<summary>Sources<span class="sr-only"> for [^<]+<\/span><\/summary>/);

  const depthChart = stripComments(await (await render("/tools/depth-chart")).text());
  assert.match(depthChart, /<th scope="col"><span class="sr-only">Move<\/span><\/th>/);
  assert.doesNotMatch(depthChart, /class="dc-sr"/);

  const gm = stripComments(await (await render("/tools/gm")).text());
  assert.match(gm, /<legend class="sr-only">Build your offseason<\/legend>/);
  assert.doesNotMatch(gm, /class="gm-sr"/);
});
