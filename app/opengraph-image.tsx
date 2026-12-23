import { ImageResponse } from "next/og";

export const alt = "Siddhirganj Badminton Tournament 2026 — Doubles, Live Scores & Schedule";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Dynamic Open Graph card (1200×630 PNG) for WhatsApp / Messenger / social link previews.
 * Uses Satori-compatible inline styles and our dark-court (#070b09) + volt (#c8ff3a) palette.
 */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#070b09",
          overflow: "hidden",
          fontFamily: "sans-serif",
          color: "#eef3ee",
        }}
      >
        {/* Subtle volt radial arena glow */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(circle at 78% 22%, rgba(200,255,58,0.18) 0%, rgba(200,255,58,0.06) 28%, rgba(7,11,9,0) 60%), radial-gradient(circle at 18% 82%, rgba(200,255,58,0.08) 0%, rgba(7,11,9,0) 52%)",
          }}
        />

        {/* Outer court-line frame */}
        <div
          style={{
            position: "absolute",
            top: 32,
            left: 32,
            right: 32,
            bottom: 32,
            border: "2px solid rgba(255,255,255,0.1)",
            borderRadius: 28,
            display: "flex",
          }}
        />

        {/* Inner court vertical center line */}
        <div
          style={{
            position: "absolute",
            top: 32,
            bottom: 32,
            left: 600,
            width: 1,
            backgroundColor: "rgba(255,255,255,0.07)",
          }}
        />

        {/* Inner court horizontal service/net line */}
        <div
          style={{
            position: "absolute",
            left: 32,
            right: 32,
            top: 315,
            height: 1,
            backgroundColor: "rgba(255,255,255,0.07)",
          }}
        />

        {/* Corner volt accent bars */}
        <div
          style={{
            position: "absolute",
            top: 32,
            left: 80,
            width: 160,
            height: 4,
            backgroundColor: "#c8ff3a",
            borderRadius: 4,
          }}
        />

        {/* Main card content */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            padding: "76px 88px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Top row: Brand pill + logo mark */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "10px 22px",
                borderRadius: 999,
                border: "1.5px solid rgba(200,255,58,0.45)",
                backgroundColor: "rgba(200,255,58,0.1)",
                color: "#c8ff3a",
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: "0.04em",
              }}
            >
              <div
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 999,
                  backgroundColor: "#c8ff3a",
                }}
              />
              LIVE TOURNAMENT · 2026
            </div>

            {/* Minimal shuttlecock icon mark matching public/icon.svg */}
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: 24,
                border: "2px solid rgba(200,255,58,0.3)",
                backgroundColor: "#0e1511",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="62" height="62" viewBox="0 0 512 512" fill="none">
                <path
                  d="M256 96l-96 206h192L256 96Z"
                  stroke="#c8ff3a"
                  strokeWidth="24"
                  strokeLinejoin="round"
                />
                <path
                  d="M182 254h148M208 196h96"
                  stroke="#c8ff3a"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <circle cx="256" cy="356" r="46" fill="#c8ff3a" />
                <path
                  d="M210 356a46 46 0 0 1 92 0"
                  fill="#eef3ee"
                  fillOpacity="0.22"
                />
              </svg>
            </div>
          </div>

          {/* Center headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div
              style={{
                fontSize: 92,
                fontWeight: 800,
                lineHeight: 1.02,
                color: "#eef3ee",
                letterSpacing: "-0.02em",
              }}
            >
              Siddhirganj
            </div>
            <div
              style={{
                fontSize: 78,
                fontWeight: 800,
                lineHeight: 1.06,
                color: "#c8ff3a",
                letterSpacing: "-0.02em",
              }}
            >
              Badminton Tournament
            </div>
          </div>

          {/* Bottom subtitle + domain tag */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              borderTop: "1px solid rgba(255,255,255,0.1)",
              paddingTop: 28,
            }}
          >
            <div
              style={{
                fontSize: 28,
                fontWeight: 600,
                color: "#98a49c",
              }}
            >
              Doubles · 2026 · Live Scores &amp; Schedule
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 22,
                fontWeight: 700,
                color: "#eef3ee",
                opacity: 0.8,
              }}
            >
              8 Pairs · 2 Groups · Knockouts
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
