import { useId } from "react";

// Mosque arch with crescent over a woman in hijab and a man in kopiah, with a registration clipboard
// — the "Kariah Registration" icon. Drop-in for a lucide icon: same 24x24 box, takes
// className/style, draws with currentColor. Masks leave gaps between the shapes and cut the face and
// form lines; mask contents set stroke="none" so the svg's inherited stroke doesn't fill the cuts.
const MAN_BODY = "M6.6 21V18.6a3.9 3.6 0 0 1 7.8 0V21Z";

export default function KariahRegistrationIcon({ className, style, ...props }) {
  const id = useId().replace(/:/g, "");
  const gapId = `kariah-gap-${id}`;
  const womanId = `kariah-woman-${id}`;
  const clipId = `kariah-clip-${id}`;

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
        <path
          d="M14.6 14.4h7v8.4h-7z M16.4 12.9h3.4v2.2h-3.4z"
          fill="#000"
          stroke="#000"
          strokeWidth="2.4"
        />
      </mask>
      <mask id={womanId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <path d={MAN_BODY} fill="#000" stroke="#000" strokeWidth="1.6" />
        <ellipse cx="5.3" cy="14.3" rx="1.1" ry="1.3" fill="#000" stroke="none" />
      </mask>
      <mask id={clipId}>
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <g fill="#000" stroke="none">
          <rect x="16.1" y="17" width="4" height="1" rx="0.5" />
          <rect x="16.1" y="19.3" width="4" height="1" rx="0.5" />
        </g>
      </mask>

      <g mask={`url(#${gapId})`}>
        <path
          d="M3.2 11.8V10.6C3.2 8.5 5.3 7.7 7.4 6.7C9.5 5.7 11.2 4.5 12 2.2C12.8 4.5 14.5 5.7 16.6 6.7C18.7 7.7 20.8 8.5 20.8 10.6V15.4"
          fill="none"
          strokeWidth="1.4"
        />
        <path d="M12.6 4.6a1.4 1.4 0 1 0 0 2.5a1.15 1.15 0 1 1 0-2.5z" stroke="none" />
        <g stroke="none">
          <g mask={`url(#${womanId})`}>
            <circle cx="5.3" cy="14.3" r="2.3" />
            <path d="M3.1 15L2.1 21H8.5L7.5 15Z" />
          </g>
          <rect x="9.05" y="9.4" width="2.9" height="1.2" rx="0.35" />
          <circle cx="10.5" cy="12.15" r="1.6" />
          <path d={MAN_BODY} />
        </g>
      </g>
      <g stroke="none">
        <rect x="14.6" y="14.4" width="7" height="8.4" rx="1.2" mask={`url(#${clipId})`} />
        <rect x="16.4" y="12.9" width="3.4" height="2.2" rx="0.7" />
      </g>
    </svg>
  );
}
