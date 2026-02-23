import React, { useState } from "react";
import { Mail, Lock, Eye, EyeOff, User, Building, ArrowRight, TrendingUp, KeyRound, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Link, useNavigate } from "react-router-dom";

const RegisterForm = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    company: "",
    password: "",
    confirmPassword: "",
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const validatePassword = (password: string) => {
    return password.length >= 8;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (Object.values(formData).some(value => value === "")) {
      toast({
        title: "Champs manquants",
        description: "Veuillez remplir tous les champs",
        variant: "destructive",
      });
      return;
    }
    
    if (!validateEmail(formData.email)) {
      toast({
        title: "Email invalide",
        description: "Veuillez entrer une adresse email valide",
        variant: "destructive",
      });
      return;
    }
    
    if (!validatePassword(formData.password)) {
      toast({
        title: "Mot de passe trop court",
        description: "Le mot de passe doit contenir au moins 8 caractères",
        variant: "destructive",
      });
      return;
    }
    
    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Mot de passe incorrect",
        description: "Les mots de passe ne correspondent pas",
        variant: "destructive",
      });
      return;
    }
    
    if (!acceptTerms) {
      toast({
        title: "Conditions non acceptées",
        description: "Vous devez accepter les conditions d'utilisation",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);

    try {
      // Simuler un appel API
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      toast({
        title: "Inscription réussie",
        description: "Votre compte MarketTrack a été créé avec succès",
      });
      
      // Rediriger vers le login avec l'email pré-rempli
      setTimeout(() => {
        navigate("/", { state: { email: formData.email } });
      }, 1500);

    } catch (error) {
      toast({
        title: "Erreur d'inscription",
        description: "Une erreur est survenue lors de la création de votre compte",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const MarketTrackLogo = () => (
    <div className="flex flex-col items-center space-y-3">
      <div className="flex items-center justify-center w-16 h-16 rounded-lg bg-gradient-to-br from-primary to-primary/70 shadow-lg">
        <TrendingUp className="h-8 w-8 text-white" strokeWidth={2.5} />
      </div>
      <div className="text-center">
        <div className="flex items-center justify-center space-x-1">
          <span className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
            MarketTrack
          </span>
          <span className="text-xs font-semibold bg-primary text-white px-2 py-1 rounded-full">PRO</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Suivi des marchés en temps réel</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex flex-col">
      
      {/* Header */}
      <header className="py-6 px-4">
        <div className="container mx-auto flex justify-end">
          <div className="flex items-center space-x-4">
            <Link to="/">
              <Button variant="outline" size="sm" className="hover:bg-primary/5">
                Se connecter
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
            
            {/* Colonne gauche : Formulaire */}
            <div>
              <Card className="w-full shadow-xl border-none">
                <CardHeader className="space-y-4 pb-6">
                  <MarketTrackLogo />
                  <div className="text-center pt-4">
                    <CardTitle className="text-2xl font-bold text-foreground">
                      Créer un compte
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Rejoignez MarketTrack Pro pour un suivi avancé des marchés
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <Label htmlFor="firstName" className="text-sm font-medium">
                          Prénom
                        </Label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <User className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <Input
                            id="firstName"
                            name="firstName"
                            value={formData.firstName}
                            onChange={handleChange}
                            className="pl-10 h-11"
                            placeholder="John"
                            disabled={isLoading}
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <Label htmlFor="lastName" className="text-sm font-medium">
                          Nom
                        </Label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <User className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <Input
                            id="lastName"
                            name="lastName"
                            value={formData.lastName}
                            onChange={handleChange}
                            className="pl-10 h-11"
                            placeholder="Doe"
                            disabled={isLoading}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label htmlFor="email" className="text-sm font-medium">
                        Adresse email
                      </Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleChange}
                          className="pl-10 h-11"
                          placeholder="trader@example.com"
                          disabled={isLoading}
                          required
                          autoComplete="email"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label htmlFor="password" className="text-sm font-medium">
                        Mot de passe
                      </Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Lock className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <Input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          value={formData.password}
                          onChange={handleChange}
                          className="pl-10 pr-10 h-11"
                          placeholder="••••••••"
                          disabled={isLoading}
                          required
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center focus:outline-none focus:ring-2 focus:ring-primary/20 rounded"
                          disabled={isLoading}
                          aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                          ) : (
                            <Eye className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground">Minimum 8 caractères</p>
                    </div>

                    <div className="space-y-3">
                      <Label htmlFor="confirmPassword" className="text-sm font-medium">
                        Confirmer le mot de passe
                      </Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Lock className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <Input
                          id="confirmPassword"
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          className="pl-10 pr-10 h-11"
                          placeholder="••••••••"
                          disabled={isLoading}
                          required
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center focus:outline-none focus:ring-2 focus:ring-primary/20 rounded"
                          disabled={isLoading}
                          aria-label={showConfirmPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                          ) : (
                            <Eye className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 py-2">
                      <Checkbox
                        id="terms"
                        checked={acceptTerms}
                        onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
                        className="mt-0.5"
                      />
                      <Label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
                        J'accepte les{" "}
                        <Link to="/terms" className="text-primary hover:underline font-medium">
                          conditions d'utilisation
                        </Link>{" "}
                        et la{" "}
                        <Link to="/privacy" className="text-primary hover:underline font-medium">
                          politique de confidentialité
                        </Link>{" "}
                        de MarketTrack Pro
                      </Label>
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full h-11 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 transition-all duration-200 shadow-md hover:shadow-lg active:scale-[0.98]"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                          Création du compte...
                        </div>
                      ) : (
                        <div className="flex items-center justify-center">
                          Créer mon compte
                          <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      )}
                    </Button>
                  </form>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-muted"></div>
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Déjà un compte ?
                      </span>
                    </div>
                  </div>

                  <Link to="/" className="block">
                    <Button 
                      variant="outline" 
                      className="w-full border-primary/20 hover:border-primary/40 hover:bg-primary/5 transition-all duration-200"
                    >
                      Se connecter à mon compte
                    </Button>
                  </Link>
                </CardContent>

                <CardFooter className="flex flex-col items-center border-t bg-gradient-to-r from-primary/5 to-transparent py-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10">
                      <KeyRound className="h-3 w-3 text-primary" />
                    </div>
                    <span>Création de compte sécurisée avec authentification</span>
                  </div>
                </CardFooter>
              </Card>
            </div>

          
            
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-6 px-4 border-t border-muted/30 mt-8">
        <div className="container mx-auto text-center">
          <div className="flex flex-col items-center space-y-2 mb-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/70">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            <span className="text-sm font-semibold text-foreground">MarketTrack Pro</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Plateforme professionnelle de suivi des marchés financiers.
          </p>
          <p className="text-xs text-muted-foreground mt-2 max-w-2xl mx-auto">
            Les performances passées ne préjugent pas des résultats futurs. Investir comporte des risques de perte en capital.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default RegisterForm;