import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  User,
  ArrowLeft,
  Save,
  Edit,
  Shield,
  History,
  Trash2,
  Mail,
  Calendar,
  LogIn,
  UserCog,
  CheckCircle,
  XCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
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
import { useToast } from "@/hooks/use-toast";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import { usePermissions } from "@/hooks/usePermissions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import apiClient from "@/lib/apiClient";

const UserDetails = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { hasPermission } = usePermissions();

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("info");

  const [user, setUser] = useState(null);
  const [actionHistory, setActionHistory] = useState([]);

  // États pour la pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // ------------------ FETCH USER ------------------
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [userResponse, historyResponse] = await Promise.all([
          apiClient.get(`/utilisateurs/${userId}/`),
          apiClient.get(`/utilisateurs/${userId}/actions/`),
        ]);

        setUser(userResponse.data);
        setActionHistory(historyResponse.data);
        setTotalPages(Math.ceil(historyResponse.data.length / itemsPerPage));
      } catch (error) {
        toast({
          title: "Erreur",
          description: "Impossible de charger les données utilisateur",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId, toast, itemsPerPage]);

  // Calculer les actions à afficher pour la page actuelle
  const getCurrentPageActions = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return actionHistory.slice(startIndex, endIndex);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  // ------------------ SAVE USER ------------------
  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put(`/utilisateurs/${userId}/`, user);
      toast({
        title: "Modifications enregistrées",
        description: "Les informations de l'utilisateur ont été mises à jour.",
      });
      setIsEditing(false);
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder les modifications.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // ------------------ DELETE USER ------------------
  const handleDelete = async () => {
    try {
      await apiClient.delete(`/utilisateurs/${userId}/`);
      toast({
        title: "Utilisateur supprimé",
        description: "L'utilisateur a été supprimé avec succès.",
      });
      navigate("/utilisateurs");
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer l'utilisateur.",
        variant: "destructive",
      });
    }
  };

  const handleCancelEdit = () => {
    // Recharger les données pour annuler les modifications
    setIsEditing(false);
    setLoading(true);
    apiClient
      .get(`/utilisateurs/${userId}/`)
      .then((response) => {
        setUser(response.data);
        setLoading(false);
      })
      .catch((error) => {
        toast({
          title: "Erreur",
          description: "Impossible de recharger les données",
          variant: "destructive",
        });
        setLoading(false);
      });
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6 space-y-6">
          <Button
            variant="outline"
            className="gap-2 mb-4 border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
            onClick={() => navigate("/users")}
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à la liste
          </Button>

          <div className="flex items-center gap-4 mb-6">
            <Skeleton className="h-12 w-12 rounded-full bg-gradient-to-r from-red-50 to-rose-50" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[250px] bg-gray-200" />
              <Skeleton className="h-3 w-[200px] bg-gray-200" />
            </div>
          </div>

          <Card className="border-gray-200 hover:border-red-200 transition-colors">
            <CardContent className="p-6">
              <Tabs defaultValue="info" className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-gray-100 mb-6">
                  <Skeleton className="h-10 w-full bg-gray-200" />
                  <Skeleton className="h-10 w-full bg-gray-200" />
                </TabsList>

                <TabsContent value="info" className="space-y-4">
                  <div className="space-y-4">
                    <Skeleton className="h-6 w-1/4 bg-gray-200" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i}>
                          <Skeleton className="h-4 w-1/3 mb-2 bg-gray-200" />
                          <Skeleton className="h-10 w-full bg-gray-200" />
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6 space-y-6">
          <Button
            variant="outline"
            className="gap-2 border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
            onClick={() => navigate("/utilisateurs")}
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à la liste
          </Button>
          <Card className="border-gray-200 hover:border-red-200 transition-colors">
            <CardContent className="pt-6">
              <div className="text-center py-10">
                <User className="h-12 w-12 mx-auto text-red-300 mb-4" />
                <h3 className="text-lg font-medium mb-2 text-gray-900">
                  Utilisateur non trouvé
                </h3>
                <p className="text-gray-600">
                  L'utilisateur que vous recherchez n'existe pas ou a été
                  supprimé.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        {/* Header avec boutons d'action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
              {user.last_name} {user.first_name}
            </h1>
            <p className="text-gray-600">{user.email}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 sm:hidden border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
              onClick={() => navigate("/utilisateurs")}
            >
              <ArrowLeft className="h-4 w-4" />
              Retour
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate("/utilisateurs")}
              className="hidden sm:flex border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
              title="Retour à la liste"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>

            {hasPermission("users.delete") && (
              <DeleteConfirmDialog
                title="Supprimer l'utilisateur"
                description="Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible."
                onConfirm={handleDelete}
                trigger={
                  <Button
                    variant="destructive"
                    size="sm"
                    className="gap-2 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Supprimer</span>
                  </Button>
                }
              />
            )}

            {hasPermission("users.edit") &&
              (!isEditing ? (
                <Button
                  size="sm"
                  className="gap-2 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit className="h-4 w-4" />
                  <span className="hidden sm:inline">Modifier</span>
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancelEdit}
                    className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
                  >
                    Annuler
                  </Button>
                  <Button
                    size="sm"
                    className="gap-2 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">Enregistrer</span>
                  </Button>
                </div>
              ))}
          </div>
        </div>

        {/* En-tête utilisateur */}
        <Card className="border-gray-200 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-r from-red-50 to-rose-50">
                <User className="h-8 w-8 text-red-500" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-gray-900">
                  {user.last_name} {user.first_name}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <Badge
                    variant={user.is_active ? "default" : "secondary"}
                    className={`gap-1 ${
                      user.is_active 
                        ? "bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 border-green-200" 
                        : "bg-gradient-to-r from-gray-50 to-gray-100 text-gray-600 border-gray-200"
                    }`}
                  >
                    {user.is_active ? (
                      <CheckCircle className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {user.is_active ? "Actif" : "Inactif"}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="gap-1 border-gray-200 text-gray-700 bg-gradient-to-r from-gray-50 to-gray-100"
                  >
                    <UserCog className="h-3 w-3" />
                    {user.role}
                  </Badge>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-500">
                  Dernière connexion
                </p>
                <p className="text-gray-700">
                  {user.last_login
                    ? new Date(user.last_login).toLocaleDateString("fr-FR")
                    : "Jamais"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Onglets et contenu - CORRIGÉ : tout dans le même Tabs */}
        <Card className="border-gray-200 transition-colors">
          <CardContent className="p-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-gray-100">
                <TabsTrigger
                  value="info"
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-50 data-[state=active]:to-rose-50 data-[state=active]:text-red-700 data-[state=active]:border-red-200 gap-2 transition-all"
                >
                  <User className="h-4 w-4" />
                  Informations
                </TabsTrigger>
                <TabsTrigger
                  value="history"
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-50 data-[state=active]:to-rose-50 data-[state=active]:text-red-700 data-[state=active]:border-red-200 gap-2 transition-all"
                >
                  <History className="h-4 w-4" />
                  Historique ({actionHistory.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="info" className="mt-6 space-y-4">
                <Card className="border-gray-200">
                  <CardHeader>
                    <CardTitle className="bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                      Détails de l'utilisateur
                    </CardTitle>
                    <CardDescription className="text-gray-600">
                      Informations personnelles et compte de l'utilisateur
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="first_name" className="text-gray-700">
                          Prénom
                        </Label>
                        {isEditing ? (
                          <Input
                            id="first_name"
                            value={user.first_name || ""}
                            onChange={(e) =>
                              setUser({ ...user, first_name: e.target.value })
                            }
                            className="border-gray-200 focus:border-red-400 focus:ring-red-400"
                          />
                        ) : (
                          <div className="p-3 border border-gray-200 rounded-md bg-gray-50/30 text-gray-800">
                            {user.first_name || "Non renseigné"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="last_name" className="text-gray-700">
                          Nom
                        </Label>
                        {isEditing ? (
                          <Input
                            id="last_name"
                            value={user.last_name || ""}
                            onChange={(e) =>
                              setUser({ ...user, last_name: e.target.value })
                            }
                            className="border-gray-200 focus:border-red-400 focus:ring-red-400"
                          />
                        ) : (
                          <div className="p-3 border border-gray-200 rounded-md bg-gray-50/30 text-gray-800">
                            {user.last_name || "Non renseigné"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label
                          htmlFor="email"
                          className="flex items-center gap-1 text-gray-700"
                        >
                          <Mail className="h-4 w-4 text-red-400" />
                          Email
                        </Label>
                        {isEditing ? (
                          <Input
                            id="email"
                            type="email"
                            value={user.email}
                            onChange={(e) =>
                              setUser({ ...user, email: e.target.value })
                            }
                            className="border-gray-200 focus:border-red-400 focus:ring-red-400"
                          />
                        ) : (
                          <div className="p-3 border border-gray-200 rounded-md bg-gray-50/30 text-gray-800">
                            {user.email}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label
                          htmlFor="role"
                          className="flex items-center gap-1 text-gray-700"
                        >
                          <Shield className="h-4 w-4 text-red-400" />
                          Rôle
                        </Label>
                        {isEditing ? (
                          <Select
                            value={user.role}
                            onValueChange={(value) =>
                              setUser({ ...user, role: value })
                            }
                          >
                            <SelectTrigger
                              id="role"
                              className="border-gray-200 focus:border-red-400 focus:ring-red-400"
                            >
                              <SelectValue placeholder="Sélectionner un rôle" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Admin" className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">Administrateur</SelectItem>
                              <SelectItem value="Utilisateur" className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">Utilisateur</SelectItem>
                              <SelectItem value="Editeur" className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">Éditeur</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <div className="p-3 border border-gray-200 rounded-md bg-gray-50/30 text-gray-800">
                            {user.role}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="status" className="text-gray-700">
                          Statut
                        </Label>
                        {isEditing ? (
                          <Select
                            value={user.is_active ? "Actif" : "Inactif"}
                            onValueChange={(value) =>
                              setUser({ ...user, is_active: value === "Actif" })
                            }
                          >
                            <SelectTrigger
                              id="status"
                              className="border-gray-200 focus:border-red-400 focus:ring-red-400"
                            >
                              <SelectValue placeholder="Sélectionner un statut" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Actif" className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">Actif</SelectItem>
                              <SelectItem value="Inactif" className="hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50">Inactif</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <div className="p-3 border border-gray-200 rounded-md bg-gray-50/30 text-gray-800 flex items-center gap-2">
                            {user.is_active ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-500" />
                            )}
                            {user.is_active ? "Actif" : "Inactif"}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label
                          className="flex items-center gap-1 text-gray-700"
                        >
                          <Calendar className="h-4 w-4 text-red-400" />
                          Date de création
                        </Label>
                        <div className="p-3 border border-gray-200 rounded-md bg-gray-50/30 text-gray-800">
                          {new Date(user.date_joined).toLocaleDateString("fr-FR", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="history" className="mt-6">
                <Card className="border-gray-200">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                          Historique des actions
                        </CardTitle>
                        <CardDescription className="text-gray-600">
                          Historique des activités de cet utilisateur
                        </CardDescription>
                      </div>
                      {actionHistory.length > 0 && (
                        <div className="text-sm text-gray-600">
                          Total : <span className="font-medium text-red-600">{actionHistory.length}</span> action
                          {actionHistory.length > 1 ? "s" : ""}
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {actionHistory.length === 0 ? (
                      <div className="text-center py-10">
                        <History className="h-12 w-12 mx-auto text-red-300 mb-4" />
                        <h3 className="text-lg font-medium mb-2 text-gray-900">
                          Aucun historique
                        </h3>
                        <p className="text-gray-600">
                          Aucune action n'a été enregistrée pour cet utilisateur.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-gray-50/50">
                                <TableHead className="text-gray-700">
                                  Date et heure
                                </TableHead>
                                <TableHead className="text-gray-700">
                                  Action
                                </TableHead>
                                <TableHead className="text-gray-700">
                                  Utilisateur
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {getCurrentPageActions().map((action, index) => (
                                <TableRow key={index} className="hover:bg-gradient-to-r hover:from-red-50/30 hover:to-rose-50/30">
                                  <TableCell className="font-medium text-gray-900">
                                    {new Date(action.timestamp).toLocaleString(
                                      "fr-FR"
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <Badge
                                      variant="outline"
                                      className="text-xs border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100 text-gray-700"
                                    >
                                      {action.action}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-gray-700">
                                    {action.performed_by_name}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                          <div className="flex items-center justify-between">
                            <div className="text-sm text-gray-600">
                              Page {currentPage} sur {totalPages}
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
                              >
                                <ChevronLeft className="h-4 w-4" />
                                Précédent
                              </Button>

                              <div className="flex items-center gap-1">
                                {Array.from({ length: totalPages }, (_, i) => i + 1)
                                  .filter((page) => {
                                    return (
                                      page === 1 ||
                                      page === totalPages ||
                                      Math.abs(page - currentPage) <= 1
                                    );
                                  })
                                  .map((page, index, array) => (
                                    <React.Fragment key={page}>
                                      {index > 0 && array[index - 1] !== page - 1 && (
                                        <span className="px-2 text-gray-600">
                                          ...
                                        </span>
                                      )}
                                      <Button
                                        variant={
                                          currentPage === page ? "default" : "outline"
                                        }
                                        size="sm"
                                        onClick={() => handlePageChange(page)}
                                        className={`w-10 ${
                                          currentPage === page
                                            ? "bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md"
                                            : "border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
                                        }`}
                                      >
                                        {page}
                                      </Button>
                                    </React.Fragment>
                                  ))}
                              </div>

                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
                              >
                                Suivant
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default UserDetails;