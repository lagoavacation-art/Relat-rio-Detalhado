import { 
  LayoutDashboard, 
  Users, 
  Award, 
  GitBranch, 
  TrendingUp, 
  Sparkles, 
  FileSpreadsheet,
  Clock,
  Filter
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  filteredCount: number;
  totalCount: number;
}

export default function Sidebar({ activeTab, setActiveTab, filteredCount, totalCount }: SidebarProps) {
  const menuItems = [
    { id: "geral", label: "Visão Geral", icon: LayoutDashboard },
    { id: "sdrs", label: "SDRs", icon: Users },
    { id: "closers", label: "Closers", icon: Award },
    { id: "parcerias", label: "Parcerias", icon: GitBranch },
    { id: "analises", label: "Análises", icon: Sparkles },
    { id: "evolucao", label: "Evolução", icon: TrendingUp },
    { id: "relatorios", label: "Relatórios", icon: FileSpreadsheet },
  ];

  return (
    <aside className="w-64 bg-[#070D1E]/95 border-r border-blue-950/40 flex flex-col h-full sticky top-0" id="sidebar-nav">
      {/* Logo Area */}
      <div className="p-6 border-b border-blue-950/20 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.3)]">
          <GitBranch className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-white font-bold leading-none tracking-wide text-lg font-sans">SDR <span className="text-cyan-400 font-medium">x</span> CLOSER</h1>
          <p className="text-[10px] text-slate-500 font-mono mt-1 mt-0.5 tracking-tight uppercase">BI Executive Deck</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        <span className="px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider font-mono block mb-2">
          Navegação
        </span>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`sidebar-item-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 relative group cursor-pointer ${
                isActive 
                  ? "text-white bg-gradient-to-r from-blue-600/30 via-cyan-600/10 to-transparent border-l-4 border-cyan-400 pl-4" 
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/25 border-l-4 border-transparent hover:pl-4"
              }`}
            >
              <Icon className={`w-4 h-4 transition-colors duration-300 ${isActive ? "text-cyan-400" : "text-slate-400 group-hover:text-slate-300"}`} />
              <span>{item.label}</span>
              {isActive && (
                <span className="absolute right-3 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Database Stats bottom widget */}
      <div className="p-4 m-4 rounded-2xl bg-slate-900/40 border border-blue-950/30 flex flex-col gap-3 font-sans">
        <div className="flex items-center gap-2 text-xs text-slate-400 font-medium font-mono">
          <Filter className="w-3.5 h-3.5 text-cyan-500" />
          <span>REGISTROS ATIVOS</span>
        </div>
        <div>
          <div className="flex justify-between items-baseline mb-1">
            <span className="text-2xl font-bold text-white tracking-tight">{filteredCount}</span>
            <span className="text-[10px] text-slate-500 font-mono">de {totalCount}</span>
          </div>
          <div className="w-full bg-slate-800/60 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-gradient-to-r from-blue-500 to-cyan-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${totalCount > 0 ? (filteredCount / totalCount) * 100 : 0}%` }}
            />
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono pt-1 border-t border-blue-950/10">
          <Clock className="w-3 h-3 text-slate-600" />
          <span className="truncate">Att: 23/05/2026 21:08 UTC</span>
        </div>
      </div>
    </aside>
  );
}
