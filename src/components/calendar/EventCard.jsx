import { BookOpen, Bell, CheckCircle2, ScrollText, Sparkles, Star } from "lucide-react";
import { translate } from "@/utils/translations";

// Full detail of one Islamic calendar event (event dialog + mobile day panel).
export default function EventCard({ event }) {
  const amal = (event.recommendedamal ?? []).filter(Boolean);

  return (
    <article className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm">
      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-emerald-400 to-teal-600" />

      <div className="p-4 pl-5 space-y-3.5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/30">
            <Star className="w-5 h-5 text-white fill-white/90" />
          </div>
          <h3 className="flex-1 min-w-0 pt-0.5 text-base font-bold leading-snug text-slate-800 dark:text-white">
            {event.title}
          </h3>
        </div>

        {event.description && (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{event.description}</p>
        )}

        {event.virtue && (
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/10 border border-amber-100 dark:border-amber-900/40 p-3">
            <Sparkles className="absolute -right-1 -top-1 w-10 h-10 text-amber-200/60 dark:text-amber-700/30" />
            <p className="relative flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              {translate("Virtue")}
            </p>
            <p className="relative mt-1 text-sm leading-relaxed text-amber-900 dark:text-amber-100">{event.virtue}</p>
          </div>
        )}

        {amal.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {translate("Recommended Practices")}
            </p>
            <ol className="space-y-1.5">
              {amal.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-900/20 px-3 py-2 text-sm text-slate-700 dark:text-slate-200"
                >
                  <span className="w-5 h-5 shrink-0 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {(event.quranreference || event.hadithreference) && (
          <div className="space-y-2">
            {event.quranreference && (
              <div className="flex items-start gap-2.5 rounded-xl border-l-4 border-emerald-400 bg-slate-50 dark:bg-slate-900/40 px-3 py-2">
                <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <p className="text-xs italic leading-relaxed text-slate-600 dark:text-slate-300">{event.quranreference}</p>
              </div>
            )}
            {event.hadithreference && (
              <div className="flex items-start gap-2.5 rounded-xl border-l-4 border-sky-400 bg-slate-50 dark:bg-slate-900/40 px-3 py-2">
                <ScrollText className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
                <p className="text-xs italic leading-relaxed text-slate-600 dark:text-slate-300">{event.hadithreference}</p>
              </div>
            )}
          </div>
        )}

        {event.reminderdaysbefore > 0 && (
          <div className="flex">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <Bell className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              {translate("Reminder {days} day(s) before").replace("{days}", event.reminderdaysbefore)}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
