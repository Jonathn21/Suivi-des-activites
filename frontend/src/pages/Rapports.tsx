// src/pages/Rapports.tsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  FileText, RefreshCw, Filter, TrendingUp, DollarSign, Package, Star,ChevronDown,
  Award, BarChart3, PieChart as PieChartIcon, Activity, Clock,
  CheckCircle, ArrowUpRight, ArrowDownRight,
  Printer, FileDown, Table as TableIcon, ChevronUp, Zap , FileSpreadsheet
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import apiClient from "@/lib/apiClient";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line,
  AreaChart, Area, ComposedChart, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis
} from "recharts";
import { format, subDays, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { fr } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import ExcelJS from 'exceljs';

// ==============================
// TYPES
// ==============================
interface DirectionStat {
  code: string;
  nom: string;
  nombre_commandes: number;
  montant_total: number;
  activites_realisees: number;
  activites_en_cours: number;
  evolution: number;
}

interface MonthlyStat {
  mois: string;
  commandes: number;
  montant: number;
  realisees: number;
}

interface GlobalStats {
  total: number;
  montant_total: number;
  en_cours: number;
  execute: number;
  livre: number;
  annule: number;
  activites_recentes: number;
}

interface Filters {
  date_debut: string;
  date_fin: string;
  direction: string;
  statut: string;
}

// ==============================
// PALETTE COULEURS
// ==============================
const DIR_COLORS = [
  "#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6",
  "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#06B6D4"
];

const STATUT_MAP: Record<string, { label: string; color: string; bg: string }> = {
  en_cours:  { label: "En cours",  color: "#F59E0B", bg: "bg-amber-100 text-amber-800"  },
  execute:   { label: "Exécuté",   color: "#3B82F6", bg: "bg-blue-100 text-blue-800"   },
  livre:     { label: "Livré",     color: "#10B981", bg: "bg-green-100 text-green-800"  },
  annule:    { label: "Annulé",    color: "#EF4444", bg: "bg-red-100 text-red-800"      },
};

// ==============================
// CUSTOM TOOLTIP
// ==============================
const CustomTooltip = ({ active, payload, label, formatter }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-xl p-3 text-sm">
      <p className="font-semibold text-gray-800 mb-2">{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-gray-600">{p.name}:</span>
          <span className="font-medium text-gray-900">
            {formatter ? formatter(p.value, p.name) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const DatePickerField = ({ 
  date, 
  setDate, 
  open, 
  setOpen, 
  placeholder,
  label,
  disabled = false
}: { 
  date: Date | undefined; 
  setDate: (date: Date | undefined) => void; 
  open: boolean; 
  setOpen: (open: boolean) => void; 
  placeholder: string;
  label: string;
  disabled?: boolean;
}) => (
  <div className="space-y-2">
    <label className="text-xs sm:text-sm font-medium text-gray-800">{label}</label>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal text-xs sm:text-sm border-gray-200 hover:border-red-200 hover:bg-red-50/30 transition-colors",
            !date && "text-muted-foreground",
            disabled && "opacity-50 cursor-not-allowed"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 text-red-500" />
          {date ? format(date, "dd MMMM yyyy", { locale: fr }) : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <CalendarComponent
          mode="single"
          selected={date}
          onSelect={(newDate) => {
            setDate(newDate);
            setOpen(false);
          }}
          initialFocus
          locale={fr}
          disabled={(date) => date > new Date()}
        />
      </PopoverContent>
    </Popover>
  </div>
);

// ==============================
// COMPOSANT PRINCIPAL
// ==============================
const Rapports = () => {
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [directions, setDirections] = useState<DirectionStat[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyStat[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("global");
  const [selectedDirection, setSelectedDirection] = useState<string>("all");

  const today = new Date();
  const [filters, setFilters] = useState<Filters>({
    date_debut: format(subMonths(today, 3), "yyyy-MM-dd"),
    date_fin:   format(today, "yyyy-MM-dd"),
    direction:  "all",
    statut:     "all",
  });
  const [appliedFilters, setAppliedFilters] = useState<Filters>({ ...filters });
  const [datePickerOpen, setDatePickerOpen] = useState({ debut: false, fin: false });

  // ==============================
  // FORMAT HELPERS
  // ==============================
  const fmtMontant = (v: number) =>
    new Intl.NumberFormat("fr-FR", { style: "currency", currency: "XOF", maximumFractionDigits: 0 }).format(v);
  const fmtNum = (v: number) => new Intl.NumberFormat("fr-FR").format(v);

  const evolutionColor = (v: number) => v > 0 ? "text-green-600" : v < 0 ? "text-red-600" : "text-gray-500";
  const evolutionIcon  = (v: number) =>
    v > 0 ? <ArrowUpRight className="h-4 w-4 text-green-500" /> :
    v < 0 ? <ArrowDownRight className="h-4 w-4 text-red-500" /> : null;

  // ==============================
  // FETCH DATA
  // ==============================
  const fetchData = useCallback(async (showRefreshing = false) => {
    showRefreshing ? setRefreshing(true) : setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (appliedFilters.date_debut) params.date_debut = appliedFilters.date_debut;
      if (appliedFilters.date_fin)   params.date_fin   = appliedFilters.date_fin;
      if (appliedFilters.direction && appliedFilters.direction !== "all") params.direction = appliedFilters.direction;
      if (appliedFilters.statut    && appliedFilters.statut    !== "all") params.statut    = appliedFilters.statut;

      const [statsRes, dirsRes, monthlyRes] = await Promise.all([
        apiClient.get("/statistiques-activites/", { params }),
        apiClient.get("/dashboard/directions-stats/", { params }),
        apiClient.get("/dashboard/monthly-stats/",   { params: { periode: "annee" } }),
      ]);

      setGlobalStats(statsRes.data);
      setDirections(dirsRes.data.directions || []);
      setMonthlyData(monthlyRes.data || []);
    } catch {
      toast({ title: "Erreur", description: "Impossible de charger les données", variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [appliedFilters, toast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ==============================
  // COMPUTED
  // ==============================
  const sortedDirections = useMemo(() =>
    [...directions].sort((a, b) => b.nombre_commandes - a.nombre_commandes),
    [directions]);

  const bestDirection = useMemo(() =>
    directions.reduce((best, d) => d.nombre_commandes > (best?.nombre_commandes ?? 0) ? d : best, null as DirectionStat | null),
    [directions]);

  const bestMonth = useMemo(() => {
    if (!monthlyData.length) return null;
    return monthlyData.reduce((best, m) => m.commandes > (best?.commandes ?? 0) ? m : best);
  }, [monthlyData]);

  const chartMonthly = useMemo(() =>
    monthlyData.map(m => ({
      mois: format(new Date(m.mois + "-01"), "MMM yy", { locale: fr }),
      Commandes: m.commandes,
      "Montant (M)": +(m.montant / 1_000_000).toFixed(2),
      Réalisées: m.realisees,
    })), [monthlyData]);

  const chartDirections = useMemo(() =>
    directions.map((d, i) => ({
      name: d.nom.split(" - ")[0],
      full: d.nom,
      Commandes: d.nombre_commandes,
      Montant: d.montant_total,
      Réalisées: d.activites_realisees,
      color: DIR_COLORS[i % DIR_COLORS.length],
    })), [directions]);

  const pieStatuts = useMemo(() => {
    if (!globalStats) return [];
    return [
      { name: "En cours",  value: globalStats.en_cours, color: "#F59E0B" },
      { name: "Exécuté",   value: globalStats.execute,  color: "#3B82F6" },
      { name: "Livré",     value: globalStats.livre,     color: "#10B981" },
      { name: "Annulé",    value: globalStats.annule,    color: "#EF4444" },
    ].filter(s => s.value > 0);
  }, [globalStats]);

  const radarData = useMemo(() =>
    directions.slice(0, 8).map(d => ({
      direction: d.nom.split(" - ")[0],
      Commandes: d.nombre_commandes,
      Réalisées: d.activites_realisees,
    })), [directions]);

  const selectedDirData = useMemo(() =>
    selectedDirection === "all" ? null : directions.find(d => d.code === selectedDirection),
    [selectedDirection, directions]);

  // ==============================
  // ACTIONS
  // ==============================
  const applyFilters = () => { setAppliedFilters({ ...filters }); };

  const resetFilters = () => {
    const reset: Filters = {
      date_debut: format(subMonths(today, 3), "yyyy-MM-dd"),
      date_fin:   format(today, "yyyy-MM-dd"),
      direction:  "all",
      statut:     "all",
    };
    setFilters(reset);
    setAppliedFilters(reset);
  };


const handleExportExcel = async () => {
  try {
    const response = await apiClient.get("/export-activites/", {
      responseType: "blob",
    });

    const text = await response.data.text();
    const lines = text.split("\n").filter((line: string) => line.trim() !== "");
    if (lines.length === 0) throw new Error("Aucune donnée à exporter");

    const parseCSVLine = (line: string): string[] => {
      const result: string[] = [];
      let cell = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') { inQuotes = !inQuotes; }
        else if (c === "," && !inQuotes) { result.push(cell.trim()); cell = ""; }
        else { cell += c; }
      }
      result.push(cell.trim());
      return result;
    };

    const headers = parseCSVLine(lines[0]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Système de Gestion des Activités";
    workbook.created = new Date();
    workbook.modified = new Date();

    // ── FEUILLE UNIQUE : DONNÉES BRUTES ──────────────────────────────
    const ws = workbook.addWorksheet("Rapport d'activités", {
      properties: { tabColor: { argb: "FFEF4444" }, defaultColWidth: 15, defaultRowHeight: 20 },
      pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });

    ws.mergeCells("A1:J2");
    const titleCell = ws.getCell("A1");
    titleCell.value = "RAPPORT GLOBAL DES ACTIVITÉS";
    titleCell.font = { bold: true, size: 18, color: { argb: "FFEF4444" }, name: "Arial" };
    titleCell.alignment = { horizontal: "center", vertical: "middle" };
    titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDF2F2" } };

    const headerRow = ws.addRow(headers);
    headerRow.height = 30;
    headerRow.eachCell((cell, colNumber) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10, name: "Arial" };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEF4444" } };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = {
        top: { style: "medium", color: { argb: "FF000000" } },
        bottom: { style: "medium", color: { argb: "FF000000" } },
        left: { style: "thin", color: { argb: "FF000000" } },
        right: { style: "thin", color: { argb: "FF000000" } },
      };
      const colWidths = [10, 15, 15, 12, 12, 40, 18, 25, 15, 20];
      ws.getColumn(colNumber).width = colWidths[colNumber - 1] || 15;
    });

    const dataRows: any[][] = [];
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const values = parseCSVLine(lines[i]);
      const row: any[] = [];
      values.forEach((value, index) => {
        if (index === 6) {
          const cleaned = value.replace(/[\s\u00A0\u202F\u2009]/g, "").replace("F CFA", "").replace(",", ".").trim();
          const n = parseFloat(cleaned);
          row[index] = isNaN(n) ? 0 : n;
        } else if (index === 1 || index === 2) {
          const sep = value.includes(".") ? "." : value.includes("/") ? "/" : null;
          if (sep) { const [d, m, y] = value.split(sep); row[index] = new Date(+y, +m - 1, +d); }
          else row[index] = value;
        } else if (index === 9) {
          const sep = value.includes("/") ? "/" : value.includes(".") ? "." : null;
          if (sep) {
            const [datePart, timePart] = value.split(" ");
            if (datePart && timePart) {
              const [d, m, y] = datePart.split(sep);
              const [h, min] = timePart.split(":");
              row[index] = new Date(+y, +m - 1, +d, +h, +min);
            } else row[index] = value;
          } else row[index] = value;
        } else {
          row[index] = value;
        }
      });
      dataRows.push(row);
    }

    dataRows.forEach((rowData, index) => {
      const row = ws.addRow(rowData);
      row.height = 22;
      const bg = index % 2 === 0 ? "FFF9F9F9" : "FFFFFFFF";
      row.eachCell((cell, col) => {
        cell.border = { top: { style: "thin", color: { argb: "FFE0E0E0" } }, bottom: { style: "thin", color: { argb: "FFE0E0E0" } }, left: { style: "thin", color: { argb: "FFE0E0E0" } }, right: { style: "thin", color: { argb: "FFE0E0E0" } } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        if (col === 1) { cell.alignment = { horizontal: "center", vertical: "middle" }; cell.numFmt = "0"; }
        else if (col === 2 || col === 3) { cell.alignment = { horizontal: "center", vertical: "middle" }; if (cell.value instanceof Date) cell.numFmt = "dd/mm/yyyy"; }
        else if (col === 4 || col === 5) { cell.alignment = { horizontal: "center", vertical: "middle" }; }
        else if (col === 6) { cell.alignment = { horizontal: "left", vertical: "middle" }; }
        else if (col === 7) { cell.alignment = { horizontal: "right", vertical: "middle" }; cell.numFmt = '#,##0 "F CFA"'; }
        else if (col === 8) { cell.alignment = { horizontal: "left", vertical: "middle" }; }
        else if (col === 9) { cell.alignment = { horizontal: "center", vertical: "middle" }; }
        else if (col === 10) { cell.alignment = { horizontal: "center", vertical: "middle" }; if (cell.value instanceof Date) cell.numFmt = "dd/mm/yyyy hh:mm"; }
      });
    });

    for (let i = 4; i <= ws.rowCount; i++) {
      const sc = ws.getCell(`I${i}`);
      const s = sc.value?.toString().toLowerCase() || "";
      let bg = "", fg = "";
      if (s.includes("en cours")) { bg = "FFFFF3E0"; fg = "FFF57C00"; }
      else if (s.includes("exécuté") || s.includes("execute")) { bg = "FFE3F2FD"; fg = "FF1976D2"; }
      else if (s.includes("livré") || s.includes("livre")) { bg = "FFE8F5E9"; fg = "FF388E3C"; }
      else if (s.includes("annulé") || s.includes("annule")) { bg = "FFFFEBEE"; fg = "FFD32F2F"; }
      if (bg) { sc.font = { color: { argb: fg }, bold: true }; sc.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } }; }
    }

    ws.addRow([]);
    const totalRow = ws.addRow([]);
    totalRow.height = 30;
    totalRow.getCell(6).value = "TOTAL GÉNÉRAL";
    totalRow.getCell(6).font = { bold: true, size: 12 };
    totalRow.getCell(6).alignment = { horizontal: "right", vertical: "middle" };
    const totalMontant = dataRows.reduce((acc, r) => acc + (typeof r[6] === "number" ? r[6] : 0), 0);
    totalRow.getCell(7).value = totalMontant;
    totalRow.getCell(7).font = { bold: true, size: 12 };
    totalRow.getCell(7).numFmt = '#,##0 "F CFA"';
    totalRow.getCell(7).alignment = { horizontal: "right", vertical: "middle" };
    for (let col = 1; col <= headers.length; col++) {
      const cell = totalRow.getCell(col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F5F5" } };
      cell.border = { top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "double", color: { argb: "FF000000" } }, left: { style: "thin", color: { argb: "FFE0E0E0" } }, right: { style: "thin", color: { argb: "FFE0E0E0" } } };
    }

    ws.addRow([]); ws.addRow([]);
    const summaryTitle = ws.addRow(["RÉSUMÉ STATISTIQUES"]);
    ws.mergeCells(`A${ws.rowCount}:C${ws.rowCount}`);
    summaryTitle.getCell(1).font = { bold: true, size: 14, color: { argb: "FFEF4444" } };
    if (globalStats) {
      [
        ["Total activités:", globalStats.total],
        ["Montant total:", globalStats.montant_total],
        ["En cours:", globalStats.en_cours],
        ["Exécutées:", globalStats.execute],
        ["Livrées:", globalStats.livre],
        ["Annulées:", globalStats.annule],
      ].forEach(([l, v]) => {
        const r = ws.addRow([l, v]);
        r.getCell(1).font = { bold: true };
        r.getCell(2).numFmt = typeof v === "number" && (v as number) > 1000 ? '#,##0 "F CFA"' : "0";
        r.getCell(2).alignment = { horizontal: "right" };
      });
      const taux = globalStats.total > 0 ? (((globalStats.execute + globalStats.livre) / globalStats.total) * 100).toFixed(1) : 0;
      ws.addRow(["Taux de réalisation:", `${taux}%`]).getCell(1).font = { bold: true };
    }

    ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: headers.length } };
    ws.views = [{ state: "frozen", xSplit: 0, ySplit: 3, activeCell: "A4", showGridLines: true }];

    // Générer le fichier Excel
    const buffer = await workbook.xlsx.writeBuffer();
    
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rapport_activites_${format(new Date(), "yyyy-MM-dd_HH-mm")}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast({
      title: "✅ Export Excel réussi",
      description: `Rapport généré avec ${dataRows.length} lignes`,
    });
  } catch (error) {
    console.error("Erreur d'export Excel:", error);
    toast({
      title: "❌ Erreur d'export",
      description: "Impossible de générer le rapport Excel",
      variant: "destructive",
    });
  }
};

  const handlePrint = () => window.print();

  // ==============================
  // SKELETON
  // ==============================
  if (loading) return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <Skeleton className="h-10 w-72 bg-gradient-to-r from-gray-200 to-gray-100" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 bg-gradient-to-r from-gray-200 to-gray-100" />)}
        </div>
        <Skeleton className="h-80 bg-gradient-to-r from-gray-200 to-gray-100" />
        <Skeleton className="h-80 bg-gradient-to-r from-gray-200 to-gray-100" />
      </div>
    </DashboardLayout>
  );

  // ==============================
  // RENDER
  // ==============================
  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 space-y-6 max-w-screen-2xl mx-auto print:p-0" ref={printRef}>

        {/* ── HEADER ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent flex items-center gap-2">
              <FileText className="h-6 w-6 text-red-500" />
              Rapports &amp; Analyses
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Génération automatique — mis à jour le {format(new Date(), "dd MMM yyyy à HH:mm", { locale: fr })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={() => fetchData(true)} disabled={refreshing}
              className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
              Actualiser
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportExcel}
              className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
              <FileSpreadsheet className="h-4 w-4 mr-2" /> XLSX
            </Button>
           
            <Button variant="outline" size="sm" onClick={handlePrint}
              className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
              <Printer className="h-4 w-4 mr-2" /> Imprimer
            </Button>
          </div>
        </div>

        {/* ── FILTRES ── */}
        <Card className="print:hidden border-gray-200  transition-colors">
          <div
            className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gradient-to-r hover:from-red-50/30 hover:to-rose-50/30 rounded-t-lg"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Filter className="h-4 w-4 text-red-500" />
              Filtres
              {(appliedFilters.direction !== "all" || appliedFilters.statut !== "all") && (
                <Badge className="bg-gradient-to-r from-red-100 to-rose-100 text-red-700 text-xs">Actifs</Badge>
              )}
            </div>
            {filtersOpen ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />}
          </div>

          {filtersOpen && (
            <CardContent className="pt-0 pb-4">
              <Separator className="mb-4 bg-gradient-to-r from-red-100 via-transparent to-rose-100" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <DatePickerField
                    label="Date début"
                    date={filters.date_debut ? new Date(filters.date_debut) : undefined}
                    setDate={(date) => setFilters(f => ({ ...f, date_debut: date ? format(date, "yyyy-MM-dd") : undefined }))}
                    open={datePickerOpen.debut}
                    setOpen={(open) => setDatePickerOpen(prev => ({ ...prev, debut: open }))} 
                    placeholder="Sélectionner une date"
                  />
                </div>
                <div className="space-y-1">
                  <DatePickerField
                    label="Date fin"
                    date={filters.date_fin ? new Date(filters.date_fin) : undefined}
                    setDate={(date) => setFilters(f => ({ ...f, date_fin: date ? format(date, "yyyy-MM-dd") : undefined }))}
                    open={datePickerOpen.fin}
                    setOpen={(open) => setDatePickerOpen(prev => ({ ...prev, fin: open }))} 
                    placeholder="Sélectionner une date"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-gray-600">Direction</Label>
                  <Select value={filters.direction} onValueChange={v => setFilters(f => ({ ...f, direction: v }))}>
                    <SelectTrigger className="text-sm border-gray-200 focus:border-red-400 focus:ring-red-400">
                      <SelectValue placeholder="Toutes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">Toutes les directions</SelectItem>
                      {directions.map(d => 
                        <SelectItem key={d.code} value={d.code} className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">
                          {d.nom}
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-gray-600">Statut</Label>
                  <Select value={filters.statut} onValueChange={v => setFilters(f => ({ ...f, statut: v }))}>
                    <SelectTrigger className="text-sm border-gray-200 focus:border-red-400 focus:ring-red-400">
                      <SelectValue placeholder="Tous" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">Tous les statuts</SelectItem>
                      {Object.entries(STATUT_MAP).map(([k, v]) =>
                        <SelectItem key={k} value={k} className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">
                          {v.label}
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" onClick={applyFilters} className="bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md">
                  <Filter className="h-3 w-3 mr-1" /> Appliquer
                </Button>
                <Button size="sm" variant="outline" onClick={resetFilters} className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
                  Réinitialiser
                </Button>
              </div>
            </CardContent>
          )}
        </Card>

        {/* ── TABS ── */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="print:hidden bg-gray-100">
            <TabsTrigger 
              value="global" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-50 data-[state=active]:to-rose-50 data-[state=active]:text-red-700 data-[state=active]:border-red-200 transition-all"
            >
              Rapport Global
            </TabsTrigger>
            <TabsTrigger 
              value="directions" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-50 data-[state=active]:to-rose-50 data-[state=active]:text-red-700 data-[state=active]:border-red-200 transition-all"
            >
              Par Direction
            </TabsTrigger>
            <TabsTrigger 
              value="evolution" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-50 data-[state=active]:to-rose-50 data-[state=active]:text-red-700 data-[state=active]:border-red-200 transition-all"
            >
              Évolution
            </TabsTrigger>
          </TabsList>

          {/* ========== ONGLET GLOBAL ========== */}
          <TabsContent value="global" className="space-y-6 mt-4">

            {/* KPI Cards */}
            {globalStats && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total activités",    value: fmtNum(globalStats.total),         icon: <Package className="h-5 w-5" />,    color: "red",    sub: `${globalStats.activites_recentes} ce mois` },
                  { label: "Montant total",       value: fmtMontant(globalStats.montant_total), icon: <DollarSign className="h-5 w-5" />, color: "yellow", sub: `${fmtNum(directions.length)} directions` },
                  { label: "Réalisées",           value: fmtNum(globalStats.execute + globalStats.livre), icon: <CheckCircle className="h-5 w-5" />, color: "green", sub: `${globalStats.total > 0 ? (((globalStats.execute + globalStats.livre) / globalStats.total) * 100).toFixed(1) : 0}% du total` },
                  { label: "En cours",            value: fmtNum(globalStats.en_cours),     icon: <Clock className="h-5 w-5" />,     color: "blue",   sub: `${globalStats.annule} annulées` },
                ].map((kpi, i) => (
                  <Card key={i} className="hover:shadow-lg transition-colors">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{kpi.label}</p>
                          <p className="text-xl font-bold text-gray-900 mt-1 leading-tight">{kpi.value}</p>
                          <p className="text-xs text-gray-400 mt-1">{kpi.sub}</p>
                        </div>
                        <div className={`p-2 rounded-lg bg-gradient-to-r from-${kpi.color}-50 to-${kpi.color}-50`}>
                          <span className={`text-${kpi.color}-500`}>{kpi.icon}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Résumé synthétique */}
            <Card className="border-gray-200 transition-colors">
              <CardHeader className="pb-3 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                  <Zap className="h-5 w-5 text-red-500" /> Résumé synthétique
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Meilleure direction */}
                  <div className="hover:shadow-lg flex flex-col gap-2 p-4 rounded-xl bg-gradient-to-br from-red-50 to-rose-50 border border-red-100">
                    <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                      <Award className="h-4 w-4" /> Meilleure direction
                    </div>
                    <p className="text-lg font-bold text-gray-900">{bestDirection?.nom.split(" - ")[0] || "—"}</p>
                    <p className="text-xs text-gray-600">{fmtNum(bestDirection?.nombre_commandes || 0)} commandes · {fmtMontant(bestDirection?.montant_total || 0)}</p>
                  </div>
                  {/* Période la plus active */}
                  <div className="hover:shadow-lg flex flex-col gap-2 p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100">
                    <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                      <Star className="h-4 w-4" /> Période la plus active
                    </div>
                    <p className="text-lg font-bold text-gray-900">
                      {bestMonth ? format(new Date(bestMonth.mois + "-01"), "MMMM yyyy", { locale: fr }) : "—"}
                    </p>
                    <p className="text-xs text-gray-600">{fmtNum(bestMonth?.commandes || 0)} commandes · {fmtMontant(bestMonth?.montant || 0)}</p>
                  </div>
                  {/* Taux de réalisation */}
                  <div className="hover:shadow-lg flex flex-col gap-2 p-4 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100">
                    <div className="flex items-center gap-2 text-sm font-semibold text-green-700">
                      <TrendingUp className="h-4 w-4" /> Taux de réalisation global
                    </div>
                    <p className="text-3xl font-bold text-gray-900">
                      {globalStats && globalStats.total > 0
                        ? (((globalStats.execute + globalStats.livre) / globalStats.total) * 100).toFixed(1)
                        : 0}%
                    </p>
                    <Progress
                      value={globalStats && globalStats.total > 0
                        ? ((globalStats.execute + globalStats.livre) / globalStats.total) * 100
                        : 0}
                      className="h-2 mt-1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Répartition statuts + Classement directions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Pie statuts */}
              <Card className="border-gray-200 transition-colors">
                <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                  <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                    <PieChartIcon className="h-5 w-5 text-red-500" /> Répartition par statut
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieStatuts} cx="50%" cy="50%" innerRadius={55} outerRadius={90}
                             paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                             labelLine={false}>
                          {pieStatuts.map((s, i) => <Cell key={i} fill={s.color} />)}
                        </Pie>
                        <Tooltip formatter={(v: any) => [fmtNum(v), ""]} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Classement directions */}
              <Card className="border-gray-200 transition-colors">
                <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                  <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                    <BarChart3 className="h-5 w-5 text-red-500" /> Classement par performance
                  </CardTitle>
                  <CardDescription className="text-xs text-gray-600">Basé sur le nombre de commandes</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    {sortedDirections.slice(0, 6).map((d, i) => {
                      const max = sortedDirections[0]?.nombre_commandes || 1;
                      return (
                        <div key={d.code} className="flex items-center gap-3">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ${
                            i === 0 ? "bg-amber-400" : 
                            i === 1 ? "bg-gray-400" : 
                            i === 2 ? "bg-orange-400" : 
                            "bg-gradient-to-r from-red-100 to-rose-100 text-red-700"
                          }`}>
                            {i + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-medium text-gray-700 truncate">{d.nom.split(" - ")[0]}</span>
                              <span className="text-gray-500 flex-shrink-0 ml-2">{fmtNum(d.nombre_commandes)}</span>
                            </div>
                            <Progress 
                              value={(d.nombre_commandes / max) * 100} 
                              className="h-1.5"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Tableau récapitulatif global */}
            <Card className="border-gray-200 transition-colors">
              <CardHeader className="pb-3 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                  <TableIcon className="h-5 w-5 text-red-500" /> Récapitulatif global par direction
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-xs text-gray-500 uppercase">
                        <th className="text-left py-3 px-3 font-medium">Direction</th>
                        <th className="text-right py-3 px-3 font-medium">Commandes</th>
                        <th className="text-right py-3 px-3 font-medium">Montant total</th>
                        <th className="text-right py-3 px-3 font-medium">Réalisées</th>
                        <th className="text-right py-3 px-3 font-medium">En cours</th>
                        <th className="text-right py-3 px-3 font-medium">Taux</th>
                        <th className="text-right py-3 px-3 font-medium">Évolution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedDirections.map((d, i) => (
                        <tr key={d.code} className="border-b border-gray-100 hover:bg-gradient-to-r hover:from-red-50/30 hover:to-rose-50/30 transition-colors">
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: DIR_COLORS[directions.findIndex(x => x.code === d.code) % DIR_COLORS.length] }} />
                              <span className="font-medium text-gray-800">{d.nom.split(" - ")[0]}</span>
                            </div>
                            <p className="text-xs text-gray-400 pl-4 mt-0.5 truncate max-w-[200px]">{d.nom.split(" - ").slice(1).join(" - ")}</p>
                          </td>
                          <td className="text-right py-3 px-3 font-medium">{fmtNum(d.nombre_commandes)}</td>
                          <td className="text-right py-3 px-3">{fmtMontant(d.montant_total)}</td>
                          <td className="text-right py-3 px-3 text-green-700 font-medium">{fmtNum(d.activites_realisees)}</td>
                          <td className="text-right py-3 px-3 text-amber-600">{fmtNum(d.activites_en_cours)}</td>
                          <td className="text-right py-3 px-3">
                            <div className="flex items-center justify-end gap-2">
                              <span>{d.nombre_commandes > 0 ? ((d.activites_realisees / d.nombre_commandes) * 100).toFixed(1) : 0}%</span>
                              <div className="w-12">
                                <Progress 
                                  value={d.nombre_commandes > 0 ? (d.activites_realisees / d.nombre_commandes) * 100 : 0} 
                                  className="h-1.5"
                                />
                              </div>
                            </div>
                          </td>
                          <td className="text-right py-3 px-3">
                            <div className={`flex items-center justify-end gap-1 font-medium text-xs ${evolutionColor(d.evolution)}`}>
                              {evolutionIcon(d.evolution)}
                              {d.evolution > 0 ? "+" : ""}{d.evolution.toFixed(1)}%
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gradient-to-r from-red-50/30 to-rose-50/30 font-semibold text-sm border-t-2 border-gray-300">
                        <td className="py-3 px-3 text-gray-800">Total général</td>
                        <td className="text-right py-3 px-3">{fmtNum(globalStats?.total || 0)}</td>
                        <td className="text-right py-3 px-3">{fmtMontant(globalStats?.montant_total || 0)}</td>
                        <td className="text-right py-3 px-3 text-green-700">{fmtNum((globalStats?.execute || 0) + (globalStats?.livre || 0))}</td>
                        <td className="text-right py-3 px-3 text-amber-600">{fmtNum(globalStats?.en_cours || 0)}</td>
                        <td className="text-right py-3 px-3">
                          {globalStats && globalStats.total > 0
                            ? (((globalStats.execute + globalStats.livre) / globalStats.total) * 100).toFixed(1)
                            : 0}%
                        </td>
                        <td className="text-right py-3 px-3">—</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== ONGLET PAR DIRECTION ========== */}
          <TabsContent value="directions" className="space-y-6 mt-4">

            {/* Sélecteur direction */}
            <div className="flex items-center gap-3 print:hidden">
              <Label className="text-sm font-medium whitespace-nowrap text-gray-700">Rapport pour :</Label>
              <Select value={selectedDirection} onValueChange={setSelectedDirection}>
                <SelectTrigger className="w-72 border-gray-200 focus:border-red-400 focus:ring-red-400">
                  <SelectValue placeholder="Toutes les directions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">Vue comparative toutes directions</SelectItem>
                  {directions.map(d => 
                    <SelectItem key={d.code} value={d.code} className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">
                      {d.nom}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {selectedDirData ? (
              /* Rapport détaillé pour une direction */
              <div className="space-y-6">
                <Card className="border-l-4 border-red-500 border-gray-200 transition-colors">
                  <CardHeader className="bg-gradient-to-r from-red-50/20 to-rose-50/20">
                    <CardTitle className="text-lg text-gray-900">{selectedDirData.nom}</CardTitle>
                    <CardDescription className="text-gray-600">
                      Rapport détaillé — {format(new Date(appliedFilters.date_debut), "dd/MM/yyyy")} au {format(new Date(appliedFilters.date_fin), "dd/MM/yyyy")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      {[
                        { l: "Total commandes",  v: fmtNum(selectedDirData.nombre_commandes) },
                        { l: "Montant total",     v: fmtMontant(selectedDirData.montant_total) },
                        { l: "Réalisées",         v: fmtNum(selectedDirData.activites_realisees) },
                        { l: "En cours",          v: fmtNum(selectedDirData.activites_en_cours) },
                      ].map((kp, i) => (
                        <div key={i} className="text-center p-3 bg-gradient-to-r from-gray-50 to-gray-50 rounded-xl">
                          <p className="text-xs text-gray-500 mb-1">{kp.l}</p>
                          <p className="text-lg font-bold bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">{kp.v}</p>
                        </div>
                      ))}
                    </div>

                    {/* Taux réalisation */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Taux de réalisation</span>
                        <span className="font-bold text-gray-900">
                          {selectedDirData.nombre_commandes > 0
                            ? ((selectedDirData.activites_realisees / selectedDirData.nombre_commandes) * 100).toFixed(1)
                            : 0}%
                        </span>
                      </div>
                      <Progress
                        value={selectedDirData.nombre_commandes > 0
                          ? (selectedDirData.activites_realisees / selectedDirData.nombre_commandes) * 100
                          : 0}
                        className="h-3"
                      />
                    </div>

                    {/* Évolution */}
                    <div className={`flex items-center gap-2 mt-4 text-sm font-medium ${evolutionColor(selectedDirData.evolution)}`}>
                      {evolutionIcon(selectedDirData.evolution)}
                      <span>Évolution : {selectedDirData.evolution > 0 ? "+" : ""}{selectedDirData.evolution.toFixed(1)}% vs période précédente</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Mini graphique statuts pour la direction */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Card className="border-gray-200 transition-colors">
                    <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                      <CardTitle className="text-sm bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">Statut des activités</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={[
                                { name: "Réalisées",  value: selectedDirData.activites_realisees, color: "#10B981" },
                                { name: "En cours",  value: selectedDirData.activites_en_cours, color: "#F59E0B" },
                              ].filter(s => s.value > 0)}
                              cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value">
                              {[
                                { color: "#10B981" },
                                { color: "#F59E0B" },
                              ].map((c, i) => <Cell key={i} fill={c.color} />)}
                            </Pie>
                            <Tooltip />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-gray-200 transition-colors">
                    <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                      <CardTitle className="text-sm bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">Position dans le classement</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {(() => {
                        const rank = sortedDirections.findIndex(d => d.code === selectedDirData.code) + 1;
                        const total = sortedDirections.length;
                        return (
                          <div className="flex flex-col items-center justify-center h-32 gap-2">
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold text-white ${
                              rank === 1 ? "bg-amber-400" : 
                              rank === 2 ? "bg-gray-400" : 
                              rank === 3 ? "bg-orange-400" : 
                              "bg-gradient-to-r from-red-100 to-rose-100 text-red-700"
                            }`}>
                              {rank}
                            </div>
                            <p className="text-sm text-gray-600">sur {total} directions</p>
                            <Badge variant="outline" className={rank <= 3 ? "border-amber-300 text-amber-700" : "border-gray-200 text-gray-600"}>
                              {rank === 1 ? "🥇 Meilleure direction" : 
                               rank === 2 ? "🥈 2ème position" : 
                               rank === 3 ? "🥉 3ème position" : 
                               `${rank}ème position`}
                            </Badge>
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>
                </div>
              </div>
            ) : (
              /* Vue comparative toutes directions */
              <div className="space-y-6">
                {/* Bar chart commandes */}
                <Card className="border-gray-200 transition-colors">
                  <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                    <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                      <BarChart3 className="h-5 w-5 text-red-500" /> Nombre de commandes par direction
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartDirections} layout="vertical" margin={{ left: 10, right: 30 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                          <XAxis type="number" tickFormatter={fmtNum} tick={{ fill: '#6b7280' }} />
                          <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11, fill: '#6b7280' }} />
                          <Tooltip content={<CustomTooltip formatter={(v: number) => fmtNum(v)} />} />
                          <Bar dataKey="Commandes" radius={[0, 4, 4, 0]}>
                            {chartDirections.map((d, i) => <Cell key={i} fill={d.color} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Bar chart montants */}
                <Card className="border-gray-200 transition-colors">
                  <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                    <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                      <DollarSign className="h-5 w-5 text-red-500" /> Montants totaux par direction (F CFA)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartDirections}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6b7280' }} angle={-35} textAnchor="end" height={55} />
                          <YAxis tickFormatter={v => `${(v / 1_000_000).toFixed(1)}M`} tick={{ fill: '#6b7280' }} />
                          <Tooltip content={<CustomTooltip formatter={(v: number) => fmtMontant(v)} />} />
                          <Bar dataKey="Montant" name="Montant" radius={[4, 4, 0, 0]}>
                            {chartDirections.map((d, i) => <Cell key={i} fill={d.color} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Radar comparatif */}
                <Card className="border-gray-200 transition-colors">
                  <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                    <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                      <Activity className="h-5 w-5 text-red-500" /> Radar comparatif
                    </CardTitle>
                    <CardDescription className="text-xs text-gray-600">Commandes vs Réalisées par direction</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={radarData}>
                          <PolarGrid stroke="#e5e7eb" />
                          <PolarAngleAxis dataKey="direction" tick={{ fontSize: 10, fill: '#6b7280' }} />
                          <PolarRadiusAxis tick={{ fill: '#6b7280' }} />
                          <Radar name="Commandes" dataKey="Commandes" stroke="#EF4444" fill="#EF4444" fillOpacity={0.3} />
                          <Radar name="Réalisées"  dataKey="Réalisées"  stroke="#10B981" fill="#10B981" fillOpacity={0.3} />
                          <Legend />
                          <Tooltip />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* ========== ONGLET ÉVOLUTION ========== */}
          <TabsContent value="evolution" className="space-y-6 mt-4">

            {/* Courbe commandes par mois */}
            <Card className="border-gray-200 transition-colors">
              <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                  <TrendingUp className="h-5 w-5 text-red-500" /> Évolution mensuelle des commandes
                </CardTitle>
                <CardDescription className="text-xs text-gray-600">Courbe sur la période sélectionnée</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartMonthly}>
                      <defs>
                        <linearGradient id="gradCmd" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#EF4444" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#EF4444" stopOpacity={0}   />
                        </linearGradient>
                        <linearGradient id="gradReal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#10B981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0}   />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <Tooltip content={<CustomTooltip formatter={fmtNum} />} />
                      <Legend />
                      <Area type="monotone" dataKey="Commandes" stroke="#EF4444" fill="url(#gradCmd)" strokeWidth={2} dot={{ r: 4, fill: '#EF4444' }} activeDot={{ r: 6, fill: '#EF4444' }} />
                      <Area type="monotone" dataKey="Réalisées"  stroke="#10B981" fill="url(#gradReal)" strokeWidth={2} dot={{ r: 4, fill: '#10B981' }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* ComposedChart montants + commandes */}
            <Card className="border-gray-200 transition-colors">
              <CardHeader className="pb-2 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                  <BarChart3 className="h-5 w-5 text-red-500" /> Commandes &amp; Montants mensuels
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartMonthly}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <YAxis yAxisId="left"  orientation="left"  tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#6b7280' }} tickFormatter={v => `${v}M`} />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="Commandes" fill="#3B82F6" radius={[3,3,0,0]} name="Commandes" />
                      <Line yAxisId="right" type="monotone" dataKey="Montant (M)" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 4, fill: '#F59E0B' }} name="Montant (M XOF)" />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Tableau mensuel */}
            <Card className="border-gray-200 transition-colors">
              <CardHeader className="pb-3 bg-gradient-to-r from-red-50/20 to-rose-50/20">
                <CardTitle className="text-base flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                  <TableIcon className="h-5 w-5 text-red-500" /> Données mensuelles détaillées
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-xs text-gray-500 uppercase">
                        <th className="text-left py-3 px-3">Mois</th>
                        <th className="text-right py-3 px-3">Commandes</th>
                        <th className="text-right py-3 px-3">Montant</th>
                        <th className="text-right py-3 px-3">Réalisées</th>
                        <th className="text-right py-3 px-3">Taux</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...monthlyData].reverse().map((m, i) => {
                        const taux = m.commandes > 0 ? ((m.realisees / m.commandes) * 100).toFixed(1) : "0.0";
                        const isBest = m.mois === bestMonth?.mois;
                        return (
                          <tr key={i} className={`border-b border-gray-100 hover:bg-gradient-to-r hover:from-red-50/30 hover:to-rose-50/30 transition-colors ${isBest ? "bg-amber-50" : ""}`}>
                            <td className="py-3 px-3 font-medium text-gray-800 flex items-center gap-2">
                              {isBest && <Star className="h-3 w-3 text-amber-500 flex-shrink-0" />}
                              {format(new Date(m.mois + "-01"), "MMMM yyyy", { locale: fr })}
                            </td>
                            <td className="text-right py-3 px-3">{fmtNum(m.commandes)}</td>
                            <td className="text-right py-3 px-3">{fmtMontant(m.montant)}</td>
                            <td className="text-right py-3 px-3 text-green-700">{fmtNum(m.realisees)}</td>
                            <td className="text-right py-3 px-3">
                              <div className="flex items-center justify-end gap-2">
                                <span>{taux}%</span>
                                <div className="w-12">
                                  <Progress 
                                    value={parseFloat(taux)} 
                                    className="h-1.5"
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Rapports;