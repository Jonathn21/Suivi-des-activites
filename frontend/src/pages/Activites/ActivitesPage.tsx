import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { 
  Eye, 
  Plus, 
  Filter, 
  Search, 
  Calendar,
  FileText,
  CreditCard,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  Download,
  BarChart,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { AddActiviteDialog } from "@/components/AddActiviteDialog";
import { useToast } from "@/hooks/use-toast";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import apiClient from "@/lib/apiClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActiviteDetailDialog } from "@/components/ActiviteDetailDialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// ==============================
// INTERFACES ET TYPES
// ==============================

interface Activite {
  numero_ordre: number;
  date_enregistrement: string;
  date_demande_achat: string;
  date_bon_commande: string;
  numero_demande_achat: string;
  numero_bon_commande: string;
  direction: string;
  direction_label: string;
  montant_marche: number;
  type_livraison: string;
  type_livraison_label: string;
  description: string;
  statut: string;
  statut_label: string;
}

interface Filters {
  directions: Record<string, string>;
  statuts: Record<string, string>;
  types_livraison: Record<string, string>;
}

type SortField = keyof Activite | "duree";
type SortDirection = "asc" | "desc" | null;

interface SortConfig {
  field: SortField;
  direction: SortDirection;
}

interface Column {
  key: string;
  label: string;
  sortable: boolean;
  render?: (value: any, item: Activite) => React.ReactNode;
}

interface ColumnHelpers {
  handleViewDetails: (id: number) => void;
  handleDelete: (id: number) => void;
  formatDate: (date: string) => string;
  formatMontant: (montant: number) => string;
  calculateDaysSince?: (date: string) => number;
  calculateDuration: (dateDebut: string, dateFin: string) => number;
  getStatutIcon: (statut: string) => React.ReactNode;
  getStatutBadgeVariant: (statut: string) => "default" | "secondary" | "destructive" | "outline";
  getStatutClassName: (statut: string) => string;
  getDirectionBadgeVariant: (direction: string) => "default" | "secondary" | "outline";
  getTypeLivraisonIcon: (type: string) => React.ReactNode;
}

// ==============================
// COMPOSANTS COMMUNS
// ==============================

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
// CONFIGURATION DES TYPES D'ACTIVITÉS
// ==============================

const ACTIVITY_TYPES = {
  all: {
    title: "Gestion des Activités",
    description: "Gérez toutes les activités et suivez leur progression",
    apiEndpoint: "/activites/",
    statut: null
  },
  annulees: {
    title: "Activités Annulées",
    description: "Consultez les activités qui ont été annulées",
    apiEndpoint: "/activites-annulees/",
    statut: "annule"
  },
  encours: {
    title: "Activités en Cours",
    description: "Suivez les activités en cours de traitement",
    apiEndpoint: "/activites-en-cours",
    statut: "en_cours"
  },
  executees: {
    title: "Activités Exécutées",
    description: "Consultez les activités qui ont été exécutées",
    apiEndpoint: "/activites-executees/",
    statut: "execute"
  },
  livrees: {
    title: "Activités Livrées",
    description: "Consultez les activités qui ont été livrées",
    apiEndpoint: "/activites-livrees/",
    statut: "livre"
  }
} as const;

type ActivityType = keyof typeof ACTIVITY_TYPES;

// ==============================
// COMPOSANT PRINCIPAL
// ==============================

const ActivitesPage = () => {
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  // Déterminer le type d'activité à afficher basé sur l'URL
  const getActivityType = (): ActivityType => {
    const path = location.pathname;
    if (path.includes("annulees")) return "annulees";
    if (path.includes("en-cours")) return "encours";
    if (path.includes("executees")) return "executees";
    if (path.includes("livrees")) return "livrees";
    return "all";
  };

  const activityType = getActivityType();
  const activityConfig = ACTIVITY_TYPES[activityType];

  const [detailActiviteId, setDetailActiviteId] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // États pour les filtres
  const [searchValue, setSearchValue] = useState("");
  const [directionFilter, setDirectionFilter] = useState("all");
  const [statutFilter, setStatutFilter] = useState("all");
  
  // États pour les DatePickers
  const [dateDebut, setDateDebut] = useState<Date | undefined>(undefined);
  const [dateFin, setDateFin] = useState<Date | undefined>(undefined);
  const [dateDebutOpen, setDateDebutOpen] = useState(false);
  const [dateFinOpen, setDateFinOpen] = useState(false);
  
  // États pour les données
  const [activites, setActivites] = useState<Activite[]>([]);
  const [filteredActivites, setFilteredActivites] = useState<Activite[]>([]);
  const [filters, setFilters] = useState<Filters | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedActivite, setSelectedActivite] = useState<Activite | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: "date_demande_achat",
    direction: "desc"
  });

  // ==============================
  // HELPER FUNCTIONS
  // ==============================

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (window.innerWidth < 640) {
      return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const formatDateForAPI = (date: Date | undefined) => {
    if (!date) return "";
    return format(date, "yyyy-MM-dd");
  };

  const calculateDaysSince = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const daysSince = Math.ceil((today.getTime() - date.getTime()) / (1000 * 3600 * 24));
    return daysSince;
  };

  const calculateDuration = (dateDebut: string, dateFin: string) => {
    const startDate = new Date(dateDebut);
    const endDate = new Date(dateFin);
    const duration = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24));
    return duration;
  };

  const formatMontant = (montant: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(montant);
  };

  const getStatutBadgeVariant = (statut: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (statut) {
      case "en_cours":
        return "default";
      case "execute":
        return "secondary";
      case "livre":
        return "outline";
      case "annule":
        return "destructive";
      default:
        return "default";
    }
  };

  const getStatutIcon = (statut: string) => {
    switch (statut) {
      case "en_cours":
        return <Clock className="h-3 w-3 sm:h-4 sm:w-4" />;
      case "execute":
        return <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" />;
      case "livre":
        return <Truck className="h-3 w-3 sm:h-4 sm:w-4" />;
      case "annule":
        return <XCircle className="h-3 w-3 sm:h-4 sm:w-4" />;
      default:
        return null;
    }
  };

  const getStatutClassName = (statut: string) => {
    switch (statut) {
      case "livre":
        return "bg-green-100 text-green-800 border-green-200 hover:bg-green-100";
      default:
        return "";
    }
  };

  const getDirectionBadgeVariant = (direction: string): "default" | "secondary" | "outline" => {
    const directionsColor: Record<string, "default" | "secondary" | "outline"> = {
      'dg': "default",
      'dm': "secondary",
      'dt': "outline",
      'darh': "default",
      'depp': "secondary",
      'drb': "outline",
      'drt': "default",
      'dispatching': "secondary",
      'dfc': "outline",
      'dcgis': "default",
    };
    return directionsColor[direction] || "default";
  };

  const getTypeLivraisonIcon = (type: string) => {
    return type === 'payer_livraison' 
      ? <CreditCard className="h-3 w-3" /> 
      : <Truck className="h-3 w-3" />;
  };

  const helpers: ColumnHelpers = {
    handleViewDetails: (id: number) => {
      setDetailActiviteId(id);
      setDetailOpen(true);
    },
    handleDelete: (id: number) => {
      const activite = activites.find(a => a.numero_ordre === id);
      if (activite) setSelectedActivite(activite);
    },
    formatDate,
    formatMontant,
    calculateDaysSince,
    calculateDuration,
    getStatutIcon,
    getStatutBadgeVariant,
    getStatutClassName,
    getDirectionBadgeVariant,
    getTypeLivraisonIcon,
  };

  // ==============================
  // FETCH FUNCTIONS
  // ==============================

  const fetchActivites = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      
      if (searchValue) params.q = searchValue;
      if (directionFilter !== "all") params.direction = directionFilter;
      if (statutFilter !== "all") params.statut = statutFilter;
      
      const dateDebutStr = formatDateForAPI(dateDebut);
      const dateFinStr = formatDateForAPI(dateFin);
      
      if (dateDebutStr) params.date_debut = dateDebutStr;
      if (dateFinStr) params.date_fin = dateFinStr;

      const response = await apiClient.get(activityConfig.apiEndpoint, { params });
      
      setActivites(response.data.results || []);
      setFilteredActivites(response.data.results || []);
      setFilters(response.data.filters || null);
      setCurrentPage(1);
    } catch (error: any) {
      console.error("Erreur lors du chargement des activités", error);
      toast({
        title: "Erreur",
        description: error?.response?.data?.message || "Impossible de charger les activités",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [searchValue, directionFilter, statutFilter, dateDebut, dateFin, toast, activityConfig.apiEndpoint]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await apiClient.get("/statistiques-activites/");
      setStats(response.data);
    } catch (error) {
      console.error("Erreur lors du chargement des statistiques", error);
    }
  }, []);

  useEffect(() => {
    fetchActivites();
    fetchStats();
  }, [fetchActivites, fetchStats]);

  // ==============================
  // DELETE ACTIVITE
  // ==============================

  const handleDeleteActivite = async (activiteId: number) => {
    try {
      await apiClient.delete(`/activites/${activiteId}/supprimer/`);
      setActivites((prev) => prev.filter((act) => act.numero_ordre !== activiteId));
      setFilteredActivites((prev) => prev.filter((act) => act.numero_ordre !== activiteId));
      setSelectedActivite(null);
      toast({
        title: "Activité supprimée",
        description: "L'activité a été supprimée avec succès.",
      });
      fetchStats();
    } catch (error: any) {
      console.error("Erreur lors de la suppression", error);
      toast({
        title: "Erreur",
        description: error?.response?.data?.message || "Impossible de supprimer l'activité",
        variant: "destructive",
      });
    }
  };

  // ==============================
  // SORT
  // ==============================

  const handleSort = (field: SortField) => {
    let direction: SortDirection = "asc";
    if (sortConfig.field === field) {
      if (sortConfig.direction === "asc") direction = "desc";
      else if (sortConfig.direction === "desc") direction = null;
    }
    setSortConfig({ field, direction });
  };

  useEffect(() => {
    if (sortConfig.direction) {
      const sortedData = [...filteredActivites].sort((a, b) => {
        let aValue: any;
        let bValue: any;
        
        if (sortConfig.field === "duree") {
          aValue = calculateDuration(a.date_demande_achat, a.date_bon_commande);
          bValue = calculateDuration(b.date_demande_achat, b.date_bon_commande);
        } else if (sortConfig.field === "date_demande_achat" || sortConfig.field === "date_bon_commande" || sortConfig.field === "date_enregistrement") {
          aValue = new Date(a[sortConfig.field]).getTime();
          bValue = new Date(b[sortConfig.field]).getTime();
        } else {
          aValue = a[sortConfig.field as keyof Activite];
          bValue = b[sortConfig.field as keyof Activite];
        }
        
        if (typeof aValue === "string") aValue = aValue.toLowerCase();
        if (typeof bValue === "string") bValue = bValue.toLowerCase();
        
        if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
      
      setFilteredActivites(sortedData);
      setCurrentPage(1);
    }
  }, [sortConfig, filteredActivites]);

  const getSortIcon = (field: SortField) => {
    if (sortConfig.field !== field) {
      return <ChevronUp className="h-3 w-3 sm:h-4 sm:w-4 opacity-30 text-gray-400" />;
    }
    switch (sortConfig.direction) {
      case "asc":
        return <ChevronUp className="h-3 w-3 sm:h-4 sm:w-4 text-red-500" />;
      case "desc":
        return <ChevronDown className="h-3 w-3 sm:h-4 sm:w-4 text-red-500" />;
      default:
        return <ChevronUp className="h-3 w-3 sm:h-4 sm:w-4 opacity-30 text-gray-400" />;
    }
  };

  // ==============================
  // PAGINATION
  // ==============================

  const paginatedActivites = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredActivites.slice(startIndex, endIndex);
  }, [filteredActivites, currentPage, itemsPerPage]);

  const totalPages = useMemo(() => {
    return Math.ceil(filteredActivites.length / itemsPerPage);
  }, [filteredActivites.length, itemsPerPage]);

  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  }, [totalPages]);

  const goToPreviousPage = () => setCurrentPage(prev => Math.max(1, prev - 1));
  const goToNextPage = () => setCurrentPage(prev => Math.min(totalPages, prev + 1));

  // ==============================
  // COLONNES DU TABLEAU
  // ==============================

  const columns: Column[] = [
    {
      key: "numero_ordre",
      label: "N°",
      sortable: true,
      render: (value: number) => (
        <span className="font-medium text-sm sm:text-base bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
          #{value}
        </span>
      ),
    },
    
    {
      key: "date_demande_achat",
      label: "Date DA",
      sortable: true,
      render: (value: string) => {
        const daysSince = calculateDaysSince(value);
        
        return (
          <div className="flex flex-col min-w-0 max-w-[110px]">
            <div className="flex items-center">
              <Calendar className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4 text-red-500 flex-shrink-0" />
              <span className="text-xs sm:text-sm whitespace-nowrap text-gray-700 font-medium truncate">
                {formatDate(value)}
              </span>
            </div>
            {daysSince !== null && (
              <Badge 
                className={`mt-1 text-[10px] px-1.5 py-0.5 w-fit truncate ${
                  daysSince < 7 
                    ? 'bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200' 
                    : daysSince < 30
                    ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                    : 'bg-gray-50 text-gray-700'
                }`}
              >
                Il y a {daysSince}j
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      key: "date_bon_commande",
      label: "Date BC",
      sortable: true,
      render: (value: string) => {
        const daysSince = calculateDaysSince(value);
        
        return (
          <div className="flex flex-col min-w-0 max-w-[110px]">
            <div className="flex items-center">
              <Calendar className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4 text-red-500 flex-shrink-0" />
              <span className="text-xs sm:text-sm whitespace-nowrap text-gray-700 font-medium truncate">
                {formatDate(value)}
              </span>
            </div>
            {daysSince !== null && (
              <Badge 
                className={`mt-1 text-[10px] px-1.5 py-0.5 w-fit truncate ${
                  daysSince < 7 
                    ? 'bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200' 
                    : daysSince < 30
                    ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                    : 'bg-gray-50 text-gray-700'
                }`}
              >
                Il y a {daysSince}j
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      key: "duree",
      label: "Durée",
      sortable: true,
      render: (_: any, activite: Activite) => {
        const duree = calculateDuration(activite.date_demande_achat, activite.date_bon_commande);
        
        return (
          <div className="flex flex-col min-w-0 max-w-[90px]">
            <div className="flex items-center">
              <Clock className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4 text-red-500 flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium text-gray-800 truncate">{duree}j</span>
            </div>
          </div>
        );
      },
    },
    {
      key: "direction",
      label: "Direction",
      sortable: true,
      render: (_: any, activite: Activite) => (
        <div className="max-w-[110px]">
          <Badge 
            variant={getDirectionBadgeVariant(activite.direction)}
            className="capitalize text-[10px] sm:text-xs whitespace-nowrap truncate bg-gradient-to-r from-gray-50 to-gray-100 text-gray-700 w-full border-gray-200"
          >
            {activite.direction_label}
          </Badge>
        </div>
      ),
    },
    {
      key: "montant_marche",
      label: "Montant",
      sortable: true,
      render: (value: number) => (
        <div className="max-w-[100px]">
          <span className="text-xs sm:text-sm font-medium bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent truncate block">
            {formatMontant(value)}
          </span>
        </div>
      ),
    },
    {
      key: "type_livraison",
      label: "Livraison",
      sortable: true,
      render: (_: any, activite: Activite) => (
        <div className="flex items-center min-w-0 max-w-[100px]">
          {getTypeLivraisonIcon(activite.type_livraison)}
          <span className="ml-1 text-xs sm:text-sm truncate text-gray-800">
            {activite.type_livraison_label}
          </span>
        </div>
      ),
    },
    {
      key: "statut",
      label: "Statut",
      sortable: true,
      render: (_: any, activite: Activite) => (
        <div className="max-w-[90px]">
          <Badge 
            variant={getStatutBadgeVariant(activite.statut)} 
            className={`flex items-center gap-1 capitalize w-fit text-[10px] sm:text-xs whitespace-nowrap truncate ${getStatutClassName(activite.statut)}`}
          >
            {getStatutIcon(activite.statut)}
            <span className="ml-1 truncate">{activite.statut_label}</span>
          </Badge>
        </div>
      ),
    },
    {
      key: "date_enregistrement",
      label: "Créé le",
      sortable: true,
      render: (value: string) => (
        <div className="flex flex-col min-w-0 max-w-[100px]">
          <span className="text-xs sm:text-sm text-gray-700 truncate">
            {formatDate(value)}
          </span>
        </div>
      ),
    },
    {
      key: "actions",
      label: "",
      sortable: false,
      render: (_: any, activite: Activite) => (
        <div className="flex space-x-1 justify-end">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => helpers.handleViewDetails(activite.numero_ordre)}
            title="Voir les détails"
            className="h-7 w-7 sm:h-8 sm:w-8 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 text-gray-700 hover:text-gray-800"
          >
            <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => helpers.handleDelete(activite.numero_ordre)}
            className="h-7 w-7 sm:h-8 sm:w-8 bg-gradient-to-r from-red-50 to-rose-50 text-red-600 hover:from-red-100 hover:to-rose-100 hover:text-red-700"
            title="Supprimer"
          >
            <XCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Button>
        </div>
      ),
    },
  ];

  // ==============================
  // FILTERS
  // ==============================

  const resetFilters = () => {
    setSearchValue("");
    setDirectionFilter("all");
    setStatutFilter("all");
    setDateDebut(undefined);
    setDateFin(undefined);
    setSortConfig({ field: "date_demande_achat", direction: "desc" });
    setIsMobileFiltersOpen(false);
    setCurrentPage(1);
  };

  const handleExport = async (format: string = 'csv') => {
    try {
      const response = await apiClient.get(`/export-activites/${format}/`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `activites.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast({
        title: "Export réussi",
        description: `Les activités ont été exportées au format ${format.toUpperCase()}`,
      });
    } catch (error) {
      console.error("Erreur lors de l'export", error);
      toast({
        title: "Erreur",
        description: "Impossible d'exporter les activités",
        variant: "destructive",
      });
    }
  };

  // Composant en-tête triable
  const SortableHeader = ({ column }: { column: Column }) => {
    if (!column.sortable) {
      return <span className="text-xs sm:text-sm font-medium text-gray-900">{column.label}</span>;
    }
    return (
      <Button
        variant="ghost"
        className="p-0 h-auto text-xs sm:text-sm font-medium hover:bg-transparent flex items-center gap-1 text-gray-900 hover:text-red-600 transition-colors"
        onClick={() => handleSort(column.key as SortField)}
      >
        <span>{column.label}</span>
        <span className="flex-shrink-0">{getSortIcon(column.key as SortField)}</span>
      </Button>
    );
  };

  // Composant de filtres mobiles
  const MobileFilters = () => (
    <Sheet open={isMobileFiltersOpen} onOpenChange={setIsMobileFiltersOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="md:hidden flex items-center gap-2 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200">
          <Filter className="h-4 w-4" />
          Filtres
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[85vw] sm:w-[400px] overflow-y-auto">
        <SheetHeader className="mb-6">
          <SheetTitle className="bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">Filtres</SheetTitle>
        </SheetHeader>
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-800">Recherche</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-red-500" />
              <Input
                placeholder="Rechercher par n° DA, n° BC..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="pl-10 focus:border-red-400 focus:ring-red-400"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-800">Direction</label>
            <Select value={directionFilter} onValueChange={setDirectionFilter}>
              <SelectTrigger className="focus:border-red-400 focus:ring-red-400">
                <SelectValue placeholder="Sélectionner une direction" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les directions</SelectItem>
                {filters?.directions && Object.entries(filters.directions).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-800">Statut</label>
            <Select value={statutFilter} onValueChange={setStatutFilter}>
              <SelectTrigger className="focus:border-red-400 focus:ring-red-400">
                <SelectValue placeholder="Sélectionner un statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                {filters?.statuts && Object.entries(filters.statuts).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DatePickerField
            label="Date début"
            date={dateDebut}
            setDate={setDateDebut}
            open={dateDebutOpen}
            setOpen={setDateDebutOpen}
            placeholder="Sélectionner une date"
          />

          <DatePickerField
            label="Date fin"
            date={dateFin}
            setDate={setDateFin}
            open={dateFinOpen}
            setOpen={setDateFinOpen}
            placeholder="Sélectionner une date"
          />

          <div className="pt-4 space-y-3">
            <Button onClick={() => { fetchActivites(); setIsMobileFiltersOpen(false); }} className="w-full bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md">
              <RefreshCw className="h-4 w-4 mr-2" />
              Actualiser
            </Button>
            <Button onClick={resetFilters} variant="outline" className="w-full text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200">
              Réinitialiser
            </Button>
            <Button onClick={() => setIsMobileFiltersOpen(false)} variant="ghost" className="w-full text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600">
              Fermer
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );

  return (
    <DashboardLayout>
      <div className="container mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* En-tête */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                {activityConfig.title}
              </h1>
              <CardDescription className="text-xs sm:text-sm text-gray-600">
                {activityConfig.description}
              </CardDescription>
            </div>
            <MobileFilters />
          </div>

          {/* Barre d'actions mobiles */}
          <div className="flex flex-wrap gap-2 md:hidden">
            <Button variant="outline" size="sm" onClick={fetchActivites} className="flex items-center gap-1 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200">
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">Actualiser</span>
            </Button>
            <Button variant="outline" size="sm" onClick={resetFilters} className="flex items-center gap-1 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200">
              <Filter className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">Réinitialiser</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('csv')}
              disabled={activites.length === 0}
              className="flex items-center gap-1 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">Exporter</span>
            </Button>
            <AddActiviteDialog onSuccess={() => {
              fetchActivites();
              fetchStats();
            }}>
              <Button size="sm" className="flex items-center gap-1 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200">
                <Plus className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only">Ajouter</span>
              </Button>
            </AddActiviteDialog>
          </div>
        </div>

        {/* Cartes des statistiques */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <Card className="hover:shadow-lg transition-colors">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="p-2 sm:p-3 bg-gradient-to-br from-red-50 to-rose-50 rounded-lg">
                    <BarChart className="h-4 w-4 sm:h-5 sm:w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">Total</p>
                    <p className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">{stats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-lg transition-colors">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="p-2 sm:p-3 bg-gradient-to-br from-yellow-50 to-amber-50 rounded-lg">
                    <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">En cours</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.en_cours || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-lg transition-colors">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="p-2 sm:p-3 bg-gradient-to-br from-purple-50 to-violet-50 rounded-lg">
                    <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">Exécuté</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.execute || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-lg transition-colors">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="p-2 sm:p-3 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg">
                    <Truck className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">Livré</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.livre || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-lg transition-colors">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="p-2 sm:p-3 bg-gradient-to-br from-red-50 to-rose-50 rounded-lg">
                    <XCircle className="h-4 w-4 sm:h-5 sm:w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">Annulé</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.annule || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Carte des filtres (desktop) */}
        <Card className="hidden md:block">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="font-semibold text-sm sm:text-base bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">Filtres et recherche</h3>
                <p className="text-xs sm:text-sm text-gray-600">Affinez votre recherche selon différents critères</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={fetchActivites} className="flex items-center gap-2 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200">
                  <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Actualiser</span>
                </Button>
                <Button variant="outline" size="sm" onClick={resetFilters} className="flex items-center gap-2 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200">
                  <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Réinitialiser</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport('csv')}
                  disabled={activites.length === 0}
                  className="flex items-center gap-2 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200"
                >
                  <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Exporter</span>
                </Button>
                <AddActiviteDialog onSuccess={() => {
                  fetchActivites();
                  fetchStats();
                }}>
                  <Button size="sm" className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200">
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden sm:inline">Nouvelle activité</span>
                  </Button>
                </AddActiviteDialog>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-red-500" />
                <Input
                  placeholder="Rechercher par n° DA, n° BC ou description..."
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  className="pl-10 focus:border-red-400 focus:ring-red-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-medium text-gray-800">Direction</label>
                  <Select value={directionFilter} onValueChange={setDirectionFilter}>
                    <SelectTrigger className="text-xs sm:text-sm focus:border-red-400 focus:ring-red-400">
                      <SelectValue placeholder="Direction" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toutes</SelectItem>
                      {filters?.directions && Object.entries(filters.directions).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs sm:text-sm font-medium text-gray-800">Statut</label>
                  <Select value={statutFilter} onValueChange={setStatutFilter}>
                    <SelectTrigger className="text-xs sm:text-sm focus:border-red-400 focus:ring-red-400">
                      <SelectValue placeholder="Statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous</SelectItem>
                      {filters?.statuts && Object.entries(filters.statuts).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <DatePickerField
                  label="Date début"
                  date={dateDebut}
                  setDate={setDateDebut}
                  open={dateDebutOpen}
                  setOpen={setDateDebutOpen}
                  placeholder="Sélectionner une date"
                />

                <DatePickerField
                  label="Date fin"
                  date={dateFin}
                  setDate={setDateFin}
                  open={dateFinOpen}
                  setOpen={setDateFinOpen}
                  placeholder="Sélectionner une date"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Carte du tableau */}
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            {loading ? (
              <div className="space-y-3 sm:space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-10 sm:h-12 w-full bg-gradient-to-r from-gray-100 to-gray-50" />
                ))}
              </div>
            ) : (
              <>
                {/* En-tête du tableau */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3 sm:mb-4">
                  <h3 className="font-semibold text-sm sm:text-base bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                    {filteredActivites.length} activité{filteredActivites.length !== 1 ? 's' : ''}
                  </h3>
                  {stats && (
                    <div className="flex flex-wrap gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600">
                      <span>Montant total: <span className="font-medium text-red-600">{formatMontant(stats.montant_total || 0)}</span></span>
                      <span className="hidden sm:inline">•</span>
                      <span><span className="font-medium text-red-600">{stats.activites_recentes || 0}</span> récentes (30j)</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm text-gray-600">Afficher</span>
                    <Select value={itemsPerPage.toString()} onValueChange={(value) => { setItemsPerPage(Number(value)); setCurrentPage(1); }}>
                      <SelectTrigger className="w-[80px] h-8 sm:h-9 text-xs sm:text-sm focus:border-red-400 focus:ring-red-400">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="25">25</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-xs sm:text-sm text-gray-600">par page</span>
                  </div>
                </div>

                {/* Version Desktop - Tableau */}
                <div className="hidden md:block overflow-hidden border rounded-lg">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50">
                        <tr>
                          {columns.map((column) => (
                            <th key={column.key} scope="col" className="px-6 py-3 text-left">
                              <SortableHeader column={column} />
                            </th>
                          ))}
                        </tr>
                      </thead>
                      
                      <tbody className="divide-y divide-gray-200 bg-white">
                        {filteredActivites.length === 0 ? (
                          <tr>
                            <td colSpan={columns.length} className="px-6 py-12 text-center">
                              <div className="flex items-center justify-center">
                                <FileText className="h-12 w-12 text-red-300" />
                              </div>
                              <h3 className="font-medium text-lg mb-1 text-gray-900 mt-4">Aucune activité</h3>
                              <p className="text-gray-600">Aucune activité ne correspond à vos critères</p>
                            </td>
                          </tr>
                        ) : (
                          paginatedActivites.map((activite) => (
                            <tr key={activite.numero_ordre} className="hover:bg-gradient-to-r hover:from-red-50/30 hover:to-rose-50/30 transition-colors">
                              {columns.map((column) => (
                                <td key={column.key} className="px-6 py-4">
                                  {column.render
                                    ? column.render(activite[column.key as keyof Activite], activite)
                                    : activite[column.key as keyof Activite]}
                                </td>
                              ))}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Version Mobile - Cartes */}
                <div className="md:hidden space-y-3">
                  {filteredActivites.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="flex items-center justify-center">
                        <FileText className="h-10 w-10 text-red-300" />
                      </div>
                      <h3 className="font-medium text-base mb-1 text-gray-900 mt-3">Aucune activité</h3>
                      <p className="text-xs text-gray-600">Aucune activité ne correspond à vos critères</p>
                    </div>
                  ) : (
                    paginatedActivites.map((activite) => (
                      <Card key={activite.numero_ordre} className="overflow-hidden hover:border-red-200 transition-colors">
                        <CardContent className="p-3">
                          <div className="space-y-3">
                            {/* En-tête avec numéro et statut */}
                            <div className="flex justify-between items-start gap-2">
                              <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-sm bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent truncate">
                                  Activité #{activite.numero_ordre}
                                </h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge 
                                    variant={getDirectionBadgeVariant(activite.direction)}
                                    className="capitalize text-[10px] px-1.5 py-0 bg-gradient-to-r from-gray-50 to-gray-100 text-gray-700"
                                  >
                                    {activite.direction_label}
                                  </Badge>
                                </div>
                              </div>
                              <Badge 
                                variant={getStatutBadgeVariant(activite.statut)} 
                                className={`flex items-center gap-1 capitalize shrink-0 text-[10px] ${getStatutClassName(activite.statut)}`}
                              >
                                {getStatutIcon(activite.statut)}
                                <span className="ml-1">{activite.statut_label}</span>
                              </Badge>
                            </div>

                            {/* Documents */}
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className="space-y-1">
                                <span className="font-medium text-gray-700">N° DA</span>
                                <div className="flex items-center">
                                  <FileText className="h-3 w-3 mr-1 text-red-500 flex-shrink-0" />
                                  <span className="truncate text-gray-800">{activite.numero_demande_achat}</span>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <span className="font-medium text-gray-700">N° BC</span>
                                <div className="flex items-center">
                                  <FileText className="h-3 w-3 mr-1 text-red-500 flex-shrink-0" />
                                  <span className="truncate text-gray-800">{activite.numero_bon_commande}</span>
                                </div>
                              </div>
                            </div>

                            {/* Dates */}
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className="space-y-1">
                                <span className="font-medium text-gray-700">Date DA</span>
                                <div className="flex items-center">
                                  <Calendar className="h-3 w-3 mr-1 text-red-500 flex-shrink-0" />
                                  <span className="text-gray-800">{formatDate(activite.date_demande_achat)}</span>
                                </div>
                                <Badge 
                                  className={`mt-1 text-[10px] px-1.5 py-0.5 w-fit ${
                                    calculateDaysSince(activite.date_demande_achat) < 7 
                                      ? 'bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200' 
                                      : calculateDaysSince(activite.date_demande_achat) < 30
                                      ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                                      : 'bg-gray-50 text-gray-700'
                                  }`}
                                >
                                  Il y a {calculateDaysSince(activite.date_demande_achat)}j
                                </Badge>
                              </div>
                              <div className="space-y-1">
                                <span className="font-medium text-gray-700">Date BC</span>
                                <div className="flex items-center">
                                  <Calendar className="h-3 w-3 mr-1 text-red-500 flex-shrink-0" />
                                  <span className="text-gray-800">{formatDate(activite.date_bon_commande)}</span>
                                </div>
                                <Badge 
                                  className={`mt-1 text-[10px] px-1.5 py-0.5 w-fit ${
                                    calculateDaysSince(activite.date_bon_commande) < 7 
                                      ? 'bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200' 
                                      : calculateDaysSince(activite.date_bon_commande) < 30
                                      ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                                      : 'bg-gray-50 text-gray-700'
                                  }`}
                                >
                                  Il y a {calculateDaysSince(activite.date_bon_commande)}j
                                </Badge>
                              </div>
                            </div>

                            {/* Durée, montant et type livraison */}
                            <div className="grid grid-cols-3 gap-2 text-xs">
                              <div className="space-y-1">
                                <span className="font-medium text-gray-700">Durée</span>
                                <div className="flex items-center">
                                  <Clock className="h-3 w-3 mr-1 text-red-500" />
                                  <span className="font-semibold bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                                    {calculateDuration(activite.date_demande_achat, activite.date_bon_commande)}j
                                  </span>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <span className="font-medium text-gray-700">Montant</span>
                                <p className="font-semibold bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                                  {formatMontant(activite.montant_marche)}
                                </p>
                              </div>
                              <div className="space-y-1">
                                <span className="font-medium text-gray-700">Livraison</span>
                                <div className="flex items-center">
                                  {getTypeLivraisonIcon(activite.type_livraison)}
                                  <span className="ml-1 text-gray-800 truncate">{activite.type_livraison_label}</span>
                                </div>
                              </div>
                            </div>

                            {/* Description si présente */}
                            {activite.description && activite.description !== "Description à compléter" && (
                              <div className="text-xs">
                                <span className="font-medium text-gray-700">Description</span>
                                <p className="text-gray-600 line-clamp-2 mt-1">{activite.description}</p>
                              </div>
                            )}

                            {/* Date d'enregistrement */}
                            <div className="text-[10px] text-gray-500 flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5 text-red-400" />
                              <span>Créé le {formatDate(activite.date_enregistrement)}</span>
                            </div>

                            {/* Actions */}
                            <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                              <div className="flex items-center text-xs text-gray-600">
                                <span>N° {activite.numero_ordre}</span>
                              </div>
                              <div className="flex space-x-1">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => helpers.handleViewDetails(activite.numero_ordre)}
                                  className="h-7 px-2 text-xs text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50"
                                >
                                  <Eye className="h-3.5 w-3.5 mr-1 text-red-500" />
                                  Détails
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => setSelectedActivite(activite)}
                                  className="h-7 px-2 text-xs bg-gradient-to-r from-red-50 to-rose-50 text-red-600 hover:from-red-100 hover:to-rose-100"
                                >
                                  <XCircle className="h-3.5 w-3.5 mr-1" />
                                  Supprimer
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>

                {/* Pagination */}
                {paginatedActivites.length > 0 && (
                  <div className="flex flex-col md:flex-row items-center justify-between gap-3 pt-4 md:pt-6 border-t mt-4 md:mt-6">
                    <div className="text-xs sm:text-sm text-gray-600">
                      Affichage de {(currentPage - 1) * itemsPerPage + 1} à {Math.min(currentPage * itemsPerPage, filteredActivites.length)} sur {filteredActivites.length}
                    </div>
                    <div className="flex items-center gap-1 md:gap-2">
                      <Button variant="outline" size="sm" onClick={goToPreviousPage} disabled={currentPage === 1} className="h-8 sm:h-9 px-2 sm:px-3 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200">
                        <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        <span className="hidden md:inline ml-1 text-xs sm:text-sm">Précédent</span>
                      </Button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                            let pageNum: number;
                            if (totalPages <= 5) pageNum = i + 1;
                            else if (currentPage <= 3) pageNum = i + 1;
                            else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                            else pageNum = currentPage - 2 + i;
                            return (
                            <Button
                              key={pageNum}
                              variant={currentPage === pageNum ? "default" : "outline"}
                              size="sm"
                              onClick={() => goToPage(pageNum)}
                              className={`h-8 sm:h-9 min-w-[32px] sm:min-w-[40px] px-1 sm:px-2 text-xs sm:text-sm ${
                                currentPage === pageNum 
                                  ? "bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md" 
                                  : "text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200"
                              }`}
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                      </div>
                      <Button variant="outline" size="sm" onClick={goToNextPage} disabled={currentPage === totalPages} className="h-8 sm:h-9 px-2 sm:px-3 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 border-gray-200">
                        <span className="hidden md:inline mr-1 text-xs sm:text-sm">Suivant</span>
                        <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Modal de confirmation de suppression */}
            {selectedActivite && (
              <DeleteConfirmDialog
                title="Supprimer l'activité"
                description={`Êtes-vous sûr de vouloir supprimer l'activité n°${selectedActivite.numero_ordre} (DA: ${selectedActivite.numero_demande_achat}) ? Cette action est irréversible.`}
                onConfirm={() => handleDeleteActivite(selectedActivite.numero_ordre)}
                open={true}
                onOpenChange={(open) => !open && setSelectedActivite(null)}
              />
            )}
            <ActiviteDetailDialog
              activiteId={detailActiviteId}
              open={detailOpen}
              onOpenChange={setDetailOpen}
              onDelete={(id) => {
                setDetailOpen(false);
                const act = activites.find(a => a.numero_ordre === id);
                if (act) setSelectedActivite(act);
              }}
            />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ActivitesPage;