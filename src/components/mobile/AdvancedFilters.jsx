import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { X, Filter, RotateCcw, Check } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { translate } from "@/utils/translations";
import { useLocationContext } from "@/providers/LocationProvider";
import { Button } from "@/components/ui/button";

/**
 * parameter example:
 * [
 *   { label: "Name", type: "text", searchColumn: "name" },
 *   { label: "State", type: "select", searchColumn: "state", options: STATES_MY.map(s => ({ id: s, name: s })) },
 *   { label: "Organisation", type: "select", searchColumn: "organisationId", options: [{ id: 1, name: "Org 1" }] }
 * ]
 */

export default function AdvancedFilters({ parameter, onApplyFilter, storageKey }) {
  const { userState } = useLocationContext();
  const routerLocation = useLocation();
  const persistKey = `advancedFilters:${storageKey || routerLocation.pathname}`;
  const [open, setOpen] = useState(false);
  const touchStartYRef = useRef(0);
  const movedRef = useRef(false);
  const blockClickUntilRef = useRef(0);
  const hasRestoredRef = useRef(false);

  const [filterValues, setFilterValues] = useState(() => {
    const defaults = parameter.reduce((acc, curr) => { acc[curr.searchColumn] = ""; return acc; }, {});
    try {
      const saved = sessionStorage.getItem(persistKey);
      if (saved) return { ...defaults, ...JSON.parse(saved) };
    } catch {
      // ignore malformed/unavailable storage
    }
    return defaults;
  });

  const activeCount = Object.values(filterValues).filter(v => v !== "" && v !== false).length;

  // Filters were restored from a previous visit to this page (e.g. the user
  // opened a detail page and navigated back) — re-apply them once so the
  // underlying list reflects the same filters without the sheet being reopened.
  useEffect(() => {
    if (hasRestoredRef.current) return;
    hasRestoredRef.current = true;
    if (activeCount > 0) onApplyFilter(filterValues);
  }, []);

  const handleChange = (column, value) => {
    setFilterValues(prev => ({ ...prev, [column]: value }));
  };

  const handleApply = () => {
    onApplyFilter(filterValues);
    try {
      sessionStorage.setItem(persistKey, JSON.stringify(filterValues));
    } catch {
      // ignore storage write failures (e.g. private mode quota)
    }
    setOpen(false);
  };

  const handleClear = () => {
    setFilterValues(
      Object.keys(filterValues).reduce((acc, key) => {
        acc[key] = key === "state" ? userState || "" : "";
        return acc;
      }, {})
    );
  };

  const handleFilterTouchStart = (e) => {
    touchStartYRef.current = e.touches[0].clientY;
    movedRef.current = false;
  };

  const handleFilterTouchMove = (e) => {
    const deltaY = Math.abs(e.touches[0].clientY - touchStartYRef.current);
    if (deltaY > 6) {
      movedRef.current = true;
    }
  };

  const handleFilterTouchEnd = () => {
    if (movedRef.current) {
      blockClickUntilRef.current = Date.now() + 500;
    }
  };

  const handleOpenFilter = () => {
    if (Date.now() < blockClickUntilRef.current) return;
    setOpen(true);
  };

  // Escape closes it (desktop keyboards; harmless on phones)
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <Button
        data-ptr-ignore="true"
        onTouchStart={handleFilterTouchStart}
        onTouchMove={handleFilterTouchMove}
        onTouchEnd={handleFilterTouchEnd}
        onClick={handleOpenFilter}
        className={`relative flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all active:scale-95 shadow-sm lg:hover:bg-emerald-600 ${
          activeCount > 0
            ? 'bg-emerald-500 text-white shadow-emerald-200'
            : 'bg-emerald-500 border border-slate-200 text-white'
        }`}
      >
        <Filter className="w-3.5 h-3.5" />
        {translate("Filter")}
        {activeCount > 0 && (
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white text-emerald-600 text-[11px] font-bold">
            {activeCount}
          </span>
        )}
      </Button>

      {open && (
        <div
          data-ptr-ignore="true"
          className="fixed inset-0 bg-black/60 z-[1001] backdrop-blur-md"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Phones: a bottom sheet. lg+: a centred dialog (fields in two columns, buttons on the right). */}
      <div
        data-ptr-ignore="true"
        className={`fixed bottom-0 left-0 w-full z-[1002] transform transition-transform duration-300 ease-out lg:bottom-auto lg:top-1/2 lg:left-1/2 lg:w-[min(36rem,calc(100vw-4rem))] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:transition-[opacity,transform,visibility] lg:duration-200 ${
          open
            ? "translate-y-0 lg:scale-100 lg:opacity-100"
            : "translate-y-full lg:invisible lg:scale-95 lg:opacity-0"
        }`}
      >
        <div className="bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl max-h-[80vh] flex flex-col lg:rounded-3xl lg:ring-1 lg:ring-black/5 dark:lg:ring-white/10">

          <div className="flex justify-center pt-3 pb-1 shrink-0 lg:hidden">
            <div className="w-10 h-1 bg-slate-200 dark:bg-slate-700 rounded-full" />
          </div>

          <div className="flex items-center justify-between px-5 py-3 shrink-0 lg:px-6 lg:pt-5 lg:pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">{translate("Advanced Filter")}</h3>
              {activeCount > 0 && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">{activeCount} {translate("active filters")}</p>
              )}
            </div>
            <button
              onClick={() => setOpen(false)}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full h-px bg-slate-100 dark:bg-slate-700 shrink-0" />

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 lg:px-6 lg:py-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-4 lg:gap-y-4 lg:content-start">
            {parameter.map((p) => (
              <div key={p.searchColumn} className={`space-y-1.5 ${p.type === "checkbox" ? "lg:col-span-2" : ""}`}>
                <label className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  {translate(p.label)}
                </label>

                {p.type === "text" && (
                  <Input
                    placeholder={translate(p.label)}
                    value={filterValues[p.searchColumn]}
                    onChange={e =>
                      handleChange(
                        p.searchColumn,
                        p.format ? p.format(e.target.value) : e.target.value,
                      )
                    }
                    className="h-11 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
                  />
                )}

                {p.type === "select" && (
                  <Select
                    value={filterValues[p.searchColumn]}
                    onValueChange={value => handleChange(p.searchColumn, value)}
                  >
                    <SelectTrigger className="h-11 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm dark:text-slate-200">
                      <SelectValue placeholder={translate(p.label)} />
                    </SelectTrigger>
                    <SelectContent className="z-[1010]">
                      {p.options?.map(opt => (
                        <SelectItem key={opt.id} value={opt.id.toString()}>
                          {opt.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {p.type === "date" && (
                  <Input
                    type="date"
                    value={filterValues[p.searchColumn]}
                    onChange={e => handleChange(p.searchColumn, e.target.value)}
                    className="h-11 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm dark:text-slate-200"
                  />
                )}

                {p.type === "checkbox" && (
                  <Button
                    type="button"
                    onClick={() => handleChange(p.searchColumn, !filterValues[p.searchColumn])}
                    className={`flex items-center gap-3 w-full p-3.5 rounded-xl border text-sm font-medium shadow-none transition-all ${
                      filterValues[p.searchColumn]
                        ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 focus:bg-emerald-50 dark:focus:bg-emerald-900/20 focus-visible:bg-emerald-50 dark:focus-visible:bg-emerald-900/20 active:bg-emerald-50 dark:active:bg-emerald-900/20'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 focus:bg-slate-50 dark:focus:bg-slate-800 focus-visible:bg-slate-50 dark:focus-visible:bg-slate-800 active:bg-slate-50 dark:active:bg-slate-800'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      filterValues[p.searchColumn]
                        ? 'border-emerald-500 bg-emerald-500'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}>
                      {filterValues[p.searchColumn] && <Check className="w-3 h-3 text-white" />}
                    </div>
                    {translate(p.label)}
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="shrink-0 px-5 pb-6 pt-3 flex gap-3 lg:px-6 lg:pb-5 lg:pt-4 lg:justify-between lg:border-t lg:border-slate-100 dark:lg:border-slate-700">
            <Button
              type="button"
              onClick={handleClear}
              className="flex items-center justify-center gap-2 h-12 px-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-sm font-semibold active:opacity-75 transition-opacity lg:h-11 lg:rounded-xl lg:shadow-none lg:hover:bg-slate-100 dark:lg:hover:bg-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {translate("Clear")}
            </Button>
            <Button
              type="button"
              onClick={handleApply}
              className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white text-sm font-semibold shadow-lg shadow-emerald-200/50 dark:shadow-emerald-900/30 active:opacity-80 transition-all lg:flex-none lg:h-11 lg:min-w-[10rem] lg:px-8 lg:rounded-xl lg:shadow-md lg:hover:brightness-110"
            >
              {translate("Apply Filter")}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
