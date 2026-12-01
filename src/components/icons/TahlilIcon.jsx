// Mosque arch with crescent and star over an open Quran on a rehal stand — the "Request Tahlil"
// icon. Drop-in for a lucide icon: same 24x24 box, takes className/style, and draws with
// currentColor so `color` / `text-*` classes work.
export default function TahlilIcon({ className, style, ...props }) {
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
      <path
        d="M4.2 13V11.6C4.2 9.2 6.4 8.3 8.4 7.2C10.2 6.2 11.3 4.9 12 2.6C12.7 4.9 13.8 6.2 15.6 7.2C17.6 8.3 19.8 9.2 19.8 11.6V13"
        fill="none"
        strokeWidth="1.5"
      />
      <path d="M12.6 7.6a2.1 2.1 0 1 0 0 3.6a1.75 1.75 0 1 1 0-3.6z" stroke="none" />
      <polygon
        points="14.15,8.25 14.37,8.84 15.01,8.87 14.51,9.27 14.68,9.88 14.15,9.53 13.62,9.88 13.79,9.27 13.29,8.87 13.93,8.84"
        stroke="none"
      />
      <path d="M4 13.3Q8 12.6 11.5 14.8V18.1Q8 16.2 4 16.8Z" stroke="none" />
      <path d="M20 13.3Q16 12.6 12.5 14.8V18.1Q16 16.2 20 16.8Z" stroke="none" />
      <path d="M2.8 16.9L12 19.6L21.2 16.9V18.2L12 21L2.8 18.2Z" stroke="none" />
      <path d="M8 23L16.2 19.4M16 23L7.8 19.4" fill="none" strokeWidth="1.6" />
    </svg>
  );
}
