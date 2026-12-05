import { ImageResponse } from "next/og";
import { getAllTeams, getTeamBySlug } from "../team-data";

export const alt = "Dugout Value 2027 MLB team outlook";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const money = (v: number) => `$${v >= 100 ? v.toFixed(0) : v.toFixed(1)}M`;

export function generateStaticParams() {
  return getAllTeams().map((t) => ({ slug: t.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const team = getTeamBySlug(slug);
  const name = team?.name ?? "MLB Team Outlook";
  const division = team?.division ?? "MLB";
  const war = team ? `${team.projectedWar.toFixed(1)} WAR` : "—";
  const rank = team ? `No. ${team.warRank} in MLB · ~${team.projectedWins} W` : "";
  const payroll = team ? money(team.cbt2027) : "—";
  const topAsset = team?.topSurplusAssets[0]
    ? `${team.topSurplusAssets[0].name} (${money(team.topSurplusAssets[0].surplus)})`
    : "—";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f7f3e9",
          color: "#172d3d",
          padding: "56px 68px",
          borderTop: "14px solid #17384b",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: "24px", fontWeight: 700, color: "#8b4233", fontFamily: "sans-serif" }}>
            DUGOUT VALUE · 2027 MLB TEAM OUTLOOK
          </div>
          <div
            style={{
              background: "#17384b",
              color: "#f7f3e9",
              padding: "8px 18px",
              fontSize: "18px",
              fontWeight: 600,
              fontFamily: "sans-serif",
            }}
          >
            {division}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-1px" }}>
            {name}
          </div>
          <div style={{ fontSize: "26px", color: "#355e4c", fontFamily: "sans-serif", fontWeight: 600 }}>
            {rank}
          </div>
        </div>

        <div style={{ display: "flex", gap: "24px" }}>
          <div style={{ flex: 1, background: "#eee8d9", padding: "22px 26px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "14px", fontWeight: 700, color: "#8b4233", fontFamily: "sans-serif" }}>2027 PROJECTED WAR</span>
            <span style={{ fontSize: "38px", fontWeight: 700 }}>{war}</span>
          </div>
          <div style={{ flex: 1, background: "#eee8d9", padding: "22px 26px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "14px", fontWeight: 700, color: "#8b4233", fontFamily: "sans-serif" }}>2027 CBT PAYROLL</span>
            <span style={{ fontSize: "38px", fontWeight: 700 }}>{payroll}</span>
          </div>
          <div style={{ flex: 1.4, background: "#eee8d9", padding: "22px 26px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "14px", fontWeight: 700, color: "#8b4233", fontFamily: "sans-serif" }}>TOP TRADE ASSET</span>
            <span style={{ fontSize: "28px", fontWeight: 700 }}>{topAsset}</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #cfc8b9",
            paddingTop: "18px",
            fontSize: "18px",
            color: "#536067",
            fontFamily: "sans-serif",
          }}
        >
          <span>Depth charts · Payroll · Trade value · Offseason GM mode</span>
          <span style={{ color: "#8b4233", fontWeight: 700 }}>dugoutvalue.com</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
