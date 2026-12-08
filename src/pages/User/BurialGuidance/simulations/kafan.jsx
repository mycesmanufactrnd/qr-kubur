// @ts-nocheck
// Tab "shrouding" — Kafan. The 13 steps of the guide's "Step by step" section.
// Male: 3 white sheets. Female: 5 pieces (2 wrapping sheets, sarong, shirt,
// headscarf) shown in a top-down diagram — the arrangement the guide describes.
import { translate as L } from "@/utils/translations";
import { C, seg, lerp, appear } from "../animation/tokens";
import {
  Label,
  Badge,
  Inset,
  Dimension,
  Glow,
  Particles,
  Wisps,
  Scissors,
  CottonPuff,
  ClothStack,
  CoveredJenazah,
  Person,
  bodyPoint,
} from "../animation/illustrations";
import { KafanSet, KAFAN, hatFor } from "./scenes";

const BODY_Y = KAFAN.y - 9; // on top of the cloth stack
const P = (name) => bodyPoint(KAFAN.x, BODY_Y, name);
// platform-relative tie positions (feet are on the right)
const TIES = { male: [-70, 0, 70], female: [-90, -45, 0, 45, 90] };
// local tie positions on the wrapped body: feet, knees, waist, then neck, above the head
const BODY_TIES = { feet: 78, knees: 34, waist: -4, neck: -63, head: -93 };
const sheetsFor = (g) => (g === "female" ? 2 : 3);

/** Top-down layout of the cloth (male 3 sheets / female 5 pieces), head on the left. */
function ClothDiagram({ gender, k = 1, highlight = null }) {
  const x0 = 262;
  const y0 = 14;
  const pieces =
    gender === "female"
      ? [
          { id: "sheet", label: L("Wrapping sheet"), r: [x0 + 8, y0 + 20, 112, 40], n: 2 },
          { id: "headscarf", label: L("Headscarf"), r: [x0 + 10, y0 + 26, 22, 28] },
          { id: "shirt", label: L("Shirt"), r: [x0 + 34, y0 + 24, 38, 32] },
          { id: "sarong", label: L("Sarong"), r: [x0 + 74, y0 + 26, 42, 28] },
        ]
      : [{ id: "sheet", label: L("Sheet"), r: [x0 + 8, y0 + 20, 112, 40], n: 3 }];
  return (
    <Inset x={x0} y={y0} w={128} h={82} title={L("From above")} opacity={k}>
      {pieces.map(({ id, label, r: [x, y, w, h], n = 1 }, i) => (
        <g key={id} opacity={seg(k, i * 0.2, i * 0.2 + 0.3)}>
          {Array.from({ length: n }, (_, j) => (
            <rect key={j} x={x + j * 2} y={y - j * 2} width={w} height={h} rx="3" fill={C.cloth} stroke={highlight === id ? C.gold : C.lineSoft} strokeWidth={highlight === id ? 1.6 : 0.8} />
          ))}
          <text x={x + w / 2} y={i === 0 ? y + h + 9 : y + h / 2 + 3} textAnchor="middle" fontSize="6.5" fontWeight="600" fill={C.text}>
            {n > 1 ? `${label} ×${n}` : label}
          </text>
        </g>
      ))}
    </Inset>
  );
}

const ties = (g) => TIES[g];

const stack = (gender, extra = {}) => <ClothStack layers={sheetsFor(gender)} ties={ties(gender)} {...extra} />;

function steps(gender) {
  const hat = hatFor(gender);
  const sheets = sheetsFor(gender);
  const wrapped = (tieList = [], tieK = 1) => (
    <CoveredJenazah x={KAFAN.x} y={BODY_Y} cloth="kafan" ties={tieList} tieK={tieK} />
  );

  const lay = [
    {
      ref: "Lay out the ties",
      render: ({ k }) => (
        <KafanSet gender={gender}>
          <ClothStack layers={0} ties={ties(gender)} tieK={seg(k, 0.1, 0.7)} />
          <Label x={KAFAN.x} y={KAFAN.y} dx={0} dy={36} text={gender === "female" ? L("5 ties") : L("3 or 5 ties")} opacity={appear(k, 0.5)} />
        </KafanSet>
      ),
    },
    {
      ref: "Measure the body",
      render: ({ k }) => (
        <KafanSet gender={gender}>
          <ClothStack layers={0} ties={ties(gender)} />
          <CoveredJenazah x={KAFAN.x} y={KAFAN.y - 1} opacity={0.3} />
          <Dimension x1={KAFAN.x - 92} y1={KAFAN.y + 22} x2={KAFAN.x + 92} y2={KAFAN.y + 22} text={L("Length")} opacity={seg(k, 0.05, 0.35)} />
          <Dimension x1={KAFAN.x - 128} y1={KAFAN.y + 42} x2={KAFAN.x - 92} y2={KAFAN.y + 42} text="+2 ft" opacity={seg(k, 0.4, 0.6)} />
          <Dimension x1={KAFAN.x + 92} y1={KAFAN.y + 42} x2={KAFAN.x + 128} y2={KAFAN.y + 42} text="+2 ft" opacity={seg(k, 0.55, 0.75)} />
        </KafanSet>
      ),
    },
    {
      ref: "Cut the cloth",
      render: ({ k }) => {
        const x = lerp(KAFAN.x - 118, KAFAN.x + 118, seg(k, 0.05, 0.6));
        return (
          <KafanSet gender={gender}>
            <ClothStack layers={1} ties={[]} />
            <Scissors x={x} y={KAFAN.y - 12} opacity={1 - seg(k, 0.6, 0.7)} />
            <ClothDiagram gender={gender} k={seg(k, 0.35, 1)} />
          </KafanSet>
        );
      },
    },
    {
      ref: "Lay the cloth",
      render: ({ k }) => (
        <KafanSet gender={gender}>
          {stack(gender, { k: seg(k, 0, 0.7) })}
          <ClothDiagram gender={gender} highlight={gender === "female" ? (k < 0.5 ? "sheet" : k < 0.7 ? "sarong" : k < 0.85 ? "shirt" : "headscarf") : "sheet"} />
          <Badge x={60} y={40} text={`×${sheets}`} opacity={appear(k, 0.3)} />
        </KafanSet>
      ),
    },
    {
      ref: "Add the cotton",
      render: ({ k }) => (
        <KafanSet gender={gender}>
          {stack(gender)}
          {[-90, -60, -30, 0, 30, 60, 90].map((dx, i) => (
            <CottonPuff key={dx} x={KAFAN.x + dx} y={KAFAN.y - 12} opacity={seg(k, i * 0.09, i * 0.09 + 0.15)} />
          ))}
          <Label x={KAFAN.x} y={KAFAN.y - 14} dx={0} dy={-40} text={L("Cotton")} opacity={appear(k, 0.2)} />
        </KafanSet>
      ),
    },
    {
      ref: "Sandalwood powder",
      render: ({ k, t }) => (
        <KafanSet gender={gender}>
          {stack(gender)}
          {[-60, 0, 60].map((dx) => (
            <CottonPuff key={dx} x={KAFAN.x + dx} y={KAFAN.y - 12} />
          ))}
          <Particles x={lerp(KAFAN.x - 80, KAFAN.x + 80, seg(k, 0, 1))} y0={KAFAN.y - 60} y1={KAFAN.y - 12} t={t} spread={18} />
          <Label x={KAFAN.x} y={KAFAN.y - 60} dx={-90} dy={-24} text={L("Sandalwood")} opacity={appear(k, 0.1)} />
        </KafanSet>
      ),
    },
    {
      ref: "Lay the body down",
      render: ({ k, t }) => {
        const drop = 1 - seg(k, 0, 0.45);
        return (
          <KafanSet gender={gender}>
            {stack(gender)}
            <CoveredJenazah x={KAFAN.x} y={BODY_Y - 40 * drop} />
            {["head", "chest", "feet"].map((n, i) => (
              <g key={n}>
                <Glow x={P(n)[0]} y={P(n)[1]} r={8} t={t} opacity={seg(k, 0.5 + i * 0.12, 0.6 + i * 0.12) * 0.8} />
                <CottonPuff x={P(n)[0]} y={P(n)[1] - 2} opacity={seg(k, 0.5 + i * 0.12, 0.6 + i * 0.12)} />
              </g>
            ))}
            <Label x={P("chest")[0]} y={P("chest")[1]} dx={20} dy={-48} text={L("Cotton")} opacity={appear(k, 0.55)} />
          </KafanSet>
        );
      },
    },
    {
      ref: "Sandalwood again",
      render: ({ k, t }) => (
        <KafanSet gender={gender}>
          {stack(gender)}
          <CoveredJenazah x={KAFAN.x} y={BODY_Y} />
          <Particles x={lerp(KAFAN.x - 80, KAFAN.x + 80, seg(k, 0, 1))} y0={BODY_Y - 70} y1={BODY_Y - 22} t={t} spread={18} />
        </KafanSet>
      ),
    },
  ];

  // folding the sheets over, one at a time (top layer to bottom)
  const fold = (k, n) => (
    <>
      {Array.from({ length: n }, (_, i) => {
        const p = seg(k, i / n, (i + 0.85) / n);
        return (
          <path
            key={i}
            d={`M${KAFAN.x - 104 + i * 3} ${BODY_Y} Q${KAFAN.x} ${BODY_Y - 34 * p - i * 2} ${KAFAN.x + 104 - i * 3} ${BODY_Y}`}
            fill="none"
            stroke={C.lineSoft}
            strokeWidth="1.2"
            opacity={p > 0 && p < 1 ? 1 : 0}
          />
        );
      })}
      <Badge x={60} y={40} text={`${Math.min(n, Math.floor(seg(k, 0, 1) * n) + 1)}/${n}`} />
    </>
  );

  const wrap =
    gender === "female"
      ? {
          ref: "Dress, then wrap",
          render: ({ k, t }) => {
            const dress = [
              ["feet", L("Sarong"), 0.0],
              ["chest", L("Shirt"), 0.15],
              ["head", L("Headscarf"), 0.3],
            ];
            const wrapK = seg(k, 0.5, 1);
            return (
              <KafanSet gender={gender}>
                {stack(gender)}
                <CoveredJenazah x={KAFAN.x} y={BODY_Y} cloth={wrapK > 0.95 ? "kafan" : "sheet"} />
                {dress.map(([n, text, a], i) => (
                  <g key={n} opacity={1 - seg(k, 0.5, 0.6)}>
                    <Glow x={P(n)[0]} y={P(n)[1]} r={9} t={t} opacity={appear(k, a)} />
                    <Label x={P(n)[0]} y={P(n)[1]} dx={i === 1 ? 0 : i === 0 ? 10 : -10} dy={-44} text={`${i + 1}. ${text}`} opacity={appear(k, a)} />
                  </g>
                ))}
                {wrapK > 0 && fold(wrapK, 2)}
                <ClothDiagram gender={gender} highlight={k < 0.15 ? "sarong" : k < 0.3 ? "shirt" : k < 0.5 ? "headscarf" : "sheet"} />
              </KafanSet>
            );
          },
        }
      : {
          ref: "Wrap the shroud",
          render: ({ k }) => (
            <KafanSet gender={gender}>
              {stack(gender)}
              <CoveredJenazah x={KAFAN.x} y={BODY_Y} cloth={k > 0.95 ? "kafan" : "sheet"} />
              {fold(k, 3)}
            </KafanSet>
          ),
        };

  const order = ["feet", "knees", "waist"];
  const finish = [
    {
      ref: "Tie the shroud",
      render: ({ k, t }) => {
        const done = order.filter((_, i) => k >= 0.1 + i * 0.25);
        const current = order[done.length - 1];
        return (
          <KafanSet gender={gender}>
            {stack(gender)}
            {wrapped(done.map((n) => BODY_TIES[n]))}
            {current && <Glow x={KAFAN.x + BODY_TIES[current]} y={BODY_Y - 12} r={9} t={t} />}
            {order.map((n, i) => (
              <Label key={n} x={KAFAN.x + BODY_TIES[n]} y={BODY_Y - 4} dx={0} dy={30} text={`${i + 1}. ${L({ feet: "Feet", knees: "Knees", waist: "Waist" }[n])}`} opacity={appear(k, 0.1 + i * 0.25)} />
            ))}
            <Label x={KAFAN.x} y={BODY_Y - 24} dx={70} dy={-36} text={L("Slip knots")} opacity={appear(k, 0.85)} tone="gold" />
          </KafanSet>
        );
      },
    },
    {
      ref: "Family's last look",
      render: ({ k, t }) => (
        <KafanSet gender={gender} helpers={false}>
          {[64, 104].map((x, i) => (
            <Person key={x} x={x} y={196} s={1.45} hat={hat} hideLegs opacity={seg(k, i * 0.15, i * 0.15 + 0.3)} />
          ))}
          {stack(gender)}
          {wrapped(order.map((n) => BODY_TIES[n]))}
          <Glow x={P("head")[0]} y={P("head")[1]} r={14} t={t} opacity={appear(k, 0.3)} />
          <Label x={P("head")[0]} y={P("head")[1]} dx={30} dy={-48} text={L("Face left open")} opacity={appear(k, 0.4)} />
          <Label x={84} y={120} dx={0} dy={-26} text={L("Family")} opacity={appear(k, 0.2)} />
        </KafanSet>
      ),
    },
    {
      ref: "Tie at the neck and head",
      render: ({ k, t }) => {
        const neck = seg(k, 0.1, 0.4);
        const head = seg(k, 0.45, 0.75);
        return (
          <KafanSet gender={gender}>
            {stack(gender)}
            {wrapped([...order.map((n) => BODY_TIES[n]), ...(neck > 0.5 ? [BODY_TIES.neck] : []), ...(head > 0.5 ? [BODY_TIES.head] : [])])}
            <Glow x={KAFAN.x + (k < 0.45 ? BODY_TIES.neck : BODY_TIES.head)} y={BODY_Y - 14} r={9} t={t} />
            <Label x={KAFAN.x + BODY_TIES.neck} y={BODY_Y - 4} dx={20} dy={32} text={L("Neck")} opacity={neck} />
            <Label x={KAFAN.x + BODY_TIES.head} y={BODY_Y - 14} dx={-6} dy={-40} text={L("Above the head")} opacity={head} />
          </KafanSet>
        );
      },
    },
    {
      ref: "Rose water and perfume",
      render: ({ k, t }) => (
        <KafanSet gender={gender}>
          {stack(gender)}
          {wrapped([...order.map((n) => BODY_TIES[n]), BODY_TIES.neck, BODY_TIES.head])}
          <Particles x={lerp(KAFAN.x - 70, KAFAN.x + 70, seg(k, 0, 0.6))} y0={BODY_Y - 70} y1={BODY_Y - 22} t={t} color={C.waterLight} spread={22} />
          <Wisps x={KAFAN.x} y={BODY_Y - 30} t={t} opacity={seg(k, 0.55, 0.75)} />
          <Label x={KAFAN.x - 60} y={BODY_Y - 60} dx={-40} dy={-20} text={L("Rose water")} opacity={appear(k, 0.05)} />
          <Label x={KAFAN.x} y={BODY_Y - 50} dx={60} dy={-26} text={L("Perfume")} opacity={appear(k, 0.6)} />
        </KafanSet>
      ),
    },
  ];

  return [...lay, wrap, ...finish];
}

export default function kafanSteps(gender) {
  return steps(gender);
}
