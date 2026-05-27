export interface RecordRow {
  sdr: string;
  closer: string;
  dateRaw: string;
  dateFormatted: string;
  year: number;
  month: number;
  monthYear: string; // "MM/YYYY"
  value: number;
  tipoReserva: string;
}

export interface FilterState {
  periodStart: string; // YYYY-MM
  periodEnd: string;   // YYYY-MM
  sdr: string;         // "all" or specific
  closer: string;      // "all" or specific
}

export interface Kpis {
  totalReservas: number;
  totalReceita: number;
  ticketMedio: number;
  sdrsAtivos: number;
  closersAtivos: number;
  melhorMesName: string;
  melhorMesReservas: number;
  melhorMesReceita: number;
  melhorSdrName: string;
  melhorSdrReceita: number;
  melhorCloserName: string;
  melhorCloserReceita: number;
  
  // Percentuais de comparação vs período anterior
  diffReservasPct: number;
  diffReceitaPct: number;
  diffTicketPct: number;
  diffSdrsPct: number;
  diffClosersPct: number;
}

export interface MonthlySeries {
  monthYear: string; // "MM/YYYY" or "Jan/24" for display
  sortKey: string;   // "YYYY-MM"
  reservas: number;
  receita: number;
  ticketMedio: number;
}

export interface LeaderboardItem {
  name: string;
  reservas: number;
  receita: number;
  ticketMedio: number;
  participacaoPct: number;
}

export interface PartnershipItem {
  sdr: string;
  closer: string;
  reservas: number;
  receita: number;
  ticketMedio: number;
  participacaoPct: number;
  eficienciaDentroSdr: number; // reservas combo / reservas total do SDR
}

export interface ApiResponse {
  success: boolean;
  metadata?: {
    headers: string[];
    detectedNames: {
      sdr: string;
      closer: string;
      date: string;
      value: string;
      type: string;
    };
  };
  ignoredStats?: Record<string, number>;
  data?: RecordRow[];
  error?: string;
}
