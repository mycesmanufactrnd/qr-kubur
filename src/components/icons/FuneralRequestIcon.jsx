import { useId } from "react";

// A form with a mosque emblem above a shrouded jenazah on a stretcher, with a round "apply" badge —
// the "Funeral Management Request" icon (shares the stretcher with FuneralGuideIcon). Drop-in for a
// lucide icon: same 24x24 box, takes className/style, draws with currentColor. One mask cuts the
// form's emblem and lines and leaves gaps around the body and badge; the other cuts the badge's
// form-and-pencil. Mask contents set their own stroke so the svg's inherited stroke doesn't fill
// the cuts.
const SHROUD =
  "M3.2 16.2Q3.2 13.8 5.3 13.8Q6.6 13.8 7.2 14.5Q11 13.4 15.6 14.4Q16.4 14.8 16.4 16.2Z";

export default function FuneralRequestIcon({ className, style, ...props }) {
  const id = useId().replace(/:/g, "");
  const formId = `funeral-request-${id}`;
  const badgeId = `funeral-request-badge-${id}`;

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
      <mask id={formId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <g fill="#000" stroke="none">
          <path d="M10 6.6Q10 5.6 11 5.1Q11.7 4.7 12 3.9Q12.3 4.7 13 5.1Q14 5.6 14 6.6Z" />
          <rect x="9.4" y="7.7" width="5.2" height="0.9" rx="0.45" />
          <rect x="9.4" y="9.6" width="5.2" height="0.9" rx="0.45" />
        </g>
        <path d={SHROUD} fill="#000" stroke="#000" strokeWidth="2" />
        <circle cx="19" cy="17.4" r="4.6" fill="#000" stroke="none" />
      </mask>
      <mask id={badgeId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <rect x="17.1" y="15.4" width="2.6" height="3.4" rx="0.4" fill="none" stroke="#000" strokeWidth="0.8" />
        <path d="M18 16.7H18.8M18 17.7H18.5" fill="none" stroke="#000" strokeWidth="0.6" />
        <path d="M21.1 15.6L19.4 18.1" fill="none" stroke="#000" strokeWidth="0.9" />
      </mask>

      {/* form and stretcher */}
      <g stroke="none" mask={`url(#${formId})`}>
        <path d="M8.4 1.6H14.4L16.8 4V12.4Q16.8 13.4 15.8 13.4H8.4Q7.4 13.4 7.4 12.4V2.6Q7.4 1.6 8.4 1.6Z" />
        <rect x="2" y="16.9" width="15.4" height="1.4" rx="0.7" />
        <path
          d="M4.2 18.3V20.6M15 18.3V20.6M6.2 18.5L13.2 20.8M13.2 18.5L6.2 20.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle cx="4.2" cy="21.6" r="1.1" />
        <circle cx="15" cy="21.6" r="1.1" />
      </g>
      {/* shrouded body and apply badge */}
      <path d={SHROUD} stroke="none" />
      <circle cx="19" cy="17.4" r="3.6" stroke="none" mask={`url(#${badgeId})`} />
    </svg>
  );
}
