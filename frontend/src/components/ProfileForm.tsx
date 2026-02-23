import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  Mail, 
  User, 
  Building, 
  Phone,
  MapPin,
  Briefcase,
  Loader2,
  Edit,
  Check,
  X,
  Shield,
  Calendar,
  Lock
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import apiClient from "@/lib/apiClient";

const ProfileForm = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    position: "",
    phone: "",
    department: "",
    location: "",
    bio: "",
  });
  
  const [securityData, setSecurityData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  
  const { toast } = useToast();

  useEffect(() => {
    fetchProfileData();
  }, []);

  const fetchProfileData = async () => {
    try {
      const response = await apiClient.get("profil/");
      
      const data = response.data;
      setFormData({
        firstName: data.first_name || "",
        lastName: data.last_name || "",  
        email: data.email || "",
        position: data.position || "",
        phone: data.phone || "",
        department: data.department || "",
        location: data.location || "",
        bio: data.bio || "",
      });
    } catch (error: any) {
      console.error("Erreur lors du chargement du profil:", error);
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Impossible de charger les données du profil",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSecurityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSecurityData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const response = await apiClient.put("profil/", {
        first_name: formData.firstName,
        last_name: formData.lastName,
        position: formData.position,
        phone: formData.phone,
        department: formData.department,
        location: formData.location,
        bio: formData.bio,
      });

      toast({
        title: "Profil mis à jour",
        description: "Vos informations ont été sauvegardées avec succès",
      });
      setIsEditing(false);
    } catch (error: any) {
      console.error("Erreur lors de la mise à jour du profil:", error);
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Erreur lors de la sauvegarde",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPassword(true);

    if (securityData.newPassword !== securityData.confirmPassword) {
      toast({
        title: "Erreur",
        description: "Les mots de passe ne correspondent pas",
        variant: "destructive",
      });
      setChangingPassword(false);
      return;
    }

    try {
      const response = await apiClient.post("changer-mot-de-passe/", {
        current_password: securityData.currentPassword,
        new_password: securityData.newPassword,
      });

      toast({
        title: "Mot de passe modifié",
        description: "Votre mot de passe a été changé avec succès",
      });

      // Réinitialiser le formulaire de sécurité
      setSecurityData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error: any) {
      console.error("Erreur lors du changement de mot de passe:", error);
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Erreur lors du changement de mot de passe",
        variant: "destructive",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    fetchProfileData();
  };

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-6 sm:h-8 w-48 mb-2 bg-gradient-to-r from-gray-200 to-gray-100" />
            <Skeleton className="h-3 sm:h-4 w-64 bg-gradient-to-r from-gray-200 to-gray-100" />
          </div>
          <Skeleton className="h-8 sm:h-10 w-32 bg-gradient-to-r from-gray-200 to-gray-100" />
        </div>
        
        <Card className="border-gray-200">
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
              <Skeleton className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-gradient-to-r from-red-50 to-rose-50" />
              <div className="space-y-1 sm:space-y-2">
                <Skeleton className="h-4 w-32 sm:w-40 bg-gradient-to-r from-gray-200 to-gray-100" />
                <Skeleton className="h-3 w-24 sm:w-32 bg-gradient-to-r from-gray-200 to-gray-100" />
              </div>
            </div>
            
            <div className="grid gap-3 sm:gap-6 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-1 sm:space-y-2">
                  <Skeleton className="h-3 sm:h-4 w-16 sm:w-20 bg-gradient-to-r from-gray-200 to-gray-100" />
                  <Skeleton className="h-8 sm:h-10 w-full bg-gradient-to-r from-gray-200 to-gray-100" />
                </div>
              ))}
            </div>
            
            <div className="flex justify-end gap-2 mt-4 sm:mt-6">
              <Skeleton className="h-8 sm:h-10 w-16 sm:w-24 bg-gradient-to-r from-gray-200 to-gray-100" />
              <Skeleton className="h-8 sm:h-10 w-24 sm:w-32 bg-gradient-to-r from-gray-200 to-gray-100" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const userInitials = `${formData.lastName?.[0] || ''}${formData.firstName?.[0] || ''}`.toUpperCase() || "U";

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header avec titre */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
            Mon Profil
          </h1>
          <CardDescription className="text-xs sm:text-sm text-gray-600">
            Gérez vos informations personnelles et la sécurité de votre compte
          </CardDescription>
        </div>
        
        {!isEditing && activeTab === "profile" ? (
          <Button 
            onClick={() => setIsEditing(true)} 
            variant="outline"
            size="sm"
            className="gap-1 sm:gap-2 text-xs sm:text-sm border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
          >
            <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
            Modifier le profil
          </Button>
        ) : activeTab === "profile" && isEditing ? (
          <div className="flex gap-1 sm:gap-2">
            <Button 
              onClick={handleCancelEdit}
              variant="outline"
              size="sm"
              className="gap-1 sm:gap-2 text-xs sm:text-sm border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
            >
              <X className="h-3 w-3 sm:h-4 sm:w-4" />
              Annuler
            </Button>
            <Button 
              type="submit"
              form="profile-form"
              disabled={saving}
              size="sm"
              className="gap-1 sm:gap-2 text-xs sm:text-sm bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
            >
              {saving ? (
                <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
              ) : (
                <Check className="h-3 w-3 sm:h-4 sm:w-4" />
              )}
              Enregistrer
            </Button>
          </div>
        ) : null}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6">
        <TabsList className="grid w-full grid-cols-2 border border-gray-200 bg-gray-100">
          <TabsTrigger 
            value="profile" 
            className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-50 data-[state=active]:to-rose-50 data-[state=active]:text-red-700 data-[state=active]:border-red-200 transition-all"
          >
            <User className="h-3 w-3 sm:h-4 sm:w-4" />
            Profil
          </TabsTrigger>
          <TabsTrigger 
            value="security" 
            className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-50 data-[state=active]:to-rose-50 data-[state=active]:text-red-700 data-[state=active]:border-red-200 transition-all"
          >
            <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
            Sécurité
          </TabsTrigger>
        </TabsList>

        {/* Onglet Profil */}
        <TabsContent value="profile" className="space-y-4 sm:space-y-6">
          <Card className="border-gray-200 transition-colors">
            <CardContent className="pt-4 sm:pt-6">
              {/* Avatar et informations de base */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6 p-3 sm:p-4 rounded-lg bg-gradient-to-r from-red-50/20 to-rose-50/20 border border-gray-200">
                <Avatar className="h-12 w-12 sm:h-16 sm:w-16 border-2 border-red-200">
                  <AvatarImage src="" />
                  <AvatarFallback className="text-sm sm:text-lg font-semibold bg-gradient-to-r from-red-100 to-rose-100 text-red-700">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="font-semibold text-sm sm:text-lg text-gray-900">
                    {formData.lastName} {formData.firstName} 
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 flex items-center gap-1 sm:gap-2">
                    <Mail className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
                    {formData.email}
                  </p>
                  {formData.position && (
                    <Badge variant="outline" className="mt-1 sm:mt-2 gap-1 text-xs sm:text-sm border-red-200 bg-gradient-to-r from-red-50 to-rose-50 text-red-700">
                      <Briefcase className="h-2 w-2 sm:h-3 sm:w-3" />
                      {formData.position}
                    </Badge>
                  )}
                </div>
              </div>

              <form id="profile-form" onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                <Separator className="bg-gradient-to-r from-red-100 via-transparent to-rose-100" />
                
                <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
                  {/* Nom */}
                  <div className="space-y-1 sm:space-y-2">
                    <Label htmlFor="lastName" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-700">
                      <User className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
                      Nom
                    </Label>
                    <Input
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      disabled={!isEditing}
                      className={`text-xs sm:text-sm border-gray-200 focus:border-red-400 focus:ring-red-400 ${
                        !isEditing ? "bg-gray-50/30" : ""
                      }`}
                      required
                    />
                  </div>
                  
                  {/* Prénom */}
                  <div className="space-y-1 sm:space-y-2">
                    <Label htmlFor="firstName" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-700">
                      <User className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
                      Prénom
                    </Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      disabled={!isEditing}
                      className={`text-xs sm:text-sm border-gray-200 focus:border-red-400 focus:ring-red-400 ${
                        !isEditing ? "bg-gray-50/30" : ""
                      }`}
                      required
                    />
                  </div>

                  {/* Email (lecture seule) */}
                  <div className="space-y-1 sm:space-y-2">
                    <Label htmlFor="email" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-700">
                      <Mail className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
                      Email
                    </Label>
                    <Input 
                      id="email" 
                      value={formData.email} 
                      disabled 
                      className="text-xs sm:text-sm border-gray-200 bg-gray-50/30"
                    />
                    <p className="text-[10px] sm:text-xs text-gray-500">
                      L'adresse email ne peut pas être modifiée
                    </p>
                  </div>
                </div>

                {isEditing && (
                  <div className="flex justify-end gap-1 sm:gap-2 pt-3 sm:pt-4 border-t border-gray-200">
                    <Button 
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCancelEdit}
                      disabled={saving}
                      className="text-xs sm:text-sm border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
                    >
                      <X className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                      Annuler
                    </Button>
                    <Button 
                      type="submit"
                      size="sm"
                      disabled={saving}
                      className="text-xs sm:text-sm bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 animate-spin" />
                          Enregistrement...
                        </>
                      ) : (
                        <>
                          <Check className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                          Enregistrer
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet Sécurité */}
        <TabsContent value="security">
          <Card className="border-gray-200 transition-colors">
            <CardHeader className="bg-gradient-to-r from-red-50/20 to-rose-50/20">
              <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
                Sécurité du compte
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-gray-600">
                Gérez votre mot de passe et les paramètres de sécurité
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handlePasswordChange} className="space-y-4 sm:space-y-6">
                {/* Mot de passe actuel */}
                <div className="space-y-1 sm:space-y-2">
                  <Label htmlFor="currentPassword" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-700">
                    <Lock className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
                    Mot de passe actuel
                  </Label>
                  <Input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    value={securityData.currentPassword}
                    onChange={handleSecurityChange}
                    placeholder="Entrez votre mot de passe actuel"
                    className="text-xs sm:text-sm border-gray-200 focus:border-red-400 focus:ring-red-400"
                    required
                  />
                </div>

                {/* Nouveau mot de passe */}
                <div className="space-y-1 sm:space-y-2">
                  <Label htmlFor="newPassword" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-700">
                    <Lock className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
                    Nouveau mot de passe
                  </Label>
                  <Input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    value={securityData.newPassword}
                    onChange={handleSecurityChange}
                    placeholder="Entrez votre nouveau mot de passe"
                    className="text-xs sm:text-sm border-gray-200 focus:border-red-400 focus:ring-red-400"
                    required
                  />
                  <p className="text-[10px] sm:text-xs text-gray-500">
                    Le mot de passe doit contenir au moins 8 caractères
                  </p>
                </div>

                {/* Confirmation du nouveau mot de passe */}
                <div className="space-y-1 sm:space-y-2">
                  <Label htmlFor="confirmPassword" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-700">
                    <Lock className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
                    Confirmer le nouveau mot de passe
                  </Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    value={securityData.confirmPassword}
                    onChange={handleSecurityChange}
                    placeholder="Confirmez votre nouveau mot de passe"
                    className="text-xs sm:text-sm border-gray-200 focus:border-red-400 focus:ring-red-400"
                    required
                  />
                </div>

                {/* Conseils de sécurité */}
                <div className="p-3 sm:p-4 rounded-lg bg-gradient-to-r from-red-50/30 to-rose-50/30 border border-red-100">
                  <h4 className="font-medium mb-1 sm:mb-2 flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-900">
                    <Shield className="h-3 w-3 sm:h-4 sm:w-4 text-red-500" />
                    Conseils de sécurité
                  </h4>
                  <ul className="space-y-1 text-[10px] sm:text-xs text-gray-600">
                    <li>• Utilisez un mot de passe fort et unique</li>
                    <li>• Évitez les mots de passe courants</li>
                    <li>• Ne réutilisez pas vos mots de passe</li>
                    <li>• Changez régulièrement votre mot de passe</li>
                  </ul>
                </div>

                {/* Bouton de soumission */}
                <div className="flex justify-end">
                  <Button 
                    type="submit"
                    disabled={changingPassword}
                    size="sm"
                    className="gap-1 sm:gap-2 text-xs sm:text-sm bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                  >
                    {changingPassword ? (
                      <>
                        <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                        Modification...
                      </>
                    ) : (
                      <>
                        <Check className="h-3 w-3 sm:h-4 sm:w-4" />
                        Changer le mot de passe
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProfileForm;