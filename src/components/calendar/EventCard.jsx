import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, BookOpen, CheckCircle2, Clock } from 'lucide-react';

export default function EventCard({ event, compact = false, dateLabel }) {
  if (compact) {
    return (
      <div className="px-3 py-2.5 bg-slate-50 dark:bg-slate-700/40 rounded-xl border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-snug">{event.title}</h4>
            {dateLabel && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{dateLabel}</p>
            )}
            {!dateLabel && event.virtue && (
              <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{event.virtue}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card className="border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden group">
      <div className="h-1 bg-gradient-to-r from-emerald-400 to-emerald-600" />
      <CardHeader className="p-4 pb-2">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <CardTitle className="text-sm md:text-base font-semibold leading-snug min-w-0">{event.title}</CardTitle>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0 space-y-3">
        {event.description && (
          <p className="text-slate-600 text-sm leading-relaxed">{event.description}</p>
        )}
        
        {event.virtue && (
          <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
            <p className="text-sm text-amber-900">
              <span className="font-semibold">Keutamaan:</span> {event.virtue}
            </p>
          </div>
        )}
        
        {event.recommendedamal && event.recommendedamal.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Amalan Yang Disunnahkan:
            </h4>
            <ul className="space-y-1.5">
              {event.recommendedamal.map((amal, idx) => (
                <li key={idx} className="text-sm text-slate-600 flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  <span>{amal}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {(event.quranreference || event.hadithreference) && (
          <div className="pt-3 border-t space-y-2">
            {event.quranreference && (
              <div className="flex items-start gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-slate-600 italic">{event.quranreference}</p>
              </div>
            )}
            {event.hadithreference && (
              <div className="flex items-start gap-2">
                <BookOpen className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-slate-600 italic">{event.hadithreference}</p>
              </div>
            )}
          </div>
        )}
        
        {event.reminderdaysbefore > 0 && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Clock className="w-3 h-3" />
            <span>Reminder {event.reminderdaysbefore} day(s) before</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}