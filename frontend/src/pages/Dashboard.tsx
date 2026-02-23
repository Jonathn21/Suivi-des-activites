// src/pages/Dashboard.tsx
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  PieChart,
  TrendingUp,
  TrendingDown,
  Building2,
  Package,
  Clock,
  CheckCircle,
  Truck,
  XCircle,
  Download,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  FileText,
  DollarSign,
  Activity,
  Layers,
  AlertCircle
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import apiClient from "@/lib/apiClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
  ComposedChart,
  RadialBarChart,
  RadialBar
} from "recharts";
import { format, subDays, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { fr } from "date-fns/locale";

// ==============================
// INTERFACES ET TYPES
// ==============================

interface DashboardStats {
  total_commandes: number;
  total_montant: number;
  activites_realisees: number;
  activites_en_cours: number;
  evolution_montant: number;
  evolution_commandes: number;
  delai_moyen: number;
  directions: DirectionStat[];
  statistiques: {
    par_statut: Record<string, number>;
    par_mois: MonthlyStat[];
    recentes: ActiviteRecente[];
  };
}

interface DirectionStat {
  code: string;
  nom: string;
  nombre_commandes: number;
  montant_total: number;
  activites_realisees: number;
  activites_en_cours: number;
  evolution: number;
  couleur: string;
}

interface MonthlyStat {
  mois: string;
  commandes: number;
  montant: number;
  realisees: number;
}

interface ActiviteRecente {
  numero_ordre: number;
  numero_demande_achat: string;
  direction_label: string;
  montant_marche: number;
  statut: string;
  statut_label: string;
  date_demande_achat: string;
  jours_ecoules: number;
}

interface ComparisonData {
  direction1: string;
  direction2: string;
  commandes_diff: number;
  montant_diff: number;
  realisation_diff: number;
}

// ==============================
// COULEURS POUR LES GRAPHIQUES
// ==============================
const DIRECTION_COLORS = [
  "#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6",
  "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#06B6D4"
];

const STATUT_COLORS = {
  en_cours: "#F59E0B",
  execute: "#3B82F6",
  livre: "#10B981",
  annule: "#EF4444"
};

// ==============================
// COMPOSANT PRINCIPAL
// ==============================
const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  // États
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [periode, setPeriode] = useState("30jours");
  const [comparaisonMode, setComparaisonMode] = useState(false);
  const [selectedDirections, setSelectedDirections] = useState<string[]>([]);
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // ==============================
  // FORMATAGE
  // ==============================
  const formatMontant = (montant: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(montant);
  };

  const formatNombre = (nombre: number) => {
    return new Intl.NumberFormat('fr-FR').format(nombre);
  };

  const getEvolutionIcon = (evolution: number) => {
    if (evolution > 0) return <ArrowUpRight className="h-4 w-4 text-green-500" />;
    if (evolution < 0) return <ArrowDownRight className="h-4 w-4 text-red-500" />;
    return null;
  };

  const getEvolutionColor = (evolution: number) => {
    if (evolution > 0) return "text-green-600";
    if (evolution < 0) return "text-red-600";
    return "text-gray-600";
  };

  // ==============================
  // CHARGEMENT DES DONNÉES
  // ==============================
  const fetchDashboardData = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    else setLoading(true);

    try {
      // Récupération des statistiques principales
      const statsResponse = await apiClient.get("/statistiques-activites/");
      
      // Récupération des données détaillées par direction
      const directionsResponse = await apiClient.get("/dashboard/directions-stats/", {
        params: { periode }
      });

      // Récupération des activités récentes
      const recentesResponse = await apiClient.get("/activites/", {
        params: { 
          limit: 10,
          ordering: "-date_enregistrement"
        }
      });

      // Récupération des statistiques mensuelles
      const monthlyResponse = await apiClient.get("/dashboard/monthly-stats/", {
        params: { periode }
      });

      // Construction de l'objet stats complet
      const dashboardData: DashboardStats = {
        total_commandes: statsResponse.data.total || 0,
        total_montant: statsResponse.data.montant_total || 0,
        activites_realisees: (statsResponse.data.execute || 0) + (statsResponse.data.livre || 0),
        activites_en_cours: statsResponse.data.en_cours || 0,
        evolution_montant: directionsResponse.data.evolution_montant || 0,
        evolution_commandes: directionsResponse.data.evolution_commandes || 0,
        delai_moyen: directionsResponse.data.delai_moyen || 0,
        directions: directionsResponse.data.directions || [],
        statistiques: {
          par_statut: {
            en_cours: statsResponse.data.en_cours || 0,
            execute: statsResponse.data.execute || 0,
            livre: statsResponse.data.livre || 0,
            annule: statsResponse.data.annule || 0
          },
          par_mois: monthlyResponse.data || [],
          recentes: recentesResponse.data.results?.slice(0, 5) || []
        }
      };

      setStats(dashboardData);

      // Initialiser les directions sélectionnées pour la comparaison
      if (dashboardData.directions.length >= 2 && selectedDirections.length === 0) {
        setSelectedDirections([
          dashboardData.directions[0].code,
          dashboardData.directions[1].code
        ]);
      }

    } catch (error: any) {
      console.error("Erreur lors du chargement du dashboard", error);
      toast({
        title: "Erreur",
        description: error?.response?.data?.message || "Impossible de charger les données du dashboard",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [periode, toast, selectedDirections]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ==============================
  // CALCUL DES DONNÉES DE COMPARAISON
  // ==============================
  useEffect(() => {
    if (stats && selectedDirections.length === 2) {
      const dir1 = stats.directions.find(d => d.code === selectedDirections[0]);
      const dir2 = stats.directions.find(d => d.code === selectedDirections[1]);

      if (dir1 && dir2) {
        setComparisonData({
          direction1: dir1.nom,
          direction2: dir2.nom,
          commandes_diff: ((dir1.nombre_commandes - dir2.nombre_commandes) / dir2.nombre_commandes) * 100,
          montant_diff: ((dir1.montant_total - dir2.montant_total) / dir2.montant_total) * 100,
          realisation_diff: ((dir1.activites_realisees - dir2.activites_realisees) / dir2.activites_realisees) * 100
        });
      }
    }
  }, [stats, selectedDirections]);

  // ==============================
  // PRÉPARATION DES DONNÉES POUR LES GRAPHIQUES
  // ==============================
  const chartData = useMemo(() => {
    if (!stats) return [];

    return stats.directions.map((dir, index) => ({
      name: dir.nom.split(' - ')[0],
      nom_complet: dir.nom,
      commandes: dir.nombre_commandes,
      montant: dir.montant_total,
      realisees: dir.activites_realisees,
      enCours: dir.activites_en_cours,
      evolution: dir.evolution,
      couleur: DIRECTION_COLORS[index % DIRECTION_COLORS.length]
    }));
  }, [stats]);

  const pieData = useMemo(() => {
    if (!stats?.statistiques.par_statut) return [];

    return Object.entries(stats.statistiques.par_statut).map(([key, value]) => ({
      name: key === 'en_cours' ? 'En cours' :
            key === 'execute' ? 'Exécuté' :
            key === 'livre' ? 'Livré' : 'Annulé',
      value,
      couleur: STATUT_COLORS[key as keyof typeof STATUT_COLORS]
    }));
  }, [stats]);

  const monthlyData = useMemo(() => {
    if (!stats?.statistiques.par_mois) return [];

    return stats.statistiques.par_mois.map(m => ({
      mois: format(new Date(m.mois), 'MMM yyyy', { locale: fr }),
      commandes: m.commandes,
      montant: m.montant / 1000000, // Conversion en millions
      realisees: m.realisees
    }));
  }, [stats]);

  // ==============================
  // ACTIONS
  // ==============================
  const handleRefresh = () => {
    fetchDashboardData(true);
  };

  const handleExport = async () => {
    try {
      const response = await apiClient.get('/export-stats/dashboard/', {
        responseType: 'blob',
        params: { periode }
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `dashboard_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast({
        title: "Export réussi",
        description: "Le rapport du dashboard a été généré avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'exporter le dashboard",
        variant: "destructive",
      });
    }
  };

  // ==============================
  // RENDU
  // ==============================
  return (
    <DashboardLayout>
      <div className="container mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* En-tête */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
              Tableau de bord
            </h1>
            <CardDescription className="text-xs sm:text-sm text-gray-600">
              Visualisez les performances et statistiques des activités
            </CardDescription>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Select value={periode} onValueChange={setPeriode}>
              <SelectTrigger className="w-full sm:w-[180px] text-xs sm:text-sm">
                <SelectValue placeholder="Période" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7jours">7 derniers jours</SelectItem>
                <SelectItem value="30jours">30 derniers jours</SelectItem>
                <SelectItem value="3mois">3 derniers mois</SelectItem>
                <SelectItem value="6mois">6 derniers mois</SelectItem>
                <SelectItem value="annee">Cette année</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="icon"
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex-shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={handleExport}
              className="flex-shrink-0"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {loading ? (
          // Skeleton loading
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-4 w-24 mb-2" />
                    <Skeleton className="h-8 w-32" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-80 w-full" />
          </div>
        ) : stats ? (
          <>
            {/* Cartes KPI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Total Commandes</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {formatNombre(stats.total_commandes)}
                      </p>
                      <div className="flex items-center mt-2">
                        {getEvolutionIcon(stats.evolution_commandes)}
                        <span className={`text-xs font-medium ${getEvolutionColor(stats.evolution_commandes)}`}>
                          {Math.abs(stats.evolution_commandes).toFixed(1)}% vs période précédente
                        </span>
                      </div>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-red-50 to-rose-50 rounded-lg">
                      <Package className="h-6 w-6 text-red-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Montant Total</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {formatMontant(stats.total_montant)}
                      </p>
                      <div className="flex items-center mt-2">
                        {getEvolutionIcon(stats.evolution_montant)}
                        <span className={`text-xs font-medium ${getEvolutionColor(stats.evolution_montant)}`}>
                          {Math.abs(stats.evolution_montant).toFixed(1)}% vs période précédente
                        </span>
                      </div>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-yellow-50 to-amber-50 rounded-lg">
                      <DollarSign className="h-6 w-6 text-yellow-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Activités Réalisées</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {formatNombre(stats.activites_realisees)}
                      </p>
                      <div className="flex items-center mt-2">
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          {((stats.activites_realisees / stats.total_commandes) * 100).toFixed(1)}% du total
                        </Badge>
                      </div>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg">
                      <CheckCircle className="h-6 w-6 text-green-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Délai Moyen</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {stats.delai_moyen} jours
                      </p>
                      <p className="text-xs text-gray-500 mt-2">
                        Entre DA et BC
                      </p>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg">
                      <Clock className="h-6 w-6 text-blue-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Graphiques principaux */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Commandes par direction */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-red-500" />
                    Commandes par direction
                  </CardTitle>
                  <CardDescription>
                    Répartition du nombre de commandes par direction
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis type="category" dataKey="name" width={100} />
                        <Tooltip
                          formatter={(value: any) => [formatNombre(value), "Commandes"]}
                          labelFormatter={(label) => `Direction: ${label}`}
                        />
                        <Legend />
                        <Bar dataKey="commandes" fill="#EF4444" name="Nombre de commandes" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Montants par direction */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-yellow-500" />
                    Montants par direction
                  </CardTitle>
                  <CardDescription>
                    Répartition des montants totaux par direction
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={60} />
                        <YAxis />
                        <Tooltip
                          formatter={(value: any) => [formatMontant(value), "Montant"]}
                        />
                        <Legend />
                        <Bar dataKey="montant" fill="#F59E0B" name="Montant total" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Graphiques supplémentaires */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Évolution mensuelle */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                    Évolution mensuelle
                  </CardTitle>
                  <CardDescription>
                    Commandes et montants par mois
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="mois" />
                        <YAxis yAxisId="left" />
                        <YAxis yAxisId="right" orientation="right" />
                        <Tooltip />
                        <Legend />
                        <Bar yAxisId="left" dataKey="commandes" fill="#3B82F6" name="Commandes" />
                        <Line yAxisId="right" type="monotone" dataKey="montant" stroke="#EF4444" name="Montant (millions)" />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Répartition par statut */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <PieChart className="h-5 w-5 text-purple-500" />
                    Répartition par statut
                  </CardTitle>
                  <CardDescription>
                    Distribution des activités par statut
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.couleur} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Comparaison entre directions */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Layers className="h-5 w-5 text-indigo-500" />
                      Comparaison entre directions
                    </CardTitle>
                    <CardDescription>
                      Comparez les performances de deux directions
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setComparaisonMode(!comparaisonMode)}
                  >
                    {comparaisonMode ? "Masquer" : "Afficher"} la comparaison
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {comparaisonMode && stats.directions.length >= 2 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Select
                        value={selectedDirections[0]}
                        onValueChange={(value) => setSelectedDirections([value, selectedDirections[1]])}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Direction 1" />
                        </SelectTrigger>
                        <SelectContent>
                          {stats.directions.map((dir) => (
                            <SelectItem key={dir.code} value={dir.code}>
                              {dir.nom}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Select
                        value={selectedDirections[1]}
                        onValueChange={(value) => setSelectedDirections([selectedDirections[0], value])}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Direction 2" />
                        </SelectTrigger>
                        <SelectContent>
                          {stats.directions.map((dir) => (
                            <SelectItem key={dir.code} value={dir.code}>
                              {dir.nom}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {comparisonData && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                        <Card>
                          <CardContent className="p-4">
                            <p className="text-sm text-gray-500">Différence commandes</p>
                            <p className={`text-xl font-bold ${getEvolutionColor(comparisonData.commandes_diff)}`}>
                              {comparisonData.commandes_diff > 0 ? '+' : ''}{comparisonData.commandes_diff.toFixed(1)}%
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {comparisonData.direction1} vs {comparisonData.direction2}
                            </p>
                          </CardContent>
                        </Card>

                        <Card>
                          <CardContent className="p-4">
                            <p className="text-sm text-gray-500">Différence montant</p>
                            <p className={`text-xl font-bold ${getEvolutionColor(comparisonData.montant_diff)}`}>
                              {comparisonData.montant_diff > 0 ? '+' : ''}{comparisonData.montant_diff.toFixed(1)}%
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {comparisonData.direction1} vs {comparisonData.direction2}
                            </p>
                          </CardContent>
                        </Card>

                        <Card>
                          <CardContent className="p-4">
                            <p className="text-sm text-gray-500">Différence réalisations</p>
                            <p className={`text-xl font-bold ${getEvolutionColor(comparisonData.realisation_diff)}`}>
                              {comparisonData.realisation_diff > 0 ? '+' : ''}{comparisonData.realisation_diff.toFixed(1)}%
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {comparisonData.direction1} vs {comparisonData.direction2}
                            </p>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Activités en cours et récentes */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Activités en cours par direction */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Clock className="h-5 w-5 text-orange-500" />
                    Activités en cours par direction
                  </CardTitle>
                  <CardDescription>
                    Répartition des activités en cours
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {chartData
                      .filter(d => d.enCours > 0)
                      .sort((a, b) => b.enCours - a.enCours)
                      .map((direction, index) => (
                        <div key={index} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium">{direction.name}</span>
                            <span className="text-gray-600">{direction.enCours} activités</span>
                          </div>
                          <Progress 
                            value={(direction.enCours / Math.max(...chartData.map(d => d.enCours))) * 100} 
                            className="h-2"
                          />
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>

              {/* Activités récentes */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-500" />
                    Activités récentes
                  </CardTitle>
                  <CardDescription>
                    Dernières activités enregistrées
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.statistiques.recentes.map((activite) => (
                      <div
                        key={activite.numero_ordre}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                        onClick={() => navigate(`/activites/${activite.numero_ordre}`)}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-gray-900">
                              #{activite.numero_ordre}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {activite.direction_label}
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-500 mt-1 truncate">
                            DA: {activite.numero_demande_achat}
                          </p>
                        </div>
                        <div className="text-right ml-4">
                          <p className="text-sm font-medium text-gray-900">
                            {formatMontant(activite.montant_marche)}
                          </p>
                          <Badge
                            className={`text-xs mt-1 ${
                              activite.statut === 'en_cours' ? 'bg-yellow-100 text-yellow-800' :
                              activite.statut === 'execute' ? 'bg-blue-100 text-blue-800' :
                              activite.statut === 'livre' ? 'bg-green-100 text-green-800' :
                              'bg-red-100 text-red-800'
                            }`}
                          >
                            {activite.statut_label}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Indicateurs de performance */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-emerald-500" />
                  Performance par direction
                </CardTitle>
                <CardDescription>
                  Taux de réalisation et progression
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Direction</th>
                        <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Commandes</th>
                        <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Montant</th>
                        <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Réalisées</th>
                        <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Taux réalisation</th>
                        <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Évolution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {chartData.map((direction, index) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: direction.couleur }}
                              />
                              <span className="text-sm font-medium">{direction.name}</span>
                            </div>
                          </td>
                          <td className="text-right py-3 px-4 text-sm">{formatNombre(direction.commandes)}</td>
                          <td className="text-right py-3 px-4 text-sm">{formatMontant(direction.montant)}</td>
                          <td className="text-right py-3 px-4 text-sm">{formatNombre(direction.realisees)}</td>
                          <td className="text-right py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-sm">
                                {direction.commandes > 0 
                                  ? ((direction.realisees / direction.commandes) * 100).toFixed(1)
                                  : 0}%
                              </span>
                              <Progress 
                                value={direction.commandes > 0 
                                  ? (direction.realisees / direction.commandes) * 100 
                                  : 0
                                }
                                className="w-20 h-2"
                              />
                            </div>
                          </td>
                          <td className="text-right py-3 px-4">
                            <span className={`text-sm font-medium ${getEvolutionColor(direction.evolution)}`}>
                              {direction.evolution > 0 ? '+' : ''}{direction.evolution.toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <AlertCircle className="h-12 w-12 text-red-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Aucune donnée disponible
                </h3>
                <p className="text-gray-600">
                  Impossible de charger les données du dashboard
                </p>
                <Button onClick={handleRefresh} className="mt-4">
                  Réessayer
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;