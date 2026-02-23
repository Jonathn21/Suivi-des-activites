from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views

# Importations par module
from .auth.auth_api import (
    LoginAPI, LogoutAPIView, Verify2FAAPI, Resend2FAAPI,
    PasswordResetAPI, PasswordResetConfirmAPI
)

from .notifications.notifications_api import (
    NotificationsAPI, AllNotificationsAPI, MarkAllNotificationsReadAPI,
    MarkNotificationReadAPI, DeleteNotificationAPI, DeleteAllNotificationsAPI,
    NotificationDetailAPI
)

from .securite.security_api import (
    Toggle2FAAPIView, ChangePasswordAPIView, UpdateLoginAlertsAPIView,
    SecuritySettingsView
)

from .utilisateurs.utilisateurs_api import (
    ProfilAPIView, UtilisateursAPI, AjouterUtilisateurAPIView,
    UtilisateurDetailAPIView, UserActionHistoryAPIView, CurrentUserAPIView
)

router = DefaultRouter()

urlpatterns = [
    # ============================================
    # AUTHENTIFICATION
    # ============================================
    path('login/', LoginAPI.as_view(), name='login'),
    path('logout/', LogoutAPIView.as_view(), name='api-logout'),
    path('verify-2fa/', Verify2FAAPI.as_view(), name='verify_2fa'),
    path('resend-2fa/', Resend2FAAPI.as_view(), name='resend_2fa_api'),
    path('password-reset/', PasswordResetAPI.as_view(), name='api_password_reset'),
    path('password-reset-confirm/<uidb64>/<token>/', 
         PasswordResetConfirmAPI.as_view(), 
         name='password_reset_confirm_api'),

    # ============================================
    # UTILISATEURS & PROFIL
    # ============================================
    path('me/', CurrentUserAPIView.as_view(), name='current-user'),
    path('profil/', ProfilAPIView.as_view(), name='profil_api'),
    path('utilisateurs/', UtilisateursAPI.as_view(), name='utilisateurs-api'),
    path('ajouter-utilisateur/', 
         AjouterUtilisateurAPIView.as_view(), 
         name='ajouter_utilisateur'),
    path('utilisateurs/<int:user_id>/', 
         UtilisateurDetailAPIView.as_view(), 
         name='utilisateur_detail'),
    path('utilisateurs/<int:user_id>/actions/', 
         UserActionHistoryAPIView.as_view(), 
         name='user-action-history'),

    # ============================================
    # SÉCURITÉ
    # ============================================
    path('security/settings/', 
         SecuritySettingsView.as_view(), 
         name='security-settings'),
    path('security/toggle-2fa/', 
         Toggle2FAAPIView.as_view(), 
         name='toggle-2fa'),
    path('security/change-password/', 
         ChangePasswordAPIView.as_view(), 
         name='change-password'),
    path('security/login-alerts/', 
         UpdateLoginAlertsAPIView.as_view(), 
         name='update-login-alerts'),
   
    # ============================================
    # NOTIFICATIONS
    # ============================================
    path('notifications/', 
         NotificationsAPI.as_view(), 
         name='notifications'),
    path('notifications/all/', 
         AllNotificationsAPI.as_view(), 
         name='all-notifications'),
    path('notifications/mark-all-read/', 
         MarkAllNotificationsReadAPI.as_view(), 
         name='mark-all-read'),
    path('notifications/<int:pk>/mark-read/', 
         MarkNotificationReadAPI.as_view(), 
         name='mark-read'),
    path('notifications/<int:pk>/delete/', 
         DeleteNotificationAPI.as_view(), 
         name='delete-notification'),
    path('notifications/delete-all/', 
         DeleteAllNotificationsAPI.as_view(), 
         name='delete-all-notifications'),
    path('notifications/<int:pk>/', 
         NotificationDetailAPI.as_view(), 
         name='notification-detail'),

    # ============================================
    # PRÉFÉRENCES
    # ============================================
    path('preferences/', 
         views.PreferencesAPIView.as_view(), 
         name='preferences'),
    path('preferences/<str:pref_type>/', 
         views.UpdatePreferenceAPIView.as_view(), 
         name='update_preference'),

    # ============================================
    # STATISTIQUES & TABLEAU DE BORD
    # ============================================
    path('dashboard/', 
         views.DashboardAPIView.as_view(), 
         name='dashboard-api'),
    path('sidebar-counts/', 
         views.SidebarCountsAPIView.as_view(), 
         name='sidebar_counts_api'),
    path('export-stats/<str:format_type>/', 
         views.ExportStatsAPIView.as_view(), 
         name='export-stats'),
    path('rapports/generer/', 
         views.ExportStatsAPIView.as_view(), 
         name='generer-rapport'),

    # ============================================
    # ACTIVITÉS
    # ============================================
    path('activites/', 
         views.ActivitesAPIView.as_view(), 
         name='activites-list'),
     
     path('activites-en-cours/', 
         views.ActivitesEnCoursAPIView.as_view(), 
         name='activites-en-cours-list'),
     
     path('activites-executees/', 
         views.ActivitesExecuteesAPIView.as_view(), 
         name='activites-executees-list'),

     path('activites-livrees/', 
         views.ActivitesLivreesAPIView.as_view(), 
         name='activites-livrees-list'),

    path('activites-annulees/', 
         views.ActivitesAnnuleesAPIView.as_view(), 
         name='activites-annulees-list'),

    path('ajouter-activite/', 
         views.AjouterActiviteAPIView.as_view(), 
         name='ajouter-activite'),
     path('activite/<int:activite_id>/update-statut/',
          views.UpdateActiviteStatutAPIView.as_view(),
          name='update_statut'),
     
    path('activites/<int:activite_id>/', 
         views.ActiviteDetailAPIView.as_view(), 
         name='activite-detail'),
    path('activites/<int:activite_id>/modifier/', 
         views.ActiviteDetailAPIView.as_view(), 
         name='activite-modifier'),
    path('activites/<int:activite_id>/supprimer/', 
         views.ActiviteDetailAPIView.as_view(), 
         name='activite-supprimer'),
    path('statistiques-activites/', 
         views.ActivitesStatsAPIView.as_view(), 
         name='activites-stats'),
    path('export-activites/', 
         views.ExportActivitesAPIView.as_view(), 
         name='export-activites'),
    path('export-activites/<str:format_type>/', 
         views.ExportActivitesAPIView.as_view(), 
         name='export-activites-format'),

     path('dashboard/directions-stats/', 
          views.DirectionsStatsAPIView.as_view(), 
          name='directions-stats'),
     path('dashboard/monthly-stats/', 
          views.MonthlyStatsAPIView.as_view(), 
          name='monthly-stats'),
     path('export-stats/dashboard/', 
          views.ExportDashboardAPIView.as_view(), 
          name='export-dashboard'),
]

urlpatterns += router.urls