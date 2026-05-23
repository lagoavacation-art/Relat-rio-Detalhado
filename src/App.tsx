import { useEffect, useState, useRef } from "react";
import Sidebar from "./components/Sidebar";
import Filters from "./components/Filters";
import IndicatorCards from "./components/IndicatorCards";
import DashboardCharts from "./components/DashboardCharts";
import HeatmapAndParcerias from "./components/HeatmapAndParcerias";
import DetailedReport from "./components/DetailedReport";
import { RecordRow, FilterState, ApiResponse } from "./types";
import { computeDashboard, getMonthYearList, toSortKey, toMonthYear } from "./utils/dashboardCalc";
import { 
  GitBranch, 
  ArrowRight, 
  Download, 
  FileImage, 
  RefreshCcw, 
  Loader2, 
  AlertTriangle, 
  CalendarClock,
  Info
} from "lucide-react";
import { toPng } from "html-to-image";

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState("geral");

  // Core records state
  const [allRecords, setAllRecords] = useState<RecordRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Available unique lists
  const [availableMonths, setAvailableMonths] = useState<string[]>([]);
  const [availableSdrs, setAvailableSdrs] = useState<string[]>([]);
  const [availableClosers, setAvailableClosers] = useState<string[]>([]);

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    periodStart: "",
    periodEnd: "",
    sdr: "all",
    closer: "all"
  });

  // Reference to screenshot container
  const captureRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Fetch data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        setLoadError(null);
        
        const response = await fetch("/api/dashboard-data");
        if (!response.ok) {
          throw new Error(`Erro na rede da API: ${response.statusText}`);
        }
        
        const resJson: ApiResponse = await response.json();
        if (!resJson.success) {
          throw new Error(resJson.error || "Erro desconhecido ao carregar dados.");
        }
        
        const list = resJson.data || [];
        setAllRecords(list);
        
        if (list.length > 0) {
          // Calculate available unique filter values
          const months = getMonthYearList(list);
          const sdrs = Array.from(new Set(list.map(r => r.sdr))).sort();
          const closers = Array.from(new Set(list.map(r => r.closer))).sort();
          
          setAvailableMonths(months);
          setAvailableSdrs(sdrs);
          setAvailableClosers(closers);
          
          // Initial filters span full dataset range
          const sortKeys = months.map(m => toSortKey(m)).sort();
          setFilters({
            periodStart: sortKeys[0] || "",
            periodEnd: sortKeys[sortKeys.length - 1] || "",
            sdr: "all",
            closer: "all"
          });
        }
      } catch (err: any) {
        console.error("Fetch dataset error:", err);
        setLoadError(err.message || "Erro de conexão ao carregar os dados.");
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, []);

  // Compute metrics dynamically on filter state change
  const computed = computeDashboard(allRecords, filters);

  // Export entire capture area to crisp PNG
  const handleExportPng = async () => {
    if (!captureRef.current || isExporting) return;
    try {
      setIsExporting(true);
      
      // Select screen node
      const node = captureRef.current;
      
      // Generate render using html-to-image
      const dataUrl = await toPng(node, {
        backgroundColor: "#070c19",
        style: {
          transform: "scale(1)",
          transformOrigin: "top left",
          width: node.offsetWidth + "px",
          height: node.offsetHeight + "px"
        },
        cacheBust: true,
      });
      
      const link = document.createElement("a");
      link.download = `SDR_x_Closer_BI_Dashboard_${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error("Could not capture dashboard screenshot:", e);
      alert("Houve um problema de renderização ao exportar. Por favor, tente novamente.");
    } finally {
      setIsExporting(false);
    }
  };

  // Callback to set filters from interactive widgets
  const handleFilterUpdate = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  // Programmatic filters on cell click
  const handleSelectSdr = (sdrName: string) => {
    setFilters(prev => ({
      ...prev,
      sdr: sdrName
    }));
  };

  const handleSelectCloser = (closerName: string) => {
    setFilters(prev => ({
      ...prev,
      closer: closerName
    }));
  };

  // Convert sortKey to readable Month for header badge
  const renderRangeTitle = () => {
    if (!filters.periodStart || !filters.periodEnd) return "Buscando Período...";
    const [ys, ms] = filters.periodStart.split("-");
    const [ye, me] = filters.periodEnd.split("-");
    
    const startName = toMonthYear(`${ys}-${ms}`);
    const endName = toMonthYear(`${ye}-${me}`);
    
    const translateMonth = (my: string) => {
      const [m, y] = my.split("/");
      const monthsBr: Record<string, string> = {
        "01": "Jan", "02": "Fev", "03": "Mar", "04": "Abr", "05": "Mai", "06": "Jun",
        "07": "Jul", "08": "Ago", "09": "Set", "10": "Out", "11": "Nov", "12": "Dez"
      };
      return `${monthsBr[m] || m}/${y}`;
    };

    return `${translateMonth(startName)} - ${translateMonth(endName)}`;
  };

  return (
    <div className="flex min-h-screen bg-[#060a15] text-slate-100 overflow-x-hidden antialiased">
      
      {/* 1. Left Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        filteredCount={computed.filteredRows.length} 
        totalCount={allRecords.length} 
      />

      {/* 2. Main Dashboard panel */}
      <main className="flex-1 flex flex-col p-4 lg:p-5 space-y-4 overflow-y-auto block max-w-full">
        
        {/* Loading overlay */}
        {isLoading && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-24">
            <Loader2 className="w-12 h-12 text-cyan-400 animate-spin" />
            <div className="text-center font-sans">
              <p className="text-white font-bold">Processando dados do Google Sheets...</p>
              <p className="text-xs text-slate-500 mt-1">Carregando planilha e aplicando filtros automáticos.</p>
            </div>
          </div>
        )}

        {/* Load Error block */}
        {!isLoading && loadError && (
          <div className="flex-1 max-w-2xl mx-auto p-6 bg-rose-950/10 border border-rose-500/20 rounded-2xl flex flex-col gap-4 mt-16 font-sans">
            <div className="flex items-center gap-3 text-rose-400 text-lg font-bold">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <span>Erro de Conexão com os Dados</span>
            </div>
            <p className="text-slate-300 text-sm leading-relaxed">
              Não conseguimos acessar os dados da planilha do Google Sheets. Certifique-se de que a planilha está com o acesso público de leitura ("Qualquer pessoa com o link pode ler") e que a conexão de internet está funcionando.
            </p>
            <div className="p-3.5 bg-slate-900/60 rounded-xl font-mono text-xs text-slate-400">
              {loadError}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 self-start py-2.5 px-5 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              <span>Recarregar Página</span>
            </button>
          </div>
        )}

        {/* Loaded View Structure */}
        {!isLoading && !loadError && (
          <div className="relative flex flex-col gap-6" id="dashboard-main-view">
            
            {/* Capture Area (Export Area covers headers and cards) */}
            <div ref={captureRef} id="dashboard-capture-area" className="flex flex-col gap-4 w-full rounded-3xl p-1">
              
              {/* Header block with Period Selector and Export */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-blue-950/20 pb-3" id="dashboard-header">
                <div>
                  <h2 className="text-white font-black text-2xl lg:text-3xl tracking-tight font-sans">
                    Dashboard Gerencial <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400 font-bold">| Performance SDR x Closer</span>
                  </h2>
                  <p className="text-xs md:text-sm text-slate-400 font-medium font-sans mt-1">
                    Visão executiva de reservas normais, receita total consolidada e eficiência das parcerias operacionais.
                  </p>
                </div>

                {/* Filters & Export Action */}
                <div className="flex items-center gap-3 shrink-0 self-start md:self-auto font-mono text-xs">
                  
                  {/* Period Calendar indicator badge */}
                  <div className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-900/50 border border-blue-950/40 rounded-xl leading-none text-slate-300">
                    <CalendarClock className="w-4 h-4 text-cyan-400" />
                    <span className="font-semibold select-none">{renderRangeTitle()}</span>
                  </div>

                  {/* Export button */}
                  <button
                    onClick={handleExportPng}
                    disabled={isExporting}
                    className="flex items-center gap-2 px-4 py-2.5 bg-[#0a1024] hover:bg-slate-800 text-white font-bold border border-blue-900/30 hover:border-cyan-500/30 rounded-xl cursor-pointer transition-all disabled:opacity-50 select-none shadow-[0_4px_20px_rgba(0,0,0,0.2)] text-[12px]"
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                        <span>Exportando...</span>
                      </>
                    ) : (
                      <>
                        <FileImage className="w-4 h-4 text-cyan-400" />
                        <span>Exportar PNG</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 3. Horizontal Filters Ribbon */}
              {activeTab !== "relatorios" && (
                <Filters 
                  filters={filters} 
                  onFilterChange={handleFilterUpdate} 
                  availableMonths={availableMonths} 
                  availableSdrs={availableSdrs} 
                  availableClosers={availableClosers} 
                />
              )}

              {/* 4. Indicators Grid Cards */}
              {(activeTab === "geral" || activeTab === "analises") && (
                <IndicatorCards kpis={computed.kpis} />
              )}

              {/* 5. Tab Specific Content rendering */}
              <div className="w-full" id="tab-content-rendering">
                
                {/* Main center views (spans full width) */}
                <div className="w-full flex flex-col gap-4" id="content-views-wrapper">
                  
                  {/* TAB 1: VISÃO GERAL */}
                  {activeTab === "geral" && (
                    <div className="flex flex-col gap-6">
                      
                      {/* Graphs Row */}
                      <DashboardCharts 
                        monthlySeries={computed.monthlySeries} 
                        sdrLeaderboard={computed.sdrLeaderboard} 
                        closerLeaderboard={computed.closerLeaderboard} 
                        activeSdrFilter={filters.sdr}
                        activeCloserFilter={filters.closer}
                        onSelectSdr={handleSelectSdr}
                        onSelectCloser={handleSelectCloser}
                      />

                      {/* Heatmap & Top parcerias */}
                      <HeatmapAndParcerias 
                        heatmapGrid={computed.heatmapGrid} 
                        topPartnerships={computed.topPartnerships} 
                        insights={computed.insights} 
                      />
                    </div>
                  )}

                  {/* TAB 2: SDR RANKINGS */}
                  {activeTab === "sdrs" && (
                    <div className="flex flex-col gap-5">
                      <div className="p-1 px-1">
                        <h3 className="text-white text-lg font-bold mb-1 font-sans">Análise de Performance de SDRs</h3>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans">Selecione ou filtre SDRs específicos para visualizar a fatia de conversão nos fechamentos.</p>
                      </div>
                      <DashboardCharts 
                        monthlySeries={computed.monthlySeries} 
                        sdrLeaderboard={computed.sdrLeaderboard} 
                        closerLeaderboard={computed.closerLeaderboard} 
                        activeSdrFilter={filters.sdr}
                        activeCloserFilter={filters.closer}
                        onSelectSdr={handleSelectSdr}
                        onSelectCloser={handleSelectCloser}
                      />
                    </div>
                  )}

                  {/* TAB 3: CLOSERS RANKINGS */}
                  {activeTab === "closers" && (
                    <div className="flex flex-col gap-5">
                      <div className="p-1 px-1">
                        <h3 className="text-white text-lg font-bold mb-1 font-sans">Análise de Performance de Closers</h3>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans font-medium">Avalie percentuais de receita, ticket médio e volume individual de cada consultor.</p>
                      </div>
                      <DashboardCharts 
                        monthlySeries={computed.monthlySeries} 
                        sdrLeaderboard={computed.sdrLeaderboard} 
                        closerLeaderboard={computed.closerLeaderboard} 
                        activeSdrFilter={filters.sdr}
                        activeCloserFilter={filters.closer}
                        onSelectSdr={handleSelectSdr}
                        onSelectCloser={handleSelectCloser}
                      />
                    </div>
                  )}

                  {/* TAB 4: PARCERIAS */}
                  {activeTab === "parcerias" && (
                    <div className="flex flex-col gap-5">
                      <div className="p-1 px-1">
                        <h3 className="text-white text-lg font-bold mb-1 font-sans">Análise de Eficiência e Parcerias</h3>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans">Matriz cruzada mostrando o cruzamento de leads iniciados por SDR e convertidos por Closer.</p>
                      </div>
                      <HeatmapAndParcerias 
                        heatmapGrid={computed.heatmapGrid} 
                        topPartnerships={computed.topPartnerships} 
                        insights={computed.insights} 
                      />
                    </div>
                  )}

                  {/* TAB 5: AUTOMATED INSIGHTS */}
                  {activeTab === "analises" && (
                    <div className="flex flex-col gap-5">
                      <div className="p-1 px-1">
                        <h3 className="text-white text-lg font-bold mb-1 font-sans">Leituras Gerenciais & Insights de BI</h3>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans">Leitura gerencial interpretativa dos números do painel, indicando pontos de maior volume e atenção operacional.</p>
                      </div>
                      <HeatmapAndParcerias 
                        heatmapGrid={computed.heatmapGrid} 
                        topPartnerships={computed.topPartnerships} 
                        insights={computed.insights} 
                      />
                    </div>
                  )}

                  {/* TAB 6: MONTHLY EVOLUTION */}
                  {activeTab === "evolucao" && (
                    <div className="flex flex-col gap-5">
                      <div className="p-1 px-1">
                        <h3 className="text-white text-lg font-bold mb-1 font-sans">Análise de Evolução Histórica</h3>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans">Acompanhe cronologicamente a evolução de agendamento de reservas normais e faturamento consolidado por mês.</p>
                      </div>
                      <DashboardCharts 
                        monthlySeries={computed.monthlySeries} 
                        sdrLeaderboard={computed.sdrLeaderboard} 
                        closerLeaderboard={computed.closerLeaderboard} 
                        activeSdrFilter={filters.sdr}
                        activeCloserFilter={filters.closer}
                        onSelectSdr={handleSelectSdr}
                        onSelectCloser={handleSelectCloser}
                      />
                    </div>
                  )}

                  {/* TAB 7: DETAILED REPORT TABULAR DATA ONLY */}
                  {activeTab === "relatorios" && (
                    <DetailedReport records={computed.filteredRows} />
                  )}

                </div>
              </div>

            </div>

            {/* Dashboard audit disclaimer footer */}
            <div className="flex items-center justify-between p-4 bg-slate-900/30 border border-blue-950/20 rounded-2xl text-xs text-slate-500 font-sans mt-4">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  Eficiência calculada com base em reservas confirmadas e de acordo com a regra de filtragem estrita “RESERVA NORMAL”.
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-600 hidden pr-1 md:inline">
                SDRxCloser v1.4.1 (UTC)
              </span>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
