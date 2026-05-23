import { useState } from "react";
import { MonthlySeries, LeaderboardItem } from "../types";
import { TrendingUp, Award, Calendar, DollarSign, Tag, Info, ListFilter, Users, Circle } from "lucide-react";

interface DashboardChartsProps {
  monthlySeries: MonthlySeries[];
  sdrLeaderboard: LeaderboardItem[];
  closerLeaderboard: LeaderboardItem[];
  activeSdrFilter: string;
  activeCloserFilter: string;
  onSelectSdr: (sdr: string) => void;
  onSelectCloser: (closer: string) => void;
}

export default function DashboardCharts({
  monthlySeries,
  sdrLeaderboard,
  closerLeaderboard,
  activeSdrFilter,
  activeCloserFilter,
  onSelectSdr,
  onSelectCloser
}: DashboardChartsProps) {
  const [hoveredMonthIndex, setHoveredMonthIndex] = useState<number | null>(null);

  // Formatting utilities
  const formatBRL = (val: number) => {
    return Number(val).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  };

  const formatBRLCompact = (val: number) => {
    if (val >= 1000000) {
      return `R$ ${(val / 1000000).toFixed(1).replace(".", ",")}M`;
    }
    if (val >= 1000) {
      return `R$ ${(val / 1000).toFixed(0)}mil`;
    }
    return `R$ ${val}`;
  };

  // Find max values for chart scaling
  const maxReservas = Math.max(...monthlySeries.map(m => m.reservas), 10);
  const maxReceita = Math.max(...monthlySeries.map(m => m.receita), 10000);
  const maxTicket = Math.max(...monthlySeries.map(m => m.ticketMedio), 1000);

  // Find top SDR/Closer revenues to scale progress bars
  const maxSdrRevenue = Math.max(...sdrLeaderboard.map(s => s.receita), 1);
  const maxCloserRevenue = Math.max(...closerLeaderboard.map(c => c.receita), 1);

  // SVG Chart Dimensions
  const svgWidth = 800;
  const svgHeight = 240;
  const paddingX = 50;
  const paddingY = 30;
  const chartWidth = svgWidth - paddingX * 2;
  const chartHeight = svgHeight - paddingY * 2;

  // Compute SVG Layout Coordinates
  const stepX = monthlySeries.length > 1 ? chartWidth / (monthlySeries.length - 1) : chartWidth;
  
  // Custom interactive tooltip month
  const activeMonth = hoveredMonthIndex !== null ? monthlySeries[hoveredMonthIndex] : (monthlySeries[monthlySeries.length - 1] || null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 font-sans" id="analytics-grid">
      
      {/* 1. Evolução Mensal - Combination Chart (Left - spans 6 cols on large screens) */}
      <div 
        id="chart-evolucao"
        className="lg:col-span-6 bg-[#0a1024]/85 border border-blue-900/20 rounded-2xl p-5 shadow-[0_4px_30px_rgba(0,0,0,0.3)] flex flex-col justify-between backdrop-blur-md relative overflow-hidden group hover:border-blue-500/10 transition-all duration-300"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-cyan-400">
              <TrendingUp className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-white font-bold text-sm tracking-wide">Evolução Mensal</h3>
              <p className="text-[10px] text-slate-400 font-medium">Reservas normais finalizadas, receita consolidada e ticket médio</p>
            </div>
          </div>

          {/* Legends */}
          <div className="flex items-center gap-4 flex-wrap text-[10px] font-mono leading-none">
            <div className="flex items-center gap-1.5 text-blue-400 font-semibold select-none">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 shrink-0 block" />
              <span>Reservas</span>
            </div>
            <div className="flex items-center gap-1.5 text-cyan-400 font-semibold select-none">
              <span className="w-3 h-0.5 bg-cyan-400 shrink-0 block" />
              <span>Receita (R$)</span>
            </div>
            <div className="flex items-center gap-1.5 text-indigo-400 font-medium select-none">
              <span className="w-3 h-0.5 border-t border-dashed border-indigo-400 shrink-0 block" />
              <span>Ticket Médio (R$)</span>
            </div>
          </div>
        </div>

        {/* Dynamic SVG Drawing */}
        <div className="relative flex-1 min-h-[220px] w-full mt-2 select-none">
          {monthlySeries.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 text-xs gap-2">
              <Info className="w-5 h-5 text-slate-600 animate-pulse" />
              <span>Sem registros no período para plotar.</span>
            </div>
          ) : (
            <div className="w-full h-full">
              <svg 
                viewBox={`0 0 ${svgWidth} ${svgHeight}`} 
                className="w-full min-w-0 h-auto font-sans text-[9px] text-slate-400 font-mono"
              >
                {/* Horizontal Gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                  const y = paddingY + chartHeight * (1 - ratio);
                  return (
                    <g key={`grid-${idx}`}>
                      <line 
                        x1={paddingX} 
                        y1={y} 
                        x2={svgWidth - paddingX} 
                        y2={y} 
                        stroke="#1e293b" 
                        strokeWidth="0.5" 
                        strokeDasharray={idx === 4 ? "0" : "3 3"} 
                      />
                      {/* Left Grid Axis: Reservas quantity (e.g. 0 to maxReservas) */}
                      <text x={paddingX - 8} y={y + 3} textAnchor="end" fill="#64748b" className="font-semibold text-[8.5px]">
                        {Math.round(maxReservas * ratio)}
                      </text>
                      {/* Right Grid Axis: Receita in currency */}
                      <text x={svgWidth - paddingX + 8} y={y + 3} textAnchor="start" fill="#475569" className="font-semibold text-[8px]">
                        {formatBRLCompact(maxReceita * ratio)}
                      </text>
                    </g>
                  );
                })}

                {/* Draw Columns for Reservas (Bar Chart) */}
                {monthlySeries.map((d, idx) => {
                  const x = paddingX + idx * stepX;
                  const ratio = d.reservas / maxReservas;
                  const barH = chartHeight * ratio;
                  const barW = Math.max(10, Math.min(28, stepX * 0.45));
                  const y = paddingY + chartHeight - barH;
                  const isHovered = hoveredMonthIndex === idx;

                  return (
                    <g key={`bar-${idx}`} className="transition-all duration-200">
                      {/* Glass gradient/solid bar with rounded top corners */}
                      <rect 
                        x={x - barW / 2} 
                        y={y} 
                        width={barW} 
                        height={Math.max(2, barH)} 
                        rx="3"
                        fill={isHovered ? "url(#barGradActive)" : "url(#barGradNormal)"}
                        className="cursor-pointer transition-colors duration-200"
                        onMouseEnter={() => setHoveredMonthIndex(idx)}
                        onMouseLeave={() => setHoveredMonthIndex(null)}
                      />
                      {/* Month short label */}
                      <text x={x} y={svgHeight - 10} textAnchor="middle" fill={isHovered ? "#38bdf8" : "#94a3b8"} className="font-semibold text-[8.5px]">
                        {d.monthYear}
                      </text>
                    </g>
                  );
                })}

                {/* Draw Line representing Receita */}
                <path
                  d={monthlySeries.map((d, idx) => {
                    const x = paddingX + idx * stepX;
                    const y = paddingY + chartHeight * (1 - d.receita / maxReceita);
                    return `${idx === 0 ? "M" : "L"}${x},${y}`;
                  }).join(" ")}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="drop-shadow-[0_2px_8px_rgba(34,211,238,0.4)]"
                />

                {/* Draw Dashed Line representing Ticket Médio */}
                <path
                  d={monthlySeries.map((d, idx) => {
                    const x = paddingX + idx * stepX;
                    const y = paddingY + chartHeight * (1 - d.ticketMedio / maxTicket);
                    return `${idx === 0 ? "M" : "L"}${x},${y}`;
                  }).join(" ")}
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />

                {/* Interactive circles and transparent triggers */}
                {monthlySeries.map((d, idx) => {
                  const x = paddingX + idx * stepX;
                  const yRec = paddingY + chartHeight * (1 - d.receita / maxReceita);
                  const isHovered = hoveredMonthIndex === idx;

                  return (
                    <g key={`points-${idx}`}>
                      {/* Key glowing dots on the Receita line */}
                      <circle 
                        cx={x} 
                        cy={yRec} 
                        r={isHovered ? 5.5 : 3.5} 
                        fill={isHovered ? "#22d3ee" : "#0e7490"} 
                        stroke="#070D1E" 
                        strokeWidth="1.5"
                        className="transition-all duration-200"
                      />
                      
                      {/* Vertical line tracker on hover */}
                      {isHovered && (
                        <line 
                          x1={x} 
                          y1={paddingY} 
                          x2={x} 
                          y2={svgHeight - paddingY} 
                          stroke="#22d3ee" 
                          strokeWidth="1" 
                          strokeDasharray="2 2" 
                          opacity="0.5"
                        />
                      )}

                      {/* Large transparent interactive click triggers for hovering over entire vertical slice */}
                      <rect
                        x={x - stepX/2}
                        y={paddingY}
                        width={stepX}
                        height={chartHeight}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredMonthIndex(idx)}
                        onMouseLeave={() => setHoveredMonthIndex(null)}
                      />
                    </g>
                  );
                })}

                {/* Color Definitions */}
                <defs>
                  <linearGradient id="barGradNormal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.25" />
                  </linearGradient>
                  <linearGradient id="barGradActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity="1" />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity="0.4" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          )}
        </div>

        {/* Selected Month Details Summary Row - bottom glass frame */}
        {activeMonth && (
          <div className="mt-4 p-3.5 bg-slate-900/40 border border-blue-900/25 rounded-xl flex items-center justify-between flex-wrap gap-4 text-xs font-sans transition-all duration-300">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <span className="text-slate-500 block text-[9px] font-mono uppercase tracking-wider leading-none">Dados Analisados</span>
                <span className="text-slate-200 font-black text-[13px]">{activeMonth.monthYear}</span>
              </div>
            </div>
            
            <div className="flex gap-6">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <div>
                  <span className="text-slate-500 text-[9px] block">Reservas</span>
                  <span className="text-white font-bold leading-none font-mono text-[11px]">{activeMonth.reservas}</span>
                </div>
              </div>
              
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <div>
                  <span className="text-slate-500 text-[9px] block">Receita</span>
                  <span className="text-white font-bold leading-none font-mono text-[11px]">{formatBRL(activeMonth.receita)}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                <div>
                  <span className="text-slate-500 text-[9px] block">Ticket Médio</span>
                  <span className="text-white font-bold leading-none font-mono text-[11px]">{formatBRL(activeMonth.ticketMedio)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Ranking SDRs (Spans 3 cols on large screens) */}
      <div 
        id="card-ranking-sdr"
        className="lg:col-span-3 bg-[#0a1024]/85 border border-blue-900/20 rounded-2xl p-5 shadow-[0_4px_30px_rgba(0,0,0,0.3)] flex flex-col justify-between backdrop-blur-md relative hover:border-cyan-500/10 transition-all duration-300"
      >
        <div>
          <div className="flex items-center justify-between border-b border-blue-950/25 pb-3.5 mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                <Award className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-white font-bold text-sm tracking-wide">Ranking de SDRs</h3>
                <p className="text-[10px] text-slate-400 font-medium font-sans">Responsáveis pelos agendamentos das reservas</p>
              </div>
            </div>
          </div>

          <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 scrollbar-thin">
            {sdrLeaderboard.length === 0 ? (
              <span className="text-slate-500 text-xs py-10 block text-center">Nenhum SDR ativo no período</span>
            ) : (
              sdrLeaderboard.map((item, idx) => {
                const isFiltered = activeSdrFilter === item.name;
                const ratioPct = (item.receita / maxSdrRevenue) * 100;
                return (
                  <div 
                    key={`sdr-${item.name}`}
                    onClick={() => onSelectSdr(isFiltered ? "all" : item.name)} 
                    className={`p-1.5 px-2.5 rounded-xl cursor-pointer select-none transition-all duration-200 border ${
                      isFiltered 
                        ? "bg-indigo-500/20 border-indigo-500/40 shadow-[0_0_12px_rgba(129,140,248,0.2)]" 
                        : "bg-slate-900/30 border-blue-950/20 hover:bg-slate-800/40 hover:border-slate-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5 text-xs mb-1">
                      <div className="flex items-center gap-2 font-medium truncate">
                        <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ${
                          idx === 0 ? "bg-amber-500/20 text-yellow-400 border border-amber-500/40" :
                          idx === 1 ? "bg-slate-400/20 text-slate-300 border border-slate-400/30" :
                          idx === 2 ? "bg-amber-700/20 text-amber-500 border border-amber-700/30" :
                          "bg-slate-800/40 text-slate-400"
                        }`}>
                          {idx + 1}
                        </span>
                        <span className="text-white font-bold font-mono tracking-tight text-[11px] truncate uppercase">{item.name}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-slate-500 font-mono text-[9px] block">Receita</span>
                        <span className="text-cyan-300 font-black font-mono text-[11.5px] tracking-tight">{formatBRLCompact(item.receita)}</span>
                      </div>
                    </div>

                    {/* Progress Bar proportional to top sales */}
                    <div className="w-full bg-slate-950/60 h-1 rounded-full overflow-hidden mb-1.5 relative">
                      <div 
                        className="bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${ratioPct}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[10px] font-mono leading-none pt-0.5">
                      <span className="text-slate-400">{item.reservas} Reservas <span className="text-slate-600">({item.participacaoPct.toFixed(1).replace(".", ",") || "0"}%)</span></span>
                      <span className="text-slate-500">T.M: {formatBRLCompact(item.ticketMedio)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
        
        {activeSdrFilter !== "all" && (
          <div className="mt-3.5 pt-2 border-t border-indigo-950 text-right">
            <button 
              onClick={() => onSelectSdr("all")}
              className="text-[10px] text-cyan-400 font-bold hover:text-white hover:underline uppercase tracking-wider cursor-pointer"
            >
              Exibir Todos os SDRs
            </button>
          </div>
        )}
      </div>

      {/* 3. Ranking Closers (Spans 3 cols on large screens) */}
      <div 
        id="card-ranking-closer"
        className="lg:col-span-3 bg-[#0a1024]/85 border border-blue-900/20 rounded-2xl p-5 shadow-[0_4px_30px_rgba(0,0,0,0.3)] flex flex-col justify-between backdrop-blur-md relative hover:border-cyan-500/10 transition-all duration-300"
      >
        <div>
          <div className="flex items-center justify-between border-b border-blue-950/25 pb-3.5 mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                <Award className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-white font-bold text-sm tracking-wide">Ranking de Closers</h3>
                <p className="text-[10px] text-slate-400 font-medium font-sans">Consultores de fechamentos das reservas</p>
              </div>
            </div>
          </div>

          <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 scrollbar-thin">
            {closerLeaderboard.length === 0 ? (
              <span className="text-slate-500 text-xs py-10 block text-center">Nenhum Closer ativo no período</span>
            ) : (
              closerLeaderboard.map((item, idx) => {
                const isFiltered = activeCloserFilter === item.name;
                const ratioPct = (item.receita / maxCloserRevenue) * 100;
                return (
                  <div 
                    key={`closer-${item.name}`}
                    onClick={() => onSelectCloser(isFiltered ? "all" : item.name)} 
                    className={`p-1.5 px-2.5 rounded-xl cursor-pointer select-none transition-all duration-200 border ${
                      isFiltered 
                        ? "bg-[#102a35] border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]" 
                        : "bg-slate-900/30 border-blue-950/20 hover:bg-slate-800/40 hover:border-slate-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5 text-xs mb-1">
                      <div className="flex items-center gap-2 font-medium truncate">
                        <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 ${
                          idx === 0 ? "bg-amber-500/20 text-yellow-400 border border-amber-500/40" :
                          idx === 1 ? "bg-slate-400/20 text-slate-300 border border-slate-400/30" :
                          idx === 2 ? "bg-amber-700/20 text-amber-500 border border-amber-700/30" :
                          "bg-slate-800/40 text-slate-400"
                        }`}>
                          {idx + 1}
                        </span>
                        <span className="text-white font-bold font-mono tracking-tight text-[11px] truncate uppercase">{item.name}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-slate-500 font-mono text-[9px] block">Receita</span>
                        <span className="text-emerald-400 font-black font-mono text-[11.5px] tracking-tight">{formatBRLCompact(item.receita)}</span>
                      </div>
                    </div>

                    {/* Progress Bar proportional to top sales */}
                    <div className="w-full bg-slate-950/60 h-1 rounded-full overflow-hidden mb-1.5 relative">
                      <div 
                        className="bg-gradient-to-r from-teal-600 via-emerald-500 to-cyan-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${ratioPct}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[10px] font-mono leading-none pt-0.5">
                      <span className="text-slate-400">{item.reservas} Reservas <span className="text-slate-600">({item.participacaoPct.toFixed(1).replace(".", ",") || "0"}%)</span></span>
                      <span className="text-slate-500">T.M: {formatBRLCompact(item.ticketMedio)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {activeCloserFilter !== "all" && (
          <div className="mt-3.5 pt-2 border-t border-cyan-950 text-right">
            <button 
              onClick={() => onSelectCloser("all")}
              className="text-[10px] text-cyan-400 font-bold hover:text-white hover:underline uppercase tracking-wider cursor-pointer"
            >
              Exibir Todos os Closers
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
