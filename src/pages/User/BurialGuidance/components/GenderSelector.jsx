// @ts-nocheck
// Male / female toggle for the Burial Guidance page. One toggle drives both the
// written guide and the simulation, so they can never disagree.
import { translate } from "@/utils/translations";

export default function GenderSelector({ genders, value, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label={translate("Deceased's gender")}
      className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-1.5 grid grid-cols-2 gap-1.5"
    >
      {genders.map(({ value: option, label }) => {
        const isActive = value === option;

        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(option)}
            className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
              isActive
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700 hover:text-emerald-700 dark:hover:text-emerald-400"
            }`}
          >
            {translate(label)}
          </button>
        );
      })}
    </div>
  );
}
