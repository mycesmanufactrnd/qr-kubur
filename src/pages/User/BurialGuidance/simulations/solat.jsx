// @ts-nocheck
// Tab "solat" — Solat Jenazah, seen from behind the congregation facing the qiblah
// (the mihrab). Positioning comes from the guide's "Positioning" items, the prayer
// from "How to pray". Male: imam level with the head, head on the imam's left.
// Female: imam level with the waist, head on the imam's right.
import { translate as L } from "@/utils/translations";
import { seg, lerp, wave, appear } from "../animation/tokens";
import { Label, Badge, QiblahBadge, SpeechArcs, Glow } from "../animation/illustrations";
import { HallSet, HALL, imamX, headSideInHall } from "./scenes";

const IMAM_HEAD_Y = HALL.imamY - 58 * HALL.imamS;

/** Raise the hands for a takbir, then rest them on the chest (k 0→1). */
const takbirPose = (k) => {
  const up = seg(k, 0.05, 0.3) * (1 - seg(k, 0.45, 0.7));
  return up > 0.01 ? { pose: "takbir", k: up } : { pose: "doa", k: seg(k, 0.55, 0.8) * 0.6 };
};

function steps(gender) {
  const ix = imamX(gender);
  const head = headSideInHall(gender);
  const headX = HALL.bier.x + (head === "left" ? -77 : 77) * HALL.bodyScale;
  const waistX = HALL.bier.x - 4 * HALL.bodyScale;
  const qiblah = <QiblahBadge text={L("Qiblah")} />;

  const takbir = (n) => ({ k, t }) => {
    const p = takbirPose(k);
    return (
      <HallSet gender={gender} imam={{ x: ix, ...p }} {...p}>
        {qiblah}
        <Badge x={40} y={40} text={`${n}/4`} />
        <Label x={40} y={52} dx={34} dy={18} text={L("Takbir")} opacity={appear(k, 0.05)} tone="gold" />
        <SpeechArcs x={ix + 10} y={IMAM_HEAD_Y} t={t} opacity={seg(k, 0.3, 0.45) * (1 - seg(k, 0.9, 1))} />
      </HallSet>
    );
  };

  return [
    {
      ref: gender === "female" ? "The imam stands level with the waist." : "The imam stands level with the head.",
      render: ({ k, t }) => {
        const x = lerp(HALL.bier.x + 120, ix, seg(k, 0, 0.55));
        return (
          <HallSet gender={gender} imam={{ x, pose: "stand", k: 0 }} rows={0}>
            {qiblah}
            <Glow x={gender === "female" ? waistX : headX} y={HALL.bier.y - 12} r={11} t={t} opacity={seg(k, 0.55, 0.7)} />
            <Label x={x} y={IMAM_HEAD_Y} dx={0} dy={-30} text={L("Imam")} opacity={appear(k, 0)} />
            <Label
              x={gender === "female" ? waistX : headX}
              y={HALL.bier.y - 20}
              dx={gender === "female" ? 60 : -40}
              dy={-40}
              text={gender === "female" ? L("Level with the waist") : L("Level with the head")}
              opacity={appear(k, 0.6)}
              tone="gold"
            />
          </HallSet>
        );
      },
    },
    {
      ref: gender === "female" ? "The head is placed on the imam's right." : "The head is placed on the imam's left.",
      render: ({ k, t }) => (
        <HallSet gender={gender} rows={0}>
          {qiblah}
          <Glow x={headX} y={HALL.bier.y - 12} r={11} t={t} opacity={appear(k, 0.1)} />
          <Label x={headX} y={HALL.bier.y - 20} dx={head === "left" ? -40 : 40} dy={-40} text={L("Head")} opacity={appear(k, 0.15)} />
          <Label x={ix} y={IMAM_HEAD_Y} dx={0} dy={-30} text={head === "left" ? L("Imam's left") : L("Imam's right")} opacity={appear(k, 0.4)} tone="gold" />
        </HallSet>
      ),
    },
    {
      ref: "Best prayed in the mosque, with the congregation in three rows (saf).",
      render: ({ k }) => {
        const rows = Math.min(3, Math.floor(seg(k, 0, 0.75) * 3) + (k > 0 ? 1 : 0));
        return (
          <HallSet gender={gender} rows={rows}>
            {qiblah}
            {HALL.rows.slice(0, rows).map((r, i) => (
              <Label key={i} x={r.xs[4] + 14 * r.s} y={r.y - 40 * r.s} dx={30} dy={0} text={`${L("Saf")} ${i + 1}`} opacity={1} />
            ))}
          </HallSet>
        );
      },
    },
    {
      ref: "Qamat",
      render: ({ k, t }) => (
        <HallSet gender={gender}>
          {qiblah}
          <SpeechArcs x={HALL.rows[0].xs[0] + 10} y={HALL.rows[0].y - 70} t={t} opacity={appear(k, 0.05)} />
          <Label x={HALL.rows[0].xs[0]} y={HALL.rows[0].y - 82} dx={-30} dy={-26} text={L("Qamat")} opacity={appear(k, 0.05)} />
        </HallSet>
      ),
    },
    {
      ref: "Reply to the qamat",
      render: ({ k, t }) => (
        <HallSet gender={gender}>
          {qiblah}
          {HALL.rows[1].xs.map((x) => (
            <SpeechArcs key={x} x={x + 10} y={HALL.rows[1].y - 74} t={t} opacity={appear(k, 0.1) * 0.7} />
          ))}
        </HallSet>
      ),
    },
    {
      ref: "Niat",
      render: ({ k }) => (
        <HallSet gender={gender} heart={seg(k, 0.1, 0.5)}>
          {qiblah}
          <Label x={ix} y={HALL.imamY - 43} dx={60} dy={-50} text={L("Intention in the heart")} opacity={appear(k, 0.35)} tone="gold" />
        </HallSet>
      ),
    },
    { ref: "1st takbir — al-Fatihah", render: takbir(1) },
    { ref: "2nd takbir — selawat", render: takbir(2) },
    { ref: "3rd takbir — doa for the deceased", render: takbir(3) },
    { ref: "4th takbir — doa", render: takbir(4) },
    {
      ref: "Salam",
      render: ({ k }) => {
        // turn the head to the right, then to the left
        const turn = seg(k, 0.05, 0.3) * (1 - seg(k, 0.4, 0.55)) - seg(k, 0.55, 0.8) * (1 - seg(k, 0.9, 1));
        return (
          <HallSet gender={gender} headTurn={turn} pose="doa" k={0}>
            {qiblah}
            <Label x={ix} y={IMAM_HEAD_Y} dx={turn >= 0 ? 50 : -50} dy={-26} text={L("Salam")} opacity={Math.abs(turn) > 0.2 ? 1 : 0} tone="gold" />
          </HallSet>
        );
      },
    },
    {
      ref: "Doa after the prayer",
      render: ({ k, t }) => (
        <HallSet gender={gender} imam={{ x: ix, pose: "doa", k: seg(k, 0.05, 0.4) }} pose="doa" k={seg(k, 0.05, 0.4)}>
          {qiblah}
          <Glow x={HALL.bier.x} y={HALL.bier.y - 14} r={16} t={t} opacity={seg(k, 0.4, 0.6) * (0.6 + 0.4 * wave(k, 2))} />
        </HallSet>
      ),
    },
  ];
}

export default function solatSteps(gender) {
  return steps(gender);
}
