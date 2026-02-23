import React, { useState, useEffect } from "react";
import { Mail, Lock, Eye, EyeOff, ArrowRight, KeyRound, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import apiClient from "@/lib/apiClient";
import { useToast } from "@/hooks/use-toast";
import { Link, useNavigate, useLocation } from "react-router-dom";

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();



  // Récupérer l'email depuis l'état de navigation (si venant d'inscription)
  useEffect(() => {
    const state = location.state as { email?: string };
    if (state?.email) {
      setEmail(state.email);
      toast({
        title: "Inscription réussie",
        description: "Veuillez vous connecter avec votre compte",
      });
    }
  }, [location.state, toast]);

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!email || !password) {
      toast({
        title: "Champs manquants",
        description: "Veuillez remplir tous les champs",
        variant: "destructive",
      });
      return;
    }

    if (!validateEmail(email)) {
      toast({
        title: "Email invalide",
        description: "Veuillez entrer une adresse email valide",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiClient.post("/login/", { email, password });
      const data = response.data;

      if (data.status === "ok") {
        const { access, refresh } = data.tokens;
        const { session } = data;

        // Stockage sécurisé
        sessionStorage.setItem("access", access);
        localStorage.setItem("refresh", refresh);

        if (session?.key) {
          localStorage.setItem("sessionKey", session.key);
        }

        // Stocker les infos utilisateur si disponibles
        if (data.user) {
          localStorage.setItem("user", JSON.stringify(data.user));
        }

        toast({
          title: "Connexion réussie",
          description: "Accès au tableau de bord de suivi des marchés",
        });

        // Redirection avec délai pour voir le toast
        setTimeout(() => {
          navigate("/accueil", { replace: true });
        }, 1000);

      } else if (data.status === "2fa_required") {
        localStorage.setItem("user_id", data.user_id);
        localStorage.setItem("masked_email", data.masked_email);

        toast({
          title: "Vérification requise",
          description: `Un code de vérification a été envoyé à ${data.masked_email || "votre adresse email"}`,
        });

        navigate("/verification", { state: { email } });
      }
    } catch (err: any) {
      let errorMessage = "Une erreur est survenue lors de la connexion";
      let errorTitle = "Échec de connexion";
      
      if (err.response?.status === 401) {
        errorMessage = "Email ou mot de passe incorrect";
      } else if (err.response?.status === 403) {
        errorTitle = "Accès refusé";
        errorMessage = "Vous n'avez pas le droit d'accéder à l'application";
      } else if (err.response?.status === 429) {
        errorMessage = "Trop de tentatives. Veuillez réessayer plus tard";
      } else if (!err.response) {
        errorMessage = "Problème de connexion réseau";
      }

      toast({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleShowPassword = () => {
    setShowPassword(!showPassword);
  };

  // Logo adapté avec le dégradé rouge
  const MarketTrackLogo = () => (
    <div className="flex flex-col items-center space-y-3">
      <div className="flex items-center justify-center w-16 h-16 rounded-lg bg-gradient-to-br from-red-600 to-rose-500 shadow-lg">
        <TrendingUp className="h-8 w-8 text-white" strokeWidth={2.5} />
      </div>
      <div className="text-center">
        <div className="flex items-center justify-center space-x-1">
          <span className="text-2xl font-bold bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
            ActiTrack
          </span>
          <span className="text-xs font-semibold bg-gradient-to-r from-red-600 to-rose-500 text-white px-2 py-1 rounded-full">PRO</span>
        </div>
        <p className="text-xs text-gray-600 mt-1">Suivi & rapports par direction</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50/30 to-rose-50/30 flex flex-col">
      
      {/* Header simplifié */}
      

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="w-full shadow-xl border-none hover:shadow-2xl transition-shadow">
            <CardHeader className="space-y-4 pb-6">
              <MarketTrackLogo />
              <div className="text-center pt-4">
                <CardTitle className="text-2xl font-bold bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                  Connexion à MarketTrack
                </CardTitle>
                <CardDescription className="mt-2 text-gray-600">
                  Accédez à votre tableau de bord de suivi des marchés
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-3">
                  <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                    Adresse email
                  </Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-red-400" />
                    </div>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 h-11 border-gray-200 focus:border-red-400 focus:ring-red-400"
                      placeholder="exemple@gmail.com"
                      disabled={isLoading}
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                      Mot de passe
                    </Label>
                    <Link
                      to="/forgot-password"
                      className="text-xs text-red-600 hover:text-red-700 hover:underline transition-colors"
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-red-400" />
                    </div>
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 pr-10 h-11 border-gray-200 focus:border-red-400 focus:ring-red-400"
                      placeholder="••••••••"                  
                      disabled={isLoading}
                      required
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={toggleShowPassword}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center focus:outline-none focus:ring-2 focus:ring-red-400/20 rounded"
                      disabled={isLoading}
                      aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-gray-400 hover:text-red-500 transition-colors" />
                      ) : (
                        <Eye className="h-4 w-4 text-gray-400 hover:text-red-500 transition-colors" />
                      )}
                    </button>
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-11 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 transition-all duration-200 shadow-md hover:shadow-lg active:scale-[0.98] text-white"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Connexion en cours...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      Accéder au Dashboard
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  )}
                </Button>
              </form>

              

            </CardContent>

            <CardFooter className="flex flex-col items-center border-t border-red-100 bg-gradient-to-r from-red-50/30 to-rose-50/30 py-4">
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-r from-red-50 to-rose-50">
                  <KeyRound className="h-3 w-3 text-red-500" />
                </div>
                <span>Accès sécurisé aux données de marché en temps réel</span>
              </div>
            </CardFooter>
          </Card>

          
        </div>
      </div>
    </div>
  );
};

export default LoginForm;