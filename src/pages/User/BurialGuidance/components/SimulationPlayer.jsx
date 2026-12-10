// @ts-nocheck
// The one player every Burial Guidance simulation uses. A single clock drives the
// scene, the caption, the progress bar and the narration, so they never drift apart;
// pausing or changing speed just stops / scales that clock (and the voice with it).
//
// steps: [{ item: { title, text, ar, meaning }, duration?, render: ({ k, t }) => <svg children> }]
//   item  — the matching item from TABS (translate() keys + Arabic), so the caption
//           is always the guide's own text
//   k     — 0→1 progress of the step's action (it then holds the final frame)
//   t     — seconds into the step, for gentle continuous motion (water, bubbles)
//
// Narration (narration/narration.js): each step speaks its caption from a pre-made clip;
// a step lasts at least as long as its clip. No clip → silent, normal length.
import { useEffect, useMemo, useRef, useState } from "react";
import { Play } from "lucide-react";
import { getCurrentLanguage, translate } from "@/utils/translations";
import { TIMING, clamp01 } from "../animation/tokens";
import {
  clipKey,
  clipUrl,
  loadNarrationManifest,
  narrationText,
} from "../narration/narration";
import SimulationScene from "./SimulationScene";
import SimulationControls from "./SimulationControls";

const ARABIC_FONT = { fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" };
const MUTE_KEY = "burialNarrationMuted";
const CLIP_TAIL_MS = 700; // breathing room after the voice before the next step
// The voice plays a little slower than it was recorded (pitch kept), for a calmer pace.
// Clip lengths in the manifest are at 1×, so every timing below divides by this.
const VOICE_RATE = 0.9;

const readMuted = () => {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
};

export default function SimulationPlayer({ title, badge, steps }) {
  const [index, setIndex] = useState(0);
  const [ms, setMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(readMuted);
  const [manifest, setManifest] = useState(null);
  // bumped on every jump/replay so the voice restarts even on the same step
  const [cue, setCue] = useState(0);

  useEffect(() => {
    let alive = true;
    loadNarrationManifest().then((m) => alive && setManifest(m));
    return () => {
      alive = false;
    };
  }, []);

  // one narration clip per step, in the app language (null = silent step)
  const clips = useMemo(() => {
    const lang = getCurrentLanguage();
    return steps.map((step) => {
      if (!manifest) return null;
      const key = clipKey(lang, narrationText(step.item, translate));
      const length = manifest.clips[`${lang}/${key}`];
      return length ? { url: clipUrl(lang, key), ms: length / VOICE_RATE } : null;
    });
  }, [steps, manifest]);
  const hasNarration = clips.some(Boolean);

  // How long a step's motion runs: its own minimum (`action`, e.g. three calm pours) or the
  // usual pace, stretched to last as long as its voice. Then the end frame holds briefly.
  const actionOf = (i) =>
    Math.max(
      steps[i]?.action ?? (steps[i]?.duration ?? TIMING.step) * TIMING.act,
      clips[i] && !muted ? clips[i].ms : 0,
    );
  const durationOf = (i) =>
    Math.max(steps[i]?.duration ?? TIMING.step, actionOf(i) + CLIP_TAIL_MS);

  // the clock lives in refs so the animation frame loop never reads stale state
  const clock = useRef({ index: 0, ms: 0 });
  clock.current = { index, ms };

  useEffect(() => {
    if (!playing) return undefined;
    let frame;
    let last = performance.now();
    const tick = (now) => {
      const dt = (now - last) * speed;
      last = now;
      let { index: i, ms: m } = clock.current;
      m += dt;
      if (m >= durationOf(i)) {
        if (i < steps.length - 1) {
          i += 1;
          m = 0;
        } else {
          setMs(durationOf(i));
          setPlaying(false);
          return;
        }
      }
      setIndex(i);
      setMs(m);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, steps, clips, muted]);

  /* ---------------------------------------------------------------- voice */

  const audioRef = useRef(null);
  const lastCue = useRef(cue);

  // Follow the clock: play the current step's clip, pause with the clock, restart on a jump.
  useEffect(() => {
    if (typeof Audio === "undefined") return;
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    const clip = clips[index];

    if (!playing || muted || !clip) {
      audio.pause();
      return;
    }
    const src = new URL(clip.url, window.location.href).href;
    if (audio.src !== src) {
      audio.src = clip.url;
      audio.currentTime = (Math.min(clock.current.ms, clip.ms) * VOICE_RATE) / 1000;
    } else if (lastCue.current !== cue) {
      audio.currentTime = 0;
    }
    lastCue.current = cue;
    audio.preservesPitch = true;
    audio.playbackRate = speed * VOICE_RATE;
    audio.play().catch(() => {
      /* autoplay blocked or clip missing — the simulation simply runs silently */
    });
  }, [index, playing, muted, clips, speed, cue]);

  // stop the voice when leaving the page / switching tab or gender (player is keyed)
  useEffect(
    () => () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
      }
    },
    [],
  );

  // backgrounded app / hidden tab: pause the whole simulation, not just the frames
  useEffect(() => {
    const onHide = () => document.hidden && setPlaying(false);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const toggleMute = () => {
    setMuted((m) => {
      try {
        localStorage.setItem(MUTE_KEY, m ? "0" : "1");
      } catch {
        /* not remembered — fine */
      }
      return !m;
    });
  };

  /* ------------------------------------------------------------- controls */

  const go = (i, keepPlaying = playing) => {
    setIndex(Math.min(steps.length - 1, Math.max(0, i)));
    setMs(0);
    setStarted(true);
    setPlaying(keepPlaying);
    setCue((c) => c + 1);
  };

  const step = steps[index];
  const duration = durationOf(index);
  const k = clamp01(ms / actionOf(index));
  const item = step.item ?? {};
  const atEnd = index === steps.length - 1 && ms >= duration;

  const playPause = () => {
    setStarted(true);
    if (atEnd) go(0, true);
    else setPlaying((p) => !p);
  };

  return (
    <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
      <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
          {translate("Watch the steps")} · {title}
        </p>
        {badge && (
          <span className="shrink-0 rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            {badge}
          </span>
        )}
      </header>

      <div className="p-3 space-y-3">
        <div className="relative">
          <SimulationScene stepKey={index} label={translate(item.title ?? item.text ?? "")}>
            {step.render({ k, t: ms / 1000 })}
          </SimulationScene>
          {!started && (
            <button
              type="button"
              onClick={playPause}
              aria-label={translate("Play")}
              className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/30 dark:bg-slate-900/30"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg lg:transition-transform lg:hover:scale-105">
                <Play className="h-6 w-6 translate-x-[2px]" />
              </span>
            </button>
          )}
        </div>

        {/* caption — the guide's own words for this step */}
        <div aria-live="polite" className="min-h-[88px] px-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
            {translate("Step {current} of {total}")
              .replace("{current}", index + 1)
              .replace("{total}", steps.length)}
          </p>
          {item.title && (
            <p className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
              {translate(item.title)}
            </p>
          )}
          {item.text && (
            <p className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {translate(item.text)}
            </p>
          )}
          {item.ar && (
            <div lang="ar" dir="rtl" className="mt-1.5 text-right text-lg leading-loose text-slate-900 dark:text-slate-100" style={ARABIC_FONT}>
              {(Array.isArray(item.ar) ? item.ar : [item.ar]).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
          {item.meaning && (
            <p className="mt-1 text-xs italic leading-relaxed text-slate-500 dark:text-slate-400">
              “{translate(item.meaning)}”
            </p>
          )}
        </div>

        <SimulationControls
          steps={steps}
          index={index}
          stepProgress={clamp01(ms / duration)}
          playing={playing}
          speed={speed}
          narration={hasNarration ? { muted, onToggle: toggleMute } : null}
          onPlayPause={playPause}
          onPrev={() => go(index - 1)}
          onNext={() => go(index + 1)}
          onReplay={() => go(0, true)}
          onJump={(i) => go(i)}
          onSpeed={setSpeed}
        />

        <p className="text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
          {translate(
            "Simplified illustration for learning. Follow the written guide below and your local religious authority.",
          )}
        </p>
      </div>
    </section>
  );
}
