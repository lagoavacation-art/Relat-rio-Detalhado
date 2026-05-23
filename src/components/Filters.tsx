import React from "react";
import { Filter, RotateCcw, Calendar, UserCheck, ShieldAlert } from "lucide-react";
import { FilterState } from "../types";
import { formatMonthYear, toSortKey } from "../utils/dashboardCalc";

interface FiltersProps {
  filters: FilterState;
  onFilterChange: (newFilters: FilterState) => void;
  availableMonths: string[]; // "MM/YYYY" format
  availableSdrs: string[];
  availableClosers: string[];
}

export default function Filters({
  filters,
  onFilterChange,
  availableMonths,
  availableSdrs,
  availableClosers
}: FiltersProps) {
  // Translate available months MM/YYYY to sort keys YYYY-MM
  const sortedSortKeys = availableMonths
    .map(m => toSortKey(m))
    .sort((a, b) => a.localeCompare(b));

  const handlePeriodStartChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({
      ...filters,
      periodStart: e.target.value
    });
  };

  const handlePeriodEndChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({
      ...filters,
      periodEnd: e.target.value
    });
  };

  const handleSdrChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({
      ...filters,
      sdr: e.target.value
    });
  };

  const handleCloserChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({
      ...filters,
      closer: e.target.value
    });
  };

  const handleReset = () => {
    onFilterChange({
      periodStart: sortedSortKeys[0] || "",
      periodEnd: sortedSortKeys[sortedSortKeys.length - 1] || "",
      sdr: "all",
      closer: "all"
    });
  };

  // Convert sort key YYYY-MM into readable format
  const renderReadable = (key: string) => {
    if (!key) return "";
    const [y, m] = key.split('-');
    return formatMonthYear(`${m}/${y}`);
  };

  return (
    <div 
      className="bg-[#0a1024]/85 border border-blue-900/20 rounded-2xl p-3 px-4 shadow-[0_4px_24px_rgba(0,0,0,0.3)] backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4 w-full font-sans mb-1" 
      id="filters-panel"
    >
      {/* Label section */}
      <div className="flex items-center justify-between md:justify-start gap-4 shrink-0 pb-2 md:pb-0 border-b border-blue-950/20 md:border-b-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-500/10 text-cyan-400">
            <Filter className="w-4 h-4" />
          </div>
          <div>
            <span className="text-white text-xs font-bold uppercase tracking-wider block leading-tight">Filtros</span>
            <span className="text-[9px] text-slate-500 font-mono">RESERVAS NORMAnS</span>
          </div>
        </div>
        
        <button
          onClick={handleReset}
          className="md:hidden p-1 px-2 rounded-lg text-[10px] text-slate-400 hover:text-white hover:bg-slate-800/40 border border-slate-800/30 transition-all flex items-center gap-1 cursor-pointer font-medium"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Limpar</span>
        </button>
      </div>

      {/* Selects Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 flex-1 min-w-0">
        {/* De Mês Filter */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 leading-none">
            <Calendar className="w-3 h-3 text-blue-400 shrink-0" />
            <span>Mês Inicial (De)</span>
          </label>
          <div className="relative">
            <select
              value={filters.periodStart}
              onChange={handlePeriodStartChange}
              id="filter-period-start"
              className="w-full bg-[#050B18] border border-blue-900/25 text-slate-300 text-xs rounded-xl p-1.5 px-2.5 outline-none focus:border-cyan-400 focus:text-white cursor-pointer transition-colors appearance-none"
            >
              {sortedSortKeys.map(key => (
                <option key={`start-${key}`} value={key}>
                  {renderReadable(key)}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
              <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Até Mês Filter */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 leading-none">
            <Calendar className="w-3 h-3 text-blue-400 shrink-0" />
            <span>Mês Final (Até)</span>
          </label>
          <div className="relative">
            <select
              value={filters.periodEnd}
              onChange={handlePeriodEndChange}
              id="filter-period-end"
              className="w-full bg-[#050B18] border border-blue-900/25 text-slate-300 text-xs rounded-xl p-1.5 px-2.5 outline-none focus:border-cyan-400 focus:text-white cursor-pointer transition-colors appearance-none"
            >
              {[...sortedSortKeys].map(key => {
                const isBeforeStart = key < filters.periodStart;
                return (
                  <option key={`end-${key}`} value={key} disabled={isBeforeStart}>
                    {renderReadable(key)} {isBeforeStart ? "(Inválido)" : ""}
                  </option>
                );
              })}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
              <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>
        </div>

        {/* SDR Filter */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 leading-none">
            <UserCheck className="w-3 h-3 text-cyan-400 shrink-0" />
            <span>SDR</span>
          </label>
          <div className="relative">
            <select
              value={filters.sdr}
              onChange={handleSdrChange}
              id="filter-sdr"
              className="w-full bg-[#050B18] border border-blue-900/25 text-slate-300 text-xs rounded-xl p-1.5 px-2.5 outline-none focus:border-cyan-400 focus:text-white cursor-pointer transition-colors appearance-none text-ellipsis"
            >
              <option value="all">SDRs: Todos</option>
              {availableSdrs.map(sdr => (
                <option key={sdr} value={sdr}>
                  {sdr}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
              <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Closer Filter */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 leading-none">
            <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>Closer</span>
          </label>
          <div className="relative">
            <select
              value={filters.closer}
              onChange={handleCloserChange}
              id="filter-closer"
              className="w-full bg-[#050B18] border border-blue-900/25 text-slate-300 text-xs rounded-xl p-1.5 px-2.5 outline-none focus:border-cyan-400 focus:text-white cursor-pointer transition-colors appearance-none text-ellipsis"
            >
              <option value="all">Closers: Todos</option>
              {availableClosers.map(closer => (
                <option key={closer} value={closer}>
                  {closer}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
              <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={handleReset}
        className="hidden md:flex p-2 px-3 rounded-xl text-[11px] text-slate-400 hover:text-white hover:bg-slate-800/40 border border-slate-800/30 transition-all items-center gap-1 cursor-pointer font-bold shrink-0 self-end md:self-auto h-[28px]"
        title="Resetar todos os filtros"
      >
        <RotateCcw className="w-3 h-3" />
        <span>Limpar Filtros</span>
      </button>
    </div>
  );
}
