import { RecordRow, FilterState, Kpis, MonthlySeries, LeaderboardItem, PartnershipItem } from "../types";

export const PORTUGUESE_MONTHS: Record<string, string> = {
  "01": "Jan", "02": "Fev", "03": "Mar", "04": "Abr", "05": "Mai", "06": "Jun",
  "07": "Jul", "08": "Ago", "09": "Set", "10": "Out", "11": "Nov", "12": "Dez"
};

export function formatMonthYear(monthYearStr: string): string {
  if (!monthYearStr) return "";
  if (monthYearStr.includes('/')) {
    const [m, y] = monthYearStr.split('/');
    return `${PORTUGUESE_MONTHS[m] || m}/${y}`;
  } else if (monthYearStr.includes('-')) {
    const [y, m] = monthYearStr.split('-');
    return `${PORTUGUESE_MONTHS[m] || m}/${y}`;
  }
  return monthYearStr;
}

// Convert "MM/YYYY" to "YYYY-MM" for easy date math
export function toSortKey(monthYear: string): string {
  const [m, y] = monthYear.split('/');
  return `${y}-${m}`;
}

// Convert "YYYY-MM" to "MM/YYYY"
export function toMonthYear(sortKey: string): string {
  const [y, m] = sortKey.split('-');
  return `${m}/${y}`;
}

export function getMonthYearList(rows: RecordRow[]): string[] {
  const months = Array.from(new Set(rows.map(r => r.monthYear)));
  return months.sort((a, b) => toSortKey(a).localeCompare(toSortKey(b)));
}

export function computeDashboard(rows: RecordRow[], filters: FilterState) {
  // 1. Filter rows by period, sdr, and closer
  const filteredRows = rows.filter(r => {
    const key = toSortKey(r.monthYear);
    
    // Period filter
    if (filters.periodStart && key < filters.periodStart) return false;
    if (filters.periodEnd && key > filters.periodEnd) return false;
    
    // SDR filter
    if (filters.sdr !== "all" && r.sdr !== filters.sdr) return false;
    
    // Closer filter
    if (filters.closer !== "all" && r.closer !== filters.closer) return false;
    
    return true;
  });

  // Calculate prior period to compare metrics
  // We identify the selected months in Chronological Order
  const allSortedMonths = Array.from(new Set(rows.map(r => toSortKey(r.monthYear)))).sort();
  const selectedMonths = allSortedMonths.filter(m => {
    if (filters.periodStart && m < filters.periodStart) return false;
    if (filters.periodEnd && m > filters.periodEnd) return false;
    return true;
  });

  let priorRows: RecordRow[] = [];
  if (selectedMonths.length > 0) {
    const firstSelectedIdx = allSortedMonths.indexOf(selectedMonths[0]);
    if (firstSelectedIdx !== -1) {
      const len = selectedMonths.length;
      const startPriorIdx = Math.max(0, firstSelectedIdx - len);
      const endPriorIdx = firstSelectedIdx;
      const priorMonths = allSortedMonths.slice(startPriorIdx, endPriorIdx);
      
      priorRows = rows.filter(r => {
        const key = toSortKey(r.monthYear);
        if (!priorMonths.includes(key)) return false;
        if (filters.sdr !== "all" && r.sdr !== filters.sdr) return false;
        if (filters.closer !== "all" && r.closer !== filters.closer) return false;
        return true;
      });
    }
  }

  // Calculate stats helper
  const calcStats = (dataset: RecordRow[]) => {
    // Quantitativo considera apenas RESERVA NORMAL
    const totalReservas = dataset.filter(r => r.tipoReserva === "RESERVA NORMAL").length;
    const totalReceita = dataset.reduce((acc, r) => acc + r.value, 0);
    const ticketMedio = totalReservas > 0 ? totalReceita / totalReservas : 0;
    
    // SDRs ativos e Closers ativos que tenham pelo menos 1 RESERVA NORMAL no período
    const sdrs = new Set(dataset.filter(r => r.tipoReserva === "RESERVA NORMAL").map(r => r.sdr));
    const closers = new Set(dataset.filter(r => r.tipoReserva === "RESERVA NORMAL").map(r => r.closer));
    
    return {
      totalReservas,
      totalReceita,
      ticketMedio,
      sdrsAtivos: sdrs.size,
      closersAtivos: closers.size,
    };
  };

  const currStats = calcStats(filteredRows);
  const prevStats = calcStats(priorRows);

  const getDelta = (curr: number, prev: number) => {
    if (prev === 0) return 0;
    return ((curr - prev) / prev) * 100;
  };

  // Best items calculations on filtered data
  // Best Month
  const monthGroups: Record<string, { count: number, value: number }> = {};
  filteredRows.forEach(r => {
    monthGroups[r.monthYear] = monthGroups[r.monthYear] || { count: 0, value: 0 };
    if (r.tipoReserva === "RESERVA NORMAL") {
      monthGroups[r.monthYear].count++;
    }
    monthGroups[r.monthYear].value += r.value;
  });

  let melhorMesName = "-";
  let melhorMesReservas = 0;
  let melhorMesReceita = 0;
  
  Object.entries(monthGroups).forEach(([m, stats]) => {
    if (stats.value > melhorMesReceita) {
      melhorMesReceita = stats.value;
      melhorMesReservas = stats.count;
      melhorMesName = m;
    }
  });

  // Best SDR
  const sdrScores: Record<string, number> = {};
  filteredRows.forEach(r => {
    sdrScores[r.sdr] = (sdrScores[r.sdr] || 0) + r.value;
  });
  let melhorSdrName = "-";
  let melhorSdrReceita = 0;
  Object.entries(sdrScores).forEach(([name, rev]) => {
    if (rev > melhorSdrReceita) {
      melhorSdrReceita = rev;
      melhorSdrName = name;
    }
  });

  // Best Closer
  const closerScores: Record<string, number> = {};
  filteredRows.forEach(r => {
    closerScores[r.closer] = (closerScores[r.closer] || 0) + r.value;
  });
  let melhorCloserName = "-";
  let melhorCloserReceita = 0;
  Object.entries(closerScores).forEach(([name, rev]) => {
    if (rev > melhorCloserReceita) {
      melhorCloserReceita = rev;
      melhorCloserName = name;
    }
  });

  const kpis: Kpis = {
    ...currStats,
    melhorMesName: melhorMesName !== "-" ? formatMonthYear(melhorMesName) : "-",
    melhorMesReservas,
    melhorMesReceita,
    melhorSdrName,
    melhorSdrReceita,
    melhorCloserName,
    melhorCloserReceita,
    
    diffReservasPct: getDelta(currStats.totalReservas, prevStats.totalReservas),
    diffReceitaPct: getDelta(currStats.totalReceita, prevStats.totalReceita),
    diffTicketPct: getDelta(currStats.ticketMedio, prevStats.ticketMedio),
    diffSdrsPct: getDelta(currStats.sdrsAtivos, prevStats.sdrsAtivos),
    diffClosersPct: getDelta(currStats.closersAtivos, prevStats.closersAtivos),
  };

  // 2. Evolução Mensal Series
  const uniqueMonthsInSelection = Array.from(new Set(filteredRows.map(r => r.monthYear)));
  const monthlySeries: MonthlySeries[] = uniqueMonthsInSelection.map(mYear => {
    const mRows = filteredRows.filter(r => r.monthYear === mYear);
    const count = mRows.filter(r => r.tipoReserva === "RESERVA NORMAL").length;
    const rev = mRows.reduce((sum, r) => sum + r.value, 0);
    return {
      monthYear: formatMonthYear(mYear),
      sortKey: toSortKey(mYear),
      reservas: count,
      receita: rev,
      ticketMedio: count > 0 ? rev / count : 0
    };
  }).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  // 3. Ranking SDRs
  const sdrAggregates: Record<string, { count: number, value: number }> = {};
  filteredRows.forEach(r => {
    sdrAggregates[r.sdr] = sdrAggregates[r.sdr] || { count: 0, value: 0 };
    if (r.tipoReserva === "RESERVA NORMAL") {
      sdrAggregates[r.sdr].count++;
    }
    sdrAggregates[r.sdr].value += r.value;
  });
  
  const sdrLeaderboard: LeaderboardItem[] = Object.entries(sdrAggregates).map(([name, stats]) => ({
    name,
    reservas: stats.count,
    receita: stats.value,
    ticketMedio: stats.count > 0 ? stats.value / stats.count : 0,
    participacaoPct: currStats.totalReservas > 0 ? (stats.count / currStats.totalReservas) * 100 : 0
  })).sort((a, b) => b.receita - a.receita);

  // 4. Ranking Closers
  const closerAggregates: Record<string, { count: number, value: number }> = {};
  filteredRows.forEach(r => {
    closerAggregates[r.closer] = closerAggregates[r.closer] || { count: 0, value: 0 };
    if (r.tipoReserva === "RESERVA NORMAL") {
      closerAggregates[r.closer].count++;
    }
    closerAggregates[r.closer].value += r.value;
  });

  const closerLeaderboard: LeaderboardItem[] = Object.entries(closerAggregates).map(([name, stats]) => ({
    name,
    reservas: stats.count,
    receita: stats.value,
    ticketMedio: stats.count > 0 ? stats.value / stats.count : 0,
    participacaoPct: currStats.totalReservas > 0 ? (stats.count / currStats.totalReservas) * 100 : 0
  })).sort((a, b) => b.receita - a.receita);

  // 5. Partnership Performance (SDR + Closer Combo)
  const partnershipAggregates: Record<string, { count: number, value: number }> = {};
  filteredRows.forEach(r => {
    const key = `${r.sdr}|||${r.closer}`;
    partnershipAggregates[key] = partnershipAggregates[key] || { count: 0, value: 0 };
    if (r.tipoReserva === "RESERVA NORMAL") {
      partnershipAggregates[key].count++;
    }
    partnershipAggregates[key].value += r.value;
  });

  const topPartnerships: PartnershipItem[] = Object.entries(partnershipAggregates).map(([key, stats]) => {
    const [sdr, closer] = key.split("|||");
    const totalSdrReservas = sdrAggregates[sdr]?.count || 0;
    return {
      sdr,
      closer,
      reservas: stats.count,
      receita: stats.value,
      ticketMedio: stats.count > 0 ? stats.value / stats.count : 0,
      participacaoPct: currStats.totalReservas > 0 ? (stats.count / currStats.totalReservas) * 100 : 0,
      eficienciaDentroSdr: totalSdrReservas > 0 ? (stats.count / totalSdrReservas) * 100 : 0
    };
  }).sort((a, b) => b.reservas - a.reservas);

  // 6. Heatmap Grid Setup
  // We'll take the top 10 SDRs and top 10 Closers by volume to present a clean, beautifully readable heatmap matrix
  // If we take everything, it can overflow, so let's list the top SDRs and Closers by reserves count, and group the rest into "Outros" or show the most active ones!
  const topActiveSdrsForGrid = sdrLeaderboard.slice(0, 10).map(s => s.name);
  const topActiveClosersForGrid = closerLeaderboard.slice(0, 10).map(c => c.name);

  // But we also need the exact counts for cell values
  const heatmapCells: Record<string, number> = {};
  filteredRows.forEach(r => {
    if (r.tipoReserva === "RESERVA NORMAL") {
      const key = `${r.sdr}|||${r.closer}`;
      heatmapCells[key] = (heatmapCells[key] || 0) + 1;
    }
  });

  // Calculate totals for columns and rows in the grid
  const heatmapRowTotals: Record<string, number> = {};
  const heatmapColTotals: Record<string, number> = {};
  filteredRows.forEach(r => {
    if (r.tipoReserva === "RESERVA NORMAL") {
      if (topActiveSdrsForGrid.includes(r.sdr) && topActiveClosersForGrid.includes(r.closer)) {
        heatmapRowTotals[r.sdr] = (heatmapRowTotals[r.sdr] || 0) + 1;
        heatmapColTotals[r.closer] = (heatmapColTotals[r.closer] || 0) + 1;
      }
    }
  });

  // 7. Automated Executive Insights Generation
  const insights: string[] = [];
  
  if (melhorMesName !== "-") {
    const formattedMelhorMes = formatMonthYear(melhorMesName);
    const receitaFormat = Number(melhorMesReceita).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    insights.push(`**${formattedMelhorMes}** foi o melhor mês do período, com **${melhorMesReservas} reservas** normais e **${receitaFormat}** de receita gerada.`);
  }

  // Partnership insight
  if (topPartnerships.length > 0) {
    const topP = topPartnerships[0];
    const recFormat = Number(topP.receita).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    insights.push(`A parceria **${topP.sdr} + ${topP.closer}** é a mais produtiva da equipe, gerando **${topP.reservas} reservas** normais e acumulando **${recFormat}** em receita.`);
  }

  // Closer insight
  if (closerLeaderboard.length > 0) {
    const firstCloser = closerLeaderboard[0];
    const closerShare = firstCloser.participacaoPct.toFixed(1).replace('.', ',');
    const closerVal = Number(firstCloser.receita).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    insights.push(`**${firstCloser.name}** lidera entre os closers, sendo individualmente responsável por **${closerShare}% das reservas** normais e **${closerVal}** em receita.`);
  }

  // Sdr insight
  if (sdrLeaderboard.length > 0) {
    const firstSdr = sdrLeaderboard[0];
    const sdrShare = firstSdr.participacaoPct.toFixed(1).replace('.', ',');
    insights.push(`O SDR de maior volume é **${firstSdr.name}**, respondendo por **${firstSdr.reservas} reservas** (${sdrShare}% de participação geral).`);
  }

  // Concentration insight (Ponto de atenção)
  if (sdrLeaderboard.length > 0) {
    const topSdrCount = sdrLeaderboard[0].reservas;
    const top3SdrCount = sdrLeaderboard.slice(0, 3).reduce((sum, s) => sum + s.reservas, 0);
    const top3Pct = currStats.totalReservas > 0 ? (top3SdrCount / currStats.totalReservas) * 100 : 0;
    if (top3Pct > 60) {
      insights.push(`⚠️ **Concentração Crítica**: Os 3 principais SDRs representam **${top3Pct.toFixed(1).replace('.', ',')}% de toda a demanda** normais. Alto risco operacional se houver desligamentos ou férias.`);
    }
  }

  // Performance Drop / Growth Trend insight
  if (monthlySeries.length >= 2) {
    const lastMonth = monthlySeries[monthlySeries.length - 1];
    const prevMonth = monthlySeries[monthlySeries.length - 2];
    const pctChange = ((lastMonth.receita - prevMonth.receita) / (prevMonth.receita || 1)) * 100;
    
    if (pctChange < -15) {
      insights.push(`📉 **Sinal de Alerta**: Queda expressiva de **${Math.abs(pctChange).toFixed(1).replace('.', ',')}% na receita** de ${lastMonth.monthYear} em comparação com ${prevMonth.monthYear}. Recomenda-se analisar se houve queda em agendamentos normais.`);
    } else if (pctChange > 15) {
      insights.push(`📈 **Forte Tendência de Alta**: Crescimento de **${pctChange.toFixed(1).replace('.', ',')}% na receita** em ${lastMonth.monthYear} comparado ao mês anterior. Excelente momento de embalo da equipe.`);
    }
  }

  // Average ticket efficiency insight
  if (currStats.ticketMedio > 0) {
    const ticketFormat = Number(currStats.ticketMedio).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    insights.push(`O ticket médio geral do período está em **${ticketFormat}**. Parcerias com valor abaixo deste indicador podem demandar treinamentos de upselling.`);
  }

  return {
    kpis,
    filteredRows,
    monthlySeries,
    sdrLeaderboard,
    closerLeaderboard,
    topPartnerships,
    heatmapGrid: {
      sdrs: topActiveSdrsForGrid,
      closers: topActiveClosersForGrid,
      cells: heatmapCells,
      rowTotals: heatmapRowTotals,
      colTotals: heatmapColTotals,
    },
    insights,
    ignoredStats: currStats.totalReservas === 0 ? {} : (filters.sdr === "all" && filters.closer === "all" ? {} : {}) // For custom display
  };
}
