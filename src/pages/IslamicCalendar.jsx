// @ts-nocheck
import { useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Calendar, Moon, Star, Info, ChevronRight, Sparkles } from "lucide-react";
import HijriCalendar, { getHijriDate } from "@/components/calendar/HijriCalendar";
import EventCard from "@/components/calendar/EventCard";
import { HIJRI_MONTHS } from "@/utils/enums";
import { trpc } from "@/utils/trpc";
import BackNavigation from "@/components/BackNavigation";
import { translate, getCurrentLanguage } from "@/utils/translations";

const TABS = [
  { value: "calendar", label: "Calendar", icon: Calendar },
  { value: "upcoming", label: "Upcoming", icon: Star },
  { value: "all", label: "All Events", icon: Moon },
];

const HIJRI_MONTHS_AR = [
  "محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
  "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة",
];

// Far enough ahead to reach every Hijri date once (a Hijri year is ~354 days).
const LOOKAHEAD_DAYS = 400;
const UPCOMING_WINDOW_DAYS = 90;

const DATE_LOCALES = { ms: "ms-MY", en: "en-GB", ar: "ar" };
const dateLocale = () => DATE_LOCALES[getCurrentLanguage()] || "en-GB";
const formatDate = (date, options) => date.toLocaleDateString(dateLocale(), options);

const countdownLabel = (days) =>
  days === 0
    ? translate("Today")
    : days === 1
      ? translate("Tomorrow")
      : translate("In {days} days").replace("{days}", days);

const byHijriDate = (a, b) =>
  a.hijrimonth !== b.hijrimonth ? a.hijrimonth - b.hijrimonth : a.hijriday - b.hijriday;

function CountdownChip({ days }) {
  if (days == null) return null;
  const tone =
    days === 0
      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
      : days <= 7
        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
        : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${tone}`}>
      {countdownLabel(days)}
    </span>
  );
}

function DateBlock({ date, highlight }) {
  return (
    <div
      className={`w-12 shrink-0 rounded-xl overflow-hidden text-center border ${
        highlight
          ? "border-amber-200 dark:border-amber-800"
          : "border-emerald-100 dark:border-emerald-900/50"
      }`}
    >
      <p
        className={`text-[9px] font-bold uppercase tracking-wider py-0.5 text-white ${
          highlight ? "bg-amber-500" : "bg-emerald-500"
        }`}
      >
        {formatDate(date, { weekday: "short" })}
      </p>
      <p className="text-lg font-extrabold leading-none pt-1 text-slate-800 dark:text-white">
        {date.getDate()}
      </p>
      <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 pb-1">
        {formatDate(date, { month: "short" })}
      </p>
    </div>
  );
}

// One event on a vertical timeline: date tile, title, Hijri date and countdown.
function TimelineItem({ item, onOpen }) {
  const { event, date, hijri, daysAway } = item;
  const isToday = daysAway === 0;
  return (
    <li className="relative pl-6">
      <span
        className={`absolute left-[3px] top-1/2 -translate-y-1/2 w-[11px] h-[11px] rounded-full ring-4 ring-white dark:ring-slate-800 ${
          isToday ? "bg-amber-500" : "bg-emerald-500"
        }`}
      />
      <button
        type="button"
        onClick={() => onOpen(item)}
        className={`w-full flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all hover:shadow-md active:scale-[0.99] ${
          isToday
            ? "bg-amber-50/70 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800"
            : "bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-emerald-200 dark:hover:border-emerald-800"
        }`}
      >
        <DateBlock date={date} highlight={isToday} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">
            {event.title}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <Moon className="w-3 h-3 text-emerald-500" />
              {hijri.day} {HIJRI_MONTHS[hijri.month - 1]}
            </span>
            <CountdownChip days={daysAway} />
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
      </button>
    </li>
  );
}

function Timeline({ items, onOpen }) {
  return (
    <ol className="relative space-y-2.5 before:absolute before:left-[8px] before:top-3 before:bottom-3 before:w-px before:bg-gradient-to-b before:from-emerald-200 before:via-emerald-100 before:to-transparent dark:before:from-emerald-800 dark:before:via-emerald-900">
      {items.map((item) => (
        <TimelineItem key={`${item.event.id}-${item.date.getTime()}`} item={item} onOpen={onOpen} />
      ))}
    </ol>
  );
}

function NextEventHero({ item, onOpen }) {
  const { event, date, hijri, daysAway } = item;
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="relative w-full overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 p-5 md:p-6 text-left text-white shadow-lg shadow-emerald-500/20 transition-transform active:scale-[0.99]"
    >
      <Moon className="absolute -right-8 -top-8 w-40 h-40 text-white/10 rotate-12" />
      <Sparkles className="absolute right-28 bottom-5 w-5 h-5 text-amber-200/40" />
      <Star className="absolute right-10 top-16 w-3 h-3 text-white/30 fill-white/30" />

      <div className="relative">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest">
          <Star className="w-3 h-3 text-amber-300 fill-amber-300" />
          {translate("Next Event")}
        </span>
        <h2 className="mt-3 text-lg md:text-xl font-bold leading-snug pr-4">{event.title}</h2>
        {event.description && (
          <p className="mt-1.5 text-sm text-emerald-50/90 line-clamp-2">{event.description}</p>
        )}

        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="space-y-1 text-xs text-emerald-50/95 min-w-0">
            <p className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              {formatDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5 shrink-0" />
              {hijri.day} {HIJRI_MONTHS[hijri.month - 1]} {hijri.year} AH
            </p>
          </div>
          <div className="shrink-0 rounded-2xl bg-white px-3.5 py-2 text-center text-emerald-700 shadow-md">
            {daysAway <= 1 ? (
              <p className="text-sm font-bold py-1.5">{countdownLabel(daysAway)}</p>
            ) : (
              <>
                <p className="text-2xl font-extrabold leading-none">{daysAway}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide">
                  {translate("days left")}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

function MonthLabel({ month, year }) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-100 dark:border-emerald-800 px-3 py-1">
        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {HIJRI_MONTHS[month - 1]} {year}
        </span>
        <span dir="rtl" lang="ar" className="text-xs text-emerald-600/70 dark:text-emerald-400/70">
          {HIJRI_MONTHS_AR[month - 1]}
        </span>
      </span>
      <span className="h-px flex-1 bg-slate-100 dark:bg-slate-700" />
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
        <Info className="w-7 h-7 text-emerald-300 dark:text-emerald-700" />
      </div>
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}

export default function IslamicCalendar() {
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedHijri, setSelectedHijri] = useState(null);
  const [dayEvents, setDayEvents] = useState([]);
  const [showEventDialog, setShowEventDialog] = useState(false);
  const [dialogData, setDialogData] = useState({ date: null, hijri: null, events: [] });
  const [viewMode, setViewMode] = useState("calendar");

  const { data: events = [], isLoading } =
    trpc.islamicEvent.getEventsByHijriYear.useQuery();

  const todayHijri = useMemo(() => getHijriDate(new Date()), []);

  // Next Gregorian date of every event, using the same Hijri conversion as the
  // grid so lists, countdowns and dots always agree.
  const occurrences = useMemo(() => {
    const today = new Date();
    const firstByHijri = new Map();
    for (let i = 0; i < LOOKAHEAD_DAYS; i++) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const hijri = getHijriDate(date);
      const key = `${hijri.month}-${hijri.day}`;
      if (!firstByHijri.has(key)) firstByHijri.set(key, { date, hijri, daysAway: i });
    }
    return events.map((event) => ({
      event,
      ...(firstByHijri.get(`${event.hijrimonth}-${event.hijriday}`) ?? {
        date: null,
        hijri: null,
        daysAway: null,
      }),
    }));
  }, [events]);

  const upcomingEvents = useMemo(
    () =>
      occurrences
        .filter((o) => o.daysAway != null && o.daysAway <= UPCOMING_WINDOW_DAYS)
        .sort((a, b) => a.daysAway - b.daysAway || byHijriDate(a.event, b.event)),
    [occurrences],
  );

  // Upcoming after the hero, grouped by the Hijri month they fall in.
  const upcomingGroups = useMemo(() => {
    const groups = [];
    upcomingEvents.slice(1).forEach((item) => {
      const key = `${item.hijri.year}-${item.hijri.month}`;
      const last = groups[groups.length - 1];
      if (last?.key === key) last.items.push(item);
      else groups.push({ key, month: item.hijri.month, year: item.hijri.year, items: [item] });
    });
    return groups;
  }, [upcomingEvents]);

  const allEventsByMonth = useMemo(() => {
    const groups = new Map();
    [...occurrences]
      .sort((a, b) => byHijriDate(a.event, b.event))
      .forEach((item) => {
        const month = item.event.hijrimonth;
        if (!groups.has(month)) groups.set(month, []);
        groups.get(month).push(item);
      });
    return [...groups.entries()].map(([month, items]) => ({ month, items }));
  }, [occurrences]);

  // Events from today to the end of this Gregorian month.
  const thisMonthEvents = useMemo(() => {
    const today = new Date();
    return occurrences
      .filter((o) => o.date && o.date.getMonth() === today.getMonth() && o.date.getFullYear() === today.getFullYear())
      .sort((a, b) => a.daysAway - b.daysAway);
  }, [occurrences]);

  const dialogDaysAway = useMemo(() => {
    if (!dialogData.date) return null;
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.round((dialogData.date - startOfToday) / 86400000);
  }, [dialogData.date]);

  const openDialog = (date, hijri, eventsForDialog) => {
    setDialogData({ date, hijri, events: eventsForDialog });
    setShowEventDialog(true);
  };

  const openEventDetail = ({ event, date, hijri }) => openDialog(date, hijri, [event]);

  const handleDateClick = (date, hijri, events) => {
    setSelectedDate(date);
    setSelectedHijri(hijri);
    setDayEvents(events);
    // Desktop opens the dialog; mobile shows the inline panel under the grid.
    if (events.length > 0 && window.matchMedia("(min-width: 768px)").matches) {
      openDialog(date, hijri, events);
    }
  };

  return (
    <div className="min-h-screen pb-24 md:pb-12">
      <BackNavigation title={translate("Islamic Calendar")} />

      <div className="max-w-7xl mx-auto px-4 space-y-4 lg:px-0">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-1.5 flex gap-1 shadow-sm">
          {TABS.map(({ value, label, icon: Icon }) => {
            const isActive = viewMode === value;
            return (
              <button
                key={value}
                onClick={() => setViewMode(value)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all active:scale-95 ${
                  isActive
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {translate(label)}
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-96 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
        ) : viewMode === "calendar" ? (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 xl:gap-6">
            <div className="xl:col-span-2 min-w-0">
              <HijriCalendar
                events={events}
                onDateClick={handleDateClick}
                selectedDate={selectedDate}
              />
              {selectedDate && (
                <div className="md:hidden mt-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-4 space-y-3" aria-live="polite">
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white">
                      {formatDate(selectedDate, {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    {selectedHijri && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {selectedHijri.day} {HIJRI_MONTHS[selectedHijri.month - 1]}{" "}
                        {selectedHijri.year} AH
                      </p>
                    )}
                  </div>
                  {dayEvents.length === 0 ? (
                    <p className="text-xs text-slate-400">{translate("No events on this day")}</p>
                  ) : (
                    dayEvents.map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden self-start xl:sticky xl:top-4">
              <div className="relative overflow-hidden px-4 py-4 bg-gradient-to-br from-emerald-50 via-white to-amber-50/60 dark:from-emerald-900/30 dark:via-slate-800 dark:to-slate-800 border-b border-slate-100 dark:border-slate-700">
                <Moon className="absolute -right-4 -top-4 w-20 h-20 text-emerald-500/10 rotate-12" />
                <div className="relative flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow-sm shadow-amber-500/30">
                    <Star className="w-5 h-5 text-white fill-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-white">
                      {translate("This Month's Events")}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(new Date(), { month: "long", year: "numeric" })}
                    </p>
                  </div>
                  {thisMonthEvents.length > 0 && (
                    <span className="min-w-[28px] h-7 px-2 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">
                      {thisMonthEvents.length}
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3 lg:p-4">
                {thisMonthEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-2">
                    <Info className="w-7 h-7 text-slate-200" />
                    <p className="text-xs text-slate-400">{translate("No more events this month")}</p>
                  </div>
                ) : (
                  <Timeline items={thisMonthEvents} onOpen={openEventDetail} />
                )}
              </div>
            </div>
          </div>
        ) : viewMode === "upcoming" ? (
          upcomingEvents.length === 0 ? (
            <EmptyState message={translate("No upcoming events in the next 3 months")} />
          ) : (
            <div className="grid lg:grid-cols-5 gap-4 items-start">
              <div className="lg:col-span-2 lg:sticky lg:top-4">
                <NextEventHero item={upcomingEvents[0]} onOpen={openEventDetail} />
              </div>
              {upcomingGroups.length > 0 && (
                <div className="lg:col-span-3 space-y-3">
                  {upcomingGroups.map((group) => (
                    <div key={group.key} className="space-y-2.5">
                      <MonthLabel month={group.month} year={group.year} />
                      <Timeline items={group.items} onOpen={openEventDetail} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        ) : events.length === 0 ? (
          <EmptyState message={translate("No events found")} />
        ) : (
          <div className="columns-1 md:columns-2 xl:columns-3 gap-4">
            {allEventsByMonth.map(({ month, items }) => {
              const isCurrent = month === todayHijri.month;
              return (
                <section
                  key={month}
                  className={`break-inside-avoid mb-4 rounded-2xl border shadow-sm overflow-hidden bg-white dark:bg-slate-800 ${
                    isCurrent
                      ? "border-emerald-300 dark:border-emerald-700 ring-2 ring-emerald-500/10"
                      : "border-slate-100 dark:border-slate-700"
                  }`}
                >
                  <header
                    className={`relative overflow-hidden flex items-center gap-3 px-4 py-3 ${
                      isCurrent
                        ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white"
                        : "bg-gradient-to-r from-emerald-50 to-white dark:from-emerald-900/30 dark:to-slate-800"
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-extrabold shrink-0 ${
                        isCurrent
                          ? "bg-white/20 text-white"
                          : "bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800"
                      }`}
                    >
                      {month}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-bold truncate ${isCurrent ? "" : "text-slate-800 dark:text-white"}`}>
                        {HIJRI_MONTHS[month - 1]}
                      </p>
                      <p className={`text-[11px] ${isCurrent ? "text-emerald-50" : "text-slate-500 dark:text-slate-400"}`}>
                        {isCurrent ? `${translate("This Month")} · ` : ""}
                        {translate("{count} events").replace("{count}", items.length)}
                      </p>
                    </div>
                    <span
                      dir="rtl"
                      lang="ar"
                      className={`text-base font-semibold shrink-0 ${isCurrent ? "text-white/80" : "text-emerald-600/60 dark:text-emerald-400/60"}`}
                    >
                      {HIJRI_MONTHS_AR[month - 1]}
                    </span>
                  </header>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                    {items.map((item) => (
                      <li key={item.event.id}>
                        <button
                          type="button"
                          onClick={() => openEventDetail(item)}
                          className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-emerald-50/50 dark:hover:bg-slate-700/50"
                        >
                          <span className="w-10 h-10 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-100 dark:border-emerald-800 flex items-center justify-center text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                            {item.event.hijriday}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">
                              {item.event.title}
                            </p>
                            {item.date && (
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                                  <Calendar className="w-3 h-3" />
                                  {formatDate(item.date, { day: "numeric", month: "short", year: "numeric" })}
                                </span>
                                <CountdownChip days={item.daysAway} />
                              </div>
                            )}
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showEventDialog} onOpenChange={setShowEventDialog}>
        <DialogContent className="max-w-lg w-[calc(100%-2rem)] max-h-[85vh] overflow-y-auto rounded-3xl p-0 gap-0 border-0 shadow-2xl bg-slate-50 dark:bg-slate-900 [&>button:last-child]:right-3 [&>button:last-child]:top-3 [&>button:last-child]:p-1.5 [&>button:last-child]:rounded-full [&>button:last-child]:bg-white/20 [&>button:last-child]:text-white [&>button:last-child]:opacity-100 [&>button:last-child]:hover:bg-white/30 [&>button:last-child]:focus:ring-white/60 [&>button:last-child]:focus:ring-offset-0">
          <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 px-5 pt-5 pb-6 text-white">
            <Moon className="absolute -right-8 -bottom-10 w-36 h-36 text-white/10 -rotate-12" />
            <Star className="absolute right-24 top-6 w-3 h-3 text-white/30 fill-white/30" />
            <Sparkles className="absolute right-12 bottom-6 w-4 h-4 text-amber-200/40" />

            <DialogTitle className="relative inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest">
              <Star className="w-3 h-3 text-amber-300 fill-amber-300" />
              {translate("Events")}
              {dialogData.events.length > 1 && ` · ${dialogData.events.length}`}
            </DialogTitle>

            {dialogData.date && (
              <div className="relative mt-4 flex items-center gap-4">
                <div className="w-16 shrink-0 rounded-2xl bg-white text-center shadow-lg shadow-emerald-900/20 overflow-hidden">
                  <p className="bg-amber-400 text-[10px] font-bold uppercase tracking-wider text-amber-950 py-0.5">
                    {formatDate(dialogData.date, { weekday: "short" })}
                  </p>
                  <p className="text-2xl font-extrabold leading-none pt-1.5 text-slate-800">
                    {dialogData.date.getDate()}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 pb-1.5">
                    {formatDate(dialogData.date, { month: "short" })}
                  </p>
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-base font-bold leading-snug">
                    {formatDate(dialogData.date, {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                  {dialogData.hijri && (
                    <p className="flex items-center gap-1.5 text-xs text-emerald-50/95">
                      <Moon className="w-3.5 h-3.5 shrink-0" />
                      {dialogData.hijri.day} {HIJRI_MONTHS[dialogData.hijri.month - 1]}{" "}
                      {dialogData.hijri.year} AH
                    </p>
                  )}
                  {dialogDaysAway != null && dialogDaysAway >= 0 && (
                    <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
                      {countdownLabel(dialogDaysAway)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="relative -mt-3 rounded-t-3xl bg-slate-50 dark:bg-slate-900 p-4 space-y-3">
            {dialogData.events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
