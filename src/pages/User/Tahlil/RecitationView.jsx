// @ts-nocheck
// Shared layout for the Tahlil / Doa Tahlil / Talqin pages: the booklet's text
// (Arabic, rumi, Malay meaning) as readable steps, then a Source box with a
// link to the original PDF — same pattern as BurialGuidance.
//
// Multi-language: the booklet text lives in the data files as { ms, en, ar }
// objects (ms = verbatim from the PDF, en/ar = translations) next to the Arabic,
// so an ustaz can review each step in one place. They are long religious texts,
// so they are kept out of the i18n JSON files; only UI labels use translate().
// `arabic` and `rumi` are the same in every language. `meaning` has no `ar` —
// Arabic readers read the Arabic itself, so the meaning block is hidden for them.
// `added: { rumi?, meaning? }` marks text we added where the booklet has none (Talqin);
// it is shown with a small "added" note.
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { getCurrentLanguage, translate } from "@/utils/translations";

const ARABIC_FONT = { fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" };

// a plain string (same for every language) or { ms, en, ar }
const pick = (value, lang) => {
  if (value == null || typeof value === "string") return value ?? null;
  return value[lang] ?? value.ms ?? value.en ?? null;
};

// Arabic size, remembered per device (elderly readers often want it bigger)
const SIZE_KEY = "recitationArabicSize";
// Rumi is off by default; once the reader turns it on/off, that choice is remembered.
const RUMI_KEY = "recitationShowRumi";
const readShowRumi = () => {
  try {
    return localStorage.getItem(RUMI_KEY) === "1";
  } catch {
    return false;
  }
};
const SIZES = {
  sm: "text-xl leading-[2.2]",
  md: "text-2xl leading-[2.3]",
  lg: "text-3xl leading-[2.4]",
};
const readSize = () => {
  try {
    return SIZES[localStorage.getItem(SIZE_KEY)] ? localStorage.getItem(SIZE_KEY) : "md";
  } catch {
    return "md";
  }
};

function Toggle({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-8 px-3 rounded-full text-xs font-semibold border transition ${
        active
          ? "bg-emerald-600 border-emerald-600 text-white"
          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300"
      }`}
    >
      {children}
    </button>
  );
}

/** Small note on text WE added (the booklet has none there), e.g. Talqin rumi. */
function AddedNote() {
  return (
    <p className="mt-1 text-[10px] italic text-amber-600 dark:text-amber-400">
      {translate("Added — not in the original booklet")}
    </p>
  );
}

function Step({ step, lang, showRumi, showMeaning, arabicSize }) {
  const { no, arabic, rumi } = step;
  const added = step.added ?? {};
  const title = pick(step.title, lang);
  const repeat = pick(step.repeat, lang);
  const text = pick(step.text, lang);
  const meaning = lang === "ar" ? null : pick(step.meaning, lang);
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-4 space-y-3">
      {(no != null || title || repeat) && (
        <div className="flex items-start gap-3">
          {no != null && (
            <span className="w-8 h-8 rounded-full bg-amber-500/90 text-white text-sm font-bold flex items-center justify-center shrink-0">
              {no}
            </span>
          )}
          <div className="flex-1 min-w-0 pt-1" dir="auto">
            {title && (
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                {title}
              </p>
            )}
            {repeat && (
              <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border border-amber-100 dark:border-amber-800">
                {repeat}
              </span>
            )}
          </div>
        </div>
      )}

      {text && (
        <p
          dir="auto"
          className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line"
        >
          {text}
        </p>
      )}

      {arabic?.length > 0 && (
        <div
          lang="ar"
          dir="rtl"
          className={`rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-right text-slate-900 dark:text-slate-100 space-y-2 ${SIZES[arabicSize]}`}
          style={ARABIC_FONT}
        >
          {arabic.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}

      {showRumi && rumi && (
        <div>
          <p className="text-[15px] leading-relaxed text-sky-800 dark:text-sky-300 whitespace-pre-line">
            {rumi}
          </p>
          {added.rumi && <AddedNote />}
        </div>
      )}

      {showMeaning && meaning && (
        <div className="border-l-2 border-slate-200 dark:border-slate-600 pl-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {translate("Meaning")}
          </p>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {meaning}
          </p>
          {added.meaning && <AddedNote />}
        </div>
      )}
    </div>
  );
}

/** doc: { title, pdf, intro, steps: [{ no, title, repeat, text, arabic, rumi, meaning }] } */
export default function RecitationView({ doc }) {
  const lang = getCurrentLanguage();
  const [showRumi, setShowRumi] = useState(readShowRumi);
  const toggleRumi = () =>
    setShowRumi((v) => {
      try {
        localStorage.setItem(RUMI_KEY, v ? "0" : "1");
      } catch {
        /* not remembered — fine */
      }
      return !v;
    });
  const [showMeaning, setShowMeaning] = useState(true);
  const [arabicSize, setArabicSize] = useState(readSize);
  const hasRumi = doc.steps.some((s) => s.rumi);
  const hasMeaning = lang !== "ar" && doc.steps.some((s) => s.meaning);
  const intro = pick(doc.intro, lang);

  const changeSize = (size) => {
    setArabicSize(size);
    try {
      localStorage.setItem(SIZE_KEY, size);
    } catch {
      /* not remembered — fine */
    }
  };

  return (
    <div className="space-y-3">
      {/* DISPLAY OPTIONS — sticky so they stay reachable while reading */}
      <div className="sticky top-0 z-10 -mx-1 px-1 py-2 bg-slate-50/90 dark:bg-slate-900/90 backdrop-blur flex items-center gap-2 flex-wrap">
        {hasRumi && (
          <Toggle active={showRumi} onClick={toggleRumi}>
            {translate("Rumi")}
          </Toggle>
        )}
        {hasMeaning && (
          <Toggle active={showMeaning} onClick={() => setShowMeaning((v) => !v)}>
            {translate("Meaning")}
          </Toggle>
        )}
        <div
          className="ml-auto flex items-center gap-1"
          role="radiogroup"
          aria-label={translate("Arabic text size")}
        >
          {["sm", "md", "lg"].map((size, i) => (
            <button
              key={size}
              type="button"
              role="radio"
              aria-checked={arabicSize === size}
              onClick={() => changeSize(size)}
              className={`w-8 h-8 rounded-full border font-semibold transition ${
                arabicSize === size
                  ? "bg-emerald-600 border-emerald-600 text-white"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300"
              }`}
              style={{ fontSize: 11 + i * 3, ...ARABIC_FONT }}
            >
              ع
            </button>
          ))}
        </div>
      </div>

      {intro && (
        <p
          dir="auto"
          className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4"
        >
          {intro}
        </p>
      )}

      {doc.steps.map((step, i) => (
        <Step
          key={i}
          step={step}
          lang={lang}
          showRumi={showRumi}
          showMeaning={showMeaning}
          arabicSize={arabicSize}
        />
      ))}

      {/* SOURCE */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 px-4 pt-4 pb-3">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
          {translate("Source")}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {translate(
            "Text copied from the booklet below. Open the full PDF to see the original.",
          )}
        </p>
        <dl className="mt-1 divide-y divide-slate-100 dark:divide-slate-700">
          <div className="py-2.5">
            <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {translate("Title")}
            </dt>
            {/* the booklet's own title, as printed */}
            <dd className="mt-0.5 text-sm leading-snug text-slate-700 dark:text-slate-200 italic">
              {pick(doc.title, "ms")}
            </dd>
          </div>
        </dl>
        <a
          href={doc.pdf}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          {translate("Open Full PDF")}
        </a>
      </div>
    </div>
  );
}
