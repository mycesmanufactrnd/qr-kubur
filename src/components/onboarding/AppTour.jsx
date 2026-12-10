// @ts-nocheck
// Lightweight spotlight tour (no third-party library). Each step points at an
// element marked with `data-tour="<target>"`; steps without a target, or whose
// target isn't on screen (e.g. the bottom nav on desktop), show a centred card.
//
// steps: [{ id, target?, title, body, preview?, action?, nextLabel?, onNext?, allowTargetClick? }]
//   preview           → optional JSX shown in the card (e.g. a sample list item)
//   action            → optional { label, onClick } extra button ("Show me"), beside Next
//   onNext()          → return true when it handled the step itself (e.g. it
//                       navigated to a demo page), so the tour does nothing more
//   allowTargetClick  → the highlighted element stays tappable (demo tiles);
//                       otherwise taps on it are blocked so the tour can't be
//                       left half-way by accident
// onClose(reason)     → "finish" | "skip"
// skipLabel           → text of the top-right exit button (default "Skip tour")
// finishLabel         → Next on the last VISIBLE step (default "Finish"); hidden
//                       steps are dropped, so this can't be set on a step
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { translate, getCurrentLanguage } from "@/utils/translations";

const PAD = 8;
const GAP = 12;
const EDGE = 16;
const Z = 2000; // above the bottom nav (z-1000)

// display:none (e.g. `lg:hidden`) leaves no client rects
const isOnScreen = (el) => !!el && el.getClientRects().length > 0;

// A target can exist twice — the nav-* items are in Layout's bottom bar (phones) and in
// DesktopSidebar (lg and up) — so use the copy that is actually shown.
const findTarget = (target) => {
  if (!target) return null;
  const all = document.querySelectorAll(`[data-tour="${target}"]`);
  return [...all].find(isOnScreen) ?? all[0] ?? null;
};

const isFixed = (el) => {
  for (let node = el; node && node !== document.body; node = node.parentElement) {
    if (getComputedStyle(node).position === "fixed") return true;
  }
  return false;
};

export default function AppTour({ steps, startId, onClose, skipLabel, finishLabel }) {
  // Only the steps that can actually be shown on this screen size.
  const visibleSteps = useMemo(
    // computed once when the tour opens
    () => steps.filter((s) => !s.target || isOnScreen(findTarget(s.target))),
    [],
  );
  // Resume at startId, or at the first visible step after it when it is
  // hidden on this screen size.
  const [index, setIndex] = useState(() => {
    const from = steps.findIndex((s) => s.id === startId);
    if (from < 0) return 0;
    const i = visibleSteps.findIndex((s) => steps.indexOf(s) >= from);
    return i < 0 ? visibleSteps.length - 1 : i;
  });
  const [rect, setRect] = useState(null);
  const [popH, setPopH] = useState(180);
  const [viewport, setViewport] = useState({
    w: window.innerWidth,
    h: window.innerHeight,
  });
  const popRef = useRef(null);

  const step = visibleSteps[index];
  const isLast = index === visibleSteps.length - 1;
  const isRtl = getCurrentLanguage() === "ar";

  // Scroll the target into view, then keep its rect in sync while it moves.
  useEffect(() => {
    if (!step) return;
    const el = findTarget(step.target);
    if (el && !isFixed(el)) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }

    let frame;
    const measure = () => {
      const target = findTarget(step.target);
      if (!isOnScreen(target)) {
        setRect(null);
      } else {
        const r = target.getBoundingClientRect();
        setRect((prev) =>
          prev &&
          prev.top === r.top &&
          prev.left === r.left &&
          prev.width === r.width &&
          prev.height === r.height
            ? prev
            : { top: r.top, left: r.left, width: r.width, height: r.height },
        );
      }
      setViewport((prev) =>
        prev.w === window.innerWidth && prev.h === window.innerHeight
          ? prev
          : { w: window.innerWidth, h: window.innerHeight },
      );
    };

    // follow the smooth scroll / entrance animations for a moment
    const startedAt = performance.now();
    const follow = () => {
      measure();
      if (performance.now() - startedAt < 900) frame = requestAnimationFrame(follow);
    };
    follow();

    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  useLayoutEffect(() => {
    if (popRef.current) setPopH(popRef.current.offsetHeight);
  }, [step, rect, viewport]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose("skip");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!step) return null;

  const goNext = () => {
    if (step.onNext?.()) return;
    if (isLast) onClose("finish");
    else setIndex((i) => i + 1);
  };
  const goBack = () => setIndex((i) => Math.max(0, i - 1));

  const hole = rect && {
    top: rect.top - PAD,
    left: rect.left - PAD,
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };

  const popW = Math.min(340, viewport.w - EDGE * 2);
  let popTop;
  let popLeft;
  if (hole) {
    const below = hole.top + hole.height + GAP;
    const above = hole.top - GAP - popH;
    if (below + popH <= viewport.h - EDGE) popTop = below;
    else if (above >= EDGE) popTop = above;
    else popTop = viewport.h - popH - EDGE;
    const center = hole.left + hole.width / 2;
    popLeft = Math.min(
      Math.max(center - popW / 2, EDGE),
      viewport.w - popW - EDGE,
    );
  } else {
    popTop = Math.max(EDGE, (viewport.h - popH) / 2);
    popLeft = (viewport.w - popW) / 2;
  }

  const shade = "rgba(2, 6, 23, 0.62)";
  const block = (style) => (
    <div
      style={{ position: "fixed", background: shade, zIndex: Z, ...style }}
      onClick={(e) => e.stopPropagation()}
    />
  );

  return createPortal(
    <>
      {hole ? (
        <>
          {block({ top: 0, left: 0, right: 0, height: Math.max(0, hole.top) })}
          {block({ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 })}
          {block({
            top: hole.top,
            left: 0,
            width: Math.max(0, hole.left),
            height: hole.height,
          })}
          {block({
            top: hole.top,
            left: hole.left + hole.width,
            right: 0,
            height: hole.height,
          })}
          {/* blocks taps on the highlighted element unless the step allows them */}
          {!step.allowTargetClick && (
            <div
              style={{ position: "fixed", zIndex: Z, ...hole }}
              onClick={(e) => e.stopPropagation()}
            />
          )}
          <div
            className="app-tour-ring"
            style={{
              position: "fixed",
              zIndex: Z,
              pointerEvents: "none",
              borderRadius: 18,
              ...hole,
            }}
          />
        </>
      ) : (
        block({ inset: 0 })
      )}

      <div
        key={step.id}
        ref={popRef}
        dir={isRtl ? "rtl" : "ltr"}
        role="dialog"
        aria-modal="true"
        aria-label={step.title}
        className="app-tour-pop bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-700 p-4"
        style={{
          position: "fixed",
          zIndex: Z + 1,
          top: popTop,
          left: popLeft,
          width: popW,
        }}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
            {index + 1} / {visibleSteps.length}
          </span>
          <button
            type="button"
            onClick={() => onClose("skip")}
            className="flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-2 py-1 -my-1 rounded-lg"
          >
            {skipLabel ?? translate("Skip tour")}
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-base font-bold leading-snug">{step.title}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          {step.body}
        </p>
        {step.preview && <div className="mt-3">{step.preview}</div>}
        <div className="flex items-center justify-end gap-2 mt-4">
          {index > 0 && (
            <button
              type="button"
              onClick={goBack}
              className="h-9 px-4 whitespace-nowrap rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 active:scale-95 transition"
            >
              {translate("Back")}
            </button>
          )}
          {step.action && (
            <button
              type="button"
              onClick={step.action.onClick}
              className="h-9 px-4 whitespace-nowrap rounded-xl text-sm font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 active:scale-95 transition"
            >
              {step.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={goNext}
            className="h-9 px-4 whitespace-nowrap rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition"
          >
            {step.nextLabel || (isLast ? (finishLabel ?? translate("Finish")) : translate("Next"))}
          </button>
        </div>
      </div>

      <style>{`
        .app-tour-ring {
          box-shadow: 0 0 0 3px #10b981, 0 0 0 7px rgba(16,185,129,0.35);
          animation: appTourPulse 1.6s ease-in-out infinite;
          transition: top .2s ease, left .2s ease, width .2s ease, height .2s ease;
        }
        .app-tour-pop { animation: appTourIn .22s ease both; }
        @keyframes appTourPulse {
          0%, 100% { box-shadow: 0 0 0 3px #10b981, 0 0 0 7px rgba(16,185,129,0.35); }
          50%      { box-shadow: 0 0 0 3px #10b981, 0 0 0 12px rgba(16,185,129,0.12); }
        }
        @keyframes appTourIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>,
    document.body,
  );
}
