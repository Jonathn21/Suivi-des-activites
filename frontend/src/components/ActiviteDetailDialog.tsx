import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Calendar,
  Clock,
  Truck,
  CreditCard,
  FileText,
  Building2,
  TrendingUp,
  CheckCircle,
  XCircle,
  Hash,
  Edit,
  Trash2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import apiClient from "@/lib/apiClient";
import { useToast } from "@/hooks/use-toast";

interface ActiviteDetail {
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

interface ActiviteDetailDialogProps {
  activiteId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete?: (id: number) => void;
  onEdit?: (id: number) => void;
  onStatutChange?: () => void; // Nouveau callback pour rafraîchir après changement de statut
}

const STATUT_CHOICES = [
  { value: "en_cours", label: "En cours", icon: Clock, color: "blue" },
  { value: "execute", label: "Exécuté", icon: CheckCircle, color: "purple" },
  { value: "livre", label: "Livré", icon: Truck, color: "green" },
  { value: "annule", label: "Annulé", icon: XCircle, color: "red" },
];

const formatDate = (dateString: string) => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatMontant = (montant: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(montant);

const calculateDuration = (dateDebut: string, dateFin: string) => {
  const start = new Date(dateDebut);
  const end = new Date(dateFin);
  return Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24));
};

const calculateDaysSince = (dateString: string) => {
  const date = new Date(dateString);
  const today = new Date();
  return Math.ceil((today.getTime() - date.getTime()) / (1000 * 3600 * 24));
};

const getStatutConfig = (statut: string) => {
  const found = STATUT_CHOICES.find((s) => s.value === statut) || STATUT_CHOICES[0];
  return {
    icon: <found.icon className="h-4 w-4" />,
    className: `bg-${found.color}-50 text-${found.color}-700 border-${found.color}-200`,
    dotColor: `bg-${found.color}-500`,
  };
};

const InfoRow = ({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex items-start gap-3">
    <div className="mt-0.5 text-gray-400 flex-shrink-0">{icon}</div>
    <div className="flex-1 min-w-0">
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <div className="text-sm font-medium text-gray-900">{children}</div>
    </div>
  </div>
);

export const ActiviteDetailDialog: React.FC<ActiviteDetailDialogProps> = ({
  activiteId,
  open,
  onOpenChange,
  onDelete,
  onEdit,
  onStatutChange,
}) => {
  const [activite, setActivite] = useState<ActiviteDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatingStatut, setUpdatingStatut] = useState(false);
  const [selectedStatut, setSelectedStatut] = useState<string>("");
  const { toast } = useToast();

  useEffect(() => {
    if (open && activiteId !== null) {
      fetchDetail();
    } else {
      setActivite(null);
      setSelectedStatut("");
    }
  }, [open, activiteId]);

  useEffect(() => {
    if (activite) {
      setSelectedStatut(activite.statut);
    }
  }, [activite]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`/activites/${activiteId}/`);
      setActivite(response.data);
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: "Impossible de charger les détails de l'activité",
        variant: "destructive",
      });
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  const handleStatutChange = async (newStatut: string) => {
    if (!activite || newStatut === activite.statut) return;

    setUpdatingStatut(true);
    try {
      const response = await apiClient.post(`/activite/${activiteId}/update-statut/`, {
        statut: newStatut,
      });

      if (response.data.success) {
        toast({
          title: "Statut mis à jour",
          description: `L'activité est maintenant ${STATUT_CHOICES.find(s => s.value === newStatut)?.label}`,
        });
        
        // Rafraîchir les détails
        await fetchDetail();
        
        // Notifier le parent pour rafraîchir la liste
        if (onStatutChange) {
          onStatutChange();
        }
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error?.response?.data?.message || "Impossible de mettre à jour le statut",
        variant: "destructive",
      });
      // Revenir à l'ancien statut
      setSelectedStatut(activite.statut);
    } finally {
      setUpdatingStatut(false);
    }
  };

  const statutConfig = activite ? getStatutConfig(activite.statut) : null;
  const duree = activite
    ? calculateDuration(activite.date_demande_achat, activite.date_bon_commande)
    : 0;
  const daysSinceDA = activite
    ? calculateDaysSince(activite.date_demande_achat)
    : 0;

  const getStatutColor = (statut: string) => {
    const colors = {
      en_cours: "border-blue-200 bg-blue-50 text-blue-700",
      execute: "border-purple-200 bg-purple-50 text-purple-700",
      livre: "border-green-200 bg-green-50 text-green-700",
      annule: "border-red-200 bg-red-50 text-red-700",
    };
    return colors[statut as keyof typeof colors] || "border-gray-200 bg-gray-50 text-gray-700";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        {loading || !activite ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-6 pt-6 pb-4 border-b bg-gray-50/50">
              <DialogHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <DialogTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <Hash className="h-5 w-5 text-gray-400" />
                      Activité n°{activite.numero_ordre}
                    </DialogTitle>
                    <p className="text-xs text-gray-500 mt-1">
                      Créée le {formatDate(activite.date_enregistrement)}
                    </p>
                  </div>
                  
                  {/* Sélecteur de statut */}
                  <div className="flex items-center gap-2">
                    <Select
                      value={selectedStatut}
                      onValueChange={handleStatutChange}
                      disabled={updatingStatut}
                    >
                      <SelectTrigger 
                        className={`w-[180px] border ${getStatutColor(selectedStatut)}`}
                      >
                        <SelectValue placeholder="Changer le statut" />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUT_CHOICES.map((choice) => {
                          const Icon = choice.icon;
                          return (
                            <SelectItem 
                              key={choice.value} 
                              value={choice.value}
                              className="cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <Icon className={`h-4 w-4 text-${choice.color}-500`} />
                                <span>{choice.label}</span>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {updatingStatut && (
                      <RefreshCw className="h-4 w-4 animate-spin text-gray-400" />
                    )}
                  </div>
                </div>
              </DialogHeader>

              {/* KPI rapides */}
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="bg-white rounded-lg border p-3 text-center">
                  <p className="text-xs text-gray-500 mb-1">Montant</p>
                  <p className="text-sm font-bold text-gray-900 truncate">
                    {formatMontant(activite.montant_marche)}
                  </p>
                </div>
                <div className="bg-white rounded-lg border p-3 text-center">
                  <p className="text-xs text-gray-500 mb-1">Durée DA → BC</p>
                  <p className="text-sm font-bold text-gray-900">
                    {duree} jours
                  </p>
                </div>
                <div className="bg-white rounded-lg border p-3 text-center">
                  <p className="text-xs text-gray-500 mb-1">Depuis DA</p>
                  <p
                    className={`text-sm font-bold ${
                      daysSinceDA < 7
                        ? "text-red-600"
                        : daysSinceDA < 30
                        ? "text-yellow-600"
                        : "text-gray-900"
                    }`}
                  >
                    {daysSinceDA}j
                  </p>
                </div>
              </div>
            </div>

            {/* Corps */}
            <div className="px-6 py-5 space-y-6">
              {/* Documents */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Documents
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <InfoRow
                    icon={<FileText className="h-4 w-4" />}
                    label="N° Demande d'achat"
                  >
                    <span className="font-mono">
                      {activite.numero_demande_achat}
                    </span>
                  </InfoRow>
                  <InfoRow
                    icon={<FileText className="h-4 w-4" />}
                    label="N° Bon de commande"
                  >
                    <span className="font-mono">
                      {activite.numero_bon_commande}
                    </span>
                  </InfoRow>
                </div>
              </div>

              <Separator />

              {/* Dates */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Dates
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <InfoRow
                    icon={<Calendar className="h-4 w-4" />}
                    label="Date de la DA"
                  >
                    <div>
                      <span>{formatDate(activite.date_demande_achat)}</span>
                      <Badge
                        className={`ml-2 text-[10px] px-1.5 py-0 ${
                          daysSinceDA < 7
                            ? "bg-red-50 text-red-700 border-red-200"
                            : daysSinceDA < 30
                            ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                            : "bg-gray-50 text-gray-600"
                        }`}
                      >
                        il y a {daysSinceDA}j
                      </Badge>
                    </div>
                  </InfoRow>
                  <InfoRow
                    icon={<Calendar className="h-4 w-4" />}
                    label="Date du bon de commande"
                  >
                    {formatDate(activite.date_bon_commande)}
                  </InfoRow>
                </div>
                <div className="mt-4">
                  <InfoRow
                    icon={<Clock className="h-4 w-4" />}
                    label="Durée du cycle"
                  >
                    <div className="flex items-center gap-2">
                      <span>{duree} jours</span>
                      <div className="flex-1 max-w-[120px]">
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              duree < 30
                                ? "bg-green-500"
                                : duree < 60
                                ? "bg-yellow-500"
                                : "bg-red-500"
                            }`}
                            style={{
                              width: `${Math.min(100, (duree / 90) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                      <span className="text-xs text-gray-400">/ 90j réf.</span>
                    </div>
                  </InfoRow>
                </div>
              </div>

              <Separator />

              {/* Organisation */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Organisation
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <InfoRow
                    icon={<Building2 className="h-4 w-4" />}
                    label="Direction"
                  >
                    <Badge
                      variant="outline"
                      className="bg-gray-50 text-gray-700 font-medium"
                    >
                      {activite.direction_label}
                    </Badge>
                  </InfoRow>
                  <InfoRow
                    icon={
                      activite.type_livraison === "payer_livraison" ? (
                        <CreditCard className="h-4 w-4" />
                      ) : (
                        <Truck className="h-4 w-4" />
                      )
                    }
                    label="Type de livraison"
                  >
                    {activite.type_livraison_label}
                  </InfoRow>
                </div>
              </div>

              <Separator />

              {/* Financier */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Financier
                </h3>
                <InfoRow
                  icon={<TrendingUp className="h-4 w-4" />}
                  label="Montant du marché"
                >
                  <span className="text-base font-bold text-gray-900">
                    {formatMontant(activite.montant_marche)}
                  </span>
                </InfoRow>
              </div>

              {/* Description */}
              {activite.description &&
                activite.description !== "Description à compléter" && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                        Description
                      </h3>
                      <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-lg p-3 border">
                        {activite.description}
                      </p>
                    </div>
                  </>
                )}
            </div>

            {/* Footer actions */}
            {(onEdit || onDelete) && (
              <div className="px-6 py-4 border-t bg-gray-50/50 flex justify-end gap-2">
                {onDelete && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onDelete(activite.numero_ordre);
                      onOpenChange(false);
                    }}
                    className="text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
                  >
                    <Trash2 className="h-4 w-4 mr-1.5" />
                    Supprimer
                  </Button>
                )}
                {onEdit && (
                  <Button
                    size="sm"
                    onClick={() => {
                      onEdit(activite.numero_ordre);
                      onOpenChange(false);
                    }}
                    className="bg-gray-900 hover:bg-gray-800 text-white"
                  >
                    <Edit className="h-4 w-4 mr-1.5" />
                    Modifier
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ActiviteDetailDialog;