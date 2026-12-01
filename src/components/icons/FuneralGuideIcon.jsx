import { useId } from "react";

// A checklist clipboard above a shrouded jenazah on a wheeled stretcher — the "Funeral Management
// Guide" icon. Drop-in for a lucide icon: same 24x24 box, takes className/style, draws with
// currentColor. One mask cuts the checklist and leaves a gap above the body; the other draws the
// neck line of the shroud. Mask contents set their own stroke so the svg's inherited stroke doesn't
// fill the cuts.
const SHROUD =
  "M3.4 16.2Q3.4 13.7 5.6 13.7Q7 13.7 7.6 14.4Q13 13.2 19.6 14.4Q20.8 14.8 20.8 16.2Z";

export default function FuneralGuideIcon({ className, style, ...props }) {
  const id = useId().replace(/:/g, "");
  const boardId = `funeral-board-${id}`;
  const bodyId = `funeral-body-${id}`;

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
      <mask id={boardId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <g fill="#000" stroke="none">
          <rect x="11.4" y="5.7" width="4.2" height="1" rx="0.5" />
          <rect x="11.4" y="8.9" width="4.2" height="1" rx="0.5" />
          <rect x="8.6" y="8.5" width="1.8" height="1.8" rx="0.3" />
        </g>
        <path d="M8.7 6.1L9.5 6.9L10.9 5.2" fill="none" stroke="#000" strokeWidth="0.9" />
        <path d={SHROUD} fill="#000" stroke="#000" strokeWidth="2" />
      </mask>
      <mask id={bodyId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <path d="M7.4 14.2Q7.9 15.2 7.6 16.3" fill="none" stroke="#000" strokeWidth="0.6" />
      </mask>

      {/* checklist clipboard */}
      <g stroke="none" mask={`url(#${boardId})`}>
        <rect x="7" y="3" width="10" height="10.6" rx="1.3" />
        <rect x="9.6" y="1.6" width="4.8" height="2.4" rx="0.9" />
      </g>
      {/* shrouded body on a stretcher */}
      <path d={SHROUD} stroke="none" mask={`url(#${bodyId})`} />
      <rect x="2.2" y="16.9" width="19.6" height="1.4" rx="0.7" stroke="none" />
      <path d="M4.6 18.3V20.6M19.4 18.3V20.6M7 18.5L17 20.8M17 18.5L7 20.8" fill="none" strokeWidth="1" />
      <circle cx="4.6" cy="21.6" r="1.1" stroke="none" />
      <circle cx="19.4" cy="21.6" r="1.1" stroke="none" />
    </svg>
  );
}
