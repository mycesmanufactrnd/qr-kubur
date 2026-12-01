import { useId } from "react";

// Muslim gravestone (nisan) with crescent, star and inscription lines — the "Grave Service" icon.
// Drop-in for a lucide icon: same 24x24 box, takes className/style, and fills with currentColor so
// `color` / `text-*` classes work. The crescent, star and lines are cut out with a mask, so the
// background shows through them on any tile colour. useId keeps the mask id unique per instance.
export default function GraveServiceIcon({ className, style, ...props }) {
  const maskId = `grave-service-${useId().replace(/:/g, "")}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      className={className}
      style={style}
      aria-hidden="true"
      {...props}
    >
      <mask id={maskId}>
        <path d="M5.5 20V10a6.5 6.5 0 0 1 13 0v10z" fill="#fff" />
        <circle cx="10.6" cy="9.3" r="2.6" fill="#000" />
        <circle cx="11.75" cy="8.5" r="2.2" fill="#fff" />
        <polygon
          points="15.20,5.75 15.58,6.77 16.67,6.82 15.82,7.50 16.11,8.55 15.20,7.95 14.29,8.55 14.58,7.50 13.73,6.82 14.82,6.77"
          fill="#000"
        />
        <rect x="8.25" y="13.4" width="7.5" height="1.5" rx="0.75" fill="#000" />
        <rect x="8.25" y="16.2" width="7.5" height="1.5" rx="0.75" fill="#000" />
      </mask>
      <path d="M5.5 20V10a6.5 6.5 0 0 1 13 0v10z" mask={`url(#${maskId})`} />
      <rect x="3.5" y="19.6" width="17" height="2.4" rx="1" />
    </svg>
  );
}
