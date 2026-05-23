import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

// Global CSV row parser that handles quoted commas
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result.map(val => {
    // Strip surrounding quotes
    if (val.startsWith('"') && val.endsWith('"')) {
      return val.slice(1, -1).trim();
    }
    return val;
  });
}

function parseMoney(val: string): number {
  if (!val) return 0;
  // Remove "R$", trim spaces, remove thousand separators (.) and replace decimal separator (,) with (.)
  let clean = val.replace(/R\$\s*/gi, '').trim();
  if (clean.includes(',')) {
    // Format is Brazilian, e.g., 1.234,56 or 1234,56
    clean = clean.replace(/\./g, '').replace(/,/g, '.');
  } else {
    // If it contains dots as thousands and no commas, be careful. E.g. "1.234" meaning 1234.
    // If it has a dot, check if it's a decimal or thousand. Let's assume standard float parsing if it's normal dot notation.
  }
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : parsed;
}

function parseDate(val: string): { original: string, formatted: string, year: number, month: number, monthYear: string } | null {
  if (!val) return null;
  const cleaned = val.trim();
  const parts = cleaned.split(/[\s/:\-]/);
  if (parts.length >= 3) {
    let day = parseInt(parts[0], 10);
    let month = parseInt(parts[1], 10);
    let year = parseInt(parts[2], 10);
    
    // Check if format is YYYY-MM-DD
    if (parts[0].length === 4) {
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10);
      day = parseInt(parts[2], 10);
    }
    
    if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
      if (year < 100) year += 2000;
      const pad = (n: number) => n.toString().padStart(2, '0');
      const monthYear = `${pad(month)}/${year}`;
      const formatted = `${year}-${pad(month)}-${pad(day)}`;
      return {
        original: cleaned,
        formatted,
        year,
        month,
        monthYear
      };
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Endpoint to fetch, inspect, and parse the Google Sheets dashboard data
  app.get("/api/dashboard-data", async (req, res) => {
    try {
      const gsheetUrl = "https://docs.google.com/spreadsheets/d/1fL6-WidpT8Nxsy6w-UCHGJiUjZkSqY0CRc1Ja9i6EnU/export?format=csv&id=1fL6-WidpT8Nxsy6w-UCHGJiUjZkSqY0CRc1Ja9i6EnU&gid=1228909225";
      
      const response = await fetch(gsheetUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch spreadsheet: ${response.statusText}`);
      }
      
      const csvText = await response.text();
      const lines = csvText.split(/\r?\n/).filter(line => line.trim() !== "");
      if (lines.length === 0) {
        return res.json({ success: false, error: "Empty spreadsheet data" });
      }

      const headers = parseCSVLine(lines[0]);
      console.log("Inspected spreadsheet headers:", headers);

      // Map columns automatically based on name clues
      let sdrIndex = -1;
      let closerIndex = -1;
      let dateIndex = -1;
      let valueIndex = -1;
      let typeIndex = -1;

      for (let j = 0; j < headers.length; j++) {
        const h = headers[j].toLowerCase().trim();
        if (h === 'sdr' || h.includes('sdr ')) {
          sdrIndex = j;
        } else if (h === 'closer' || h === 'consultor' || h.includes('consultor') || h === 'closer/closer' || h === 'consultor responsável') {
          closerIndex = j;
        } else if (h === 'data' || h.includes('data da ') || h.includes('data de ') || h === 'data_reserva' || h === 'data_venda' || h === 'data da reserva') {
          dateIndex = j;
        } else if (h === 'valor' || h === 'receita' || h === 'total' || h.includes('valor_') || h.includes('valor da reserva') || h === 'valor total') {
          valueIndex = j;
        } else if (h === 'tipo' || h.includes('tipo_') || h.includes('tipo da ') || h.includes('classificaca') || h.includes('classifica') || h === 'tipo_reserva' || h === 'tipo de reserva') {
          typeIndex = j;
        }
      }

      // Fallback mappings if some could not be found exactly
      if (sdrIndex === -1) sdrIndex = headers.findIndex(h => h.toLowerCase().includes("sdr"));
      if (closerIndex === -1) closerIndex = headers.findIndex(h => h.toLowerCase().includes("consult") || h.toLowerCase().includes("vendedor") || h.toLowerCase().includes("closer"));
      if (dateIndex === -1) dateIndex = headers.findIndex(h => h.toLowerCase().includes("data"));
      if (valueIndex === -1) valueIndex = headers.findIndex(h => h.toLowerCase().includes("valor") || h.toLowerCase().includes("receita") || h.toLowerCase().includes("total"));
      if (typeIndex === -1) typeIndex = headers.findIndex(h => h.toLowerCase().includes("tipo") || h.toLowerCase().includes("classifica"));

      const mappingLog = {
        headers,
        detectedIndexes: { sdrIndex, closerIndex, dateIndex, valueIndex, typeIndex },
        detectedNames: {
          sdr: sdrIndex !== -1 ? headers[sdrIndex] : "Not Found",
          closer: closerIndex !== -1 ? headers[closerIndex] : "Not Found",
          date: dateIndex !== -1 ? headers[dateIndex] : "Not Found",
          value: valueIndex !== -1 ? headers[valueIndex] : "Not Found",
          type: typeIndex !== -1 ? headers[typeIndex] : "Not Found",
        }
      };
      console.log("Column Mapping Detected:", mappingLog);

      if (sdrIndex === -1 || closerIndex === -1 || dateIndex === -1 || valueIndex === -1 || typeIndex === -1) {
        return res.json({
          success: false,
          error: "Could not auto-detect all critical columns in Google Sheet structure.",
          mappingLog
        });
      }

      // Process records
      const rawRecords: any[] = [];
      const ignoredReasonCounts: Record<string, number> = {};

      for (let i = 1; i < lines.length; i++) {
        const columns = parseCSVLine(lines[i]);
        if (columns.length < Math.max(sdrIndex, closerIndex, dateIndex, valueIndex, typeIndex) + 1) {
          continue; // row incomplete
        }

        const rawSdr = columns[sdrIndex]?.trim() || "";
        const rawCloser = columns[closerIndex]?.trim() || "";
        const rawDateStr = columns[dateIndex]?.trim() || "";
        const rawValStr = columns[valueIndex]?.trim() || "";
        const rawTypeStr = columns[typeIndex]?.trim() || "";

        if (!rawSdr && !rawCloser && !rawDateStr && !rawValStr) {
          continue; // empty row
        }

        // Apply strict filter: UPPER(TRIM(tipo_reserva)) = "RESERVA NORMAL"
        const upperType = rawTypeStr.toUpperCase().trim();
        if (upperType !== "RESERVA NORMAL") {
          ignoredReasonCounts[upperType] = (ignoredReasonCounts[upperType] || 0) + 1;
          continue;
        }

        const parsedDt = parseDate(rawDateStr);
        if (!parsedDt) {
          ignoredReasonCounts["INVALID_DATE"] = (ignoredReasonCounts["INVALID_DATE"] || 0) + 1;
          continue;
        }

        const parsedVal = parseMoney(rawValStr);

        // Clean names
        const cleanSdr = rawSdr.toUpperCase().replace(/\s+/g, ' ').trim() || "SEM SDR";
        const cleanCloser = rawCloser.toUpperCase().replace(/\s+/g, ' ').trim() || "SEM CLOSER";

        rawRecords.push({
          sdr: cleanSdr,
          closer: cleanCloser,
          dateRaw: rawDateStr,
          dateFormatted: parsedDt.formatted,
          year: parsedDt.year,
          month: parsedDt.month,
          monthYear: parsedDt.monthYear,
          value: parsedVal,
        });
      }

      return res.json({
        success: true,
        metadata: mappingLog,
        ignoredStats: ignoredReasonCounts,
        data: rawRecords
      });

    } catch (err: any) {
      console.error("Dashboard calculation error:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // Serve static files / Vite client setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
