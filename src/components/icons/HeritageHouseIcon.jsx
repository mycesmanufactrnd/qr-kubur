import { useId } from "react";

// Traditional Malay house on stilts with a coconut palm — the "Heritage Site" icon. Drop-in for a
// lucide icon: same 24x24 box, takes className/style, draws with currentColor. The mask cuts the
// gable vent, windows and eave line; mask contents set stroke="none" so the svg's inherited stroke
// doesn't fill the cuts.
export default function HeritageHouseIcon({ className, style, ...props }) {
  const maskId = `heritage-${useId().replace(/:/g, "")}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
      {...props}
    >
      <mask id={maskId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <g fill="#000" stroke="none">
          <path d="M9.3 6.4L10.5 8.2H8.1Z" />
          <rect x="4.4" y="12.3" width="2" height="2.1" rx="0.2" />
          <rect x="7.5" y="12.3" width="2" height="2.1" rx="0.2" />
          <rect x="10.6" y="12.3" width="2" height="2.1" rx="0.2" />
          <rect x="2.6" y="10.9" width="13.8" height="0.5" />
        </g>
      </mask>

      {/* house: gabled roof with flared eaves, walls, stilts */}
      <g stroke="none" mask={`url(#${maskId})`}>
        <path d="M9.3 2.4L15.6 9.9H17.2L16.4 11H2.2L1.4 9.9H3Z" />
        <rect x="3.4" y="11" width="11.8" height="4.4" />
        <rect x="4.1" y="15.2" width="0.9" height="3.4" />
        <rect x="7.6" y="15.2" width="0.9" height="3.4" />
        <rect x="11.1" y="15.2" width="0.9" height="3.4" />
        <rect x="13.9" y="15.2" width="0.9" height="3.4" />
      </g>
      {/* ground */}
      <path d="M1.4 20.4Q7 18.2 13.4 19.4Q18.4 20.4 22.6 19.4" fill="none" strokeWidth="1.4" />
      {/* coconut palm */}
      <path d="M20.2 19.6Q20.6 14.4 19.4 9.6" fill="none" strokeWidth="1.1" />
      <g stroke="none">
        <path d="M19.4 9.6Q17.2 7.4 14.8 8.6Q17.2 8 19.4 9.6Z" />
        <path d="M19.4 9.6Q16.8 9.6 15.8 12.2Q17.6 10.4 19.4 9.6Z" />
        <path d="M19.4 9.6Q21.2 7 23.4 8.2Q21.2 8 19.4 9.6Z" />
        <path d="M19.4 9.6Q22 9.8 22.8 12.4Q21.2 10.4 19.4 9.6Z" />
        <path d="M19.4 9.6Q18.8 6.6 20.4 5.4Q19.6 7.4 19.4 9.6Z" />
      </g>
    </svg>
  );
}
