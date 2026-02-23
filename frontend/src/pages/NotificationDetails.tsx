import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { 
  Bell, 
  Mail, 
  MessageCircle, 
  Calendar, 
  ArrowLeft, 
  Trash2, 
  ExternalLink,
  Eye,
  EyeOff,
  Clock,
  User,
  Loader2,
  AlertCircle,
  Archive,
  
  // ✅ AJOUTS NÉCESSAIRES - CORRIGÉS
  Info,
  CheckCircle2,
  XCircle as XCircleIcon,
  TriangleAlert,
  FileText,
  FileCheck,
  GraduationCap,
  MessageSquare,
  ShieldCheck,
  Cog,
  Play,
  RotateCcw,
  Edit,
  Pencil,
  Inbox,
  FilePlus,             // ✅ CORRIGÉ: Pour DocumentPlusIcon
  FileDown,             // ✅ CORRIGÉ: Pour DocumentArrowDownIcon
  BellRing,             // ✅ Pour BellAlertIcon
  Settings,
  UserPlus,
  UserCheck,
  Ban,
  Check,
  ShieldAlert,
  Sparkles,
  FileUp,
  Download,
  
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import apiClient from "@/lib/apiClient";

interface Notification {
  id: number;
  titre: string;
  message: string;
  url?: string;
  lu: boolean;
  date_creation: string;
  type: "alert" | "message" | "email" | "info" | "success" | "error" | "warning" | "securite" | "activite_creee" | "activite_modifiee" | "activite_supprimee" | "export" | "rappel" | "bienvenue";
  icone?: string;
  expediteur?: string;
}

const NOTIFICATION_ICONS: { [key: string]: React.ComponentType<any> } = {
  'CalendarIcon': Calendar,
  'EditIcon': Edit,
  'PencilIcon': Pencil,
  'XCircleIcon': XCircleIcon,
  'CheckCircleIcon': CheckCircle2,
  'BellIcon': Bell,
  'InboxIcon': Inbox,
  'ClockIcon': Clock,
  'ShieldCheckIcon': ShieldCheck,
  'CogIcon': Cog,
  'PlayIcon': Play,
  'RefreshIcon': RotateCcw,
  'TrashIcon': Trash2,
  'InformationCircleIcon': Info,
  'DocumentTextIcon': FileText,
  'DocumentCheckIcon': FileCheck,
  'AcademicCapIcon': GraduationCap,
  'ChatBubbleLeftRightIcon': MessageSquare,
  'ExclamationTriangleIcon': TriangleAlert,
  'DocumentPlusIcon': FilePlus,           // ✅ CORRIGÉ
  'DocumentArrowDownIcon': FileDown,      // ✅ CORRIGÉ
  'BellAlertIcon': BellRing,
  'SettingsIcon': Settings,
  'UserPlusIcon': UserPlus,
  'UserCheckIcon': UserCheck,
  'AlertTriangleIcon': TriangleAlert,
  'BanIcon': Ban,
  'CheckIcon': Check,
  'ShieldAlertIcon': ShieldAlert,
  'SparklesIcon': Sparkles,
  'FileUpIcon': FileUp,
  'DownloadIcon': Download,
};

const NotificationDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [notification, setNotification] = useState<Notification | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [markingAsRead, setMarkingAsRead] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    const fetchNotification = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const response = await apiClient.get(`/notifications/${id}/`);
        
        const data: Notification = response.data.notification || response.data;
        
        setNotification(data);
        
        if (!data.lu) {
          markAsRead(data.id);
        }
      } catch (error: any) {
        console.error("Erreur lors du chargement de la notification:", error);
        toast({
          title: "Erreur",
          description: error.response?.data?.message || "Erreur lors du chargement de la notification",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchNotification();
  }, [id, toast]);

  const markAsRead = async (notificationId: number) => {
    setMarkingAsRead(true);
    try {
      await apiClient.patch(`/notifications/${notificationId}/mark-read/`);
      setNotification(prev => prev ? { ...prev, lu: true } : null);
      
      toast({
        title: "Notification marquée comme lue",
        description: "La notification a été marquée comme lue.",
      });
    } catch (error: any) {
      console.error("Erreur lors du marquage comme lu:", error);
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Impossible de marquer comme lu",
        variant: "destructive",
      });
    } finally {
      setMarkingAsRead(false);
    }
  };

  const deleteNotification = async () => {
    if (!id) return;
    
    setDeleting(true);
    try {
      await apiClient.delete(`/notifications/${id}/delete/`);
      
      toast({
        title: "Notification supprimée",
        description: "La notification a été supprimée avec succès.",
      });
      navigate("/notifications");
    } catch (error: any) {
      console.error("Erreur lors de la suppression:", error);
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Erreur lors de la suppression",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const getNotificationIcon = (type?: Notification["type"], customIcon?: string) => {
    // Priorité à l'icône personnalisée
    if (customIcon && NOTIFICATION_ICONS[customIcon]) {
      const IconComponent = NOTIFICATION_ICONS[customIcon];
      return <IconComponent className="h-12 w-12 text-red-500" />;
    }
    
    switch (type) {
      case "alert":
        return <AlertCircle className="h-12 w-12 text-amber-500" />;
      case "message":
        return <MessageSquare className="h-12 w-12 text-blue-500" />;
      case "email":
        return <Mail className="h-12 w-12 text-blue-500" />;
      case "success":
        return <CheckCircle2 className="h-12 w-12 text-green-500" />;
      case "error":
        return <XCircleIcon className="h-12 w-12 text-red-500" />;
      case "warning":
        return <TriangleAlert className="h-12 w-12 text-amber-500" />;
      case "securite":
        return <ShieldCheck className="h-12 w-12 text-red-500" />;
      case "activite_creee":
        return <FilePlus className="h-12 w-12 text-green-500" />;  // ✅ CORRIGÉ
      case "activite_modifiee":
        return <Pencil className="h-12 w-12 text-blue-500" />;
      case "activite_supprimee":
        return <Trash2 className="h-12 w-12 text-red-500" />;
      case "export":
        return <FileDown className="h-12 w-12 text-purple-500" />;  // ✅ CORRIGÉ
      case "rappel":
        return <BellRing className="h-12 w-12 text-amber-500" />;
      case "bienvenue":
        return <Sparkles className="h-12 w-12 text-blue-500" />;
      default:
        return <Bell className="h-12 w-12 text-red-400" />;
    }
  };

  const getTypeName = (type?: Notification["type"]) => {
    switch (type) {
      case "alert":
        return "Alerte";
      case "message":
        return "Message";
      case "email":
        return "Email";
      case "info":
        return "Information";
      default:
        return "Notification";
    }
  };

  const getTypeBadgeVariant = (type?: Notification["type"]) => {
    switch (type) {
      case "alert":
        return "destructive";
      case "message":
        return "default";
      case "email":
        return "secondary";
      default:
        return "outline";
    }
  };

  const navigateToRelated = () => {
    if (notification?.url) {
      if (notification.url.startsWith('/')) {
        navigate(notification.url);
      } else {
        window.open(notification.url, '_blank');
      }
    }
  };

  const goBack = () => {
    navigate("/notifications");
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return {
      full: date.toLocaleString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }),
      relative: getRelativeTime(date)
    };
  };

  const getRelativeTime = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return "À l'instant";
    if (diffInSeconds < 3600) return `Il y a ${Math.floor(diffInSeconds / 60)} min`;
    if (diffInSeconds < 86400) return `Il y a ${Math.floor(diffInSeconds / 3600)} h`;
    if (diffInSeconds < 2592000) return `Il y a ${Math.floor(diffInSeconds / 86400)} j`;
    
    return date.toLocaleDateString("fr-FR");
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6 space-y-6">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={goBack} className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Skeleton className="h-8 w-64 bg-gradient-to-r from-gray-200 to-gray-100" />
          </div>
          
          <Card className="border-gray-200 hover:border-red-200 transition-colors">
            <CardHeader className="flex flex-row items-center gap-4 bg-gradient-to-r from-red-50/20 to-rose-50/20">
              <Skeleton className="h-12 w-12 rounded-full bg-gradient-to-r from-red-50 to-rose-50" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-48 bg-gradient-to-r from-gray-200 to-gray-100" />
                <Skeleton className="h-4 w-32 bg-gradient-to-r from-gray-200 to-gray-100" />
              </div>
            </CardHeader>
            <Separator className="bg-gradient-to-r from-red-100 via-transparent to-rose-100" />
            <CardContent className="pt-6 space-y-4">
              <Skeleton className="h-4 w-full bg-gradient-to-r from-gray-200 to-gray-100" />
              <Skeleton className="h-4 w-3/4 bg-gradient-to-r from-gray-200 to-gray-100" />
              <Skeleton className="h-4 w-2/3 bg-gradient-to-r from-gray-200 to-gray-100" />
            </CardContent>
            <CardFooter className="flex justify-between pt-6">
              <Skeleton className="h-10 w-32 bg-gradient-to-r from-gray-200 to-gray-100" />
              <Skeleton className="h-10 w-40 bg-gradient-to-r from-gray-200 to-gray-100" />
            </CardFooter>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  if (!notification) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6 space-y-6">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={goBack} className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
              Détails de la notification
            </h1>
          </div>
          
          <Card className="border-gray-200 hover:border-red-200 transition-colors">
            <CardContent className="pt-6">
              <div className="text-center py-10">
                <AlertCircle className="h-12 w-12 mx-auto text-red-300 mb-4" />
                <h3 className="text-lg font-medium mb-2 text-gray-900">Notification non trouvée</h3>
                <p className="text-gray-600">
                  La notification que vous recherchez n'existe pas ou a été supprimée.
                </p>
                <Button onClick={goBack} className="mt-4 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md">
                  Retour aux notifications
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const dateInfo = formatDate(notification.date_creation);

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={goBack} className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
              Détails de la notification
            </h1>
            <p className="text-gray-600">Informations complètes sur cette notification</p>
          </div>
        </div>

        <Card className="border-gray-200 transition-colors">
          <CardHeader className="bg-gradient-to-r from-red-50/20 to-rose-50/20">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-r from-red-50 to-rose-50">
                {getNotificationIcon(notification.type)}
              </div>
              
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-xl text-gray-900">{notification.titre}</CardTitle>
                  <Badge variant={getTypeBadgeVariant(notification.type)} className="bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200">
                    {getTypeName(notification.type)}
                  </Badge>
                  {!notification.lu && (
                    <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">
                      Non lu
                    </Badge>
                  )}
                </div>
                
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-red-400" />
                    <span title={dateInfo.full}>{dateInfo.relative}</span>
                  </div>
                  
                  {notification.expediteur && (
                    <div className="flex items-center gap-1">
                      <User className="h-4 w-4 text-red-400" />
                      <span>{notification.expediteur}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-1">
                    {notification.lu ? (
                      <>
                        <Eye className="h-4 w-4 text-green-500" />
                        <span>Lu</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-4 w-4 text-red-400" />
                        <span>Non lu</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>

          <Separator className="bg-gradient-to-r from-red-100 via-transparent to-rose-100" />

          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="rounded-lg bg-gradient-to-r from-red-50/20 to-rose-50/20 p-4 border border-red-100">
                <p className="text-base leading-relaxed whitespace-pre-line text-gray-800">
                  {notification.message}
                </p>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col sm:flex-row justify-between gap-4 pt-6">
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setShowDeleteDialog(true)}
                className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                disabled={deleting}
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Supprimer
              </Button>
              
              {!notification.lu && (
                <Button 
                  variant="outline" 
                  onClick={() => markAsRead(notification.id)}
                  disabled={markingAsRead}
                  className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200"
                >
                  {markingAsRead ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Eye className="h-4 w-4 mr-2" />
                  )}
                  Marquer comme lu
                </Button>
              )}
            </div>
            
            <div className="flex gap-2">
              {notification.url && (
                <Button onClick={navigateToRelated} className="gap-2 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md">
                  <ExternalLink className="h-4 w-4" />
                  Voir l'élément associé
                </Button>
              )}
              <Button variant="outline" onClick={goBack} className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
                Retour aux notifications
              </Button>
            </div>
          </CardFooter>
        </Card>

        {/* Delete Confirmation Dialog */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent className="border-gray-200">
            <DialogHeader>
              <DialogTitle className="bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                Confirmer la suppression
              </DialogTitle>
              <DialogDescription className="text-gray-600">
                Êtes-vous sûr de vouloir supprimer cette notification ? Cette action est irréversible.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDeleteDialog(false)} className="border-gray-200 text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 hover:text-red-600 hover:border-red-200">
                Annuler
              </Button>
              <Button 
                variant="destructive" 
                onClick={deleteNotification}
                disabled={deleting}
                className="bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-700 hover:to-rose-600 text-white shadow-md"
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Supprimer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default NotificationDetails;