// @ts-nocheck
// Shared SVG illustration kit for every Burial Guidance simulation. All scenes are
// drawn from these pieces so the series looks like one animation: same outlines,
// palette (tokens.js), proportions and 400×240 camera.
//
// Modesty rules (apply to every component here):
// - the deceased is ALWAYS fully covered (white sheet/shroud or opaque sage sarong),
//   one neutral silhouette for male and female, no face, no skin, no contours;
// - the living are simple featureless figures (no faces), modest robes;
// - nothing graphic. "Face"/"cheek" steps are shown with a highlight ring only.
import { C, STROKE, FONT, FLOOR_Y, clamp01, lerp } from "./tokens";

/* ------------------------------------------------------------------ stage */

export function Stage({ kind = "room", floorY = FLOOR_Y, children }) {
  return (
    <g>
      {kind === "outdoor" ? <Outdoor /> : <Room hall={kind === "hall"} fy={floorY} />}
      {children}
    </g>
  );
}

// `fy` = floor line. The prayer hall raises it so three saf, the imam and the bier fit.
function Room({ hall, fy = FLOOR_Y }) {
  const lines = [-260, -110, 40, 190, 340, 490];
  return (
    <g>
      <defs>
        <linearGradient id="bg-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.ivory} />
          <stop offset="1" stopColor={C.bg} />
        </linearGradient>
      </defs>
      <rect width="400" height={fy} fill="url(#bg-wall)" />
      {hall ? (
        // mihrab at the back wall — the qiblah wall
        <g>
          <path
            d={`M172 ${fy} V58 Q172 30 200 22 Q228 30 228 58 V${fy} Z`}
            fill={C.sageLight}
            stroke={C.gold}
            strokeWidth={STROKE}
          />
          <path
            d={`M181 ${fy} V64 Q181 42 200 36 Q219 42 219 64 V${fy}`}
            fill="none"
            stroke={C.gold}
            strokeOpacity="0.5"
          />
        </g>
      ) : (
        // a quiet arched window, same motif in every indoor scene
        <path
          d="M40 110 V62 Q40 40 60 36 Q80 40 80 62 V110 Z"
          fill={C.sageLight}
          stroke={C.sage}
          strokeWidth={STROKE}
        />
      )}
      <rect y={fy - 18} width="400" height="4" fill={C.sage} opacity="0.45" />
      <rect y={fy} width="400" height={240 - fy} fill={C.beige} />
      {lines.map((x) => (
        <line
          key={x}
          x1={x}
          y1="240"
          x2={200 + (x - 200) * 0.5}
          y2={fy}
          stroke={C.beigeDark}
          strokeWidth="1"
        />
      ))}
      {hall &&
        [fy + 40, fy + 70, fy + 100].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} stroke={C.beigeDark} strokeWidth="1" />
        ))}
    </g>
  );
}

export const GROUND_Y = 132;

function Outdoor() {
  return (
    <g>
      <defs>
        <linearGradient id="bg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.ivory} />
          <stop offset="1" stopColor={C.sageLight} />
        </linearGradient>
        <linearGradient id="bg-earth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.soilLight} />
          <stop offset="1" stopColor={C.soil} />
        </linearGradient>
      </defs>
      <rect width="400" height={GROUND_Y} fill="url(#bg-sky)" />
      {[
        [30, 22],
        [70, 16],
        [340, 20],
        [372, 14],
      ].map(([x, r]) => (
        <ellipse key={x} cx={x} cy={GROUND_Y - r * 0.6} rx={r} ry={r} fill={C.sage} opacity="0.55" />
      ))}
      <rect y={GROUND_Y} width="400" height={240 - GROUND_Y} fill="url(#bg-earth)" />
      <rect y={GROUND_Y - 3} width="400" height="6" fill={C.grass} />
      {[168, 196, 224].map((y) => (
        <line
          key={y}
          x1="0"
          x2="400"
          y1={y}
          y2={y}
          stroke={C.soilDark}
          strokeOpacity="0.18"
          strokeDasharray="6 8"
        />
      ))}
    </g>
  );
}

/* ------------------------------------------------------------- annotation */

/** Small pill label with a leader line to (x, y). */
export function Label({ x, y, dx = 0, dy = -26, text, opacity = 1, tone = "green" }) {
  if (!text || opacity <= 0) return null;
  const w = Math.max(28, text.length * 4.9 + 14);
  const lx = x + dx;
  const ly = y + dy;
  const stroke = tone === "gold" ? C.gold : C.green;
  return (
    <g opacity={opacity} style={{ fontFamily: FONT }}>
      {(dx !== 0 || dy !== 0) && (
        <line x1={x} y1={y} x2={lx} y2={ly} stroke={stroke} strokeWidth="1" strokeDasharray="2 2" />
      )}
      <circle cx={x} cy={y} r="2" fill={stroke} />
      <rect x={lx - w / 2} y={ly - 8} width={w} height="16" rx="8" fill={C.ivory} stroke={stroke} strokeWidth="1" />
      <text x={lx} y={ly + 3.2} textAnchor="middle" fontSize="9" fontWeight="600" fill={C.text}>
        {text}
      </text>
    </g>
  );
}

/** Round gold counter badge (×3, takbir 2, …). */
export function Badge({ x, y, text, opacity = 1 }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity} style={{ fontFamily: FONT }}>
      <circle cx={x} cy={y} r="11" fill={C.goldLight} stroke={C.gold} strokeWidth="1.2" />
      <text x={x} y={y + 3.4} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.text}>
        {text}
      </text>
    </g>
  );
}

/** Qiblah direction badge. dir: "up" (into the scene), "left" or "right". */
export function QiblahBadge({ x = 352, y = 22, dir = "up", text, opacity = 1 }) {
  const rot = { up: 0, right: 90, left: -90 }[dir];
  return (
    <g opacity={opacity} style={{ fontFamily: FONT }}>
      <rect x={x - 36} y={y - 11} width="72" height="22" rx="11" fill={C.ivory} stroke={C.gold} />
      <g transform={`translate(${x - 22} ${y}) rotate(${rot})`}>
        <path d="M0 -6 L5 3 L0 0.5 L-5 3 Z" fill={C.gold} />
      </g>
      <text x={x + 6} y={y + 3.3} textAnchor="middle" fontSize="9" fontWeight="700" fill={C.text}>
        {text}
      </text>
    </g>
  );
}

/** Framed diagram panel (top-down layouts, cross-sections). */
export function Inset({ x, y, w, h, title, opacity = 1, children }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity} style={{ fontFamily: FONT }}>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={C.ivory} stroke={C.green} strokeWidth="1" />
      {title && (
        <text x={x + w / 2} y={y + 12} textAnchor="middle" fontSize="8.5" fontWeight="700" fill={C.green}>
          {title}
        </text>
      )}
      {children}
    </g>
  );
}

/** Dimension arrow with a centred label. */
export function Dimension({ x1, y1, x2, y2, text, opacity = 1 }) {
  if (opacity <= 0) return null;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g opacity={opacity} style={{ fontFamily: FONT }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.green} strokeWidth="1.2" markerStart="url(#dim-a)" markerEnd="url(#dim-a)" />
      <defs>
        <marker id="dim-a" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 L8 4 L0 8 Z" fill={C.green} />
        </marker>
      </defs>
      <rect x={mx - 20} y={my - 8} width="40" height="16" rx="8" fill={C.ivory} stroke={C.green} strokeWidth="1" />
      <text x={mx} y={my + 3.2} textAnchor="middle" fontSize="8.5" fontWeight="700" fill={C.text}>
        {text}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------ the deceased */

// Local points on the body (head on the left, lying on the back, bottom at y=0).
const BODY_POINTS = {
  head: [-77, -13],
  neck: [-63, -18],
  chest: [-42, -24],
  hands: [-28, -25],
  stomach: [-14, -23],
  waist: [-4, -22],
  knees: [34, -18],
  feet: [84, -21],
  headTop: [-90, -13],
};

/** Absolute position of a named point on a body drawn at (x, y). */
export function bodyPoint(x, y, name, headSide = "left", raise = 0) {
  let [px, py] = BODY_POINTS[name];
  if (raise && px < -5) {
    // follow the raised upper body (pivot at the waist)
    const a = (raise * Math.PI) / 180; // same rotation as the drawing (SVG: + = clockwise)
    const rx = px + 5;
    [px, py] = [-5 + rx * Math.cos(a) - py * Math.sin(a), rx * Math.sin(a) + py * Math.cos(a)];
  }
  return [x + (headSide === "left" ? px : -px), y + py];
}

/**
 * The covered deceased. One silhouette for male and female (only the covering
 * differs by procedure). `cloth`: "sheet" (white cover during washing), "sarong"
 * (opaque sage cover), "kafan" (white shroud with gathered ends).
 * `raise`: degrees the upper body is lifted. `onSide`: 0→1 turning onto a side.
 * `ties`: list of local x positions where shroud ties are drawn; `tieK` 0→1.
 */
export function CoveredJenazah({
  x,
  y,
  headSide = "left",
  cloth = "sheet",
  raise = 0,
  onSide = 0,
  ties = [],
  tieK = 1,
  opacity = 1,
  scale = 1,
}) {
  const fill = cloth === "sarong" ? C.sarong : C.cloth;
  const shade = cloth === "sarong" ? C.sarongShade : C.clothShade;
  const flip = headSide === "left" ? 1 : -1;
  const sy = 1 + 0.32 * clamp01(onSide);
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${flip * scale} ${sy * scale})`}>
      <ellipse cx="0" cy="1.5" rx="94" ry="4" fill="#000" opacity="0.08" />
      {/* lower body */}
      <path
        d="M-8 0 V-22 C10 -22 30 -20 50 -17 C65 -15 75 -15 80 -19 C84 -24 89 -23 91 -17 L91 0 Z"
        fill={fill}
        stroke={C.line}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <path d="M8 -17 Q28 -9 48 -13" fill="none" stroke={shade} strokeWidth="1.6" />
      <path d="M56 -13 Q66 -8 78 -12" fill="none" stroke={shade} strokeWidth="1.6" />
      {/* upper body, lifted around the waist */}
      <g transform={`rotate(${raise} -5 0)`}>
        <path
          d="M-67 0 V-17 C-60 -24 -40 -27 -25 -25.5 C-15 -24.5 -8 -23 -4 -22 L-4 0 Z"
          fill={fill}
          stroke={C.line}
          strokeWidth={STROKE}
          strokeLinejoin="round"
        />
        <ellipse cx="-77" cy="-13" rx="12.5" ry="11.5" fill={fill} stroke={C.line} strokeWidth={STROKE} />
        <path d="M-52 -21 Q-38 -13 -22 -19" fill="none" stroke={shade} strokeWidth="1.6" />
        {cloth === "kafan" && (
          <path d="M-89 -16 Q-95 -13 -89 -9 Q-93 -13 -89 -16 Z" fill={C.cloth} stroke={C.line} strokeWidth="1" />
        )}
      </g>
      {cloth === "kafan" && (
        <path d="M91 -14 Q98 -10 91 -5 Q95 -10 91 -14 Z" fill={C.cloth} stroke={C.line} strokeWidth="1" />
      )}
      {ties.map((tx) => {
        const top = tx < -60 ? -24 : tx < 0 ? -26 : -21;
        return (
          <rect
            key={tx}
            x={tx - 1.6}
            y={top}
            width="3.2"
            height={-top}
            rx="1"
            fill={C.clothShade}
            stroke={C.lineSoft}
            strokeWidth="0.8"
            opacity={tieK}
          />
        );
      })}
    </g>
  );
}

/* ---------------------------------------------------------------- the living */

/**
 * A featureless standing figure (front/back view) or walking figure (side view).
 * pose: "stand" | "takbir" | "doa" | "carry" | "sit" | "lower"; k = 0→1 into the pose.
 */
export function Person({
  x,
  y,
  s = 1,
  view = "front",
  hat = "kopiah",
  pose = "stand",
  k = 1,
  walk = 0,
  headTurn = 0,
  hideLegs = false,
  noArms = false, // when the scene draws the arms itself with <Reach>
  gloves = false,
  heart = 0,
  opacity = 1,
  robe = C.robe,
}) {
  const sit = pose === "sit";
  const by = sit ? y + 18 * s : y; // sitting lowers the body
  const headY = by - 58 * s;
  const shoulderY = by - 49 * s;
  const hand = gloves ? C.glove : C.head;

  // arm end points
  const rest = (side) => [x + side * 12 * s, by - 26 * s];
  const target = {
    takbir: (side) => [x + side * 11 * s, headY - 1 * s],
    doa: (side) => [x + side * 7 * s, by - 42 * s],
    carry: () => [x + 2 * s, by - 63 * s],
    lower: (side) => [x + side * 6 * s, by - 22 * s],
    sit: (side) => [x + side * 9 * s, by - 26 * s],
    stand: rest,
  }[pose] ?? rest;
  const arm = (side) => {
    const [rx, ry] = rest(side);
    const [tx, ty] = target(side);
    return [lerp(rx, tx, k), lerp(ry, ty, k)];
  };

  if (view === "side") {
    const step = Math.sin(walk * Math.PI * 2) * 5 * s;
    const [hx, hy] = arm(1);
    return (
      <g opacity={opacity}>
        <line x1={x - 2 * s} y1={by - 18 * s} x2={x - 2 * s - step} y2={by} stroke={C.robeDark} strokeWidth={4 * s} strokeLinecap="round" />
        <line x1={x + 2 * s} y1={by - 18 * s} x2={x + 2 * s + step} y2={by} stroke={C.robeDark} strokeWidth={4 * s} strokeLinecap="round" />
        <path
          d={`M${x - 8 * s} ${shoulderY} Q${x} ${shoulderY - 4 * s} ${x + 8 * s} ${shoulderY} L${x + 10 * s} ${by - 14 * s} L${x - 10 * s} ${by - 14 * s} Z`}
          fill={robe}
          stroke={C.line}
          strokeWidth={STROKE * 0.8}
          strokeLinejoin="round"
        />
        <Head x={x} y={headY} s={s} hat={hat} />
        <line x1={x + 2 * s} y1={shoulderY + 2 * s} x2={hx} y2={hy} stroke={C.robeDark} strokeWidth={4 * s} strokeLinecap="round" />
        <circle cx={hx} cy={hy} r={2.6 * s} fill={hand} />
      </g>
    );
  }

  const [lx, ly] = arm(-1);
  const [rx, ry] = arm(1);
  return (
    <g opacity={opacity}>
      {!hideLegs && !sit && (
        <>
          <rect x={x - 7 * s} y={by - 20 * s} width={5 * s} height={20 * s} rx={2 * s} fill={C.robeDark} />
          <rect x={x + 2 * s} y={by - 20 * s} width={5 * s} height={20 * s} rx={2 * s} fill={C.robeDark} />
        </>
      )}
      <path
        d={
          sit
            ? `M${x - 10 * s} ${shoulderY} Q${x} ${shoulderY - 5 * s} ${x + 10 * s} ${shoulderY} L${x + 22 * s} ${by} L${x - 22 * s} ${by} Z`
            : `M${x - 10 * s} ${shoulderY} Q${x} ${shoulderY - 5 * s} ${x + 10 * s} ${shoulderY} L${x + 14 * s} ${by - 16 * s} L${x - 14 * s} ${by - 16 * s} Z`
        }
        fill={robe}
        stroke={C.line}
        strokeWidth={STROKE * 0.8}
        strokeLinejoin="round"
      />
      {heart > 0 && <circle cx={x} cy={by - 40 * s} r={6 * s} fill={C.gold} opacity={0.45 * heart} />}
      <Head x={x + headTurn * 3 * s} y={headY} s={s} hat={hat} />
      {!noArms && [
        [-1, lx, ly],
        [1, rx, ry],
      ].map(([side, hx, hy]) => (
        <g key={side}>
          <line x1={x + side * 9 * s} y1={shoulderY + 2 * s} x2={hx} y2={hy} stroke={C.robeDark} strokeWidth={4 * s} strokeLinecap="round" />
          <circle cx={hx} cy={hy} r={2.6 * s} fill={hand} />
        </g>
      ))}
    </g>
  );
}

function Head({ x, y, s, hat }) {
  return (
    <g>
      {hat === "tudung" ? (
        <path
          d={`M${x - 11 * s} ${y + 11 * s} Q${x - 11 * s} ${y - 11 * s} ${x} ${y - 11 * s} Q${x + 11 * s} ${y - 11 * s} ${x + 11 * s} ${y + 11 * s} Z`}
          fill={C.tudung}
          stroke={C.line}
          strokeWidth={STROKE * 0.8}
        />
      ) : null}
      <circle cx={x} cy={y} r={hat === "tudung" ? 6.5 * s : 8 * s} fill={C.head} stroke={C.line} strokeWidth={STROKE * 0.8} />
      {hat === "kopiah" && (
        <path
          d={`M${x - 7.5 * s} ${y - 3 * s} Q${x - 7.5 * s} ${y - 9.5 * s} ${x} ${y - 9.5 * s} Q${x + 7.5 * s} ${y - 9.5 * s} ${x + 7.5 * s} ${y - 3 * s} Z`}
          fill={C.cap}
          stroke={C.line}
          strokeWidth={STROKE * 0.7}
        />
      )}
    </g>
  );
}

/** An arm reaching from a handler's shoulder to a point (drawn over the body). */
export function Reach({ from, to, gloves = false, opacity = 1 }) {
  return (
    <g opacity={opacity}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={C.robeDark} strokeWidth="4" strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r="2.8" fill={gloves ? C.glove : C.head} stroke={C.line} strokeWidth="0.6" />
    </g>
  );
}

/* ------------------------------------------------------------- furniture */

// tilt (degrees) pivots the top on its feet end (right); positive raises the head end (left).
export function WashingTable({ x = 200, y = 150, w = 230, holes = false, tilt = 0 }) {
  // the legs stay on the floor; the head-end leg grows by however much its end of the top rises
  const rise = (w - 15) * Math.sin((tilt * Math.PI) / 180);
  return (
    <g>
      <rect x={x - w / 2 + 12} y={y + 8 - rise} width="7" height={210 - y + rise} rx="2" fill={C.woodDark} />
      <rect x={x + w / 2 - 19} y={y + 8} width="7" height={210 - y} rx="2" fill={C.woodDark} />
      <g transform={`rotate(${tilt} ${x + w / 2} ${y})`}>
        <rect x={x - w / 2} y={y} width={w} height="10" rx="4" fill={C.wood} stroke={C.line} strokeWidth={STROKE} />
        {holes &&
          [-80, -40, 0, 40, 80].map((d) => <circle key={d} cx={x + d} cy={y + 5} r="1.8" fill={C.woodDark} />)}
      </g>
    </g>
  );
}

/** Low platform / bier the cloth or the deceased rests on. */
export function Platform({ x = 200, y = 170, w = 250, legs = true }) {
  return (
    <g>
      {legs && (
        <>
          <rect x={x - w / 2 + 10} y={y + 7} width="6" height="14" rx="2" fill={C.woodDark} />
          <rect x={x + w / 2 - 16} y={y + 7} width="6" height="14" rx="2" fill={C.woodDark} />
        </>
      )}
      <rect x={x - w / 2} y={y} width={w} height="8" rx="3" fill={C.wood} stroke={C.line} strokeWidth={STROKE} />
    </g>
  );
}

/** Opaque folding privacy screen (sage panels, gold edge). */
export function PrivacyScreen({ x, y, w, h, opacity = 1 }) {
  if (opacity <= 0) return null;
  const panels = Math.max(2, Math.round(w / 46));
  const pw = w / panels;
  return (
    <g opacity={opacity}>
      {Array.from({ length: panels }, (_, i) => (
        <rect
          key={i}
          x={x + i * pw + 0.8}
          y={y}
          width={pw - 1.6}
          height={h}
          rx="3"
          fill={C.sageLight}
          stroke={C.gold}
          strokeWidth="1.2"
        />
      ))}
    </g>
  );
}

/** Bucket / basin. content: "water" | "soap" | "camphor" | "empty". */
export function Bucket({ x, y, content = "water", k = 1, opacity = 1 }) {
  const tint = { water: C.water, soap: C.waterLight, camphor: C.goldLight, empty: "transparent" }[content];
  return (
    <g opacity={opacity}>
      <path d={`M${x - 15} ${y - 22} L${x + 15} ${y - 22} L${x + 11} ${y} L${x - 11} ${y} Z`} fill={C.ivory} stroke={C.line} strokeWidth={STROKE} />
      <ellipse cx={x} cy={y - 22} rx="15" ry="3.5" fill={tint} stroke={C.line} strokeWidth="1" opacity={0.4 + 0.6 * k} />
      {content === "soap" &&
        [-6, 0, 6].map((d) => <circle key={d} cx={x + d} cy={y - 26} r={2 + k} fill="#fff" stroke={C.waterLight} />)}
    </g>
  );
}

/** Water poured from a jug held at (x, y) down to `toY`. */
export function Pour({ x, y, toY, t = 0, opacity = 1, tint = C.water }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <path d={`M${x - 9} ${y - 10} h14 l4 10 h-22 Z`} fill={C.ivory} stroke={C.line} strokeWidth="1.2" />
      <rect x={x - 1.2} y={y} width="2.4" height={toY - y} rx="1.2" fill={tint} opacity="0.8" />
      {[0, 1, 2, 3].map((i) => {
        const p = (t * 3 + i / 4) % 1;
        return <circle key={i} cx={x + (i % 2 ? 4 : -4) * p} cy={toY - 2 + p * 6} r={1.6} fill={tint} opacity={1 - p} />;
      })}
    </g>
  );
}

/** Soap bubbles revealed from x0 towards x1 as `k` goes 0→1. */
export function Bubbles({ x0, x1, y, k = 1, t = 0 }) {
  const n = 9;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const f = i / (n - 1);
        if (f > k) return null;
        const bx = lerp(x0, x1, f);
        const bob = Math.sin((t * 6 + i) * 1.3) * 1.5;
        return <circle key={i} cx={bx} cy={y - 4 - (i % 3) * 3 + bob} r={2.2 + (i % 2)} fill="#fff" stroke={C.water} strokeWidth="0.8" />;
      })}
    </g>
  );
}

/** Small four-point sparkles at the given points (cleaning, attention). */
export function Sparkles({ points, t = 0, opacity = 1 }) {
  return (
    <g opacity={opacity}>
      {points.map(([px, py], i) => {
        const s = 2.5 + 2 * Math.abs(Math.sin(t * 5 + i));
        return (
          <path
            key={i}
            d={`M${px} ${py - s} L${px + s * 0.35} ${py} L${px} ${py + s} L${px - s * 0.35} ${py} Z M${px - s} ${py} L${px} ${py + s * 0.35} L${px + s} ${py} L${px} ${py - s * 0.35} Z`}
            fill={C.gold}
          />
        );
      })}
    </g>
  );
}

/** Soft attention ring at a point. */
export function Glow({ x, y, r = 12, t = 0, opacity = 1, color = C.gold }) {
  if (opacity <= 0) return null;
  const p = 0.5 + 0.5 * Math.sin(t * 6);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r + p * 3} fill="none" stroke={color} strokeWidth="2" opacity={0.85} />
      <circle cx={x} cy={y} r={r} fill={color} opacity={0.12} />
    </g>
  );
}

/** Falling particles (powder, soil, scented water) from (x, y0) to y1. */
export function Particles({ x, y0, y1, t = 0, color = C.goldLight, spread = 30, count = 10, opacity = 1, size = 1.6 }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        const p = (t * 2.2 + i / count) % 1;
        const px = x + (((i * 37) % 21) / 20 - 0.5) * spread;
        return <circle key={i} cx={px} cy={lerp(y0, y1, p)} r={size} fill={color} stroke={C.lineSoft} strokeWidth="0.3" opacity={0.9 - p * 0.4} />;
      })}
    </g>
  );
}

/** Speech / recitation arcs from a point. */
export function SpeechArcs({ x, y, t = 0, opacity = 1, dir = 1 }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity} fill="none" stroke={C.green} strokeWidth="1.3" strokeLinecap="round">
      {[0, 1, 2].map((i) => {
        const p = (t * 1.6 + i / 3) % 1;
        const r = 5 + p * 14;
        return (
          <path
            key={i}
            d={`M${x + dir * r * 0.5} ${y - r * 0.8} A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${x + dir * r * 0.5} ${y + r * 0.8}`}
            opacity={1 - p}
          />
        );
      })}
    </g>
  );
}

/** Rising fragrance / incense wisps. */
export function Wisps({ x, y, t = 0, opacity = 1, color = C.gold }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity} fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round">
      {[0, 1, 2].map((i) => {
        const p = (t * 1.2 + i / 3) % 1;
        const yy = y - p * 26;
        return <path key={i} d={`M${x + i * 6 - 6} ${yy} q4 -5 0 -10 q-4 -5 0 -10`} opacity={1 - p} />;
      })}
    </g>
  );
}

export function Towel({ x, y, opacity = 1 }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 12} y={y - 7} width="24" height="10" rx="3" fill={C.goldLight} stroke={C.line} strokeWidth="1" />
      <line x1={x - 8} y1={y - 3} x2={x + 8} y2={y - 3} stroke={C.gold} strokeWidth="1" />
    </g>
  );
}

export function CottonPuff({ x, y, opacity = 1 }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x - 2.5} cy={y} r="2.6" fill="#fff" stroke={C.lineSoft} strokeWidth="0.6" />
      <circle cx={x + 2.5} cy={y} r="2.6" fill="#fff" stroke={C.lineSoft} strokeWidth="0.6" />
      <circle cx={x} cy={y - 2} r="2.8" fill="#fff" stroke={C.lineSoft} strokeWidth="0.6" />
    </g>
  );
}

export function Scissors({ x, y, opacity = 1 }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity} stroke={C.line} strokeWidth="1.3" fill="none">
      <circle cx={x - 4} cy={y + 4} r="3" />
      <circle cx={x + 4} cy={y + 4} r="3" />
      <path d={`M${x - 2} ${y + 2} L${x + 6} ${y - 9} M${x + 2} ${y + 2} L${x - 6} ${y - 9}`} />
    </g>
  );
}

/**
 * Shroud cloth lying flat on a platform, seen from the front: stacked sheets
 * (`layers` = number of sheets), with ties sticking out under them.
 */
export function ClothStack({ x = 200, y = 170, w = 236, layers = 3, k = 1, ties = [], tieK = 1 }) {
  return (
    <g>
      {ties.map((tx) => (
        <rect key={tx} x={x + tx - 2} y={y - 5} width="4" height="9" rx="1" fill={C.clothShade} stroke={C.lineSoft} strokeWidth="0.8" opacity={tieK} />
      ))}
      {Array.from({ length: layers }, (_, i) => {
        const appearAt = i / layers;
        const o = clamp01((k - appearAt) * layers);
        if (o <= 0) return null;
        return (
          <rect
            key={i}
            x={x - w / 2 + i * 3}
            y={y - 3 - i * 2.6 - (1 - o) * 10}
            width={w - i * 6}
            height="4"
            rx="2"
            fill={C.cloth}
            stroke={C.lineSoft}
            strokeWidth="0.8"
            opacity={o}
          />
        );
      })}
    </g>
  );
}

/* ------------------------------------------------------------------- grave */

/**
 * The grave in a length-wise cross-section cut into the ground.
 * fill: 0→1 soil level; mound: 0→1 raised hand-span; stones: 0→1 markers.
 */
export function Grave({ x = 200, w = 200, depth = 82, fill = 0, mound = 0, stones = 0, pillow = 0 }) {
  const top = GROUND_Y;
  const bottom = top + depth;
  const fillTop = bottom - fill * depth;
  return (
    <g>
      <rect x={x - w / 2} y={top} width={w} height={depth} fill={C.soilDark} opacity="0.55" />
      <rect x={x - w / 2} y={top} width={w} height={depth} fill="none" stroke={C.soilDark} strokeWidth={STROKE} />
      {pillow > 0 && (
        <ellipse cx={x + w / 2 - 22} cy={bottom - 2} rx="12" ry="5" fill={C.soilLight} stroke={C.soilDark} strokeWidth="1" opacity={pillow} />
      )}
      {fill > 0 && (
        <rect x={x - w / 2} y={fillTop} width={w} height={bottom - fillTop} fill={C.soil} stroke={C.soilDark} strokeWidth="1" />
      )}
      {mound > 0 && (
        <path
          d={`M${x - w / 2 + 4} ${top} Q${x} ${top - 22 * mound} ${x + w / 2 - 4} ${top} Z`}
          fill={C.soilLight}
          stroke={C.soilDark}
          strokeWidth={STROKE}
        />
      )}
      {stones > 0 &&
        [x - w / 2 + 12, x + w / 2 - 12].map((sx) => (
          <rect key={sx} x={sx - 4} y={top - 20 * mound - 12} width="8" height="18" rx="3" fill={C.beigeDark} stroke={C.line} strokeWidth="1" opacity={stones} />
        ))}
    </g>
  );
}

/** Width-wise cross-section diagram: "lahad" (side niche) or "teraju" (middle trench). */
export function GraveSection({ x, y, kind, s = 1 }) {
  const w = 34 * s;
  const d = 46 * s;
  return (
    <g>
      <rect x={x - 40 * s} y={y} width={80 * s} height={d + 10 * s} fill={C.soilLight} />
      {kind === "lahad" ? (
        <path
          d={`M${x - w / 2} ${y} V${y + d} H${x + w / 2 + 14 * s} V${y + d - 14 * s} H${x + w / 2} V${y} Z`}
          fill={C.soilDark}
          opacity="0.55"
          stroke={C.soilDark}
        />
      ) : (
        <path
          d={`M${x - w / 2} ${y} V${y + d - 14 * s} H${x - 8 * s} V${y + d} H${x + 8 * s} V${y + d - 14 * s} H${x + w / 2} V${y} Z`}
          fill={C.soilDark}
          opacity="0.55"
          stroke={C.soilDark}
        />
      )}
      <ellipse
        cx={kind === "lahad" ? x + w / 2 + 6 * s : x}
        cy={y + d - 6 * s}
        rx={7 * s}
        ry={4.5 * s}
        fill={C.cloth}
        stroke={C.line}
        strokeWidth="0.8"
      />
    </g>
  );
}
