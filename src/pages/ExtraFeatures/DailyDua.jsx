// @ts-nocheck
import { useEffect, useState } from "react";
import { Sun, Moon, Book } from "lucide-react";
import DuaCard from "@/components/DuaCard";
import BackNavigation from "@/components/BackNavigation";
import { translate } from "@/utils/translations";

const CATEGORIES = [
  { id: "all", label: "All", emoji: "✦" },
  { id: "daily-dua", label: "Daily", emoji: "🤲" },
  { id: "morning-dhikr", label: "Morning", emoji: "🌅" },
  { id: "evening-dhikr", label: "Evening", emoji: "🌙" },
  { id: "dhikr-after-salah", label: "After Salah", emoji: "🕌" },
  { id: "selected-dua", label: "Selected", emoji: "⭐" },
];

export default function DailyDua() {
  const [allDoa, setAllDoa] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    const files = [
      "/dua-dhikr/daily-dua.json",
      "/dua-dhikr/morning-dhikr.json",
      "/dua-dhikr/evening-dhikr.json",
      "/dua-dhikr/dhikr-after-salah.json",
      "/dua-dhikr/selected-dua.json",
    ];

    Promise.all(files.map((url) => fetch(url).then((r) => r.json())))
      .then((responses) => {
        setAllDoa(
          responses.flatMap((list, i) =>
            list.map((item) => ({
              ...item,
              group: files[i].replace("/dua-dhikr/", "").replace(".json", ""),
            })),
          ),
        );
      })
      .catch((e) => console.error("Failed to load du'a", e))
      .finally(() => setLoading(false));
  }, []);

  const filteredDoa =
    selectedCategory === "all"
      ? allDoa
      : allDoa.filter((d) => d.group === selectedCategory);

  const showMorning =
    selectedCategory === "all" || selectedCategory === "morning-dhikr";
  const showEvening =
    selectedCategory === "all" || selectedCategory === "evening-dhikr";
  const showVideos = showMorning || showEvening;

  const activeCat = CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="min-h-screen pb-12">
      <BackNavigation title={translate(`Daily Du'a & Dhikr`)} />

      <div className="relative mb-4 px-4 lg:px-0 lg:mb-6">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-3 shadow-lg overflow-x-auto scrollbar-hide">
          <div className="flex gap-2 w-max min-w-full">
            {CATEGORIES.map((c) => {
              const isActive = selectedCategory === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all active:scale-95 ${
                    isActive
                      ? "bg-emerald-500 text-white shadow-sm shadow-emerald-200"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>{c.emoji}</span>
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* lg+: the du'a become a card grid under full-width videos / header */}
      <div className="max-w-2xl mx-auto px-4 space-y-4 lg:max-w-none lg:px-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 xl:grid-cols-3">
        {showVideos && (
          <div
            className={`grid gap-3 ${showMorning && showEvening ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"} lg:col-span-full lg:grid-cols-2 lg:gap-4`}
          >
            {showMorning && (
              <div className="rounded-2xl overflow-hidden border border-amber-100 dark:border-amber-900/30 bg-white dark:bg-slate-800 shadow-sm">
                <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-100 dark:border-amber-900/30">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                    <Sun className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white leading-tight">
                      Morning Zikir
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Start your day with dhikr
                    </p>
                  </div>
                </div>
                <div
                  className="relative w-full"
                  style={{ paddingBottom: "56.25%" }}
                >
                  <iframe
                    className="absolute inset-0 w-full h-full"
                    src="https://www.youtube.com/embed/rCXxm_yVmkM"
                    title="Morning Zikir"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            {showEvening && (
              <div className="rounded-2xl overflow-hidden border border-indigo-100 dark:border-indigo-900/30 bg-white dark:bg-slate-800 shadow-sm">
                <div className="flex items-center gap-3 px-4 py-3 bg-indigo-50 dark:bg-indigo-900/20 border-b border-indigo-100 dark:border-indigo-900/30">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 flex items-center justify-center shrink-0">
                    <Moon className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white leading-tight">
                      Evening Zikir
                    </p>
                    <p className="text-[10px] text-slate-400">
                      End your day with remembrance
                    </p>
                  </div>
                </div>
                <div
                  className="relative w-full"
                  style={{ paddingBottom: "56.25%" }}
                >
                  <iframe
                    className="absolute inset-0 w-full h-full"
                    src="https://www.youtube.com/embed/uawK9NL9EPA"
                    title="Evening Zikir"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {!loading && filteredDoa.length > 0 && (
          <div className="flex items-center justify-between px-1 pt-2 lg:col-span-full">
            <div className="flex items-center gap-2">
              <span className="text-lg">{activeCat?.emoji}</span>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200 lg:text-base">
                {selectedCategory === "all" ? "All Du'a" : activeCat?.label}
              </p>
            </div>
            <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-300">
              {filteredDoa.length} du'a{filteredDoa.length !== 1 ? "s" : ""}
            </span>
          </div>
        )}

        {loading && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center py-16 gap-4 lg:col-span-full">
            <div className="w-8 h-8 border-[3px] border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400">Loading du'a...</p>
          </div>
        )}

        {!loading && filteredDoa.length === 0 && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center py-16 gap-3 lg:col-span-full">
            <Book className="w-10 h-10 text-slate-200" />
            <p className="text-sm text-slate-400">
              No du'a found in this category
            </p>
          </div>
        )}

        {!loading &&
          filteredDoa.map((dua, index) => (
            <DuaCard key={`${dua.group}-${index}`} dua={dua} />
          ))}
      </div>
    </div>
  );
}
