// @ts-nocheck
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

import { trpc } from "@/utils/trpc";
import { getCurrentLanguage, translate } from "@/utils/translations";
import { SURAH_DATA, SURAH_LIST, RECITERS } from "@/utils/enums";
import { useAudioPlayer } from "@/providers/AudioPlayerProvider";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import BackNavigation from "@/components/BackNavigation";
import TahlilPage from "@/pages/User/Tahlil/TahlilPage";
import DoaTahlilPage from "@/pages/User/Tahlil/DoaTahlilPage";
import TalqinPage from "@/pages/User/Tahlil/TalqinPage";

const TABS = [
  { value: "tahlil", label: "Tahlil" },
  { value: "doa", label: "Doa Tahlil" },
  { value: "talqin", label: "Talqin" },
  { value: "surah", label: "Surah" },
];


function Section({ title, accent = "emerald", className = "", children }) {
  const colors = {
    emerald: "text-emerald-600",
    violet: "text-violet-600",
    amber: "text-amber-500",
  };

  return (
    <div className={`bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden ${className}`}>
      {title && (
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
          <p
            className={`text-[11px] font-semibold uppercase tracking-widest ${colors[accent]}`}
          >
            {title}
          </p>
        </div>
      )}

      <div className="p-4">{children}</div>
    </div>
  );
}

export default function SurahPage() {
  const [activeTab, setActiveTab] = useState("tahlil");
  const [surahId, setSurahId] = useState(36);
  const [reciterId, setReciterId] = useState(1);

  const { track, isPlaying, currentTime, duration, playTrack, togglePlay } =
    useAudioPlayer();

  const surah = SURAH_DATA[surahId];
  const surahAudio = surah?.audio?.[reciterId];
  const surahLabel =
    SURAH_LIST.find((s) => s.id === surahId)?.label || `Surah ${surahId}`;

  const trackId = `${surahId}-${reciterId}`;
  const isCurrentTrack = track?.id === trackId;
  const isCurrentTrackPlaying = isCurrentTrack && isPlaying;
  const progress =
    isCurrentTrack && duration > 0 ? (currentTime / duration) * 100 : 0;

  let lang = getCurrentLanguage() === "ms" ? "en" : getCurrentLanguage();

  const surahQuery = trpc.surah.getSurah.useQuery({
    surahId,
    lang,
  });

  useEffect(() => {
    if (!SURAH_DATA[surahId]?.audio?.[reciterId]) {
      setReciterId(1);
    }
  }, [surahId]);

  const handlePlayPause = () => {
    if (!surahAudio) return;
    if (isCurrentTrack) {
      togglePlay();
    } else {
      playTrack({
        id: trackId,
        title: surahLabel,
        subtitle: surahAudio.reciter,
        url: surahAudio.url,
      });
    }
  };

  return (
    <div className="min-h-screen pb-10 bg-slate-50 dark:bg-slate-900">
      <BackNavigation title={translate("Surah, Doa & Tahlil")} />

      {/* xl+: a left rail (tab list; for Surah also the Qari player, sticky) beside the reading
          column. Below xl this is the old single column (lg only widens it to the content area). */}
      <div className="max-w-2xl mx-auto px-2 space-y-4 lg:max-w-none lg:px-0 xl:grid xl:grid-cols-[17rem_minmax(0,1fr)] xl:grid-rows-[auto_1fr] xl:gap-x-8 xl:gap-y-4 xl:space-y-0 xl:items-start">
        {/* TABS */}
        {/* xl: the rail is sticky except on the Surah tab, where the sticky Qari panel below it
            would otherwise slide over it (both pin at top-4 in the same column) */}
        <div
          className={`
          bg-white
          dark:bg-slate-800
          rounded-2xl
          shadow-sm
          border
          border-slate-100
          dark:border-slate-700
          p-1.5
          flex
          gap-1
          xl:col-start-1
          xl:row-start-1
          ${activeTab === "surah" ? "" : "xl:sticky xl:top-4"}
          xl:flex-col
          xl:p-2
        `}
        >
          {TABS.map(({ value, label }) => {
            const isActive = activeTab === value;

            return (
              <button
                key={value}
                onClick={() => setActiveTab(value)}
                className={`
                  flex-1
                  flex
                  items-center
                  justify-center
                  py-2.5
                  rounded-xl
                  text-xs
                  font-semibold
                  transition-all
                  xl:flex-none
                  xl:justify-start
                  xl:px-4
                  xl:py-3
                  xl:text-sm
                  ${
                    isActive
                      ? "bg-emerald-500 text-white shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }
                `}
              >
                {translate(label)}
              </button>
            );
          })}

          {/* xl+: the closing du'a moves up into the rail (the footer below hides there) */}
          <p className="hidden xl:block mt-2 border-t border-slate-100 dark:border-slate-700 px-3 pt-3 pb-1 text-xs leading-relaxed text-slate-400 dark:text-slate-500">
            {translate("May the reward of this recitation reach the deceased")} 🤲
          </p>
        </div>

        {/* SURAH */}
        {activeTab === "surah" && (
          <div className="space-y-4 xl:contents xl:space-y-0">
            <Section
              title={translate("Select Qari")}
              accent="emerald"
              className="xl:col-start-1 xl:row-start-2 xl:sticky xl:top-4"
            >
              <div className="space-y-3">
                <Select
                  value={String(reciterId)}
                  onValueChange={(v) => setReciterId(Number(v))}
                >
                  <SelectTrigger
                    className="
                    h-11
                    rounded-xl
                    border-slate-200
                    dark:border-slate-600
                    bg-slate-50
                    dark:bg-slate-700
                    dark:text-slate-200
                    text-sm
                  "
                  >
                    <SelectValue placeholder={translate("Select Qari")} />
                  </SelectTrigger>

                  <SelectContent>
                    {RECITERS.map((r) => (
                      <SelectItem key={r.id} value={String(r.id)}>
                        {r.reciter}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {surahAudio && (
                  <div
                    className="
                    bg-slate-50
                    dark:bg-slate-700
                    rounded-xl
                    border
                    border-slate-100
                    dark:border-slate-600
                    p-3
                    space-y-2
                  "
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handlePlayPause}
                        className="w-11 h-11 shrink-0 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm lg:transition-colors lg:hover:bg-emerald-600"
                      >
                        {isCurrentTrackPlaying ? (
                          <Pause className="w-5 h-5" />
                        ) : (
                          <Play className="w-5 h-5 ml-0.5" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {surahLabel}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {surahAudio.reciter}
                        </p>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-600 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <p className="text-[11px] text-slate-400 dark:text-slate-500">
                      {translate(
                        "Playback continues in the background and when you switch pages.",
                      )}
                    </p>
                  </div>
                )}
              </div>
            </Section>

            <Section
              title={translate("Surah")}
              accent="emerald"
              className="xl:col-start-2 xl:row-start-1 xl:row-span-2"
            >
              <div className="space-y-4">
                <Select
                  value={String(surahId)}
                  onValueChange={(v) => setSurahId(Number(v))}
                >
                  <SelectTrigger
                    className="
                    h-11
                    rounded-xl
                    border-slate-200
                    dark:border-slate-600
                    bg-slate-50
                    dark:bg-slate-700
                    dark:text-slate-200
                    text-sm
                  "
                  >
                    <SelectValue placeholder="Pilih Surah" />
                  </SelectTrigger>

                  <SelectContent>
                    {SURAH_LIST.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {surahQuery.data && (
                  <div className="space-y-1">
                    <h2
                      className="
                      text-center
                      text-base
                      font-bold
                      lg:text-lg
                      text-slate-800
                      dark:text-slate-200
                      pb-2
                      border-b
                      border-slate-100
                      dark:border-slate-700
                    "
                    >
                      {surahQuery.data.transliteration}
                    </h2>

                    <div className="space-y-5 pt-3 lg:px-2">
                      {surahQuery.data.verses.map((v, idx) => (
                        <div key={v.id} className="space-y-2">
                          <div className="flex justify-end">
                            <span
                              className="
                                w-6
                                h-6
                                flex
                                items-center
                                justify-center
                                rounded-full
                                bg-emerald-50
                                dark:bg-emerald-900/20
                                border
                                border-emerald-100
                                dark:border-emerald-800
                                text-[10px]
                                font-bold
                                text-emerald-600
                                dark:text-emerald-400
                              "
                            >
                              {idx + 1}
                            </span>
                          </div>

                          <p
                            dir="rtl"
                            className="
                                text-right
                                text-2xl
                                leading-loose
                                lg:text-3xl
                                text-slate-800
                                dark:text-slate-100
                                font-arabic
                              "
                          >
                            {v.text}
                          </p>

                          <p
                            className="
                              text-sm
                              text-slate-500
                              dark:text-slate-400
                              leading-relaxed
                              lg:text-[15px]
                            "
                          >
                            {v.translation}
                          </p>

                          {idx < surahQuery.data.verses.length - 1 && (
                            <div
                              className="
                                h-px
                                bg-slate-100
                                dark:bg-slate-700
                                mt-3
                              "
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Section>
          </div>
        )}

        {/* TAHLIL / DOA TAHLIL / TALQIN — text pages in pages/User/Tahlil/ */}
        {activeTab === "tahlil" && <TahlilPage />}
        {activeTab === "doa" && <DoaTahlilPage />}
        {activeTab === "talqin" && <TalqinPage />}

        {/* FOOTER */}
        <p
          className="
          text-center
          text-slate-400
          dark:text-slate-500
          text-xs
          pb-2
          xl:hidden
        "
        >
          {translate("May the reward of this recitation reach the deceased")} 🤲
        </p>
      </div>
    </div>
  );
}
