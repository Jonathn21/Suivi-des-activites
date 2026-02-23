import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Bell, Mail, Smartphone, Shield, LogIn, Download, Loader2 } from "lucide-react";
import apiClient from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const NotificationsSettings = () => {
  const [settings, setSettings] = useState({
    loginAlerts: true,
    emailSecurity: true,
    emailUpdates: false,
    pushLogin: true,
    pushSecurity: true,
    pushUpdates: true,
  });

  const [loading, setLoading] = useState({
    global: true,
    saving: false
  });

  const { toast } = useToast();

  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        setLoading(prev => ({ ...prev, global: true }));
        const { data } = await apiClient.get("/preferences/");
        setSettings(data);
      } catch (error) {
        toast({ 
          title: "Erreur", 
          description: "Impossible de charger les préférences de notification",
          variant: "destructive" 
        });
      } finally {
        setLoading(prev => ({ ...prev, global: false }));
      }
    };
    fetchPreferences();
  }, []);

  const handleToggle = async (key: keyof typeof settings) => {
    const newValue = !settings[key];
    const previousValue = settings[key];
    
    setSettings(prev => ({ ...prev, [key]: newValue }));
    setLoading(prev => ({ ...prev, saving: true }));

    try {
      const { data } = await apiClient.post(`/preferences/${key}/`, { enabled: newValue });
      
      toast({ 
        title: data.status === "ok" ? "Paramètres sauvegardés" : "Erreur", 
        description: data.message || "Préférence mise à jour avec succès"
      });
    } catch (error: any) {
      toast({ 
        title: "Erreur", 
        description: error.response?.data?.message || "Impossible de mettre à jour la préférence",
        variant: "destructive" 
      });
      setSettings(prev => ({ ...prev, [key]: previousValue }));
    } finally {
      setLoading(prev => ({ ...prev, saving: false }));
    }
  };

  const notificationTypes = [
    {
      category: "email",
      title: "Notifications par email",
      icon: Mail,
      description: "Recevez des alertes et informations par email",
      items: [
        { 
          key: "loginAlerts", 
          label: "Alertes de connexion", 
          description: "Recevez un email lorsqu'une connexion est effectuée sur votre compte",
          icon: LogIn
        },
        { 
          key: "emailSecurity", 
          label: "Alertes de sécurité", 
          description: "Notifications importantes concernant la sécurité de votre compte",
          icon: Shield
        },
        { 
          key: "emailUpdates", 
          label: "Mises à jour du service", 
          description: "Nouvelles fonctionnalités et améliorations du service",
          icon: Download
        },
      ]
    },
    {
      category: "push",
      title: "Notifications push",
      icon: Smartphone,
      description: "Recevez des notifications sur vos appareils",
      items: [
        { 
          key: "pushLogin", 
          label: "Connexions", 
          description: "Alertes instantanées pour les nouvelles connexions",
          icon: LogIn
        },
        { 
          key: "pushSecurity", 
          label: "Sécurité", 
          description: "Notifications urgentes concernant la sécurité",
          icon: Shield
        },
        { 
          key: "pushUpdates", 
          label: "Mises à jour", 
          description: "Informations sur les nouvelles fonctionnalités",
          icon: Download
        },
      ]
    }
  ];

  if (loading.global) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <Skeleton className="h-6 sm:h-8 w-48 mb-2 bg-gradient-to-r from-gray-200 to-gray-100" />
            <Skeleton className="h-3 sm:h-4 w-64 bg-gradient-to-r from-gray-200 to-gray-100" />
          </div>
        </div>
        
        <Card className="border-gray-200">
          <CardHeader className="bg-gradient-to-r from-red-50/10 to-rose-50/10">
            <Skeleton className="h-5 sm:h-6 w-64 bg-gradient-to-r from-gray-200 to-gray-100" />
            <Skeleton className="h-3 sm:h-4 w-96 bg-gradient-to-r from-gray-200 to-gray-100" />
          </CardHeader>
          <CardContent className="space-y-4 sm:space-y-6">
            {[...Array(2)].map((_, categoryIndex) => (
              <div key={categoryIndex} className="space-y-3 sm:space-y-4">
                <Skeleton className="h-4 sm:h-5 w-48 bg-gradient-to-r from-gray-200 to-gray-100" />
                <div className="space-y-3 sm:space-y-4">
                  {[...Array(3)].map((_, itemIndex) => (
                    <div key={itemIndex} className="flex items-center justify-between p-3 sm:p-4 border border-gray-200 rounded-lg">
                      <div className="space-y-1 sm:space-y-2 flex-1">
                        <Skeleton className="h-3 sm:h-4 w-32 bg-gradient-to-r from-gray-200 to-gray-100" />
                        <Skeleton className="h-2 sm:h-3 w-48 sm:w-64 bg-gradient-to-r from-gray-200 to-gray-100" />
                      </div>
                      <Skeleton className="h-4 sm:h-6 w-8 sm:w-11 bg-gradient-to-r from-gray-200 to-gray-100" />
                    </div>
                  ))}
                </div>
                {categoryIndex === 0 && <Separator className="bg-gradient-to-r from-red-100 via-transparent to-rose-100" />}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
            Paramètres de notifications
          </h1>
          <CardDescription className="text-xs sm:text-sm text-gray-600">
            Personnalisez la façon dont vous recevez les alertes et notifications
          </CardDescription>
        </div>
      </div>

      <Card className="border-gray-200 transition-colors">
        <CardHeader className="bg-gradient-to-r from-red-50/20 to-rose-50/20">
          <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
            <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
            Notifications
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-gray-600">
            Gérez vos préférences de notification par email et push
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6 pt-6">
          {notificationTypes.map((category, categoryIndex) => (
            <div key={category.category}>
              <div className="flex items-center gap-3 mb-3 sm:mb-4">
                <div className="p-1 sm:p-2 bg-gradient-to-r from-red-50 to-rose-50 rounded-lg">
                  <category.icon className="h-3 w-3 sm:h-4 sm:w-4 text-red-500" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-semibold text-gray-900">{category.title}</h2>
                  <p className="text-[10px] sm:text-xs text-gray-600">{category.description}</p>
                </div>
              </div>

              <div className="space-y-2 sm:space-y-3">
                {category.items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-red-200 hover:bg-gradient-to-r hover:from-red-50/30 hover:to-rose-50/30 transition-all"
                  >
                    <div className="flex items-start gap-3 flex-1">
                      <div className="p-1 sm:p-2 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg mt-0.5">
                        <item.icon className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-1 sm:gap-2 mb-1">
                          <Label htmlFor={item.key} className="text-xs sm:text-sm font-medium text-gray-700 cursor-pointer">
                            {item.label}
                          </Label>
                          {item.key === "emailSecurity" || item.key === "pushSecurity" ? (
                            <Badge variant="outline" className="text-[8px] sm:text-xs px-1 sm:px-2 py-0 bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200">
                              Recommandé
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-[10px] sm:text-xs text-gray-600">{item.description}</p>
                      </div>
                    </div>
                    <div className="ml-2 sm:ml-4">
                      {loading.saving ? (
                        <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin text-red-400" />
                      ) : (
                        <Switch
                          id={item.key}
                          checked={settings[item.key as keyof typeof settings]}
                          onCheckedChange={() => handleToggle(item.key as keyof typeof settings)}
                          disabled={loading.saving}
                          className="scale-90 sm:scale-100 data-[state=checked]:bg-red-600"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {categoryIndex < notificationTypes.length - 1 && (
                <Separator className="my-4 sm:my-6 bg-gradient-to-r from-red-100 via-transparent to-rose-100" />
              )}
            </div>
          ))}

          <div className="bg-gradient-to-r from-red-50/30 to-rose-50/30 rounded-lg p-3 sm:p-4 mt-4 sm:mt-6 border border-red-100">
            <div className="flex items-start gap-3">
              <div className="p-1 sm:p-2 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-lg mt-0.5">
                <Shield className="h-3 w-3 sm:h-4 sm:w-4 text-amber-600" />
              </div>
              <div>
                <h3 className="font-medium text-xs sm:text-sm mb-1 text-gray-900">Conseil de sécurité</h3>
                <p className="text-[10px] sm:text-xs text-gray-600">
                  Nous recommandons de garder les alertes de sécurité activées pour être informé 
                  des activités importantes sur votre compte.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationsSettings;