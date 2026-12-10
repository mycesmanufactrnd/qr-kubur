import { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { cn } from "@/lib/utils";
import { translate } from "@/utils/translations";

export const getHijriDate = (gregorianDate) => {
  const islamicEpoch = 1948440;
  const julianDay = Math.floor(gregorianDate.getTime() / 86400000) + 2440588;
  const islamicYear = Math.floor(((julianDay - islamicEpoch) * 30) / 10631) + 1;
  const temp = julianDay - Math.floor(((islamicYear - 1) * 10631) / 30) - islamicEpoch;
  const islamicMonth = Math.min(12, Math.ceil(temp / 29.5));
  const islamicDay = Math.ceil(temp - (islamicMonth - 1) * 29.5);
  
  return {
    year: islamicYear,
    month: islamicMonth,
    day: Math.max(1, islamicDay)
  };
};

const HIJRI_MONTHS = [
  'Muharram', 'Safar', 'Rabi\' al-Awwal', 'Rabi\' al-Thani',
  'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', 'Sha\'ban',
  'Ramadan', 'Shawwal', 'Dhul-Qi\'dah', 'Dhul-Hijjah'
];

export default function HijriCalendar({ events = [], onDateClick, selectedDate }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const hijriDate = useMemo(() => getHijriDate(currentDate), [currentDate]);
  
  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };
  
  const getFirstDayOfMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    return new Date(year, month, 1).getDay();
  };
  
  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };
  
  const goToday = () => {
    setCurrentDate(new Date());
  };
  
  const getEventsForDate = (day) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const hijri = getHijriDate(date);
    
    return events.filter(event => 
      event.hijrimonth === hijri.month && event.hijriday === hijri.day
    );
  };
  
  const renderDays = () => {
    const daysInMonth = getDaysInMonth();
    const firstDay = getFirstDayOfMonth();
    const days = [];
    
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} aria-hidden="true" />);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const dayEvents = getEventsForDate(day);
      const hijri = getHijriDate(date);
      const isToday = date.toDateString() === new Date().toDateString();
      const isSelected = selectedDate && date.toDateString() === selectedDate.toDateString();
      const hasEvents = dayEvents.length > 0;
      
      days.push(
        <button
          key={day}
          type="button"
          onClick={() => onDateClick?.(date, hijri, dayEvents)}
          aria-pressed={!!isSelected}
          aria-label={`${day} ${HIJRI_MONTHS[hijri.month - 1]} ${hijri.day}${hasEvents ? `, ${dayEvents.map(e => e.title).join(', ')}` : ''}`}
          className={cn(
            "aspect-square md:aspect-auto md:h-24 min-w-0 p-0.5 md:p-2 rounded-xl text-center transition-colors hover:bg-emerald-50 dark:hover:bg-slate-700 flex flex-col items-center justify-center md:justify-start gap-0.5 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
            hasEvents && "md:bg-gradient-to-br md:from-amber-50 md:to-orange-50 dark:md:from-slate-700 dark:md:to-slate-700",
            isSelected && "ring-2 ring-emerald-600 bg-emerald-50 dark:bg-slate-700"
          )}
        >
          <span className={cn(
            "flex items-center justify-center w-7 h-7 rounded-full text-sm font-semibold leading-none",
            isToday ? "bg-emerald-500 text-white" : "text-slate-700 dark:text-slate-200"
          )}>
            {day}
          </span>
          <span className="text-[10px] leading-none text-slate-500 dark:text-slate-400">
            {hijri.day}
          </span>
          
          {hasEvents && (
            <>
              <span className="flex gap-0.5 h-1.5 md:hidden" aria-hidden="true">
                {dayEvents.slice(0, 3).map((event, idx) => (
                  <span key={idx} className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                ))}
              </span>
              <span className="hidden md:block w-full space-y-0.5 mt-auto">
                <Badge className="text-[9px] px-1 py-0 h-4 w-full justify-center bg-emerald-100 text-emerald-700 border-emerald-200 pointer-events-none">
                  <span className="line-clamp-1">{dayEvents[0].title}</span>
                </Badge>
                {dayEvents.length > 1 && (
                  <span className="block text-[9px] text-slate-500">+{dayEvents.length - 1}</span>
                )}
              </span>
            </>
          )}
        </button>
      );
    }
    
    return days;
  };
  
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700 p-3 sm:p-4 md:p-6">
      <div className="flex items-center justify-between gap-2 mb-4 md:mb-6">
        <div className="min-w-0">
          <h3 className="text-lg md:text-xl font-bold text-slate-800 dark:text-white truncate">
            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </h3>
          <p className="text-sm text-emerald-600 flex items-center gap-2 mt-1">
            <Calendar className="w-4 h-4 shrink-0" />
            <span className="truncate">{HIJRI_MONTHS[hijriDate.month - 1]} {hijriDate.year} AH</span>
          </p>
        </div>
        <div className="flex gap-1.5 shrink-0">
          <Button variant="outline" size="sm" className="h-10 px-2.5 text-xs dark:bg-slate-800 dark:border-slate-600 dark:hover:bg-slate-700" onClick={goToday}>
            {translate("Today")}
          </Button>
          <Button variant="outline" size="icon" className="h-10 w-10 dark:bg-slate-800 dark:border-slate-600 dark:hover:bg-slate-700" onClick={previousMonth} aria-label={translate("Previous month")}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-10 w-10 dark:bg-slate-800 dark:border-slate-600 dark:hover:bg-slate-700" onClick={nextMonth} aria-label={translate("Next month")}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 gap-1 md:gap-2 mb-2 md:mb-3">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-[11px] md:text-xs font-semibold text-slate-500 py-1 md:p-2">
            {day}
          </div>
        ))}
      </div>
      
      <div className="grid grid-cols-7 gap-1 md:gap-2">
        {renderDays()}
      </div>
    </div>
  );
}
