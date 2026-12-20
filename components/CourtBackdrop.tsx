/** Faint badminton-court lines behind every page. Pure decoration. */
export function CourtBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-volt/[0.07] blur-3xl" />
      <svg
        className="absolute inset-0 h-full w-full text-white/[0.055]"
        viewBox="0 0 610 1340"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      >
        <rect x="2" y="2" width="606" height="1336" />
        <line x1="46" y1="0" x2="46" y2="1340" />
        <line x1="564" y1="0" x2="564" y2="1340" />
        <line x1="0" y1="670" x2="610" y2="670" strokeWidth="6" />
        <line x1="0" y1="472" x2="610" y2="472" />
        <line x1="0" y1="868" x2="610" y2="868" />
        <line x1="0" y1="76" x2="610" y2="76" />
        <line x1="0" y1="1264" x2="610" y2="1264" />
        <line x1="305" y1="0" x2="305" y2="472" />
        <line x1="305" y1="868" x2="305" y2="1340" />
      </svg>
    </div>
  );
}
