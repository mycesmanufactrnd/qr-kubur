import { useId } from "react";

// A domed madrasah over an open Quran, with a graduation cap — the "Tahfiz" icon. Drop-in for a
// lucide icon: same 24x24 box, takes className/style, draws with currentColor. The mask cuts the
// arched windows and leaves a gap between the building and the Quran; mask contents set
// stroke="none" (or their own stroke) so the svg's inherited stroke doesn't fill the cuts.
const LEFT_PAGE = "M3.2 15.4Q7.6 14.6 11.5 16.8V20.3Q7.6 18.4 3.2 19Z";
const RIGHT_PAGE = "M20.8 15.4Q16.4 14.6 12.5 16.8V20.3Q16.4 18.4 20.8 19Z";
const SPINE = "M1.8 19.1L12 21.9L22.2 19.1";

export default function TahfizIcon({ className, style, ...props }) {
  const maskId = `tahfiz-${useId().replace(/:/g, "")}`;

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
          <path d="M8.4 13.2V11.6a0.8 0.8 0 0 1 1.6 0V13.2Z" />
          <path d="M11.2 13.2V11.6a0.8 0.8 0 0 1 1.6 0V13.2Z" />
          <path d="M14 13.2V11.6a0.8 0.8 0 0 1 1.6 0V13.2Z" />
          <path d="M3.9 13.6V12.5a0.6 0.6 0 0 1 1.2 0V13.6Z" />
          <path d="M18.9 13.6V12.5a0.6 0.6 0 0 1 1.2 0V13.6Z" />
        </g>
        <path
          d={`${LEFT_PAGE} ${RIGHT_PAGE} ${SPINE}`}
          fill="#000"
          stroke="#000"
          strokeWidth="2"
        />
      </mask>

      <g stroke="none" mask={`url(#${maskId})`}>
        <rect x="11.6" y="2" width="0.8" height="1.6" rx="0.4" />
        <path d="M8.8 7.2a3.2 3.2 0 0 1 6.4 0z" />
        <rect x="8.2" y="7" width="7.6" height="0.9" rx="0.3" />
        <rect x="7.6" y="8.2" width="8.8" height="7" />
        <path d="M2.8 10.2L7.6 9V15.2H2.8Z" />
        <path d="M21.2 10.2L16.4 9V15.2H21.2Z" />
      </g>
      <g stroke="none">
        <path d={LEFT_PAGE} />
        <path d={RIGHT_PAGE} />
        <path d="M15.9 4.4L19.5 2.9L23.1 4.4L19.5 5.9Z" />
        <path d="M17.3 5.2V6.9Q19.5 8.1 21.7 6.9V5.2L19.5 6.1Z" />
      </g>
      <path d={SPINE} fill="none" strokeWidth="1.4" />
      <path d="M22.5 4.7V7.3" fill="none" strokeWidth="0.7" />
    </svg>
  );
}
