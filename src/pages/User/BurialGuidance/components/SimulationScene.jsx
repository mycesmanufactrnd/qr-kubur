// @ts-nocheck
// The fixed 400×240 "camera" every simulation step is drawn into, with the same
// cross-fade between steps everywhere.
import { C, STAGE, TIMING } from "../animation/tokens";

export default function SimulationScene({ stepKey, label, children }) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-xl"
      style={{ aspectRatio: `${STAGE.w} / ${STAGE.h}`, background: C.bg }}
    >
      <svg
        key={stepKey}
        viewBox={`0 0 ${STAGE.w} ${STAGE.h}`}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={label}
        style={{ animation: `simFade ${TIMING.fade}ms ease both` }}
      >
        {children}
      </svg>
      <style>{`@keyframes simFade { from { opacity: 0 } to { opacity: 1 } }`}</style>
    </div>
  );
}
