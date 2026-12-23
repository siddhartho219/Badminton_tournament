/**
 * Static architectural perspective badminton court lines behind the Home (/) hero.
 * Pure SVG with zero JS/animation loop; pairs with the December stadium floodlights.
 */
export function HeroCourtLines() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 flex justify-center overflow-hidden"
      style={{
        height: "780px",
        maxHeight: "100vh",
        maskImage: "linear-gradient(180deg, transparent 0%, #000 14%, #000 70%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(180deg, transparent 0%, #000 14%, #000 70%, transparent 100%)",
      }}
    >
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="none"
        fill="none"
        className="h-full w-full max-w-[1360px]"
      >
        {/* Outer perspective court trapezoid */}
        <polygon
          points="340,190 860,190 1140,700 60,700"
          stroke="rgba(200, 255, 58, 0.12)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />

        {/* Subtle doubles/singles sidelines inset along trapezoid */}
        <g stroke="rgba(200, 255, 58, 0.06)" strokeWidth="1">
          <line x1="382" y1="190" x2="146" y2="700" vectorEffect="non-scaling-stroke" />
          <line x1="818" y1="190" x2="1054" y2="700" vectorEffect="non-scaling-stroke" />
          {/* Far & near service lines */}
          <line x1="299" y1="265" x2="901" y2="265" vectorEffect="non-scaling-stroke" />
          <line x1="249" y1="355" x2="951" y2="355" vectorEffect="non-scaling-stroke" />
          <line x1="151" y1="535" x2="1049" y2="535" vectorEffect="non-scaling-stroke" />
        </g>

        {/* Center dividing line */}
        <line
          x1="600"
          y1="190"
          x2="600"
          y2="700"
          stroke="rgba(200, 255, 58, 0.07)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />

        {/* Dashed mid-court net line extending slightly past both sides */}
        <line
          x1="156"
          y1="435"
          x2="1044"
          y2="435"
          stroke="rgba(200, 255, 58, 0.18)"
          strokeWidth="1"
          strokeDasharray="6 6"
          vectorEffect="non-scaling-stroke"
        />

        {/* Minimal net post ticks */}
        <g stroke="rgba(200, 255, 58, 0.18)" strokeWidth="1">
          <line x1="156" y1="421" x2="156" y2="447" vectorEffect="non-scaling-stroke" />
          <line x1="1044" y1="421" x2="1044" y2="447" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
    </div>
  );
}
