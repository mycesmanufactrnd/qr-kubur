import { useState } from 'react';
import { Card } from "@/components/ui/card";
import { ChevronDown, ChevronUp } from 'lucide-react';

export default function DuaCard({ dua }) {
  const [openTransliteration, setOpenTransliteration] = useState(false);
  const [openTranslation, setOpenTranslation] = useState(false);

  return (
    <Card className="border border-slate-100 shadow-sm overflow-hidden dark:border-slate-700 dark:bg-slate-800 lg:transition-shadow lg:hover:shadow-md">
      <div className="h-0.5 bg-emerald-500" />

      <div className="p-3 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-800 text-sm leading-snug dark:text-slate-100 lg:text-[15px]">
            {dua.title}
          </h3>
        </div>

        <div className="bg-slate-50 rounded-lg p-3 dark:bg-slate-900/50">
          <p className="text-right text-lg leading-loose font-arabic text-slate-900 dark:text-slate-100 lg:text-xl">
            {dua.arabic}
          </p>
        </div>

        {dua.latin && (
          <button
            onClick={() => setOpenTransliteration(!openTransliteration)}
            className="flex items-center gap-1 text-xs text-emerald-600 font-medium lg:hover:text-emerald-700 lg:dark:hover:text-emerald-400"
          >
            {openTransliteration ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {openTransliteration ? 'Hide' : 'Show'} Transliteration
          </button>
        )}

        {openTransliteration && dua.latin && (
          <p className="text-xs italic text-slate-600 bg-slate-50 p-2 rounded dark:text-slate-300 dark:bg-slate-900/50">
            {dua.latin}
          </p>
        )}

        {dua.translation && (
          <button
            onClick={() => setOpenTranslation(!openTranslation)}
            className="flex items-center gap-1 text-xs text-emerald-600 font-medium lg:hover:text-emerald-700 lg:dark:hover:text-emerald-400"
          >
            {openTranslation ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {openTranslation ? 'Hide' : 'Show'} Translation
          </button>
        )}

        {openTranslation && dua.translation && (
          <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded dark:text-slate-300 dark:bg-slate-900/50">
            {dua.translation}
          </p>
        )}

        {dua.notes && (
          <div className="text-xs bg-amber-50 border border-amber-100 p-2 rounded dark:bg-amber-900/20 dark:border-amber-800/60 dark:text-amber-100">
            <span className="font-semibold">Note:</span> {dua.notes}
          </div>
        )}

        {dua.fawaid && (
          <div className="text-xs bg-blue-50 border border-blue-100 p-2 rounded dark:bg-blue-900/20 dark:border-blue-800/60 dark:text-blue-100">
            <span className="font-semibold">Benefit:</span> {dua.fawaid}
          </div>
        )}

        {dua.source && (
          <p className="text-[11px] text-slate-500 italic dark:text-slate-400">
            — {dua.source}
          </p>
        )}
      </div>
    </Card>
  );
}
