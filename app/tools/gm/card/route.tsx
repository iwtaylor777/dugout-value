import { ImageResponse } from "next/og";

const clampText = (v: string | null, fallback: string, max = 90) => {
  const s = (v ?? "").trim();
  return s ? s.slice(0, max) : fallback;
};

export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const team = clampText(sp.get("team"), "MLB Club", 48);
  const record = clampText(sp.get("record"), "81–81 projected", 40);
  const headline = clampText(sp.get("headline"), "Offseason complete", 72);
  const grade = clampText(sp.get("grade"), "B", 6);
  const playoffs = clampText(sp.get("playoffs"), "50.0% (+0.0 pts)", 60);
  const title = clampText(sp.get("title"), "5.0%", 20);
  const winDelta = clampText(sp.get("wins"), "+0.0 W", 24);
  const baseWins = clampText(sp.get("base"), "vs. standing pat", 40);
  const payroll = clampText(sp.get("payroll"), "$180M", 24);
  const budgetNote = clampText(sp.get("budget"), "under budget", 48);
  const netValue = clampText(sp.get("value"), "$0.0M", 24);
  const moves = clampText(sp.get("moves"), "0 signings · 0 trades", 48);
  const upgrade = clampText(sp.get("upgrade"), "2026–27 simulated offseason", 96);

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
          padding: "52px 64px",
          borderTop: "14px solid #17384b",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ fontSize: "20px", fontWeight: 700, color: "#8b4233", fontFamily: "sans-serif" }}>
            DUGOUT VALUE · 2026–27 OFFSEASON GM MODE
          </div>
          <div
            style={{
              background: "#17384b",
              color: "#f7f3e9",
              padding: "10px 22px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: "12px", fontWeight: 700, fontFamily: "sans-serif", letterSpacing: "1px" }}>SANDBOX GRADE</span>
            <span style={{ fontSize: "34px", fontWeight: 700, lineHeight: 1.1 }}>{grade}</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ fontSize: "58px", fontWeight: 700, lineHeight: 1.08 }}>{team}</div>
          <div style={{ fontSize: "32px", fontWeight: 700, color: "#355e4c" }}>
            {record} · {headline}
          </div>
          <div style={{ fontSize: "21px", color: "#4f5b60", fontFamily: "sans-serif" }}>
            Playoffs {playoffs} · World Series {title}
          </div>
        </div>

        <div style={{ display: "flex", gap: "22px" }}>
          <div style={{ flex: 1, background: "#eee8d9", padding: "20px 24px", display: "flex", flexDirection: "column", gap: "6px" }}>
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#8b4233", fontFamily: "sans-serif" }}>EXPECTED WINS</span>
            <span style={{ fontSize: "36px", fontWeight: 700 }}>{winDelta}</span>
            <span style={{ fontSize: "15px", color: "#536067", fontFamily: "sans-serif" }}>{baseWins}</span>
          </div>
          <div style={{ flex: 1, background: "#eee8d9", padding: "20px 24px", display: "flex", flexDirection: "column", gap: "6px" }}>
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#8b4233", fontFamily: "sans-serif" }}>2027 PAYROLL</span>
            <span style={{ fontSize: "36px", fontWeight: 700 }}>{payroll}</span>
            <span style={{ fontSize: "15px", color: "#536067", fontFamily: "sans-serif" }}>{budgetNote}</span>
          </div>
          <div style={{ flex: 1, background: "#eee8d9", padding: "20px 24px", display: "flex", flexDirection: "column", gap: "6px" }}>
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#8b4233", fontFamily: "sans-serif" }}>NET MODEL VALUE</span>
            <span style={{ fontSize: "36px", fontWeight: 700 }}>{netValue}</span>
            <span style={{ fontSize: "15px", color: "#536067", fontFamily: "sans-serif" }}>{moves}</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #cfc8b9",
            paddingTop: "16px",
            fontSize: "18px",
            color: "#42515a",
            fontFamily: "sans-serif",
          }}
        >
          <span>{upgrade}</span>
          <span style={{ color: "#8b4233", fontWeight: 700 }}>dugoutvalue.com</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=3600",
      },
    }
  );
}
