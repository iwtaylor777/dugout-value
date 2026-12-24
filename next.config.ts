import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Retitled articles keep their old links working.
  async redirects() {
    return [
      {
        source: "/analysis/disciplined-hitters-edge-on-elite-arms-failed-its-holdout",
        destination: "/analysis/do-good-swing-decisions-beat-elite-relievers",
        permanent: true,
      },
      // The three case studies used to live beside the same players' own pages.
      { source: "/players/mlb-665742", destination: "/players/juan-soto", permanent: true },
      { source: "/players/mlb-805808", destination: "/players/kevin-mcgonigle", permanent: true },
      { source: "/players/mlb-592450", destination: "/players/aaron-judge", permanent: true },
    ];
  },
};

export default nextConfig;
