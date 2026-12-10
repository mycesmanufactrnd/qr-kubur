// @ts-nocheck
// Identical controls for every simulation: previous / play-pause / next / replay,
// a segmented progress bar (one segment per step, tap to jump), speed, and a
// narration mute toggle when the simulation has voice clips.
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { translate } from "@/utils/translations";
import { TIMING } from "../animation/tokens";

function IconButton({ label, onClick, disabled, primary, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center rounded-full transition active:scale-95 disabled:opacity-35 ${
        primary
          ? "h-11 w-11 bg-emerald-700 text-white shadow-sm lg:enabled:hover:bg-emerald-800"
          : "h-9 w-9 border border-emerald-100 dark:border-slate-600 bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 lg:enabled:hover:bg-emerald-50 lg:dark:enabled:hover:bg-slate-700"
      }`}
    >
      {children}
    </button>
  );
}

export default function SimulationControls({
  steps,
  index,
  stepProgress,
  playing,
  speed,
  narration = null, // { muted, onToggle } when voice clips exist
  onPlayPause,
  onPrev,
  onNext,
  onReplay,
  onJump,
  onSpeed,
}) {
  return (
    <div className="space-y-3">
      {/* progress: one segment per step */}
      <div className="flex gap-[3px]" role="group" aria-label={translate("Steps")}>
        {steps.map((_, i) => {
          const fill = i < index ? 1 : i === index ? stepProgress : 0;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onJump(i)}
              aria-label={translate("Step {current} of {total}")
                .replace("{current}", i + 1)
                .replace("{total}", steps.length)}
              aria-current={i === index ? "step" : undefined}
              className="h-3 flex-1 py-1"
            >
              <span className="block h-1 overflow-hidden rounded-full bg-emerald-100 dark:bg-slate-700">
                <span
                  className="block h-full rounded-full bg-emerald-600"
                  style={{ width: `${fill * 100}%` }}
                />
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconButton label={translate("Replay")} onClick={onReplay}>
            <RotateCcw className="h-4 w-4" />
          </IconButton>
          {narration && (
            <IconButton
              label={narration.muted ? translate("Turn narration on") : translate("Turn narration off")}
              onClick={narration.onToggle}
            >
              {narration.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </IconButton>
          )}
        </div>
        <div className="flex items-center gap-2">
          <IconButton label={translate("Previous step")} onClick={onPrev} disabled={index === 0}>
            <SkipBack className="h-4 w-4" />
          </IconButton>
          <IconButton
            primary
            label={playing ? translate("Pause") : translate("Play")}
            onClick={onPlayPause}
          >
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-[1px]" />}
          </IconButton>
          <IconButton
            label={translate("Next step")}
            onClick={onNext}
            disabled={index === steps.length - 1}
          >
            <SkipForward className="h-4 w-4" />
          </IconButton>
        </div>
        <label className="flex items-center">
          <span className="sr-only">{translate("Speed")}</span>
          <select
            value={speed}
            onChange={(e) => onSpeed(Number(e.target.value))}
            className="h-9 rounded-full border border-emerald-100 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 lg:cursor-pointer lg:hover:bg-emerald-50 lg:dark:hover:bg-slate-700"
          >
            {TIMING.speeds.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
