// @ts-nocheck
import { useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Calendar, Moon, Star, Info } from "lucide-react";
import HijriCalendar, { getHijriDate } from "@/components/calendar/HijriCalendar";
import EventCard from "@/components/calendar/EventCard";
import { HIJRI_MONTHS } from "@/utils/enums";
import { trpc } from "@/utils/trpc";
import BackNavigation from "@/components/BackNavigation";
import { translate } from "@/utils/translations";

const TABS = [
  { value: "calendar", label: "Calendar", icon: Calendar },
  { value: "upcoming", label: "Upcoming", icon: Star },
  { value: "all", label: "All Events", icon: Moon },
];

export default function IslamicCalendar() {
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedHijri, setSelectedHijri] = useState(null);
  const [dayEvents, setDayEvents] = useState([]);
  const [showEventDialog, setShowEventDialog] = useState(false);
  const [viewMode, setViewMode] = useState("calendar");

  const { data: events = [], isLoading } =
    trpc.islamicEvent.getEventsByHijriYear.useQuery();

  const upcomingEvents = useMemo(() => {
    const today = new Date();
    const currentHijriMonth =
      (Math.floor(
        ((today.getTime() / 86400000 + 2440588 - 1948440) * 30) / 10631,
      ) %
        12) +
      1;
    return events
      .filter((event) => {
        const monthDiff = event.hijrimonth - currentHijriMonth;
        return monthDiff >= 0 && monthDiff <= 2;
      })
      .sort((a, b) =>
        a.hijrimonth !== b.hijrimonth
          ? a.hijrimonth - b.hijrimonth
          : a.hijriday - b.hijriday,
      )
      .slice(0, 5);
  }, [events]);

  // Events from today to the end of this Gregorian month, matched with the
  // same Hijri conversion the grid uses so the list agrees with the dots.
  const thisMonthEvents = useMemo(() => {
    const today = new Date();
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const result = [];
    for (let day = today.getDate(); day <= lastDay; day++) {
      const date = new Date(today.getFullYear(), today.getMonth(), day);
      const hijri = getHijriDate(date);
      events
        .filter((e) => e.hijrimonth === hijri.month && e.hijriday === hijri.day)
        .forEach((event) => result.push({ event, date, hijri }));
    }
    return result;
  }, [events]);

  const handleDateClick = (date, hijri, events) => {
    setSelectedDate(date);
    setSelectedHijri(hijri);
    setDayEvents(events);
    // Desktop opens the dialog; mobile shows the inline panel under the grid.
    if (events.length > 0 && window.matchMedia("(min-width: 768px)").matches) {
      setShowEventDialog(true);
    }
  };

  return (
    <div className="min-h-screen pb-24 md:pb-12">
      <BackNavigation title={translate("Islamic Calendar")} />

      <div className="max-w-7xl mx-auto px-4 space-y-4">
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
                {label}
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 min-w-0">
              <HijriCalendar
                events={events}
                onDateClick={handleDateClick}
                selectedDate={selectedDate}
              />
              {selectedDate && (
                <div className="md:hidden mt-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-4 space-y-3" aria-live="polite">
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white">
                      {selectedDate.toLocaleDateString("en-US", {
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

            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                <Star className="w-4 h-4 text-amber-500" />
                <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
                  {translate("This Month's Events")}
                </p>
              </div>
              <div className="p-3">
                {thisMonthEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-2">
                    <Info className="w-7 h-7 text-slate-200" />
                    <p className="text-xs text-slate-400">{translate("No more events this month")}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {thisMonthEvents.map(({ event, date, hijri }) => (
                      <EventCard
                        key={`${event.id}-${date.getDate()}`}
                        event={event}
                        compact
                        dateLabel={`${date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ${hijri.day} ${HIJRI_MONTHS[hijri.month - 1]}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : viewMode === "upcoming" ? (
          upcomingEvents.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center py-16 gap-3">
              <Info className="w-10 h-10 text-slate-200 dark:text-slate-600" />
              <p className="text-sm text-slate-400">
                No upcoming events in the next 3 months
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
              {upcomingEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )
        ) : events.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center py-16 gap-3">
            <Info className="w-10 h-10 text-slate-200 dark:text-slate-600" />
            <p className="text-sm text-slate-400 mb-1">No events found</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {events
              .sort((a, b) =>
                a.hijrimonth !== b.hijrimonth
                  ? a.hijrimonth - b.hijrimonth
                  : a.hijriday - b.hijriday,
              )
              .map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
          </div>
        )}
      </div>

      <Dialog open={showEventDialog} onOpenChange={setShowEventDialog}>
        <DialogContent className="max-w-lg w-[calc(100%-2rem)] max-h-[85vh] overflow-y-auto rounded-2xl p-0 border-0 shadow-2xl bg-white dark:bg-slate-800">
          <div className="px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-700">
            <DialogTitle className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-2">
              Events
            </DialogTitle>
            <div className="flex items-start gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">
                  {selectedDate?.toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                {selectedHijri && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedHijri.day} {HIJRI_MONTHS[selectedHijri.month - 1]}{" "}
                    {selectedHijri.year} AH
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="p-4 space-y-3">
            {dayEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
