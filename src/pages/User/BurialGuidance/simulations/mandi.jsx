// @ts-nocheck
// Tab "management" — Mandi Jenazah. One step per bathing step in TABS (the `ref` is
// the item's own title/text), male and female from their own lists in the guide.
// Female: always behind the privacy screen, covered with the opaque sarong, handled
// by women. Male: covered with a white sheet, handled by men.
import { translate as L } from "@/utils/translations";
import { C, seg, lerp, wave, appear } from "../animation/tokens";
import {
  Label,
  Badge,
  QiblahBadge,
  Pour,
  Bubbles,
  Sparkles,
  Glow,
  Bucket,
  Towel,
  Wisps,
  CoveredJenazah,
  bodyPoint,
} from "../animation/illustrations";
import { WashSet, WASH } from "./scenes";

const P = (name, raise = 0) => bodyPoint(WASH.x, WASH.y, name, "left", raise);
const HEAD_X = WASH.x - 76;
const FEET_X = WASH.x + 84;
const JUG_Y = 96;
const TOP_Y = WASH.y - 24;

/** Water poured along the body: `passes` sweeps head→feet across k∈[a,b]. */
// A step with several sweeps sets `action: POUR_MS * passes` so each pour keeps a calm pace.
const POUR_MS = 2500;
function sweep(k, t, { a = 0, b = 1, passes = 1, from = HEAD_X, to = FEET_X, tint } = {}) {
  const p = seg(k, a, b) * passes;
  const f = p >= passes ? 1 : p % 1;
  const x = lerp(from, to, f);
  const active = k > a && k < b + 0.02;
  return {
    jug: [x + 6, JUG_Y],
    node: <Pour x={x} y={JUG_Y + 4} toY={TOP_Y} t={t} opacity={active ? 1 : 0} tint={tint} />,
    count: Math.min(passes, Math.floor(p) + 1),
  };
}

const rest = (side) => (side === "L" ? P("hands") : P("knees"));

/* ------------------------------------------------------------------ shared */

const wetWhole = (gender, label) => ({ k, t }) => {
  const w = sweep(k, t);
  return (
    <WashSet gender={gender} reachR={w.jug} reachL={rest("L")}>
      {w.node}
      <Label x={WASH.x} y={TOP_Y} dx={-70} dy={-40} text={label} opacity={appear(k, 0.1)} />
    </WashSet>
  );
};

const soapWash = (gender) => ({ k, t }) => (
  <WashSet gender={gender} reachL={P("chest")} reachR={[lerp(HEAD_X, FEET_X, seg(k, 0, 1)), TOP_Y + 2]}>
    <Bubbles x0={HEAD_X} x1={FEET_X} y={TOP_Y + 2} k={seg(k, 0, 1)} t={t} />
    <Bucket x={340} y={206} content="soap" />
    <Label x={340} y={180} dy={-22} text={L("Soap")} opacity={appear(k, 0)} />
  </WashSet>
);

const cleanSmall = (gender, label) => ({ k, t }) => (
  <WashSet gender={gender} reachL={P("head")} reachR={P("hands")}>
    <Sparkles points={[P("head"), P("hands"), P("feet")]} t={t} opacity={seg(k, 0.1, 0.4)} />
    <Label x={P("head")[0]} y={P("head")[1]} dx={-20} dy={-44} text={label} opacity={appear(k, 0.15)} />
  </WashSet>
);

const turnAndWash = (gender, onto, label) => ({ k, t }) => {
  const side = seg(k, 0, 0.35);
  return (
    <WashSet gender={gender} body={{ onSide: side }} reachL={P("chest")} reachR={[lerp(HEAD_X + 20, FEET_X - 10, seg(k, 0.4, 1)), TOP_Y - 4]}>
      <Bubbles x0={HEAD_X + 20} x1={FEET_X - 10} y={TOP_Y - 4} k={seg(k, 0.4, 1)} t={t} />
      <Label x={WASH.x} y={TOP_Y - 8} dx={0} dy={-44} text={label} opacity={appear(k, 0.05)} />
      <Label x={WASH.x + 40} y={WASH.y + 2} dx={46} dy={30} text={onto} opacity={appear(k, 0.25)} tone="gold" />
    </WashSet>
  );
};

const wuduk = (gender) => ({ k, t }) => {
  // the wuduk limbs in order, as for a living person: face, hands, head, feet
  const marks = [
    [P("head"), L("Face"), 0.05],
    [P("hands"), L("Hands"), 0.3],
    [P("headTop"), L("Head"), 0.55],
    [P("feet"), L("Feet"), 0.8],
  ];
  const active = marks.filter(([, , a]) => k >= a).length - 1;
  return (
    <WashSet gender={gender} reachL={marks[Math.max(0, active)][0]} reachR={P("knees")}>
      {marks.map(([pt, text, a], i) => (
        <g key={text}>
          <Glow x={pt[0]} y={pt[1]} r={9} t={t} opacity={i === active ? 1 : appear(k, a) * 0.35} />
          <Label x={pt[0]} y={pt[1]} dx={0} dy={i % 2 ? 36 : -38} text={`${i + 1}. ${text}`} opacity={appear(k, a)} />
        </g>
      ))}
    </WashSet>
  );
};

const camphorMix = (gender) => ({ k }) => (
  <WashSet gender={gender} reachL={rest("L")} reachR={[332, 168]}>
    <Bucket x={330} y={206} content="camphor" k={seg(k, 0.2, 0.8)} />
    {[0, 1, 2].map((i) => {
      const p = seg(k, 0.1 + i * 0.15, 0.4 + i * 0.15);
      return <rect key={i} x={324 + i * 5} y={150 + p * 32} width="3.4" height="3.4" rx="1" fill={C.cloth} stroke={C.lineSoft} opacity={1 - seg(k, 0.6 + i * 0.1, 0.9)} />;
    })}
    <Label x={330} y={182} dx={-50} dy={-26} text={L("Camphor")} opacity={appear(k, 0.1)} />
  </WashSet>
);

const dryBody = (gender, coverAt = 0.65) => ({ k }) => {
  const x = lerp(HEAD_X, FEET_X, seg(k, 0, 0.6));
  return (
    <WashSet gender={gender} reachR={[x, TOP_Y]} reachL={rest("L")}>
      <Towel x={x} y={TOP_Y} opacity={1 - seg(k, 0.6, 0.7)} />
      <Label x={x} y={TOP_Y} dx={0} dy={-40} text={L("Towel")} opacity={appear(k, 0) * (1 - seg(k, 0.6, 0.7))} />
      <Sparkles points={[P("chest"), P("knees")]} t={k * 4} opacity={seg(k, coverAt, 0.9)} />
    </WashSet>
  );
};

/** The deceased moved on/off the table: `dir` +1 slides out to the right. */
const moveBody = (gender, dir, label) => ({ k }) => {
  const shift = dir > 0 ? seg(k, 0.15, 0.9) * 260 : (1 - seg(k, 0, 0.75)) * -260;
  return (
    <WashSet gender={gender} showBody={false}>
      <g transform={`translate(${shift} 0)`}>
        <rect x={WASH.x - 98} y={WASH.y - 2} width="196" height="5" rx="2" fill={C.woodDark} />
        <CoveredJenazah x={WASH.x} y={WASH.y - 2} cloth={gender === "female" ? "sarong" : "sheet"} />
      </g>
      <Label x={WASH.x + shift * 0.4} y={WASH.y - 30} dx={0} dy={-36} text={label} opacity={appear(k, 0.1)} />
    </WashSet>
  );
};

/* -------------------------------------------------------------------- male */

const male = [
  {
    ref: "Lay the body facing the qiblah, hands on the chest as in prayer, and cover the whole body with cloth.",
    render: ({ k }) => (
      <WashSet gender="male" gloves={false}>
        {/* the covering sheet settles from above */}
        <g opacity={1 - seg(k, 0.25, 0.6)} transform={`translate(0 ${-30 * (1 - seg(k, 0, 0.6))})`}>
          <rect x={WASH.x - 100} y={TOP_Y - 14} width="200" height="8" rx="4" fill={C.cloth} stroke={C.lineSoft} />
        </g>
        <QiblahBadge text={L("Qiblah")} opacity={appear(k, 0.4)} />
        <Glow x={P("hands")[0]} y={P("hands")[1]} r={8} t={k * 5} opacity={seg(k, 0.6, 0.8)} />
      </WashSet>
    ),
  },
  { ref: "Move to the bathing place", render: moveBody("male", -1, L("Bathing place")) },
  {
    ref: "Put on gloves",
    render: ({ k, t }) => {
      const on = k > 0.45;
      return (
        <WashSet gender="male" gloves={on}>
          <Sparkles points={[[WASH.left.x - 12, 126], [WASH.right.x + 12, 126]]} t={t} opacity={seg(k, 0.4, 0.6)} />
          <Label x={WASH.left.x} y={120} dx={-62} dy={-30} text={L("Gloves")} opacity={appear(k, 0.45)} />
          <Label x={WASH.right.x} y={118} dx={58} dy={-30} text={L("Apron")} opacity={appear(k, 0.65)} />
        </WashSet>
      );
    },
  },
  { ref: "Wet the whole body", render: wetWhole("male", L("Water")) },
  {
    ref: "Raise the upper body",
    render: ({ k }) => {
      const r = 22 * seg(k, 0.1, 0.7);
      return (
        <WashSet gender="male" body={{ raise: r }} reachL={P("neck", r)} reachR={P("knees")}>
          <Label x={P("chest", r)[0]} y={P("chest", r)[1]} dx={-40} dy={-34} text={L("Upper body raised")} opacity={appear(k, 0.4)} />
        </WashSet>
      );
    },
  },
  {
    ref: "Press the stomach",
    render: ({ k, t }) => {
      const press = wave(seg(k, 0.1, 0.9), 3);
      const [sx, sy] = P("stomach", 22);
      return (
        <WashSet gender="male" body={{ raise: 22 }} reachL={P("neck", 22)} reachR={[sx, sy + press * 3]}>
          <Glow x={sx} y={sy} r={10} t={t} opacity={appear(k, 0.05)} />
          <Label x={sx} y={sy} dx={40} dy={-40} text={L("Gently, through a cloth")} opacity={appear(k, 0.2)} />
        </WashSet>
      );
    },
  },
  { ref: "Wash with soapy water", render: soapWash("male") },
  { ref: "Clean the small places", render: cleanSmall("male", L("Cotton buds")) },
  {
    ref: "Rinse with the niat",
    render: ({ k, t }) => {
      const w = sweep(k, t);
      return (
        <WashSet gender="male" reachR={w.jug} reachL={rest("L")}>
          {w.node}
          <Label x={WASH.x} y={TOP_Y} dx={-80} dy={-42} text={L("Niat")} opacity={appear(k, 0)} tone="gold" />
        </WashSet>
      );
    },
  },
  {
    ref: "Pour from head to feet",
    action: POUR_MS * 6,
    render: ({ k, t }) => {
      // head to feet ×3, then the right side ×3 — spread over the whole narrated step
      const w = sweep(k, t, { b: 0.5, passes: 3 });
      const r = sweep(k, t, { a: 0.53, b: 1, passes: 3 });
      const inRight = k > 0.53;
      return (
        <WashSet gender="male" reachR={inRight ? r.jug : w.jug} reachL={rest("L")}>
          {inRight ? r.node : w.node}
          <Badge x={60} y={40} text={`×${inRight ? r.count : w.count}`} />
          <Label x={WASH.x} y={WASH.y - 4} dx={-60} dy={34} text={L("Right side")} opacity={appear(k, 0.53)} />
        </WashSet>
      );
    },
  },
  {
    ref: "Left side",
    action: POUR_MS * 3,
    render: ({ k, t }) => {
      const w = sweep(k, t, { passes: 3 });
      return (
        <WashSet gender="male" reachR={w.jug} reachL={rest("L")}>
          {w.node}
          <Badge x={60} y={40} text={`×${w.count}`} />
          <Label x={WASH.x} y={TOP_Y} dx={-60} dy={-44} text={L("Left side")} opacity={appear(k, 0)} />
        </WashSet>
      );
    },
  },
  { ref: "Wash the right side of the back", render: turnAndWash("male", L("On the left side"), L("Right side of the back")) },
  { ref: "Wash the left side of the back", render: turnAndWash("male", L("On the right side"), L("Left side of the back")) },
  { ref: "Prepare camphor water", render: camphorMix("male") },
  {
    ref: "Cover and pour camphor water",
    render: ({ k, t }) => {
      const w = sweep(k, t, { a: 0.35, tint: C.goldLight });
      return (
        <WashSet gender="male" reachR={k > 0.35 ? w.jug : [WASH.x, TOP_Y - 30 + 22 * seg(k, 0, 0.3)]} reachL={rest("L")}>
          <rect x={WASH.x - 100} y={TOP_Y - 30 + 22 * seg(k, 0, 0.3)} width="200" height="5" rx="2.5" fill={C.cloth} stroke={C.lineSoft} opacity={1 - seg(k, 0.3, 0.4)} />
          {w.node}
          <Label x={WASH.x} y={TOP_Y} dx={-70} dy={-44} text={L("Camphor water")} opacity={appear(k, 0.35)} />
        </WashSet>
      );
    },
  },
  { ref: "Wuduk", render: wuduk("male") },
  { ref: "Dry the body", render: dryBody("male") },
  { ref: "Carry to the shrouding place", render: moveBody("male", 1, L("To the shrouding place")) },
];

/* ------------------------------------------------------------------ female */

const female = [
  {
    ref: "Bathing place",
    render: ({ k }) => (
      <WashSet gender="female" holes gloves={false} screen={0} showBody={false}>
        <Label x={WASH.x} y={WASH.y + 5} dx={0} dy={34} text={L("Raised, with drain holes")} opacity={appear(k, 0.2)} />
        <Glow x={WASH.x} y={WASH.y + 5} r={14} t={k * 5} opacity={seg(k, 0.1, 0.3)} />
      </WashSet>
    ),
  },
  {
    ref: "Position",
    render: ({ k }) => (
      <WashSet gender="female" gloves={false} screen={0}>
        <QiblahBadge dir="right" text={L("Qiblah")} opacity={appear(k, 0.1)} />
        <Label x={P("feet")[0]} y={P("feet")[1]} dx={30} dy={-44} text={L("Feet toward the qiblah")} opacity={appear(k, 0.35)} />
      </WashSet>
    ),
  },
  {
    ref: "A private place",
    render: ({ k }) => (
      <WashSet
        gender="female"
        gloves={false}
        screen={seg(k, 0.1, 0.5)}
        front={<Label x={WASH.x} y={200} dx={0} dy={-16} text={L("Privacy screen")} opacity={appear(k, 0.45)} />}
      />
    ),
  },
  {
    ref: "Cover the body",
    render: ({ k }) => (
      <WashSet gender="female" gloves={false} body={{ opacity: 0.35 + 0.65 * seg(k, 0.1, 0.6) }}>
        <Label x={P("knees")[0]} y={P("knees")[1]} dx={40} dy={-40} text={L("Thin sarong")} opacity={appear(k, 0.4)} />
      </WashSet>
    ),
  },
  {
    ref: "Cover the face",
    render: ({ k, t }) => (
      <WashSet gender="female" gloves={false}>
        <g transform={`translate(0 ${-26 * (1 - seg(k, 0.05, 0.5))})`} opacity={seg(k, 0, 0.2)}>
          <ellipse cx={P("head")[0]} cy={P("head")[1] - 4} rx="15" ry="7" fill={C.cloth} stroke={C.lineSoft} />
        </g>
        <Glow x={P("head")[0]} y={P("head")[1]} r={14} t={t} opacity={seg(k, 0.5, 0.7)} />
        <Label x={P("head")[0]} y={P("head")[1]} dx={-10} dy={-46} text={L("Face covered")} opacity={appear(k, 0.5)} />
      </WashSet>
    ),
  },
  {
    ref: "Raise the head slightly",
    render: ({ k, t }) => (
      <WashSet gender="female" gloves={false} tableTilt={4 * seg(k, 0.1, 0.6)}>
        <Label x={FEET_X} y={TOP_Y + 14} dx={20} dy={-50} text={L("Water flows to the feet")} opacity={appear(k, 0.5)} />
        <Sparkles points={[[FEET_X + 6, WASH.y + 2]]} t={t} opacity={seg(k, 0.55, 0.7)} />
      </WashSet>
    ),
  },
  {
    ref: "Keep water away from the body",
    render: ({ k }) => (
      <WashSet
        gender="female"
        gloves={false}
        front={
          <>
            <Bucket x={lerp(250, 360, seg(k, 0.1, 0.7))} y={232} content="water" />
            <Label x={lerp(250, 360, seg(k, 0.1, 0.7))} y={205} dx={-34} dy={-18} text={L("Tub")} opacity={appear(k, 0.1)} />
          </>
        }
      />
    ),
  },
  {
    ref: "Empty the stomach",
    render: ({ k, t }) => {
      const r = 16 * seg(k, 0, 0.3);
      const [sx, sy] = P("stomach", r);
      const w = sweep(k, t, { a: 0.3, from: sx + 4, to: sx + 40 });
      return (
        <WashSet gender="female" body={{ raise: r }} reachL={[sx, sy + wave(seg(k, 0.3, 1), 3) * 3]} reachR={w.jug} behind={<Wisps x={40} y={150} t={t} opacity={appear(k, 0.2)} />}>
          {w.node}
          <Glow x={sx} y={sy} r={9} t={t} opacity={appear(k, 0.3)} />
          <Label x={40} y={140} dx={18} dy={-28} text={L("Incense")} opacity={appear(k, 0.25)} />
        </WashSet>
      );
    },
  },
  {
    ref: "Lay her back down",
    render: ({ k }) => <WashSet gender="female" body={{ raise: 16 * (1 - seg(k, 0.1, 0.7)) }} />,
  },
  { ref: "Clean teeth, nose, ears and nails", render: cleanSmall("female", L("Cotton buds")) },
  { ref: "Wuduk", render: wuduk("female") },
  { ref: "Begin the bath with the niat", render: wetWhole("female", L("Niat")) },
  {
    ref: "Head, face, neck and hair",
    render: ({ k, t }) => (
      <WashSet gender="female" reachL={P("head")} reachR={P("neck")}>
        <Bubbles x0={HEAD_X - 12} x1={HEAD_X + 18} y={TOP_Y + 8} k={seg(k, 0.1, 0.7)} t={t} />
        <Label x={P("head")[0]} y={P("head")[1]} dx={-10} dy={-46} text={L("Bidara or soap")} opacity={appear(k, 0.2)} />
        <Label x={P("neck")[0]} y={P("neck")[1]} dx={60} dy={-40} text={L("Hair braided in three")} opacity={appear(k, 0.7)} tone="gold" />
      </WashSet>
    ),
  },
  {
    ref: "Front, right side",
    render: ({ k, t }) => (
      <WashSet gender="female" reachL={[lerp(HEAD_X + 14, FEET_X, seg(k, 0, 1)), WASH.y - 8]} reachR={P("knees")}>
        <Bubbles x0={HEAD_X + 14} x1={FEET_X} y={WASH.y - 6} k={seg(k, 0, 1)} t={t} />
        <Label x={WASH.x} y={WASH.y - 4} dx={-60} dy={34} text={L("Right side")} opacity={appear(k, 0.1)} />
      </WashSet>
    ),
  },
  {
    ref: "Front, left side",
    render: ({ k, t }) => (
      <WashSet gender="female" reachR={[lerp(HEAD_X + 14, FEET_X, seg(k, 0, 1)), TOP_Y]} reachL={P("chest")}>
        <Bubbles x0={HEAD_X + 14} x1={FEET_X} y={TOP_Y} k={seg(k, 0, 1)} t={t} />
        <Label x={WASH.x} y={TOP_Y} dx={-60} dy={-44} text={L("Left side")} opacity={appear(k, 0.1)} />
      </WashSet>
    ),
  },
  { ref: "Back, right side", render: turnAndWash("female", L("On the left side"), L("Right side of the back")) },
  { ref: "Back, left side", render: turnAndWash("female", L("On the right side"), L("Left side of the back")) },
  { ref: "Rinse", render: wetWhole("female", L("Plain water")) },
  {
    ref: "Camphor water",
    render: ({ k, t }) => {
      const w = sweep(k, t, { tint: C.goldLight });
      return (
        <WashSet gender="female" reachR={w.jug} reachL={rest("L")} front={<Bucket x={364} y={232} content="camphor" />}>
          {w.node}
          <Label x={WASH.x} y={TOP_Y} dx={-70} dy={-44} text={L("Camphor water")} opacity={appear(k, 0)} />
        </WashSet>
      );
    },
  },
  {
    ref: "Repeat at least three times",
    action: POUR_MS * 3,
    render: ({ k, t }) => {
      const w = sweep(k, t, { passes: 3 });
      return (
        <WashSet gender="female" reachR={w.jug} reachL={rest("L")}>
          {w.node}
          <Badge x={60} y={40} text={`×${w.count}`} />
        </WashSet>
      );
    },
  },
  {
    ref: "Add more if needed",
    action: POUR_MS * 3,
    render: ({ k, t }) => {
      const w = sweep(k, t, { passes: 3 });
      const odd = [5, 7, 9][Math.min(2, w.count - 1)];
      return (
        <WashSet gender="female" reachR={w.jug} reachL={rest("L")}>
          {w.node}
          <Badge x={60} y={40} text={`×${odd}`} />
          <Label x={60} y={52} dx={38} dy={20} text={L("Always an odd number")} opacity={appear(k, 0.2)} tone="gold" />
        </WashSet>
      );
    },
  },
  { ref: "Dry the body", render: dryBody("female") },
];

export default function mandiSteps(gender) {
  return gender === "female" ? female : male;
}

