// @ts-nocheck
// Tab "burial" — Pengebumian, as a length-wise cut through the grave. The qiblah is
// "into the screen", so a body lying on its right side facing the qiblah has its head
// on the right — the same end that leads when carried in "head first".
import { translate as L } from "@/utils/translations";
import { C, seg, lerp, appear } from "../animation/tokens";
import {
  Label,
  Badge,
  Inset,
  Dimension,
  QiblahBadge,
  Glow,
  Particles,
  Sparkles,
  SpeechArcs,
  Person,
  CoveredJenazah,
  GraveSection,
  GROUND_Y,
} from "../animation/illustrations";
import { CemeterySet, GRAVE, GRAVE_FLOOR, hatFor } from "./scenes";

const TIES = [-62, -30, 0, 34, 72];
const BODY = { x: GRAVE.x, y: GRAVE_FLOOR - 3, scale: 0.9 };
const HEAD_X = BODY.x + 77 * BODY.scale;
const EDGE_L = GRAVE.x - GRAVE.w / 2;
const EDGE_R = GRAVE.x + GRAVE.w / 2;
const PEOPLE = [EDGE_L - 22, GRAVE.x, EDGE_R + 22]; // an odd number at the graveside

function InGrave({ onSide = 1, tieK = 1, opacity = 1, y = BODY.y }) {
  return (
    <CoveredJenazah
      x={BODY.x}
      y={y}
      scale={BODY.scale}
      headSide="right"
      cloth="kafan"
      onSide={onSide}
      ties={TIES}
      tieK={tieK}
      opacity={opacity}
    />
  );
}

/** Three men at the graveside (the middle one stands behind the grave). The guide says
 *  men lower the deceased, for a female deceased too. */
function Graveside({ pose = "stand", k = 0, opacity = 1 }) {
  return (
    <>
      {PEOPLE.map((x, i) => (
        <Person
          key={x}
          x={x}
          y={i === 1 ? GROUND_Y - 4 : GROUND_Y}
          s={i === 1 ? 1.0 : 1.18}
          hat={hatFor("male")}
          pose={pose}
          k={k}
          opacity={opacity}
        />
      ))}
    </>
  );
}

/** The cloth screen held above the grave. */
function ClothScreen({ opacity = 1 }) {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <path
        d={`M${EDGE_L - 14} 52 Q${GRAVE.x} 62 ${EDGE_R + 14} 52 L${EDGE_R + 14} 60 Q${GRAVE.x} 70 ${EDGE_L - 14} 60 Z`}
        fill={C.sageLight}
        stroke={C.gold}
        strokeWidth="1.2"
      />
    </g>
  );
}

function steps(gender) {
  const qiblah = <QiblahBadge text={L("Qiblah")} />;

  const carry = (ref, extra) => ({
    ref,
    render: ({ k, t }) => {
      const x = lerp(-90, GRAVE.x, seg(k, 0, 0.85));
      const walk = k * 3;
      const s = 1.25;
      const bierY = GROUND_Y - 63 * s;
      return (
        <CemeterySet>
          {[-62, -22, 22, 62].map((d, i) => (
            <Person key={d} x={x + d} y={GROUND_Y} s={s} view="side" pose="carry" walk={walk + i * 0.5} hat={hatFor("male")} />
          ))}
          <rect x={x - 88} y={bierY + 2} width="176" height="5" rx="2" fill={C.woodDark} stroke={C.line} strokeWidth="1" />
          <CoveredJenazah x={x} y={bierY + 2} scale={0.85} headSide="right" cloth="kafan" ties={TIES} />
          {extra?.({ k, t, x, bierY })}
        </CemeterySet>
      );
    },
  });

  return [
    {
      ref: "Make sure the grave faces the qiblah correctly.",
      render: ({ k, t }) => (
        <CemeterySet>
          {qiblah}
          <g opacity={seg(k, 0.2, 0.5)}>
            <line x1={GRAVE.x} y1={GROUND_Y + 40} x2={GRAVE.x} y2={GROUND_Y + 12} stroke={C.gold} strokeWidth="2.5" />
            <path d={`M${GRAVE.x - 6} ${GROUND_Y + 16} L${GRAVE.x} ${GROUND_Y + 6} L${GRAVE.x + 6} ${GROUND_Y + 16} Z`} fill={C.gold} />
          </g>
          <Glow x={GRAVE.x} y={GROUND_Y + 30} r={16} t={t} opacity={seg(k, 0.4, 0.6)} />
        </CemeterySet>
      ),
    },
    {
      ref: "Usual size: at least 6 feet deep and 2 feet wide (1.8 m × 0.6 m).",
      render: ({ k }) => (
        <CemeterySet>
          <Dimension x1={EDGE_R + 16} y1={GROUND_Y} x2={EDGE_R + 16} y2={GRAVE_FLOOR} text="6 ft" opacity={seg(k, 0.05, 0.35)} />
          <Inset x={14} y={14} w={110} h={86} title={L("Width")} opacity={seg(k, 0.4, 0.65)}>
            <rect x={44} y={34} width="50" height="50" fill={C.soilDark} opacity="0.55" />
            <Dimension x1={44} y1={30} x2={94} y2={30} text="2 ft" />
          </Inset>
        </CemeterySet>
      ),
    },
    {
      ref: "Hard soil: a side niche (lahad) is better. Soft soil: a middle trench (teraju) is better.",
      render: ({ k }) => (
        <CemeterySet>
          <Inset x={20} y={12} w={160} h={104} title={L("Lahad — hard soil")} opacity={seg(k, 0.05, 0.3)}>
            <GraveSection x={100} y={34} kind="lahad" s={1.2} />
          </Inset>
          <Inset x={220} y={12} w={160} h={104} title={L("Teraju — soft soil")} opacity={seg(k, 0.4, 0.65)}>
            <GraveSection x={300} y={34} kind="teraju" s={1.2} />
          </Inset>
        </CemeterySet>
      ),
    },
    carry("Carry by hand on the shoulders; a vehicle is allowed.", ({ k, x, bierY }) => (
      <Label x={x} y={bierY - 20} dx={0} dy={-26} text={L("On the shoulders")} opacity={appear(k, 0.2)} />
    )),
    carry("Enter the cemetery head first.", ({ k, t, x, bierY }) => (
      <>
        <Glow x={x + 66} y={bierY - 10} r={10} t={t} opacity={appear(k, 0.2)} />
        <Label x={x + 66} y={bierY - 14} dx={24} dy={-24} text={L("Head first")} opacity={appear(k, 0.2)} tone="gold" />
      </>
    )),
    {
      ref:
        gender === "female"
          ? "A cloth screen from onlookers is especially encouraged while she is lowered."
          : "A screen from onlookers is sunat while lowering.",
      render: ({ k }) => (
        <CemeterySet>
          <Graveside pose="takbir" k={seg(k, 0, 0.4) * 0.9} />
          <ClothScreen opacity={seg(k, 0.2, 0.55)} />
          <InGrave y={GROUND_Y - 8} onSide={0} />
          <Label x={GRAVE.x} y={60} dx={0} dy={-34} text={L("Cloth screen")} opacity={appear(k, 0.5)} tone={gender === "female" ? "gold" : "green"} />
        </CemeterySet>
      ),
    },
    {
      ref: "Say while lowering:",
      render: ({ k }) => {
        const y = lerp(GROUND_Y - 8, BODY.y, seg(k, 0.05, 0.9));
        return (
          <CemeterySet>
            <Graveside pose="lower" k={1} />
            <ClothScreen opacity={gender === "female" ? 1 : 0.6} />
            {/* lowering bands from the graveside */}
            {[EDGE_L - 22, EDGE_R + 22].map((hx) => (
              <line key={hx} x1={hx + (hx < GRAVE.x ? 6 : -6)} y1={GROUND_Y - 26} x2={BODY.x + (hx < GRAVE.x ? -50 : 50)} y2={y - 14} stroke={C.beigeDark} strokeWidth="2" />
            ))}
            <InGrave y={y} onSide={0} />
          </CemeterySet>
        );
      },
    },
    {
      ref: "Use an odd number of people.",
      render: ({ k }) => (
        <CemeterySet>
          <Graveside />
          <InGrave onSide={0} />
          {PEOPLE.map((x, i) => (
            <Badge key={x} x={x} y={i === 1 ? 46 : 38} text={`${i + 1}`} opacity={appear(k, 0.1 + i * 0.2)} />
          ))}
        </CemeterySet>
      ),
    },
    {
      ref: "Lay the deceased on the right side, chest and face toward the qiblah (wajib).",
      render: ({ k }) => (
        <CemeterySet>
          {qiblah}
          <InGrave onSide={seg(k, 0.1, 0.6)} />
          <Label x={BODY.x} y={BODY.y - 20} dx={-30} dy={-44} text={L("On the right side")} opacity={appear(k, 0.4)} />
          <Label x={HEAD_X} y={BODY.y - 14} dx={40} dy={-50} text={L("Facing the qiblah")} opacity={appear(k, 0.6)} tone="gold" />
        </CemeterySet>
      ),
    },
    {
      ref: "Place a soil pillow under the head.",
      render: ({ k, t }) => (
        <CemeterySet grave={{ pillow: seg(k, 0.1, 0.5) }}>
          <InGrave />
          <Glow x={EDGE_R - 22} y={GRAVE_FLOOR - 2} r={10} t={t} opacity={seg(k, 0.3, 0.5)} />
          <Label x={EDGE_R - 22} y={GRAVE_FLOOR - 2} dx={-10} dy={-60} text={L("Soil pillow")} opacity={appear(k, 0.4)} />
        </CemeterySet>
      ),
    },
    {
      ref: "Untie all the shroud ties.",
      render: ({ k, t }) => (
        <CemeterySet grave={{ pillow: 1 }}>
          <InGrave tieK={1 - seg(k, 0.1, 0.7)} />
          <Sparkles points={TIES.map((d) => [BODY.x - d * BODY.scale, BODY.y - 20])} t={t} opacity={seg(k, 0.1, 0.3) * (1 - seg(k, 0.7, 0.9))} />
          <Label x={BODY.x} y={BODY.y - 22} dx={0} dy={-46} text={L("Ties undone")} opacity={appear(k, 0.5)} />
        </CemeterySet>
      ),
    },
    {
      ref: "Open the shroud at the face and rest the right cheek on the soil.",
      render: ({ k, t }) => (
        <CemeterySet grave={{ pillow: 1 }}>
          <InGrave tieK={0} />
          <Glow x={HEAD_X} y={BODY.y - 12} r={12} t={t} opacity={appear(k, 0.1)} />
          <Label x={HEAD_X} y={BODY.y - 14} dx={10} dy={-56} text={L("Right cheek on the soil")} opacity={appear(k, 0.3)} />
        </CemeterySet>
      ),
    },
    {
      ref: "Those present put in three handfuls of soil, saying with each:",
      render: ({ k, t }) => {
        const n = Math.min(3, Math.floor(seg(k, 0, 0.95) * 3) + 1);
        const local = (seg(k, 0, 0.95) * 3) % 1;
        return (
          <CemeterySet grave={{ pillow: 1 }}>
            <InGrave tieK={0} />
            <Person x={EDGE_R + 22} y={GROUND_Y} s={1.18} pose="lower" k={1} hat={hatFor("male")} />
            <Particles x={EDGE_R - 6} y0={GROUND_Y - 10} y1={BODY.y - 16} t={t} color={C.soil} spread={10} count={8} size={2} opacity={local < 0.7 ? 1 : 0} />
            <Badge x={60} y={40} text={`${n}/3`} />
          </CemeterySet>
        );
      },
    },
    {
      ref: "Fill gently, using a mat or similar to slow the soil so the body is not hurt.",
      render: ({ k, t }) => (
        <CemeterySet grave={{ pillow: 1, fill: 0.85 * seg(k, 0.1, 1) }}>
          <InGrave tieK={0} opacity={1 - seg(k, 0.55, 0.85)} />
          <rect x={EDGE_L + 8} y={GROUND_Y - 14} width="70" height="5" rx="2" fill={C.goldLight} stroke={C.gold} transform={`rotate(24 ${EDGE_L + 8} ${GROUND_Y - 14})`} />
          <Particles x={EDGE_L + 40} y0={GROUND_Y - 6} y1={GROUND_Y + 40} t={t} color={C.soil} spread={16} size={2} opacity={1 - seg(k, 0.9, 1)} />
          <Label x={EDGE_L + 30} y={GROUND_Y - 8} dx={-10} dy={-40} text={L("Mat")} opacity={appear(k, 0.05)} />
        </CemeterySet>
      ),
    },
    {
      ref: "Raise the grave about a hand-span above the ground as a marker.",
      render: ({ k }) => (
        <CemeterySet grave={{ fill: 1, mound: seg(k, 0.1, 0.7) }}>
          <Label x={GRAVE.x} y={GROUND_Y - 20} dx={0} dy={-34} text={L("About a hand-span")} opacity={appear(k, 0.6)} />
        </CemeterySet>
      ),
    },
    {
      ref: "Keep the top flat; small stones or a nisan as a marker, without excess.",
      render: ({ k }) => (
        <CemeterySet grave={{ fill: 1, mound: 1, stones: seg(k, 0.1, 0.5) }}>
          <Label x={EDGE_L + 12} y={GROUND_Y - 34} dx={-20} dy={-30} text={L("Nisan")} opacity={appear(k, 0.4)} />
        </CemeterySet>
      ),
    },
    {
      ref: "Sunat after burial (Shafi'i and Hanbali). The reader sits level with the head, with the back to the qiblah.",
      render: ({ k, t }) => (
        <CemeterySet grave={{ fill: 1, mound: 1, stones: 1 }}>
          {qiblah}
          {/* the head end is on the right; the reader sits there, back to the qiblah */}
          <Person x={EDGE_R + 30} y={GROUND_Y} s={1.15} pose="sit" k={1} hat={hatFor("male")} opacity={seg(k, 0, 0.3)} />
          <SpeechArcs x={EDGE_R + 18} y={GROUND_Y - 52} t={t} dir={-1} opacity={appear(k, 0.35)} />
          <Label x={EDGE_R + 30} y={GROUND_Y - 62} dx={-10} dy={-30} text={L("Talqin")} opacity={appear(k, 0.3)} tone="gold" />
        </CemeterySet>
      ),
    },
  ];
}

export default function kuburSteps(gender) {
  return steps(gender);
}
