import { useId } from "react";

// Mosque silhouette — onion dome with crescent, two side domes, two minarets, arched windows, and
// waves below — the "Search Mosque" icon. Drop-in for a lucide icon: same 24x24 box, takes
// className/style, draws with currentColor. The mask cuts the windows and door; mask contents set
// stroke="none" so the svg's inherited stroke doesn't fill the cuts.
export default function MosqueIcon({ className, style, ...props }) {
  const maskId = `mosque-${useId().replace(/:/g, "")}`;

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
          <path d="M5.9 17.2V15.6a0.65 0.65 0 0 1 1.3 0V17.2Z" />
          <path d="M8.4 17.2V15.6a0.65 0.65 0 0 1 1.3 0V17.2Z" />
          <path d="M11.1 17.2V14.9a0.9 0.9 0 0 1 1.8 0V17.2Z" />
          <path d="M14.3 17.2V15.6a0.65 0.65 0 0 1 1.3 0V17.2Z" />
          <path d="M16.8 17.2V15.6a0.65 0.65 0 0 1 1.3 0V17.2Z" />
          <path d="M11.2 12.4a0.8 0.8 0 0 1 1.6 0z" />
        </g>
      </mask>

      <g stroke="none" mask={`url(#${maskId})`}>
        {/* central onion dome, finial and crescent */}
        <path d="M12 5.2C13.6 6.6 16 7.6 16 10.4C16 11.4 15.4 12.1 14.6 12.6H9.4C8.6 12.1 8 11.4 8 10.4C8 7.6 10.4 6.6 12 5.2Z" />
        <rect x="11.7" y="3.9" width="0.6" height="1.6" />
        <path d="M12.35 1.6a1 1 0 1 0 0 1.9a0.82 0.82 0 1 1 0-1.9z" />
        {/* side domes and main hall */}
        <path d="M6.2 12.6C6.2 11.3 7 10.7 7.6 10.1C8.2 10.7 9 11.3 9 12.6Z" />
        <path d="M15 12.6C15 11.3 15.8 10.7 16.4 10.1C17 10.7 17.8 11.3 17.8 12.6Z" />
        <rect x="4.8" y="12.4" width="14.4" height="5.6" />
        {/* minarets with crescents */}
        <rect x="2.4" y="8.4" width="1.6" height="9.6" />
        <path d="M2.2 8.6C2.2 7.7 2.8 7.2 3.2 6.8C3.6 7.2 4.2 7.7 4.2 8.6Z" />
        <rect x="2" y="10.6" width="2.4" height="0.6" rx="0.2" />
        <rect x="20" y="8.4" width="1.6" height="9.6" />
        <path d="M19.8 8.6C19.8 7.7 20.4 7.2 20.8 6.8C21.2 7.2 21.8 7.7 21.8 8.6Z" />
        <rect x="19.6" y="10.6" width="2.4" height="0.6" rx="0.2" />
        <path d="M3.4 5.2a0.62 0.62 0 1 0 0 1.2a0.5 0.5 0 1 1 0-1.2z" />
        <path d="M21 5.2a0.62 0.62 0 1 0 0 1.2a0.5 0.5 0 1 1 0-1.2z" />
      </g>
      <path
        d="M1.6 19.9C5.6 18.6 9.6 21.2 13.6 19.9C16.6 18.9 19.4 18.9 22.4 19.6"
        fill="none"
        strokeWidth="1.3"
      />
      <path
        d="M4 22.1C7.4 21.2 10.6 22.8 14 22C16.6 21.4 18.8 21.5 21 21.9"
        fill="none"
        strokeWidth="1"
      />
    </svg>
  );
}
