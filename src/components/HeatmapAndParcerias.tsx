import { PartnershipItem, LeaderboardItem } from "../types";
import { 
  GitCommit, 
  HelpCircle, 
  Flame, 
  TrendingUp, 
  ShieldAlert, 
  Heart, 
  Sparkles, 
  ChevronRight,
  TrendingDown,
  LineChart,
  Lightbulb
} from "lucide-react";

interface HeatmapAndParceriasProps {
  heatmapGrid: {
    sdrs: string[];
    closers: string[];
    cells: Record<string, number>;
    rowTotals: Record<string, number>;
    colTotals: Record<string, number>;
  };
  topPartnerships: PartnershipItem[];
  insights: string[];
}

export default function HeatmapAndParcerias({
  heatmapGrid,
  topPartnerships,
  insights
}: HeatmapAndParceriasProps) {

  const formatCurrency = (val: number) => {
    return Number(val).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  };

  const formatCurrencyCompact = (val: number) => {
    if (val >= 1000) {
      return `R$ ${(val / 1000).toFixed(0)}k`;
    }
    return `R$ ${val}`;
  };

  // Find max cell value to scale heatmap opacity
  const cellValues = Object.values(heatmapGrid.cells);
  const maxCellValue = cellValues.length > 0 ? Math.max(...cellValues) : 10;

  // Generate color background for cell dynamically
  const getCellBgStyle = (count: number) => {
    if (!count) return { backgroundColor: "rgba(15, 23, 42, 0.4)", color: "rgba(100, 116, 139, 0.5)" };
    
    const ratio = count / maxCellValue;
    // Base colors: Blue/Cyan
    // Mix bg opacities beautifully
    if (ratio >= 0.8) {
      return { 
        backgroundColor: "rgba(6, 182, 212, 0.95)", // cyan bright
        color: "#ffffff",
        fontWeight: "bold" as const,
        boxShadow: "0 0 10px rgba(6,182,212,0.4)"
      };
    }
    if (ratio >= 0.5) {
      return { 
        backgroundColor: "rgba(37, 99, 235, 0.85)", // indigo bright
        color: "#ffffff",
        fontWeight: "bold" as const
      };
    }
    if (ratio >= 0.25) {
      return { 
        backgroundColor: "rgba(37, 99, 235, 0.55)", // normal blue
        color: "#ffffff",
        fontWeight: "medium" as const
      };
    }
    if (ratio > 0) {
      return { 
        backgroundColor: "rgba(37, 99, 235, 0.25)", // light blue
        color: "#e2e8f0" 
      };
    }
    return { backgroundColor: "rgba(15, 23, 42, 0.4)", color: "#475569" };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 font-sans" id="matrix-insights-panel">
      
      {/* 1. Heatmap SDR x Closer (Spans 5 cols on large screens) */}
      <div 
        id="card-heatmap"
        className="lg:col-span-5 bg-[#0a1024]/85 border border-blue-900/20 rounded-2xl p-5 shadow-[0_4px_30px_rgba(0,0,0,0.3)] flex flex-col justify-between backdrop-blur-md hover:border-blue-500/10 transition-all duration-300"
      >
        <div>
          <h3 className="text-white font-bold text-sm tracking-wide mb-1 flex items-center gap-2">
            <span>Eficiência SDR x Closer</span>
            <span className="text-[10px] bg-slate-800/60 text-slate-400 font-mono font-medium px-2 py-0.5 rounded-full uppercase border border-slate-700/20">Heatmap</span>
          </h3>
          <p className="text-[10px] text-slate-400 font-medium mb-4">Volume de reservas normais confirmadas em parcerias cruzadas</p>

          <div className="w-full overflow-x-auto touch-pan-x scrollbar-thin rounded-xl">
            <table className="w-full text-center border-collapse text-[9.5px]">
              <thead>
                <tr className="bg-slate-900/40 divide-x divide-slate-800/10 border-b border-blue-950/30">
                  <th className="py-1 px-1.5 text-left text-slate-400 font-mono font-bold leading-none select-none">SDR \ Closer</th>
                  {heatmapGrid.closers.map(closerName => (
                    <th key={`col-${closerName}`} className="py-1 px-1 text-slate-300 font-bold font-mono truncate max-w-[65px] leading-tight select-none uppercase text-[9px]" title={closerName}>
                      {closerName.split(" ")[0]}
                    </th>
                  ))}
                  <th className="py-1 px-1.5 text-cyan-400 font-mono font-bold select-none uppercase text-[9px]">SDR Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-950/20">
                {heatmapGrid.sdrs.map(sdrName => {
                  const sdrTotalCount = heatmapGrid.sdrs.reduce((acc, _) => {
                    // Calculate total bookings for this SDR within active heatmap cell scope
                    let total = 0;
                    heatmapGrid.closers.forEach(closerName => {
                      total += heatmapGrid.cells[`${sdrName}|||${closerName}`] || 0;
                    });
                    return total;
                  }, 0);

                  return (
                    <tr key={`row-${sdrName}`} className="hover:bg-slate-900/15 transition-colors">
                      {/* Row Header (SDR) */}
                      <td className="py-1 px-1.5 text-left text-white font-bold font-mono tracking-tight truncate max-w-[75px] uppercase border-r border-[#1e293b]/20 select-none text-[9.5px]">
                        {sdrName}
                      </td>

                      {/* Heatmap Cells */}
                      {heatmapGrid.closers.map(closerName => {
                        const count = heatmapGrid.cells[`${sdrName}|||${closerName}`] || 0;
                        const style = getCellBgStyle(count);
                        return (
                          <td 
                            key={`cell-${sdrName}-${closerName}`} 
                            style={style}
                            className="py-1 px-0.5 text-center font-mono select-none transition-all duration-150 text-[9.5px]"
                            title={`${sdrName} agendou, ${closerName} converteu: ${count} reservas`}
                          >
                            {count || "0"}
                          </td>
                        );
                      })}

                      {/* Row Total (all Closer column bookings for this SDR) */}
                      <td className="py-1 px-1 text-center font-black font-mono text-cyan-300 bg-cyan-950/15 border-l border-[#1e293b]/20 text-[9.5px]">
                        {heatmapGrid.sdrs.reduce((acc, _) => {
                          let total = 0;
                          heatmapGrid.closers.forEach(closerName => {
                            total += heatmapGrid.cells[`${sdrName}|||${closerName}`] || 0;
                          });
                          return total;
                        }, 0)}
                      </td>
                    </tr>
                  );
                })}

                {/* Column Totals Footer Row (Total Conversions per Closer) */}
                <tr className="bg-slate-900/40 font-bold border-t border-blue-950/45 text-cyan-400">
                  <td className="py-1.5 px-1.5 text-left font-mono font-black border-r border-blue-950/45 select-none uppercase text-[9px]">Closer Total</td>
                  {heatmapGrid.closers.map(closerName => {
                    const closerColTotal = heatmapGrid.sdrs.reduce((sum, sdrName) => sum + (heatmapGrid.cells[`${sdrName}|||${closerName}`] || 0), 0);
                    return (
                      <td key={`total-col-${closerName}`} className="py-1.5 px-0.5 font-mono text-[9.5px]">
                        {closerColTotal}
                      </td>
                    );
                  })}
                  {/* Absolute Net Total cell */}
                  <td className="py-1.5 px-1 font-sans font-black text-white bg-slate-950/80 rounded-br-lg text-[9.5px]">
                    {Object.values(heatmapGrid.cells).reduce((acc, v) => acc + v, 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Heatmap Legend */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-blue-950/25 text-[9px] font-mono text-slate-500">
          <div className="flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Intensidade:</span>
            <div className="flex items-center gap-1 ml-1.5 select-none">
              <span className="w-2.5 h-2.5 rounded bg-slate-900/50 block border border-slate-800" title="0 bookings" />
              <span className="w-2.5 h-2.5 rounded bg-blue-900/30 block" title="1-10 bookings" />
              <span className="w-2.5 h-2.5 rounded bg-blue-600/60 block" title="11-40 bookings" />
              <span className="w-2.5 h-2.5 rounded bg-blue-600 block" title="41-80 bookings" />
              <span className="w-2.5 h-2.5 rounded bg-cyan-500 block shadow-[0_0_5px_rgba(6,182,212,0.5)]" title="> 80 bookings" />
            </div>
          </div>
          <span>Total consolidado de parcerias</span>
        </div>
      </div>

      {/* 2. Top Parcerias SDR + Closer (Spans 4 cols on large screens) */}
      <div 
        id="card-top-parcerias"
        className="lg:col-span-4 bg-[#0a1024]/85 border border-blue-900/20 rounded-2xl p-5 shadow-[0_4px_30px_rgba(0,0,0,0.3)] flex flex-col justify-between backdrop-blur-md hover:border-cyan-500/10 transition-all duration-300"
      >
        <div>
          <h3 className="text-white font-bold text-sm tracking-wide mb-1 flex items-center gap-2">
            <span>Top Parcerias SDR + Closer</span>
          </h3>
          <p className="text-[10px] text-slate-400 font-medium mb-3.5">As 5 combinações de operadores com maior taxa de conversão</p>

          <div className="space-y-3">
            {topPartnerships.length === 0 ? (
              <span className="text-slate-500 text-xs py-10 block text-center">Nenhuma parceria ativa no período</span>
            ) : (
              topPartnerships.slice(0, 5).map((item, idx) => {
                return (
                  <div 
                    key={`partner-${item.sdr}-${item.closer}`}
                    className="p-3 bg-slate-950/30 border border-blue-950/15 rounded-xl flex items-center gap-3 hover:border-blue-800/35 hover:bg-slate-900/20 transition-all"
                  >
                    {/* Rank Badge */}
                    <div className={`w-6 h-6 rounded-lg font-black font-sans text-xs flex items-center justify-center shrink-0 ${
                      idx === 0 ? "bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.4)]" :
                      idx === 1 ? "bg-slate-400/25 text-slate-200 border border-slate-400/20" :
                      idx === 2 ? "bg-amber-800/25 text-amber-500 border border-amber-800/20" :
                      "bg-slate-900 text-slate-500"
                    }`}>
                      {idx + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Names connected with a visual link */}
                      <div className="flex items-center gap-1.5 text-xs font-bold font-mono tracking-tight text-white mb-1.5 uppercase leading-none">
                        <span className="truncate max-w-[80px]" title={item.sdr}>{item.sdr}</span>
                        <GitCommit className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="text-slate-300 truncate max-w-[85px]" title={item.closer}>{item.closer}</span>
                      </div>

                      <div className="flex justify-between items-center text-[9px] font-mono leading-none pt-0.5 text-slate-500">
                        <span className="text-slate-400 font-semibold">{item.reservas} reservas <span className="text-slate-600">({item.participacaoPct.toFixed(1).replace(".", ",") || "0"}%)</span></span>
                        <span>TM: {formatCurrencyCompact(item.ticketMedio)}</span>
                        <span className="font-bold text-emerald-400 font-semibold">{formatCurrencyCompact(item.receita)}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Efficiency footer legend */}
        <div className="text-[10px] bg-indigo-950/20 border border-indigo-500/10 p-2.5 rounded-xl text-slate-400 leading-relaxed font-sans mt-3.5 flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>Fórmulas de Eficiência seguem estritamente as regras de Reservas Normais consolidadas.</span>
        </div>
      </div>

      {/* 3. Leituras Gerenciais (Spans 3 cols on large screens) */}
      <div 
        id="card-insights"
        className="lg:col-span-3 bg-[#0a1024]/85 border border-blue-900/20 rounded-2xl p-5 shadow-[0_4px_30px_rgba(0,0,0,0.3)] flex flex-col justify-between backdrop-blur-md hover:border-blue-500/10 transition-all duration-300"
      >
        <div className="h-full flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-blue-950/25 pb-3.5 mb-3.5">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-yellow-500/10 text-yellow-500">
                  <Lightbulb className="w-5 h-5 fill-yellow-500/10" />
                </div>
                <h3 className="text-white font-bold text-sm tracking-wide">Leituras Gerenciais</h3>
              </div>
              <span className="text-[9px] font-mono text-cyan-400 uppercase font-black tracking-tight bg-cyan-950/15 px-2 py-0.5 rounded border border-cyan-800/20">Auto BI</span>
            </div>

            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 scrollbar-thin">
              {insights.length === 0 ? (
                <span className="text-slate-500 text-xs py-10 block text-center">Nenhum insight disponível para os filtros atuais.</span>
              ) : (
                insights.map((insight, id) => {
                  // Determine icon based on text indicators (e.g. Alert, Up, Down, Star)
                  let bulletColor = "bg-blue-500/15 text-blue-400 border-blue-500/20";
                  let BulletIcon = Sparkles;
                  
                  if (insight.includes("⚠️") || insight.toLowerCase().includes("atenc") || insight.toLowerCase().includes("crític")) {
                    bulletColor = "bg-rose-500/15 text-rose-400 border-rose-500/25";
                    BulletIcon = ShieldAlert;
                  } else if (insight.includes("📈") || insight.toLowerCase().includes("alto") || insight.toLowerCase().includes("cresc")) {
                    bulletColor = "bg-emerald-500/15 text-emerald-400 border-emerald-500/25";
                    BulletIcon = TrendingUp;
                  } else if (insight.includes("📉") || insight.toLowerCase().includes("queda") || insight.toLowerCase().includes("sinal")) {
                    bulletColor = "bg-rose-500/15 text-rose-400 border-rose-500/25";
                    BulletIcon = TrendingDown;
                  } else if (id === 0) {
                    bulletColor = "bg-amber-500/15 text-amber-500 border-amber-500/25";
                    BulletIcon = Sparkles;
                  }

                  // Clean indicators from raw text
                  const cleanText = insight.replace("⚠️", "").replace("📈", "").replace("📉", "").trim();

                  // Renders paragraph parsing bold markers "**"
                  const renderTextWithBolds = (text: string) => {
                    const parts = text.split(/\*\*(\*\*|.*?)\*\*/g);
                    return parts.map((part, i) => {
                      if (i % 2 === 1) {
                        return <strong key={`bold-${i}`} className="font-extrabold text-white text-[12px]">{part}</strong>;
                      }
                      return <span key={`text-${i}`} className="text-slate-400 text-[11.5px] leading-relaxed select-text">{part}</span>;
                    });
                  };

                  return (
                    <div key={`insight-${id}`} className="flex items-start gap-3 p-3 bg-slate-950/30 border border-blue-900/10 rounded-xl">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border mt-0.5 ${bulletColor}`}>
                        <BulletIcon className="w-3.5 h-3.5" />
                      </div>
                      <p className="font-sans leading-relaxed text-slate-300">
                        {renderTextWithBolds(cleanText)}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-blue-950/25 flex items-center justify-between text-[10px] font-mono text-slate-500 select-none">
            <span>Ative filtros para recalcular insights</span>
            <ChevronRight className="w-3 h-3 text-slate-600" />
          </div>
        </div>
      </div>

    </div>
  );
}
