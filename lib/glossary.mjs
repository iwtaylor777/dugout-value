/**
 * Central baseball & model glossary used by inline TermHint popovers
 * across Dugout Value's specialized tools.
 */
export const GLOSSARY = {
  WAR: {
    title: "WAR (Wins Above Replacement)",
    definition:
      "An all-around estimate of how many wins a player adds to a team compared with a readily available replacement-level player.",
  },
  fWAR: {
    title: "fWAR (FanGraphs WAR)",
    definition:
      "FanGraphs' version of Wins Above Replacement, combining batting, baserunning, fielding, positional adjustment, and FIP-based pitching.",
  },
  "DV WAR": {
    title: "DV WAR (Dugout Value WAR)",
    definition:
      "Starts with FanGraphs WAR and adjusts hitter batting credit for Statcast contact quality while keeping fielding, framing, and baserunning intact.",
  },
  CBT: {
    title: "CBT (Competitive Balance Tax)",
    definition:
      "MLB's luxury-tax payroll figure used for team budgets, calculated from average annual contract values rather than yearly cash salary.",
  },
  AAV: {
    title: "AAV (Average Annual Value)",
    definition:
      "A contract's total guaranteed money divided by its length in years. MLB uses AAV to calculate Competitive Balance Tax payroll charges.",
  },
  QO: {
    title: "QO (Qualifying Offer)",
    definition:
      "A one-year MLB contract offer at the league's set salary; if a player declines and signs elsewhere, his former club receives draft-pick compensation.",
  },
  FV: {
    title: "FV (Future Value)",
    definition:
      "A 20–80 scouting grade estimating a prospect's projected MLB ceiling: 50 represents an average regular and 60+ an All-Star caliber player.",
  },
  wOBA: {
    title: "wOBA (Weighted On-Base Average)",
    definition:
      "An overall hitting metric on an on-base percentage scale that weights walks, singles, doubles, triples, and home runs by their actual run value.",
  },
  NPB: {
    title: "NPB (Nippon Professional Baseball)",
    definition:
      "Japan's top professional baseball league. Players tagged NPB use translated Japanese league performance to project MLB production.",
  },
  ZiPS: {
    title: "ZiPS projection",
    definition:
      "Dan Szymborski's public projection system, used here at part-time playing time when a player has no Dugout Value projection.",
  },
  PA: {
    title: "PA (Plate Appearances)",
    definition:
      "Total times a batter completes a turn at the plate, including walks, hit-by-pitches, and sacrifices.",
  },
  IP: {
    title: "IP (Innings Pitched)",
    definition:
      "Total innings recorded by a pitcher, measured at three outs per inning.",
  },
  "PA + IP": {
    title: "PA + IP (Two-way workload)",
    definition:
      "Combined Plate Appearances (batting) and Innings Pitched (pitching) assigned to a two-way player across both roles.",
  },
  "Balls in play": {
    title: "Balls in play adjustment",
    definition:
      "Half of expected minus actual batted-ball runs, converted to wins using exit velocity, launch angle, direction, sprint speed, handedness, and park.",
  },
  "model value": {
    title: "Model value",
    definition:
      "Dugout Value's surplus-value estimate — projected on-field production minus contract cost — scored in GM Mode at 1 point per $25M.",
  },
  "Home-run carry": {
    title: "Home-run carry",
    definition:
      "Adjusted uses typical air carry for each park; Standard replays the ball's observed trajectory from Baseball Savant.",
  },
  "secondary role": {
    title: "Secondary role",
    definition:
      "A plausible positional conversion without verified MLB experience; WAR is capped at the player's best known role minus a 2-run-per-600-PA transition penalty.",
  },
};

/**
 * Look up a glossary entry by key.
 * @param {string} term
 * @returns {{ title: string, definition: string } | null}
 */
export function getGlossaryEntry(term) {
  return GLOSSARY[term] ?? null;
}
