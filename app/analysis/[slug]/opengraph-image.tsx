import { ImageResponse } from "next/og";
import { articles } from "../../articles";

export const alt = "Dugout Value analysis";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = articles.find((a) => a.slug === slug);
  const title = article?.title ?? "Baseball analysis & tools";
  const category = article?.category ?? "Analysis";
  const summary = article?.summary ?? "Independent baseball research and interactive tools.";
  const meta = article ? `By ${article.author} · ${article.dateLabel} · ${article.readTime}` : "dugoutvalue.com";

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
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "44px",
                height: "48px",
                border: "2px solid #a64d37",
                borderRadius: "4px 4px 18px 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#a64d37",
                fontSize: "28px",
                fontStyle: "italic",
              }}
            >
              D
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "26px", fontWeight: 700, color: "#142d3d" }}>Dugout Value</span>
              <span style={{ fontSize: "14px", color: "#536067", fontFamily: "sans-serif" }}>Baseball analysis and tools</span>
            </div>
          </div>
          <div
            style={{
              background: "#eee8d9",
              border: "1px solid #cfc8b9",
              color: "#8b4233",
              padding: "8px 16px",
              fontSize: "16px",
              fontWeight: 600,
              fontFamily: "sans-serif",
            }}
          >
            {category}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "1040px" }}>
          <div style={{ fontSize: title.length > 62 ? "48px" : "56px", lineHeight: 1.12, fontWeight: 700, letterSpacing: "-0.8px" }}>
            {title}
          </div>
          <div style={{ fontSize: "23px", lineHeight: 1.45, color: "#4f5b60", fontFamily: "sans-serif" }}>
            {summary.length > 175 ? `${summary.slice(0, 172)}…` : summary}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #cfc8b9",
            paddingTop: "20px",
            fontSize: "18px",
            color: "#536067",
            fontFamily: "sans-serif",
          }}
        >
          <span>{meta}</span>
          <span style={{ color: "#8b4233", fontWeight: 700 }}>dugoutvalue.com</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
