import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Shield, AlertTriangle, Key, Lock, Smartphone, Bell, LogOut, Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import apiClient from "@/lib/apiClient";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

type Session = {
  session_key: string;
  ip: string;
  device: string;
  browser: string;
  os: string;
  location: string;
  connected_at: string;
  current: boolean;
  last_activity?: string;
  is_mobile?: boolean;
  is_tablet?: boolean;
  is_pc?: boolean;
};

const SecuritySettings = () => {
  const [passwords, setPasswords] = useState({ current: "", new: "", confirm: "" });
  const [showPassword, setShowPassword] = useState({ current: false, new: false, confirm: false });
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sessionAlerts, setSessionAlerts] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState({ 
    sessions: false, 
    settings: false, 
    password: false,
    twoFactor: false,
    alerts: false,
    logoutOthers: false
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchSecuritySettings();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const validatePassword = (password: string) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    const strength = [
      password.length >= minLength,
      hasUpperCase,
      hasLowerCase,
      hasNumbers,
      hasSpecialChar
    ].filter(Boolean).length;

    return {
      isValid: password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers,
      strength: (strength / 5) * 100,
      minLength,
      hasUpperCase,
      hasLowerCase,
      hasNumbers,
      hasSpecialChar
    };
  };

  const fetchSecuritySettings = async () => {
    setLoading(prev => ({ ...prev, settings: true }));
    try {
      const res = await apiClient.get("/security/settings/");
      setTwoFactorEnabled(res.data.two_factor);
      setSessionAlerts(res.data.login_alerts);
    } catch {
      toast({ 
        title: "Erreur", 
        description: "Impossible de charger les paramètres.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(prev => ({ ...prev, settings: false }));
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswords(prev => ({ ...prev, [name]: value }));
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      toast({ 
        title: "Champs manquants", 
        description: "Veuillez remplir tous les champs du mot de passe.", 
        variant: "destructive" 
      });
      return;
    }
    
    if (passwords.new !== passwords.confirm) {
      toast({ 
        title: "Incohérence", 
        description: "Les nouveaux mots de passe ne correspondent pas.", 
        variant: "destructive" 
      });
      return;
    }
    
    const passwordValidation = validatePassword(passwords.new);
    if (!passwordValidation.isValid) {
      toast({ 
        title: "Mot de passe faible", 
        description: "Le mot de passe doit contenir au moins 8 caractères avec des majuscules, minuscules et chiffres.", 
        variant: "destructive" 
      });
      return;
    }
    
    setLoading(prev => ({ ...prev, password: true }));
    try {
      const res = await apiClient.post("/security/change-password/", {
        old_password: passwords.current,
        new_password1: passwords.new,
        new_password2: passwords.confirm,
      });
      
      if (res.data.status === "ok") {
        toast({ 
          title: "Succès", 
          description: res.data.message || "Mot de passe changé avec succès" 
        });
        setPasswords({ current: "", new: "", confirm: "" });
      } else {
        toast({ 
          title: "Erreur", 
          description: res.data.message, 
        });
      }
    } catch (err: any) {
      const message = err.response?.data?.message || 
                     err.response?.data?.detail || 
                     "Erreur lors du changement de mot de passe";
      toast({ 
        title: "Erreur", 
        description: message, 
        variant: "destructive" 
      });
    } finally {
      setLoading(prev => ({ ...prev, password: false }));
    }
  };

  const toggleTwoFactor = async () => {
    setLoading(prev => ({ ...prev, twoFactor: true }));
    try {
      const res = await apiClient.post("/security/toggle-2fa/");
      if (res.data.enabled !== undefined) {
        setTwoFactorEnabled(res.data.enabled);
        toast({ 
          title: "Succès", 
          description: `Authentification à deux facteurs ${res.data.enabled ? "activée" : "désactivée"}` 
        });
      }
    } catch {
      toast({ 
        title: "Erreur", 
        description: "Impossible de modifier le 2FA.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(prev => ({ ...prev, twoFactor: false }));
    }
  };

  const toggleSessionAlerts = async () => {
    setLoading(prev => ({ ...prev, alerts: true }));
    try {
      const res = await apiClient.post("/security/login-alerts/", { enabled: !sessionAlerts });
      if (res.data.enabled !== undefined) {
        setSessionAlerts(res.data.enabled);
        toast({ 
          title: "Succès", 
          description: `Alertes de connexion ${res.data.enabled ? "activées" : "désactivées"}` 
        });
      }
    } catch {
      toast({ 
        title: "Erreur", 
        description: "Impossible de modifier les alertes.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(prev => ({ ...prev, alerts: false }));
    }
  };

  const passwordValidation = validatePassword(passwords.new);
  const passwordsMatch = passwords.new === passwords.confirm && passwords.confirm.length > 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
            Paramètres de Sécurité
          </h1>
          <CardDescription className="text-xs sm:text-sm text-gray-600">
            Gérez la sécurité de votre compte et vos mots de passe
          </CardDescription>
        </div>
      </div>

      {/* Changer mot de passe */}
      <Card className="border-gray-200 transition-colors">
        <CardHeader className="bg-gradient-to-r from-red-50/20 to-rose-50/20">
          <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
            <Key className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
            Changer le mot de passe
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-gray-600">
            Mettez à jour votre mot de passe pour renforcer la sécurité de votre compte
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handlePasswordSubmit} className="space-y-4 sm:space-y-6">
            {(["current", "new", "confirm"] as const).map(field => (
              <div key={field} className="space-y-1 sm:space-y-2">
                <Label htmlFor={field} className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-700">
                  <Lock className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
                  {field === "current" ? "Mot de passe actuel" : 
                   field === "new" ? "Nouveau mot de passe" : "Confirmer le mot de passe"}
                </Label>
                <div className="relative">
                  <Input
                    id={field}
                    name={field}
                    type={showPassword[field] ? "text" : "password"}
                    value={passwords[field]}
                    onChange={handlePasswordChange}
                    disabled={loading.password}
                    className="pr-10 text-xs sm:text-sm border-gray-200 focus:border-red-400 focus:ring-red-400"
                    placeholder={
                      field === "current" ? "Entrez votre mot de passe actuel" :
                      field === "new" ? "Créez un nouveau mot de passe sécurisé" :
                      "Confirmez votre nouveau mot de passe"
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => ({ ...prev, [field]: !prev[field] }))}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    disabled={loading.password}
                  >
                    {showPassword[field] ? (
                      <EyeOff className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 hover:text-red-500 transition-colors" />
                    ) : (
                      <Eye className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 hover:text-red-500 transition-colors" />
                    )}
                  </button>
                </div>
              </div>
            ))}

            {passwords.new && (
              <div className="space-y-1 sm:space-y-2 p-4 bg-gradient-to-r from-gray-50 to-gray-50/50 rounded-lg border border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-xs sm:text-sm text-gray-600">Force du mot de passe</span>
                  <span className="text-[10px] sm:text-xs font-medium px-2 py-1 rounded-full bg-gradient-to-r from-red-50 to-rose-50 text-red-700">
                    {passwordValidation.strength >= 80 ? "Fort" : 
                     passwordValidation.strength >= 60 ? "Moyen" : "Faible"}
                  </span>
                </div>
                <Progress 
                  value={passwordValidation.strength} 
                  className="h-2 bg-gray-200"
                  indicatorClassName={`bg-gradient-to-r ${
                    passwordValidation.strength >= 80 ? "from-green-500 to-emerald-500" :
                    passwordValidation.strength >= 60 ? "from-yellow-500 to-amber-500" :
                    "from-red-500 to-rose-500"
                  }`}
                />
                <div className="text-[10px] sm:text-xs text-gray-600 space-y-1 mt-2">
                  <p className="font-medium text-gray-700">Le mot de passe doit contenir :</p>
                  <ul className="grid grid-cols-2 gap-1">
                    <li className={passwordValidation.minLength ? "text-green-600 flex items-center gap-1" : "text-gray-400 flex items-center gap-1"}>
                      <span className={`h-1.5 w-1.5 rounded-full ${passwordValidation.minLength ? "bg-green-500" : "bg-gray-300"}`} />
                      Au moins 8 caractères
                    </li>
                    <li className={passwordValidation.hasUpperCase ? "text-green-600 flex items-center gap-1" : "text-gray-400 flex items-center gap-1"}>
                      <span className={`h-1.5 w-1.5 rounded-full ${passwordValidation.hasUpperCase ? "bg-green-500" : "bg-gray-300"}`} />
                      Une majuscule
                    </li>
                    <li className={passwordValidation.hasLowerCase ? "text-green-600 flex items-center gap-1" : "text-gray-400 flex items-center gap-1"}>
                      <span className={`h-1.5 w-1.5 rounded-full ${passwordValidation.hasLowerCase ? "bg-green-500" : "bg-gray-300"}`} />
                      Une minuscule
                    </li>
                    <li className={passwordValidation.hasNumbers ? "text-green-600 flex items-center gap-1" : "text-gray-400 flex items-center gap-1"}>
                      <span className={`h-1.5 w-1.5 rounded-full ${passwordValidation.hasNumbers ? "bg-green-500" : "bg-gray-300"}`} />
                      Un chiffre
                    </li>
                    <li className={passwordValidation.hasSpecialChar ? "text-green-600 flex items-center gap-1" : "text-gray-400 flex items-center gap-1"}>
                      <span className={`h-1.5 w-1.5 rounded-full ${passwordValidation.hasSpecialChar ? "bg-green-500" : "bg-gray-300"}`} />
                      Caractère spécial (optionnel)
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {passwords.confirm && (
              <div className="text-xs sm:text-sm">
                {passwordsMatch ? (
                  <span className="text-green-600 font-medium flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    ✓ Les mots de passe correspondent
                  </span>
                ) : (
                  <span className="text-red-500 font-medium flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    ✗ Les mots de passe ne correspondent pas
                  </span>
                )}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button 
                type="submit" 
                disabled={loading.password || !passwordsMatch || !passwordValidation.isValid}
                size="sm"
                className="gap-1 sm:gap-2 text-xs sm:text-sm bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
              >
                {loading.password ? (
                  <>
                    <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                    Changement...
                  </>
                ) : (
                  <>
                    <Key className="h-3 w-3 sm:h-4 sm:w-4" />
                    Changer le mot de passe
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Sécurité du compte */}
      <Card className="border-gray-200 transition-colors">
        <CardHeader className="bg-gradient-to-r from-red-50/20 to-rose-50/20">
          <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
            <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
            Sécurité du compte
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-gray-600">
            Configurez les paramètres de sécurité avancés pour protéger votre compte
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-red-200 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-1 sm:p-2 bg-gradient-to-r from-red-50 to-rose-50 rounded-lg">
                  <Smartphone className="h-3 w-3 sm:h-4 sm:w-4 text-red-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-xs sm:text-sm text-gray-900">Authentification à deux facteurs</h3>
                  <p className="text-[10px] sm:text-xs text-gray-600">
                    Ajoutez une couche supplémentaire de sécurité à votre compte
                  </p>
                </div>
              </div>
              <Switch 
                checked={twoFactorEnabled} 
                onCheckedChange={toggleTwoFactor}
                disabled={loading.twoFactor}
                className="scale-90 sm:scale-100 data-[state=checked]:bg-red-600"
              />
            </div>

            <div className="flex items-center justify-between p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-red-200 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-1 sm:p-2 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-lg">
                  <Bell className="h-3 w-3 sm:h-4 sm:w-4 text-amber-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-xs sm:text-sm text-gray-900">Alertes de connexion</h3>
                  <p className="text-[10px] sm:text-xs text-gray-600">
                    Recevez des alertes email pour les nouvelles connexions suspectes
                  </p>
                </div>
              </div>
              <Switch 
                checked={sessionAlerts} 
                onCheckedChange={toggleSessionAlerts}
                disabled={loading.alerts}
                className="scale-90 sm:scale-100 data-[state=checked]:bg-red-600"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SecuritySettings;