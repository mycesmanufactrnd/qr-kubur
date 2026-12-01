import { useId } from "react";

// A tree trunk with five round portraits on its branches — the "Family Tree" icon. Drop-in for a
// lucide icon: same 24x24 box, takes className/style, draws with currentColor. The people are cut
// out with a mask so the tile colour shows through; useId keeps the mask id unique per instance.
const PEOPLE = [
  [12, 4.4],
  [4.5, 8.9],
  [19.5, 8.9],
  [5, 16.1],
  [19, 16.1],
];

export default function FamilyTreeIcon({ className, style, ...props }) {
  const maskId = `family-tree-${useId().replace(/:/g, "")}`;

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
        {PEOPLE.map(([cx, cy]) => (
          <g key={`${cx}-${cy}`} fill="#000" stroke="none">
            <circle cx={cx} cy={cy - 0.85} r="1.15" />
            <path d={`M${cx - 2.3} ${cy + 2.9}a2.3 2.1 0 0 1 4.6 0z`} />
          </g>
        ))}
      </mask>
      <g mask={`url(#${maskId})`}>
        <path
          d="M12 21.5V7M12 13.2L6.8 10.4M12 13.2L17.2 10.4M12 17.4L7.4 16.4M12 17.4L16.6 16.4"
          fill="none"
          strokeWidth="1.7"
        />
        <path d="M8.6 23Q12 20.4 15.4 23Z" stroke="none" />
        {PEOPLE.map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.2" stroke="none" />
        ))}
      </g>
    </svg>
  );
}
