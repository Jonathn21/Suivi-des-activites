import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  LayoutDashboard,
  UserCircle,
  Lock,
  Settings2,
  BarChart3,
  Users2 as Users2Icon,
  LogOut,
  ClipboardList,
  LayoutGrid,
  CheckCircle2,
  PackageCheck,
  XCircle
} from "lucide-react";

import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import apiClient from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { useLogout } from "@/hooks/use-logout";

const SidebarNavigation = () => {
  // =========== HOOKS ===========
  const location = useLocation();
  const { handleLogout } = useLogout();

  // =========== STATE ===========
  const [userRole, setUserRole] = useState<string | null>(null);
  const [openActivites, setOpenActivites] = useState(
    location.pathname.includes("/activites") 
  );

  const [counts, setCounts] = useState({
    count_activites_encours: 0,
    count_activites_executees: 0,
    count_activites_livrees: 0,
    count_activites_annulees: 0,
  });

  // =========== CALCULATED VALUES ===========
  const totalActivites = counts.count_activites_encours + counts.count_activites_executees + 
                       counts.count_activites_livrees + counts.count_activites_annulees;

  // =========== COMPONENTS ===========
  const Badge = ({ 
    count, 
    variant = "default" 
  }: { 
    count: number; 
    variant?: "default" | "destructive" | "warning" | "success"; 
  }) => {
    const variantClasses = {
      default: "bg-muted text-muted-foreground",
      destructive: "bg-destructive/15 text-destructive",
      warning: "bg-amber-100 text-amber-700",
      success: "bg-green-100 text-green-700",
    };
    
    return (
      <span className={cn(
        "ml-auto rounded-full px-2 py-0.5 text-xs font-medium min-w-[1.5rem] flex items-center justify-center",
        variantClasses[variant]
      )}>
        {count}
      </span>
    );
  };

  const Logo = () => (
    <div className="flex flex-col items-center space-y-3 py-5">
      <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-red-600 to-rose-500 shadow-lg">
        <ClipboardList className="h-6 w-6 text-white" strokeWidth={2.5} />
      </div>
      <div className="text-center">
        <div className="flex items-center justify-center space-x-2">
          <span className="text-2xl font-bold bg-gradient-to-r from-red-700 to-rose-600 bg-clip-text text-transparent">
            ActiTrack
          </span>
          <span className="text-xs font-semibold bg-red-600 text-white px-2 py-1 rounded-full">PRO</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Suivi & rapports par direction</p>
      </div>
    </div>
  );

  // =========== NAVIGATION ITEMS ===========
  const navItems = [
    { 
      label: "Tableau de bord", 
      path: "/accueil", 
      icon: <LayoutDashboard className="size-5" /> 
    },
    { 
      label: "Rapports", 
      path: "/rapports", 
      icon: <BarChart3 className="size-5" /> 
    },
    { 
      label: "Mon profil", 
      path: "/profil", 
      icon: <UserCircle className="size-5" /> 
    },
    { 
      label: "Sécurité", 
      path: "/securite", 
      icon: <Lock className="size-5" /> 
    },
    { 
      label: "Paramètres", 
      path: "/parametres", 
      icon: <Settings2 className="size-5" /> 
    },
    ...(userRole === "Superutilisateur" ? [{
      label: "Utilisateurs", 
      path: "/utilisateurs", 
      icon: <Users2Icon className="size-5" />
    }] : []),
  ];

  const studentSubItems = [
    { 
      label: "Toutes", 
      path: "/activites", 
      variant: "default" as const,
      icon: <LayoutGrid className="size-4" />
    },
    { 
      label: "En cours", 
      path: "/activites/en-cours", 
      count: counts.count_activites_encours,
      variant: "default" as const,
      icon: <Clock className="size-4" />
    },
    { 
      label: "Exécutées", 
      path: "/activites/executees", 
      count: counts.count_activites_executees, 
      variant: "success" as const,
      icon: <CheckCircle2 className="size-4" />
    },
    { 
      label: "Livrées", 
      path: "/activites/livrees", 
      count: counts.count_activites_livrees,
      variant: "default" as const,
      icon: <PackageCheck className="size-4" />
    },
    { 
      label: "Annulées", 
      path: "/activites/annulees", 
      count: counts.count_activites_annulees,
      variant: "default" as const,
      icon: <XCircle className="size-4" />
    }
  ];

  // =========== EFFECTS ===========
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const res = await apiClient.get("/me/");
        setUserRole(res.data.role);
      } catch (err) {
        console.error("Impossible de récupérer le rôle de l'utilisateur :", err);
      }
    };
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const res = await apiClient.get("/sidebar-counts/");
        setCounts({
          count_activites_encours: res.data.count_activites_encours,
          count_activites_executees: res.data.count_activites_executees,
          count_activites_livrees: res.data.count_activites_livrees,
          count_activites_annulees: res.data.count_activites_annulees,
        });
      } catch (err) {
        console.error("Impossible de charger les counts :", err);
      }
    };
    
    fetchCounts();
    const interval = setInterval(fetchCounts, 10000);
    
    return () => clearInterval(interval);
  }, []);

  // =========== RENDER ===========
  return (
    <div className="flex flex-col h-full border-r-0">
      <Logo />
      
      <div className="flex-1 overflow-y-auto overflow-x-hidden py-4">
        <SidebarMenu>
          <SidebarMenuItem className="py-1">
            <SidebarMenuButton 
              asChild 
              isActive={location.pathname === "/accueil"} 
              className="text-base py-3 hover:bg-primary/10 transition-colors rounded-lg mx-2 data-[active=true]:bg-primary/15 data-[active=true]:text-primary"
            >
              <Link to="/accueil" className="flex items-center">
                <LayoutDashboard className="size-5" />
                <span className="ml-3 font-medium">Tableau de bord</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem className="py-1">
            <Collapsible 
              open={openActivites} 
              onOpenChange={setOpenActivites} 
              className="w-full"
            >
              <CollapsibleTrigger asChild>
                <button className="flex w-full items-center justify-between rounded-lg p-2 text-base hover:bg-primary/10 transition-colors mx-2 group">
                  <div className="flex items-center">
                    <FileText className="size-5" />
                    <span className="ml-3 font-medium">Activités</span>
                  </div>
                  <div className="flex items-center">
                    <Badge count={totalActivites} />
                    {openActivites ? (
                      <ChevronDown className="h-4 w-4 ml-2 transition-transform" />
                    ) : (
                      <ChevronRight className="h-4 w-4 ml-2 transition-transform" />
                    )}
                  </div>
                </button>
              </CollapsibleTrigger>
              
              <CollapsibleContent className="mt-1 space-y-1 ml-8">
                {studentSubItems.map((subItem, idx) => {
                  const isActive = location.pathname === subItem.path;
                  return (
                    <Link 
                      key={idx} 
                      to={subItem.path} 
                      className={cn(
                        "flex items-center rounded-lg px-3 py-2 text-sm transition-colors group/subitem",
                        isActive ? "bg-primary/15 text-primary font-medium" : "hover:bg-accent"
                      )}
                    >
                      <span className={cn(
                        "mr-3", 
                        isActive ? "text-primary" : "text-muted-foreground"
                      )}>
                        {subItem.icon}
                      </span>
                      <span className="flex-1">{subItem.label}</span>
                      {subItem.count !== undefined && subItem.count > 0 && (
                        <Badge count={subItem.count} variant={subItem.variant} />
                      )}
                    </Link>
                  );
                })}
              </CollapsibleContent>
            </Collapsible>
          </SidebarMenuItem>

          <div className="my-4 mx-2 h-px bg-border"></div>

          {navItems.slice(1).map((item, index) => (
            <SidebarMenuItem key={index + 1} className="py-1">
              <SidebarMenuButton 
                asChild 
                isActive={location.pathname === item.path} 
                className="text-base py-3 hover:bg-primary/10 transition-colors rounded-lg mx-2 data-[active=true]:bg-primary/15 data-[active=true]:text-primary"
              >
                <Link to={item.path} className="flex items-center">
                  {item.icon}
                  <span className="ml-3 font-medium">{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </div>

      <div className="mt-auto border-t border-border p-3">
        <Button
          onClick={handleLogout}
          className="w-full justify-start py-3 text-base bg-muted hover:bg-accent text-foreground border border-border hover:border-input"
          variant="ghost"
        >
          <LogOut className="mr-3 h-5 w-5" />
          Déconnexion
        </Button>
      </div>
    </div>
  );
};

export default SidebarNavigation;