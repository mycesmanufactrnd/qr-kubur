// @ts-nocheck
import { ChevronLeft, ChevronRight, ExternalLink, Info } from "lucide-react";

import BackNavigation from "@/components/BackNavigation";
import { translate } from "@/utils/translations";
import GenderSelector from "./components/GenderSelector";

// Funeral Management Guide (Management + Shrouding + Solat + Burial tabs, in the order the rites happen). Was "SolatJenazah" — App.jsx
// redirects the old /SolatJenazah URL here.
//
// This is the written guide. The route is BurialGuidancePage.jsx, which owns the tab + gender
// state and slots the animated step simulation (simulations/) in above the guide. TABS (guideData.js) is
// the source of truth for the simulations' captions too.
//
// Content lives in guideData.js (TABS, GENDERS, forGender, isGendered).

import { TABS, GENDERS, isGendered, forGender } from "./guideData";

// re-exported for existing importers
export { TABS, GENDERS, isGendered, forGender };

const ARABIC_FONT = { fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" };


function ArabicText({ value }) {
  const lines = Array.isArray(value) ? value : [value];

  return (
    <div
      lang="ar"
      dir="rtl"
      className="mt-2 rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-right text-xl leading-loose text-slate-900 dark:text-slate-100 lg:col-start-1 lg:text-2xl"
      style={ARABIC_FONT}
    >
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}

function GuideItem({ item, gender, index, numbered }) {
  const text = forGender(item.text, gender);
  const ar = forGender(item.ar, gender);
  const meaning = forGender(item.meaning, gender);
  const image = forGender(item.image, gender);
  const differsByGender =
    Boolean(item.only) || [item.text, item.ar, item.meaning].some(isGendered);
  const genderLabel = GENDERS.find((g) => g.value === gender).label;

  return (
    <li className="flex gap-3 py-3">
      {numbered ? (
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">
          {index + 1}
        </span>
      ) : (
        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
      )}

      {/* lg (one wide column) and 2xl: a step's picture sits beside its text (rows: title, text,
          Arabic, meaning). xl keeps it below — the guide column beside the rail is too narrow there. */}
      <div className="min-w-0 flex-1 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-rows-[auto_auto_auto_1fr] xl:block 2xl:grid">
        {(item.title || differsByGender) && (
          <div className="flex flex-wrap items-center gap-2 lg:col-start-1">
            {item.title && (
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {translate(item.title)}
              </p>
            )}
            {differsByGender && (
              <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                {translate(genderLabel)}
              </span>
            )}
          </div>
        )}
        {text && (
          <p className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 lg:col-start-1">
            {translate(text)}
          </p>
        )}
        {image && (
          <img
            src={image}
            alt={translate(item.title ?? text)}
            loading="lazy"
            className="mt-2 w-full max-w-xs rounded-xl border border-slate-100 dark:border-slate-700 bg-white object-contain lg:col-start-2 lg:row-start-1 lg:row-span-4 lg:mt-0 lg:ml-5 lg:w-60 xl:mt-2 xl:ml-0 xl:w-full 2xl:mt-0 2xl:ml-5 2xl:w-60"
          />
        )}
        {ar && <ArabicText value={ar} />}
        {meaning && (
          <p className="mt-1.5 text-xs italic leading-relaxed text-slate-500 dark:text-slate-400 lg:col-start-1">
            “{translate(meaning)}”
          </p>
        )}
      </div>
    </li>
  );
}

/**
 * The written guide. Controlled by BurialGuidancePage: `activeTab` / `gender` and their
 * setters come from there, and `beforeGuide` (the simulation player) renders between the
 * tab picker and the guide.
 */
export default function BurialGuidance({
  activeTab,
  gender,
  onTabChange: setActiveTab,
  onGenderChange: setGender,
  beforeGuide = null,
}) {
  const tabIndex = TABS.findIndex((t) => t.value === activeTab);
  const tab = TABS[tabIndex];
  const genderInfo = GENDERS.find((g) => g.value === gender);
  const pdf = forGender(tab.pdf, gender);
  const credit = forGender(tab.credit, gender);
  const sections = tab.sections.filter((section) => !section.only || section.only === gender);

  const goToTab = (index) => {
    setActiveTab(TABS[index].value);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen pb-10 bg-slate-50 dark:bg-slate-900 lg:bg-transparent lg:dark:bg-transparent">
      <BackNavigation title={translate("Funeral Management Guide")} />

      {/* xl+: two columns — a sticky rail (gender, steps, simulation) beside the written guide.
          Below xl the rail wrapper is display:contents with the same space-y-4, so the phone /
          tablet column is unchanged. */}
      <div className="max-w-2xl mx-auto px-3 space-y-4 lg:max-w-none lg:px-0 xl:grid xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:gap-x-8 xl:gap-y-4 xl:space-y-0 xl:items-start">
        <div className="contents space-y-4 xl:block xl:col-start-1 xl:row-start-1 xl:row-span-4 xl:sticky xl:top-4 xl:self-start xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto xl:overscroll-contain">
        {/* GENDER — the rites differ only in a few steps; the toggle swaps those in place
            (the guide and the simulation both follow it) */}
        <GenderSelector genders={GENDERS} value={gender} onChange={setGender} />

        {/* TABS — numbered steps (the rites in order); 2x2 on phones so labels never crowd */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-2 grid grid-cols-2 sm:grid-cols-4 gap-2 xl:grid-cols-2">
          {TABS.map(({ value, label }, index) => {
            const isActive = activeTab === value;

            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(value)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-left transition-all ${
                  isActive
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700 hover:text-emerald-700 dark:hover:text-emerald-400"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isActive
                      ? "bg-white/25 text-white"
                      : "bg-white dark:bg-slate-800 text-emerald-600 border border-emerald-100 dark:border-slate-600"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="truncate">{translate(label)}</span>
              </button>
            );
          })}
        </div>

        {beforeGuide}
        </div>

        {/* GUIDE */}
        <article className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden xl:col-start-2">
          <header className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 lg:px-6 lg:py-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600 lg:text-xs">
              {tabIndex + 1} · {translate(tab.title)}
            </p>
          </header>

          <div className="p-4 space-y-5 lg:p-6 lg:space-y-6">
            {/* What changes for the selected gender */}
            <section className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
                <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                {translate(genderInfo.special)}
              </h2>
              <ul className="mt-2 space-y-1.5">
                {tab.special[gender].map((key) => (
                  <li
                    key={key}
                    className="flex gap-2 text-sm leading-relaxed text-amber-900 dark:text-amber-100"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                    <span>{translate(key)}</span>
                  </li>
                ))}
              </ul>
            </section>

            {sections.map((section) => {
              const items = section.items.filter((item) => !item.only || item.only === gender);

              return (
                <section key={section.heading}>
                  <h3 className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {translate(section.heading)}
                    {section.only && (
                      <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        {translate(genderInfo.label)}
                      </span>
                    )}
                  </h3>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                    {items.map((item, index) => (
                      <GuideItem
                        key={`${forGender(item.title ?? item.text ?? item.ar, gender)}`}
                        item={item}
                        gender={gender}
                        index={index}
                        numbered={section.numbered}
                      />
                    ))}
                  </ul>
                  {section.note && (
                    <p className="mt-1 rounded-lg bg-slate-50 dark:bg-slate-900/40 px-3 py-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {translate(section.note)}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        </article>

        {/* PREVIOUS / NEXT */}
        <div className="grid grid-cols-2 gap-3 xl:col-start-2">
          <button
            type="button"
            onClick={() => goToTab(tabIndex - 1)}
            disabled={tabIndex === 0}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-slate-600 bg-white dark:bg-slate-800 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400 disabled:opacity-40 lg:transition-colors lg:enabled:hover:bg-emerald-50 lg:dark:enabled:hover:bg-slate-700"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {translate("Previous")}
          </button>
          <button
            type="button"
            onClick={() => goToTab(tabIndex + 1)}
            disabled={tabIndex === TABS.length - 1}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white disabled:opacity-40 lg:transition-colors lg:enabled:hover:bg-emerald-700"
          >
            {translate("Next")}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* SOURCE */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 px-4 pt-4 pb-3 xl:col-start-2 lg:px-6 lg:pt-5 lg:pb-5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
            {translate("Source")}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {translate(
              "Summarised in our own words from the source below. Open the full PDF for the original text and pictures.",
            )}
          </p>
          <dl className="mt-1 divide-y divide-slate-100 dark:divide-slate-700 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:divide-y-0">
            {credit.map(({ label, value, href, italic }) => (
              <div key={label} className="py-2.5 lg:border-b lg:border-slate-100 lg:dark:border-slate-700">
                <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {translate(label)}
                </dt>
                <dd
                  className={`mt-0.5 text-sm leading-snug text-slate-700 dark:text-slate-200 ${
                    italic ? "italic" : ""
                  }`}
                >
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 underline underline-offset-2 lg:hover:text-emerald-700 lg:dark:hover:text-emerald-400"
                    >
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <a
            href={pdf}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400 lg:transition-colors lg:hover:bg-emerald-100 lg:dark:hover:bg-emerald-900/50"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {translate("Open Full PDF")}
          </a>
        </div>

        {/* FOOTER */}
        <p className="text-center text-slate-400 dark:text-slate-500 text-xs pb-2 xl:col-start-2">
          {translate(
            "May the matters of the deceased be eased and their deeds be accepted.",
          )}{" "}
          🤲
        </p>
      </div>
    </div>
  );
}
