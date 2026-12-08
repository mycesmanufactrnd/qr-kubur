// @ts-nocheck
// The four recurring sets of the series. Every step of every tab is drawn on one of
// these, so placement, scale and camera stay identical across tabs and genders.
import { C } from "../animation/tokens";
import {
  Stage,
  Person,
  Reach,
  WashingTable,
  Platform,
  PrivacyScreen,
  CoveredJenazah,
  Grave,
  GROUND_Y,
} from "../animation/illustrations";

/** Handlers / helpers are the same gender as the deceased (per the guide). */
export const hatFor = (gender) => (gender === "female" ? "tudung" : "kopiah");

/* ------------------------------------------------------------ washing room */

export const WASH = {
  x: 200,
  y: 150, // the body rests on the table top
  left: { x: 150, shoulder: [140, 98] },
  right: { x: 262, shoulder: [272, 98] },
};

/**
 * Washing room: two handlers behind the table, the covered deceased on it.
 * Female: always behind an opaque privacy screen and covered with the sarong.
 * `reachL` / `reachR` are points the handlers' hands go to (drawn over the body).
 */
export function WashSet({
  gender,
  body = {},
  reachL,
  reachR,
  gloves = true,
  holes = false,
  screen = gender === "female" ? 1 : 0,
  behind = null,
  children = null,
  front = null,
  showBody = true,
  tableTilt = 0,
}) {
  const hat = hatFor(gender);
  return (
    <Stage kind="room">
      {behind}
      <Person x={WASH.left.x} y={178} s={1.7} hat={hat} hideLegs noArms={!!reachL} gloves={gloves} />
      <Person x={WASH.right.x} y={178} s={1.7} hat={hat} hideLegs noArms={!!reachR} gloves={gloves} />
      <WashingTable x={WASH.x} y={WASH.y} holes={holes} tilt={tableTilt} />
      {showBody && (
        <g transform={tableTilt ? `rotate(${tableTilt} ${WASH.x + 115} ${WASH.y})` : undefined}>
          <CoveredJenazah
            x={WASH.x}
            y={WASH.y}
            cloth={gender === "female" ? "sarong" : "sheet"}
            {...body}
          />
        </g>
      )}
      {children}
      {reachL && <Reach from={WASH.left.shoulder} to={reachL} gloves={gloves} />}
      {reachR && <Reach from={WASH.right.shoulder} to={reachR} gloves={gloves} />}
      <PrivacyScreen x={62} y={162} w={276} h={78} opacity={screen} />
      {front}
    </Stage>
  );
}

/* ---------------------------------------------------------- shrouding room */

export const KAFAN = { x: 200, y: 172 };

/** Shrouding room: low platform; cloth and the deceased are laid on it. */
export function KafanSet({ gender, children = null, helpers = true, front = null }) {
  const hat = hatFor(gender);
  return (
    <Stage kind="room">
      {helpers && (
        <>
          <Person x={92} y={196} s={1.45} hat={hat} hideLegs />
          <Person x={308} y={196} s={1.45} hat={hat} hideLegs />
        </>
      )}
      <Platform x={KAFAN.x} y={KAFAN.y} w={262} />
      {children}
      {front}
    </Stage>
  );
}

/* ------------------------------------------------------------ prayer hall */

// The deceased on a bier in front of the imam, the qiblah (mihrab) behind it.
export const HALL = {
  floorY: 108,
  bier: { x: 200, y: 126 },
  bodyScale: 0.78,
  imamY: 168,
  imamS: 0.95,
  rows: [
    { y: 198, s: 0.98, xs: [104, 152, 200, 248, 296] },
    { y: 218, s: 1.06, xs: [92, 146, 200, 254, 308] },
    { y: 238, s: 1.14, xs: [80, 140, 200, 260, 320] },
  ],
};

/** Where the imam stands: level with the head (male) or the waist (female). */
export const imamX = (gender) =>
  gender === "female" ? HALL.bier.x - 4 * HALL.bodyScale : HALL.bier.x - 77 * HALL.bodyScale;
/** Head on the imam's left (male) / right (female); we look from behind the rows. */
export const headSideInHall = (gender) => (gender === "female" ? "right" : "left");

export function HallSet({
  gender,
  imam = { x: imamX(gender), pose: "stand", k: 0 },
  rows = 3,
  rowsOpacity = 1,
  pose = "stand",
  k = 0,
  headTurn = 0,
  heart = 0,
  children = null,
}) {
  return (
    <Stage kind="hall" floorY={HALL.floorY}>
      <rect x={HALL.bier.x - 80} y={HALL.bier.y} width="160" height="6" rx="2" fill={C.wood} stroke={C.line} strokeWidth="1.2" />
      <CoveredJenazah x={HALL.bier.x} y={HALL.bier.y} cloth="kafan" scale={HALL.bodyScale} headSide={headSideInHall(gender)} ties={[-62, -40, -5, 30, 70]} />
      <Person x={imam.x} y={HALL.imamY} s={HALL.imamS} view="back" pose={imam.pose ?? pose} k={imam.k ?? k} headTurn={headTurn} heart={heart} />
      {HALL.rows.slice(0, rows).map((row, r) =>
        row.xs.map((x) => (
          <Person
            key={`${r}-${x}`}
            x={x}
            y={row.y}
            s={row.s}
            view="back"
            pose={pose}
            k={k}
            headTurn={headTurn}
            heart={heart}
            opacity={rowsOpacity}
          />
        )),
      )}
      {children}
    </Stage>
  );
}

/* --------------------------------------------------------------- cemetery */

export const GRAVE = { x: 200, w: 200, depth: 82 };
export const GRAVE_FLOOR = GROUND_Y + GRAVE.depth;

export function CemeterySet({ grave = {}, children = null, front = null }) {
  return (
    <Stage kind="outdoor">
      <Grave x={GRAVE.x} w={GRAVE.w} depth={GRAVE.depth} {...grave} />
      {children}
      {front}
    </Stage>
  );
}
