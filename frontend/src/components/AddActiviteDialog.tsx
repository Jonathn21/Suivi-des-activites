// components/AddActiviteDialog.tsx
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import apiClient from "@/lib/apiClient";
import { Loader2 } from "lucide-react";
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

interface AddActiviteDialogProps {
  children: React.ReactNode;
  onSuccess?: () => void;
}

const DIRECTION_CHOICES = [
  { value: 'dg', label: 'DG - Direction Générale' },
  { value: 'dm', label: 'DM - Direction des Marchés' },
  { value: 'dt', label: 'DT - Direction Technique' },
  { value: 'darh', label: 'DARH - Direction des Affaires et Ressources Humaines' },
  { value: 'depp', label: 'DEPP - Direction des Études, Planification et Projets' },
  { value: 'drb', label: 'DRB - Direction Régionale du Bénin' },
  { value: 'drt', label: 'DRT - Direction Régionale du Togo' },
  { value: 'dispatching', label: 'DISPATCHING - Direction du Dispatch' },
  { value: 'dfc', label: 'DFC - Direction Financière et Comptable' },
  { value: 'dcgis', label: 'DCGIS - Direction du Centre de Gestion de l\'Information et des Statistiques' },
];

const TYPE_LIVRAISON_CHOICES = [
  { value: 'payer_livraison', label: 'Payer à la livraison' },
  { value: 'livraison_cheque', label: 'Livraison contre chèque' },
];


// ✅ Défini EN DEHORS du composant principal pour éviter les re-créations
interface DatePickerFieldProps {
  label: string;
  date: Date | undefined;
  setDate: (date: Date | undefined) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  placeholder?: string;
}

const DatePickerField = ({
  label,
  date,
  setDate,
  open,
  setOpen,
  placeholder = "Sélectionner une date",
}: DatePickerFieldProps) => (
  <div className="space-y-2">
    <Label className="text-gray-700">{label}</Label>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-normal text-sm border-gray-200 hover:border-red-200 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 transition-all",
            !date && "text-muted-foreground"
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
          disabled={(d) => d > new Date()}
        />
      </PopoverContent>
    </Popover>
  </div>
);

export function AddActiviteDialog({ children, onSuccess }: AddActiviteDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // États des dates (objets Date)
  const [dateDemande, setDateDemande] = useState<Date | undefined>(new Date());
  const [dateBonCommande, setDateBonCommande] = useState<Date | undefined>(new Date());
  const [dateDemandOpen, setDateDemandOpen] = useState(false);
  const [dateBonCommandeOpen, setDateBonCommandeOpen] = useState(false);

  // État du reste du formulaire
  const [formData, setFormData] = useState({
    numero_demande_achat: '',
    numero_bon_commande: '',
    direction: 'dg',
    montant_marche: '',
    type_livraison: 'payer_livraison',
    description: '',
  });

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setFormData({
      numero_demande_achat: '',
      numero_bon_commande: '',
      direction: 'dg',
      montant_marche: '',
      type_livraison: 'payer_livraison',
      description: '',
    });
    setDateDemande(new Date());
    setDateBonCommande(new Date());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validation des champs obligatoires
      if (!formData.numero_demande_achat || !formData.numero_bon_commande) {
        toast({
          title: "Erreur",
          description: "Veuillez remplir tous les champs obligatoires",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // ✅ Validation des dates : date_bon_commande ne doit pas être inférieure à date_demande_achat
      if (dateDemande && dateBonCommande && dateBonCommande < dateDemande) {
        toast({
          title: "Erreur de validation",
          description: "La date du bon de commande ne peut pas être antérieure à la date de demande d'achat",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const dataToSend = {
        ...formData,
        montant_marche: parseFloat(formData.montant_marche) || 0,
        date_demande_achat: dateDemande ? format(dateDemande, "yyyy-MM-dd") : "",
        date_bon_commande: dateBonCommande ? format(dateBonCommande, "yyyy-MM-dd") : "",
      };

      const response = await apiClient.post('/ajouter-activite/', dataToSend);

      if (response.data.success) {
        toast({
          title: "Succès",
          description: response.data.message,
        });
        setOpen(false);
        resetForm();
        if (onSuccess) onSuccess();
      }
    } catch (error: any) {
      console.error("Erreur création activité", error);
      toast({
        title: "Erreur",
        description: error?.response?.data?.message || "Impossible de créer l'activité",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent text-xl">
              Ajouter une nouvelle activité
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Remplissez les informations ci-dessous pour créer une nouvelle activité.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Documents */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="numero_da" className="text-gray-700">N° Demande d'achat *</Label>
                <Input
                  id="numero_da"
                  value={formData.numero_demande_achat}
                  onChange={(e) => handleChange('numero_demande_achat', e.target.value)}
                  placeholder="Ex: DA-2024-001"
                  required
                  className="border-gray-200 focus:border-red-400 focus:ring-red-400 transition-colors"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="numero_bc" className="text-gray-700">N° Bon de commande *</Label>
                <Input
                  id="numero_bc"
                  value={formData.numero_bon_commande}
                  onChange={(e) => handleChange('numero_bon_commande', e.target.value)}
                  placeholder="Ex: BC-2024-001"
                  required
                  className="border-gray-200 focus:border-red-400 focus:ring-red-400 transition-colors"
                />
              </div>
            </div>

            {/* Dates — style Popover/Calendar */}
            <div className="grid grid-cols-2 gap-4">
              <DatePickerField
                label="Date demande d'achat"
                date={dateDemande}
                setDate={setDateDemande}
                open={dateDemandOpen}
                setOpen={setDateDemandOpen}
              />
              <DatePickerField
                label="Date bon de commande"
                date={dateBonCommande}
                setDate={setDateBonCommande}
                open={dateBonCommandeOpen}
                setOpen={setDateBonCommandeOpen}
              />
            </div>

            {/* Direction */}
            <div className="space-y-2">
              <Label htmlFor="direction" className="text-gray-700">Direction</Label>
              <Select value={formData.direction} onValueChange={(value) => handleChange('direction', value)}>
                <SelectTrigger id="direction" className="border-gray-200 focus:border-red-400 focus:ring-red-400">
                  <SelectValue placeholder="Sélectionner une direction" />
                </SelectTrigger>
                <SelectContent>
                  {DIRECTION_CHOICES.map((choice) => (
                    <SelectItem key={choice.value} value={choice.value} className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Montant et type livraison */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="montant" className="text-gray-700">Montant du marché (FCFA)</Label>
                <Input
                  id="montant"
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.montant_marche}
                  onChange={(e) => handleChange('montant_marche', e.target.value)}
                  placeholder="0"
                  className="border-gray-200 focus:border-red-400 focus:ring-red-400 transition-colors"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type_livraison" className="text-gray-700">Type de livraison</Label>
                <Select value={formData.type_livraison} onValueChange={(value) => handleChange('type_livraison', value)}>
                  <SelectTrigger id="type_livraison" className="border-gray-200 focus:border-red-400 focus:ring-red-400">
                    <SelectValue placeholder="Sélectionner un type" />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPE_LIVRAISON_CHOICES.map((choice) => (
                      <SelectItem key={choice.value} value={choice.value} className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">
                        {choice.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description" className="text-gray-700">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Description de l'activité..."
                rows={3}
                className="border-gray-200 focus:border-red-400 focus:ring-red-400 transition-colors"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
              className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200 transition-all"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? "Création..." : "Créer l'activité"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}