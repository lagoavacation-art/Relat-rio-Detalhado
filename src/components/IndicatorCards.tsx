import { 
  CheckSquare, 
  DollarSign, 
  Tag, 
  Users, 
  UserCheck, 
  Star, 
  TrendingUp, 
  TrendingDown, 
  Minus 
} from "lucide-react";
import { Kpis } from "../types";

interface IndicatorCardsProps {
  kpis: Kpis;
}

export default function IndicatorCards({ kpis }: IndicatorCardsProps) {
  
  // Formatters
  const formatCurrency = (val: number) => {
    return Number(val).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  };

  const formatDelta = (pct: number) => {
    if (isNaN(pct) || !isFinite(pct) || pct === 0) {
      return (
        <span className="flex items-center gap-1 text-slate-500 font-mono text-xs">
          <Minus className="w-3.5 h-3.5" />
          <span>0,0%</span>
        </span>
      );
    }
    const isUp = pct > 0;
    const formatted = Math.abs(pct).toFixed(1).replace('.', ',');
    return (
      <span className={`flex items-center gap-1 font-semibold text-xs font-mono select-none ${isUp ? "text-emerald-400" : "text-rose-400"}`}>
        {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
        <span>{isUp ? "▲" : "▼"} {formatted}%</span>
      </span>
    );
  };

  const cards = [
    {
      id: "kpi-reservas",
      title: "Reservas Confirmadas",
      value: kpis.totalReservas.toLocaleString("pt-BR"),
      delta: kpis.diffReservasPct,
      icon: CheckSquare,
      colorClass: "from-blue-500/20 via-blue-600/10 to-transparent",
      iconBg: "bg-blue-500/10 text-blue-400 border border-blue-500/25 shadow-[0_0_15px_rgba(59,130,246,0.3)]"
    },
    {
      id: "kpi-receita",
      title: "Receita Total",
      value: formatCurrency(kpis.totalReceita),
      delta: kpis.diffReceitaPct,
      icon: DollarSign,
      colorClass: "from-blue-500/20 via-cyan-600/10 to-transparent",
      iconBg: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/25 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
    },
    {
      id: "kpi-ticket",
      title: "Ticket Médio",
      value: formatCurrency(kpis.ticketMedio),
      delta: kpis.diffTicketPct,
      icon: Tag,
      colorClass: "from-sky-500/20 via-blue-600/10 to-transparent",
      iconBg: "bg-sky-500/10 text-sky-400 border border-sky-500/25 shadow-[0_0_15px_rgba(14,165,233,0.3)]"
    },
    {
      id: "kpi-sdrs",
      title: "SDRs Ativos",
      value: kpis.sdrsAtivos.toLocaleString("pt-BR"),
      delta: kpis.diffSdrsPct,
      icon: Users,
      colorClass: "from-blue-600/15 via-slate-800/20 to-transparent",
      iconBg: "bg-blue-600/10 text-blue-300 border border-blue-600/25 shadow-[0_0_15px_rgba(37,99,235,0.2)]"
    },
    {
      id: "kpi-closers",
      title: "Closers Ativos",
      value: kpis.closersAtivos.toLocaleString("pt-BR"),
      delta: kpis.diffClosersPct,
      icon: UserCheck,
      colorClass: "from-teal-600/15 via-slate-800/20 to-transparent",
      iconBg: "bg-teal-500/10 text-teal-400 border border-teal-500/25 shadow-[0_0_15px_rgba(20,184,166,0.2)]"
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 font-sans" id="kpi-cards-grid">
      {/* 5 Standard KPI Cards */}
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            id={card.id}
            className={`bg-[#0a1024]/80 border border-blue-900/20 rounded-2xl p-4 flex flex-col justify-between shadow-[0_4px_24px_rgba(0,0,0,0.25)] relative overflow-hidden backdrop-blur-md group hover:border-cyan-500/30 transition-all duration-300 bg-gradient-to-br ${card.colorClass}`}
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-xs font-semibold text-slate-400 tracking-wide truncate pr-2">{card.title}</span>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="mt-2.5">
              <span className="text-xl md:text-2xl font-bold text-white tracking-tight leading-none group-hover:text-cyan-300 transition-colors duration-200">
                {card.value}
              </span>
              <div className="flex items-center gap-1.5 mt-2.5 pt-1.5 border-t border-blue-950/10">
                {formatDelta(card.delta)}
                <span className="text-[10px] text-slate-500 font-mono font-medium truncate uppercase tracking-tight">vs. período anterior</span>
              </div>
            </div>
          </div>
        );
      })}

      {/* 6. Special Highlighting KPI: Melhor Mês / MVP */}
      <div 
        id="kpi-melhor-mes"
        className="bg-gradient-to-br from-indigo-950/40 via-purple-950/20 to-slate-950/80 border border-purple-500/25 rounded-2xl p-4 flex flex-col justify-between shadow-[0_0_20px_rgba(139,92,246,0.15)] relative overflow-hidden backdrop-blur-md hover:border-purple-500/45 transition-all duration-300"
      >
        {/* Glow effect */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-bold text-indigo-300 tracking-wide uppercase font-sans">Melhor Mês</span>
          <div className="w-8 h-8 rounded-lg bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(168,85,247,0.35)]">
            <Star className="w-4 h-4 fill-purple-400/20" />
          </div>
        </div>

        <div className="mt-2.5">
          <span className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-indigo-200 to-amber-200 tracking-tight leading-none">
            {kpis.melhorMesName}
          </span>
          <div className="flex items-center justify-between gap-1 mt-3 pt-1.5 border-t border-purple-950/25 text-[10px] font-mono leading-none">
            <span className="text-purple-300 font-bold whitespace-nowrap">{kpis.melhorMesReservas} reservas</span>
            <span className="text-slate-400 shrink-0">•</span>
            <span className="text-emerald-400 font-bold tracking-tight whitespace-nowrap">{formatCurrency(kpis.melhorMesReceita)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
