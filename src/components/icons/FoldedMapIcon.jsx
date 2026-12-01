import { useId } from "react";

// A folded four-panel map with a location pin on top — the "Map" icon. Drop-in for a lucide icon:
// same 24x24 box, takes className/style, draws with currentColor. One mask leaves a gap around the
// pin so it stands off the map; the other cuts the pin's hole. useId keeps mask ids unique. Mask
// contents set stroke="none" — otherwise they inherit the svg's stroke and shrink the cut-outs.
const PIN =
  "M12 14.4C10 11.9 8.1 9.9 8.1 6.6A3.9 3.9 0 0 1 15.9 6.6C15.9 9.9 14 11.9 12 14.4Z";

export default function FoldedMapIcon({ className, style, ...props }) {
  const id = useId().replace(/:/g, "");
  const gapId = `map-gap-${id}`;
  const holeId = `map-hole-${id}`;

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
      <mask id={gapId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <path d={PIN} fill="#000" stroke="#000" strokeWidth="2.2" />
      </mask>
      <mask id={holeId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <circle cx="12" cy="6.6" r="1.45" fill="#000" stroke="none" />
      </mask>
      <g mask={`url(#${gapId})`}>
        <path
          d="M2.5 7.6L7.2 5.9L12 7.6L16.8 5.9L21.5 7.6V20.6L16.8 18.9L12 20.6L7.2 18.9L2.5 20.6Z"
          fill="none"
          strokeWidth="1.6"
        />
        <path d="M7.2 5.9V18.9M12 7.6V20.6M16.8 5.9V18.9" fill="none" strokeWidth="1.6" />
        <path
          d="M2.5 13.2Q4.6 12.6 5.4 14.6Q5 16.6 2.5 17.2Z M16.8 12.4Q19 11.6 21.5 12.8V16.6Q19.6 16.6 18.6 15.6Q17.4 14.6 16.8 14.6Z"
          stroke="none"
        />
      </g>
      <path d={PIN} stroke="none" mask={`url(#${holeId})`} />
    </svg>
  );
}
