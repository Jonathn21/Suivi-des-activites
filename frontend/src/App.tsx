import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Verification from "./pages/Verification";
import Profile from "./pages/Profile";
import Security from "./pages/Security";
import Settings from "./pages/Settings";
import Notifications from "./pages/Notifications";
import NotificationDetails from "./pages/NotificationDetails";
import Users from "./pages/Users";
import UserDetails from "./pages/UserDetails";
import UserPermissions from "./pages/UserPermissions";
import ActivitesPage from "./pages/Activites/ActivitesPage";
import Register from "./pages/Register";
import Rapports from "./pages/Rapports";
import Dashboard from "./pages/Dashboard";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider defaultTheme="system">
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/connexion" element={<Index />}/>
            <Route path="/accueil" element={<Dashboard />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:uid/:token"  element={<ResetPassword />} />
            <Route path="/verification" element={<Verification />} />
            <Route path="/profil" element={<Profile />} />
            <Route path="/securite" element={<Security />} />
            <Route path="/parametres" element={<Settings />} />
            
            {/* Routes unifiées pour les activités */}
            <Route path="/activites" element={<ActivitesPage />} />
            <Route path="/activites/annulees" element={<ActivitesPage />} />
            <Route path="/activites/en-cours" element={<ActivitesPage />} />
            <Route path="/activites/executees" element={<ActivitesPage />} />
            <Route path="/activites/livrees" element={<ActivitesPage />} />
            
            <Route path="/rapports" element={<Rapports />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/notifications/:id" element={<NotificationDetails />}/>
            <Route path="/utilisateurs" element={<Users />} />
            <Route path="/utilisateurs/:userId" element={<UserDetails />} />
            <Route path="/permissions" element={<UserPermissions />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;