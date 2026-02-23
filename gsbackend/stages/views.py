
import logging
from datetime import datetime, date, timedelta
from dateutil.relativedelta import relativedelta
from services.email_service import EmailSenderService
from django.utils.decorators import method_decorator
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import (UserAction , Activite
)
from rest_framework.pagination import PageNumberPagination

from services.notification_service import NotificationService
from dotenv import load_dotenv
load_dotenv()
from django.views.decorators.cache import never_cache
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django_ratelimit.decorators import ratelimit
import logging

logger = logging.getLogger(__name__)



@method_decorator([never_cache, ratelimit(key='ip', rate='30/m', method='GET')], name='dispatch')
class DashboardAPIView(APIView):
    permission_classes = [IsAuthenticated]
    pass

@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class PreferencesAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profil = request.user.profil
        data = {
            "loginAlerts": profil.login_alerts,
            "emailSecurity": profil.email_securite,
            "emailUpdates": profil.email_maj,
            "pushLogin": profil.push_connexion,
            "pushSecurity": profil.push_securite,
            "pushUpdates": profil.push_maj,
        }
        return Response(data)

@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class UpdatePreferenceAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pref_type):
        profil = request.user.profil
        enabled = request.data.get("enabled", False)

        try:
            # Récupérer l'ancien statut avant modification
            ancien_statut = self._get_ancien_statut(profil, pref_type)
            
            # Mettre à jour la préférence
            message = self._update_preference(profil, pref_type, enabled, request.user)
            
            if not message:
                return Response(
                    {"status": "error", "message": "Type de préférence inconnu"}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Sauvegarder les modifications
            profil.save()

            # 🔹 Enregistrer l'action
            self._log_action(request.user, message)

            # 🔔 Notification push
            self._send_push_notification(request.user, message, pref_type, enabled)
           
            return Response({
                "status": "ok", 
                "message": message,
                "preference": pref_type,
                "enabled": enabled
            })

        except Exception as e:
            logger.error(f"❌ Erreur modification préférence {pref_type}: {e}")
            return Response(
                {"status": "error", "message": "Erreur lors de la modification des préférences"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

    def _get_ancien_statut(self, profil, pref_type):
        """Récupérer l'ancien statut d'une préférence"""
        mapping = {
            "emailSecurity": profil.email_securite,
            "emailUpdates": profil.email_maj,
            "pushLogin": profil.push_connexion,
            "pushSecurity": profil.push_securite,
            "pushUpdates": profil.push_maj,
            "loginAlerts": profil.login_alerts,
        }
        return mapping.get(pref_type, False)

    def _update_preference(self, profil, pref_type, enabled, user):
        """Met à jour la préférence et retourne le message"""
        
        if pref_type == "emailSecurity":
            profil.email_securite = enabled
            return f"Emails de sécurité {'activés' if enabled else 'désactivés'}"
            
        elif pref_type == "emailUpdates":
            # ✅ Email de bienvenue si activation des nouveautés
            if enabled and not profil.email_maj:
                self._send_newsletter_welcome_email(user)
            profil.email_maj = enabled
            return f"Emails des nouveautés {'activés' if enabled else 'désactivés'}"
            
        elif pref_type == "pushLogin":
            profil.push_connexion = enabled
            return f"Notifications push de connexion {'activées' if enabled else 'désactivées'}"
            
        elif pref_type == "pushSecurity":
            profil.push_securite = enabled
            return f"Notifications push de sécurité {'activées' if enabled else 'désactivées'}"
            
        elif pref_type == "pushUpdates":
            profil.push_maj = enabled
            return f"Notifications push des mises à jour {'activées' if enabled else 'désactivées'}"
            
        elif pref_type == "loginAlerts":
            profil.login_alerts = enabled
            return f"Alertes de connexion {'activées' if enabled else 'désactivées'}"
        
        return None

    def _log_action(self, user, message):
        """Enregistre l'action dans l'historique"""
        try:
            UserAction.objects.create(
                user=user,
                action=f"Préférence modifiée: {message}",
                performed_by=user
            )
            logger.info(f"✅ Action enregistrée pour {user.email}")
        except Exception as e:
            logger.error(f"❌ Erreur enregistrement action: {e}")

    def _send_push_notification(self, user, message, pref_type, enabled):
        """Envoie une notification push"""
        try:
            NotificationService.notifier_changement_preference(
                user=user,
                preference=pref_type,
                message=message,
                enabled=enabled
            )
            logger.info(f"✅ Notification push envoyée pour {pref_type}")
        except Exception as e:
            logger.error(f"❌ Erreur notification push: {e}")

    def _send_newsletter_welcome_email(self, user):
        """
        ✅ Email de bienvenue pour abonnement aux nouveautés
        Utilise le service centralisé
        """
        try:
            success = EmailSenderService.send_newsletter_welcome(
                user=user,
                async_send=True
            )
            
            if success:
                logger.info(f"✅ Email bienvenue nouveautés envoyé à {user.email}")
        except Exception as e:
            logger.error(f"❌ Erreur email bienvenue nouveautés: {e}")

    def _send_confirmation_email(self, user, profil, message, pref_type, enabled, ancien_statut):
        """
        ✅ Email de confirmation de changement de préférence
        Utilise le service centralisé
        """
        # Ne pas envoyer d'email si on désactive les emails de sécurité
        if pref_type == "emailSecurity":
            return
        
        # Envoyer uniquement si les emails de sécurité sont activés
        if not profil.email_securite:
            return
        
        try:
            success = EmailSenderService.send_preference_changed(
                user=user,
                preference_name=self._get_nom_preference(pref_type),
                preference_type=pref_type,
                enabled=enabled,
                description=self._get_description_impact(pref_type, enabled),
                async_send=True
            )
            
            if success:
                logger.info(f"✅ Email confirmation préférence envoyé à {user.email}")
        except Exception as e:
            logger.error(f"❌ Erreur email confirmation: {e}")

    def _get_nom_preference(self, pref_type):
        """Nom lisible de la préférence"""
        noms = {
            "emailSecurity": "Emails de sécurité",
            "emailUpdates": "Emails des nouveautés",
            "pushLogin": "Notifications push de connexion",
            "pushSecurity": "Notifications push de sécurité",
            "pushUpdates": "Notifications push des mises à jour",
            "loginAlerts": "Alertes de connexion",
        }
        return noms.get(pref_type, "Préférence inconnue")

    def _get_description_impact(self, pref_type, enabled):
        """Description de l'impact de la modification"""
        descriptions = {
            "emailSecurity": {
                True: "Vous recevrez désormais des emails pour les actions importantes de sécurité sur votre compte.",
                False: "Vous ne recevrez plus d'emails pour les actions de sécurité. Les notifications push restent actives."
            },
            "emailUpdates": {
                True: "Vous recevrez désormais des emails concernant les nouvelles fonctionnalités et mises à jour de la plateforme.",
                False: "Vous ne recevrez plus d'emails concernant les nouveautés de la plateforme."
            },
            "pushLogin": {
                True: "Vous recevrez désormais des notifications push pour chaque nouvelle connexion à votre compte.",
                False: "Vous ne recevrez plus de notifications push pour les nouvelles connexions."
            },
            "pushSecurity": {
                True: "Vous recevrez désormais des notifications push pour les alertes de sécurité importantes.",
                False: "Vous ne recevrez plus de notifications push pour les alertes de sécurité."
            },
            "pushUpdates": {
                True: "Vous recevrez désormais des notifications push pour les mises à jour de la plateforme.",
                False: "Vous ne recevrez plus de notifications push pour les mises à jour."
            },
            "loginAlerts": {
                True: "Vous serez alerté pour chaque nouvelle connexion détectée sur votre compte.",
                False: "Vous ne serez plus alerté pour les nouvelles connexions."
            }
        }
        return descriptions.get(pref_type, {}).get(enabled, "")

def to_date(value):
    if isinstance(value, datetime):
        return value.date()
    return value

def start_of_month(d):
    """Returns the first day of the month for a given date"""
    return date(d.year, d.month, 1)

def end_of_month(d):
    """Returns the last day of the month for a given date"""
    next_month = d + relativedelta(months=1)
    return next_month - timedelta(days=next_month.day)



@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ExportStatsAPIView(APIView):
    permission_classes = [IsAuthenticated]
    pass
    
class SidebarCountsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        activites_encours = Activite.objects.filter(statut = 'en_cours').count()
        activites_executees = Activite.objects.filter(statut = 'execute').count()
        activites_livrees = Activite.objects.filter(statut = 'livre').count()
        activites_annulees = Activite.objects.filter(statut = 'annule').count()
        
        return Response({
            'count_activites_encours': activites_encours,
            'count_activites_executees': activites_executees,
            'count_activites_livrees': activites_livrees,
            'count_activites_annulees': activites_annulees,
            
        })



# ==============================
# CLASSE DE BASE POUR LES ACTIVITÉS
# ==============================

class BaseActivitesAPIView(APIView):
    """
    Classe de base pour toutes les API d'activités
    """
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self, request):
        """
        Retourne le queryset de base à filtrer.
        À surcharger dans les classes filles.
        """
        return Activite.objects.all()
    
    def apply_filters(self, queryset, request):
        """
        Applique les filtres communs à toutes les vues
        """
        # Récupération des paramètres de filtre
        q = request.GET.get("q", "").strip()
        direction = request.GET.get("direction", "")
        statut = request.GET.get("statut", "")
        date_debut = request.GET.get("date_debut", "")
        date_fin = request.GET.get("date_fin", "")

        # Application des filtres
        if q:
            queryset = queryset.filter(
                Q(numero_demande_achat__icontains=q) | 
                Q(numero_bon_commande__icontains=q) |
                Q(description__icontains=q)
            )
        
        if direction and direction != "Toutes" and direction != "all":
            queryset = queryset.filter(direction=direction)
        
        if statut and statut != "Tous" and statut != "all":
            queryset = queryset.filter(statut=statut)

        if date_debut:
            queryset = queryset.filter(date_demande_achat__gte=date_debut)
        
        if date_fin:
            queryset = queryset.filter(date_demande_achat__lte=date_fin)

        return queryset
    
    def serialize_activite(self, activite):
        """
        Sérialise une activité en dictionnaire
        """
        return {
            'numero_ordre': activite.numero_ordre,
            'date_enregistrement': activite.date_enregistrement.strftime('%Y-%m-%d %H:%M:%S'),
            'date_demande_achat': activite.date_demande_achat.strftime('%Y-%m-%d'),
            'date_bon_commande': activite.date_bon_commande.strftime('%Y-%m-%d'),
            'numero_demande_achat': activite.numero_demande_achat,
            'numero_bon_commande': activite.numero_bon_commande,
            'direction': activite.direction,
            'direction_label': activite.get_direction_display(),
            'montant_marche': float(activite.montant_marche),
            'type_livraison': activite.type_livraison,
            'type_livraison_label': dict(Activite.TYPE_LIVRAISON_CHOICES).get(activite.type_livraison, activite.type_livraison),
            'description': activite.description,
            'statut': activite.statut,
            'statut_label': dict(Activite.STATUT_CHOICES).get(activite.statut, activite.statut),
        }
    
    def get_filters_data(self):
        """
        Retourne les données de filtres disponibles
        """
        return {
            'directions': dict(Activite.DIRECTION_CHOICES),
            'statuts': dict(Activite.STATUT_CHOICES),
            'types_livraison': dict(Activite.TYPE_LIVRAISON_CHOICES),
        }
    
    def paginate_response(self, queryset, request):
        """
        Pagine la réponse et ajoute les filtres
        """
        paginator = PageNumberPagination()
        paginator.page_size = 10
        result_page = paginator.paginate_queryset(
            queryset.order_by('-date_enregistrement'), 
            request
        )

        # Sérialisation des résultats
        data = [self.serialize_activite(act) for act in result_page]

        # Obtention de la réponse paginée
        response = paginator.get_paginated_response(data)
        
        # Ajout des filtres à la réponse
        response.data['filters'] = self.get_filters_data()
        
        return response


# ==============================
# VUES SPÉCIFIQUES
# ==============================

@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ActivitesAPIView(BaseActivitesAPIView):
    """
    API pour lister toutes les activités avec filtres et pagination
    """
    def get(self, request):
        try:
            # Base queryset (toutes les activités)
            queryset = self.get_queryset(request)
            
            # Application des filtres
            filtered_queryset = self.apply_filters(queryset, request)
            
            # Pagination et réponse
            return self.paginate_response(filtered_queryset, request)

        except Exception as e:
            logger.error(f"Erreur récupération activités: {str(e)}")
            return Response(
                {"error": "Erreur lors de la récupération des activités"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ActivitesEnCoursAPIView(BaseActivitesAPIView):
    """
    API pour lister les activités en cours avec filtres et pagination
    """
    def get_queryset(self, request):
        return Activite.objects.filter(statut="en_cours")
    
    def get(self, request):
        try:
            queryset = self.get_queryset(request)
            filtered_queryset = self.apply_filters(queryset, request)
            return self.paginate_response(filtered_queryset, request)
        except Exception as e:
            logger.error(f"Erreur récupération activités en cours: {str(e)}")
            return Response(
                {"error": "Erreur lors de la récupération des activités en cours"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ActivitesExecuteesAPIView(BaseActivitesAPIView):
    """
    API pour lister les activités exécutées avec filtres et pagination
    """
    def get_queryset(self, request):
        return Activite.objects.filter(statut="execute")
    
    def get(self, request):
        try:
            queryset = self.get_queryset(request)
            filtered_queryset = self.apply_filters(queryset, request)
            return self.paginate_response(filtered_queryset, request)
        except Exception as e:
            logger.error(f"Erreur récupération activités exécutées: {str(e)}")
            return Response(
                {"error": "Erreur lors de la récupération des activités exécutées"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ActivitesLivreesAPIView(BaseActivitesAPIView):
    """
    API pour lister les activités livrées avec filtres et pagination
    """
    def get_queryset(self, request):
        return Activite.objects.filter(statut="livree")
    
    def get(self, request):
        try:
            queryset = self.get_queryset(request)
            filtered_queryset = self.apply_filters(queryset, request)
            return self.paginate_response(filtered_queryset, request)
        except Exception as e:
            logger.error(f"Erreur récupération activités livrées: {str(e)}")
            return Response(
                {"error": "Erreur lors de la récupération des activités livrées"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ActivitesAnnuleesAPIView(BaseActivitesAPIView):
    """
    API pour lister les activités annulées avec filtres et pagination
    """
    def get_queryset(self, request):
        return Activite.objects.filter(statut="annulee")
    
    def get(self, request):
        try:
            queryset = self.get_queryset(request)
            filtered_queryset = self.apply_filters(queryset, request)
            return self.paginate_response(filtered_queryset, request)
        except Exception as e:
            logger.error(f"Erreur récupération activités annulées: {str(e)}")
            return Response(
                {"error": "Erreur lors de la récupération des activités annulées"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ==============================
# VUES POUR LES OPÉRATIONS CRUD
# ==============================

# views.py - Version modifiée
@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='POST')], name='dispatch')
class AjouterActiviteAPIView(APIView):
    """
    API pour ajouter une nouvelle activité avec gestion automatique du statut
    """
    permission_classes = [IsAuthenticated]

    def determine_statut(self, data):
        """
        Détermine automatiquement le statut initial en fonction des données
        """
        # Par défaut, une nouvelle activité est "En cours"
        statut = 'en_cours'
        
        # Vérifier si la date de livraison est dépassée (si vous avez ce champ)
        date_livraison_prevue = data.get('date_livraison_prevue')
        if date_livraison_prevue:
            from datetime import date
            if date_livraison_prevue < date.today():
                # Vous pourriez vouloir une alerte ici, mais pas changer le statut automatiquement
                pass
        
        return statut

    def post(self, request):
        try:
            data = request.data
            
            # Déterminer automatiquement le statut
            statut_initial = self.determine_statut(data)
            
            # Création de l'activité avec statut automatique
            activite = Activite.objects.create(
                date_demande_achat=data.get('date_demande_achat', date.today()),
                date_bon_commande=data.get('date_bon_commande', date.today()),
                numero_demande_achat=data.get('numero_demande_achat', 'À RENSEIGNER'),
                numero_bon_commande=data.get('numero_bon_commande', 'À RENSEIGNER'),
                direction=data.get('direction', 'dg'),
                montant_marche=data.get('montant_marche', 0),
                type_livraison=data.get('type_livraison', 'payer_livraison'),
                description=data.get('description', 'Description à compléter'),
                statut=statut_initial  # Statut automatique
            )

            # Log l'action
            self._log_action(activite, request.user)
            
            # Notifications
            self._send_notifications(activite, request.user)

            return Response({
                "success": True,
                "message": f"Activité n°{activite.numero_ordre} créée avec succès",
                "activite": {
                    'numero_ordre': activite.numero_ordre,
                    'numero_demande_achat': activite.numero_demande_achat,
                    'direction': activite.direction,
                    'statut': activite.statut,  # Le statut automatique
                }
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Erreur création activité: {str(e)}")
            return Response({
                "success": False,
                "message": "Erreur lors de la création de l'activité"
            }, status=status.HTTP_400_BAD_REQUEST)

    def _log_action(self, activite, user):
        """Enregistre l'action dans l'historique"""
        UserAction.objects.create(
            user=user,
            action=f"Création de l'activité {activite.numero_demande_achat}",
        )

    def _send_notifications(self, activite, user):
        """Envoie les notifications nécessaires"""
        try:
            # ✅ Notification de création d'activité à l'utilisateur
            NotificationService.notifier_success(
                user=user,
                titre="Activité créée avec succès",
                message=f"L'activité n°{activite.numero_ordre} - {activite.numero_demande_achat} a été créée avec succès.",
                url=f"/activites/{activite.numero_ordre}"
            )
            
            # 📢 Notification à tous les autres utilisateurs (optionnel)
            self._broadcast_creation_activite(activite, user)
            
            # 📧 Email de confirmation (si préférences activées)
            self._send_confirmation_email(activite, user)
            
            logger.info(f"✅ Notifications envoyées pour l'activité {activite.numero_ordre}")
        except Exception as e:
            logger.error(f"❌ Erreur envoi notifications: {e}")

    def _broadcast_creation_activite(self, activite, createur):
        """Diffuse la création d'activité à tous les utilisateurs"""
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        # Récupérer tous les utilisateurs actifs sauf le créateur
        utilisateurs = User.objects.filter(is_active=True).exclude(id=createur.id)
        
        direction_label = activite.get_direction_display()
        
        for user in utilisateurs:
            # Vérifier si l'utilisateur a activé les notifications pour les activités
            if hasattr(user, 'profil') and user.profil.email_maj:
                NotificationService.envoyer_notification(
                    user=user,
                    titre="Nouvelle activité créée",
                    message=f"{createur.get_full_name() or createur.email} a créé une nouvelle activité en {direction_label} : {activite.numero_demande_achat}",
                    type_notif='info',
                    url=f"/activites/{activite.numero_ordre}"
                )
        
        logger.info(f"📢 Broadcast création activité envoyé à {utilisateurs.count()} utilisateurs")

    
    

# views.py - Ajoutez cette nouvelle API pour les mises à jour de statut
@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='POST')], name='dispatch')
class UpdateActiviteStatutAPIView(APIView):
    """
    API pour mettre à jour le statut d'une activité (manuellement)
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, activite_id):
        try:
            # CORRECTION: Utiliser numero_ordre au lieu de id
            activite = Activite.objects.get(numero_ordre=activite_id)
            nouveau_statut = request.data.get('statut')
            
            # Validation du nouveau statut
            if nouveau_statut not in ['en_cours', 'livre', 'execute', 'annule']:
                return Response({
                    "success": False,
                    "message": "Statut invalide"
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Vérifier la transition logique
            if not self._is_valid_transition(activite.statut, nouveau_statut):
                return Response({
                    "success": False,
                    "message": f"Transition de {activite.statut} vers {nouveau_statut} non autorisée"
                }, status=status.HTTP_400_BAD_REQUEST)
            
            ancien_statut = activite.statut
            activite.statut = nouveau_statut
            activite.save()
            
            # Log du changement
            UserAction.objects.create(
                user=request.user,
                action=f"Changement de statut: {ancien_statut} -> {nouveau_statut}",
            )
            
            # ✅ Envoyer les notifications
            self._send_notifications(activite, ancien_statut, request.user)
            
            return Response({
                "success": True,
                "message": "Statut mis à jour avec succès"
            })
            
        except Activite.DoesNotExist:
            return Response({
                "success": False,
                "message": "Activité non trouvée"
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Erreur mise à jour statut: {str(e)}")
            return Response({
                "success": False,
                "message": "Erreur lors de la mise à jour"
            }, status=status.HTTP_400_BAD_REQUEST)
    
    def _is_valid_transition(self, ancien, nouveau):
        """Vérifie si la transition de statut est logique"""
        transitions_valides = {
            'en_cours': ['livre', 'execute', 'annule'],
            'livre': ['execute', 'annule'],
            'execute': ['annule'],
            'annule': [],
        }
        return nouveau in transitions_valides.get(ancien, [])
    
    def _send_notifications(self, activite, ancien_statut, user):
        """Envoie les notifications pour le changement de statut"""
        try:
            # Obtenir les libellés des statuts
            statut_labels = dict(Activite.STATUT_CHOICES)
            ancien_label = statut_labels.get(ancien_statut, ancien_statut)
            nouveau_label = statut_labels.get(activite.statut, activite.statut)
            
            # ✅ Notification à l'utilisateur qui a effectué le changement
            NotificationService.notifier_success(
                user=user,
                titre="Statut d'activité mis à jour",
                message=f"Le statut de l'activité n°{activite.numero_ordre} a été changé de '{ancien_label}' à '{nouveau_label}'.",
                url=f"/activites/{activite.numero_ordre}"
            )
            
            # 📢 Notifier les autres utilisateurs (optionnel)
            self._broadcast_statut_change(activite, ancien_label, nouveau_label, user)
            
            # 📧 Email de notification
            self._send_status_change_email(activite, ancien_label, nouveau_label, user)
            
            logger.info(f"✅ Notifications envoyées pour changement statut activité {activite.numero_ordre}")
        except Exception as e:
            logger.error(f"❌ Erreur envoi notifications changement statut: {e}")
    
    def _broadcast_statut_change(self, activite, ancien_label, nouveau_label, modificateur):
        """Diffuse le changement de statut à tous les utilisateurs"""
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        utilisateurs = User.objects.filter(is_active=True).exclude(id=modificateur.id)
        
        direction_label = activite.get_direction_display()
        
        for user in utilisateurs:
            # Vérifier les préférences de l'utilisateur
            if hasattr(user, 'profil'):
                if user.profil.email_maj or user.profil.push_maj:
                    NotificationService.envoyer_notification(
                        user=user,
                        titre="Statut d'activité modifié",
                        message=f"{modificateur.get_full_name() or modificateur.email} a changé le statut de l'activité {activite.numero_demande_achat} ({direction_label}) de '{ancien_label}' à '{nouveau_label}'.",
                        type_notif='info',
                        url=f"/activites/{activite.numero_ordre}"
                    )
    
    
    
@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ActiviteDetailAPIView(APIView):
    """
    API pour récupérer, modifier ou supprimer une activité
    """
    permission_classes = [IsAuthenticated]

    def get_serialized_activite(self, activite):
        """Sérialise une activité (méthode helper)"""
        return {
            'numero_ordre': activite.numero_ordre,
            'date_enregistrement': activite.date_enregistrement.strftime('%Y-%m-%d %H:%M:%S'),
            'date_demande_achat': activite.date_demande_achat.strftime('%Y-%m-%d'),
            'date_bon_commande': activite.date_bon_commande.strftime('%Y-%m-%d'),
            'numero_demande_achat': activite.numero_demande_achat,
            'numero_bon_commande': activite.numero_bon_commande,
            'direction': activite.direction,
            'direction_label': activite.get_direction_display(),
            'montant_marche': float(activite.montant_marche),
            'type_livraison': activite.type_livraison,
            'type_livraison_label': dict(Activite.TYPE_LIVRAISON_CHOICES).get(activite.type_livraison),
            'description': activite.description,
            'statut': activite.statut,
            'statut_label': dict(Activite.STATUT_CHOICES).get(activite.statut),
        }

    def get(self, request, activite_id):
        """Récupère les détails d'une activité"""
        try:
            activite = get_object_or_404(Activite, numero_ordre=activite_id)
            return Response(self.get_serialized_activite(activite), status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Erreur récupération activité: {str(e)}")
            return Response(
                {"error": "Erreur lors de la récupération de l'activité"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def put(self, request, activite_id):
        """Modifie une activité"""
        try:
            activite = get_object_or_404(Activite, numero_ordre=activite_id)
            data = request.data

            # Mise à jour des champs
            if 'date_demande_achat' in data:
                activite.date_demande_achat = data['date_demande_achat']
            if 'date_bon_commande' in data:
                activite.date_bon_commande = data['date_bon_commande']
            if 'numero_demande_achat' in data:
                activite.numero_demande_achat = data['numero_demande_achat']
            if 'numero_bon_commande' in data:
                activite.numero_bon_commande = data['numero_bon_commande']
            if 'direction' in data:
                activite.direction = data['direction']
            if 'montant_marche' in data:
                activite.montant_marche = data['montant_marche']
            if 'type_livraison' in data:
                activite.type_livraison = data['type_livraison']
            if 'description' in data:
                activite.description = data['description']
            if 'statut' in data:
                ancien_statut = activite.statut
                activite.statut = data['statut']
                
                # Notification changement de statut
                if ancien_statut != data['statut']:
                    self._notify_status_change(activite, ancien_statut, request.user)

            activite.save()

            # Enregistrer l'action
            UserAction.objects.create(
                user=request.user,
                action=f"Modification de l'activité n°{activite.numero_ordre}",
                performed_by=request.user
            )

            return Response({
                "success": True,
                "message": "Activité mise à jour avec succès"
            }, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Erreur modification activité: {str(e)}")
            return Response({
                "success": False,
                "message": "Erreur lors de la modification de l'activité"
            }, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, activite_id):
        """Supprime une activité"""
        try:
            activite = get_object_or_404(Activite, numero_ordre=activite_id)
            
            # Enregistrer l'action avant suppression
            UserAction.objects.create(
                user=request.user,
                action=f"Suppression de l'activité n°{activite.numero_ordre} - DA: {activite.numero_demande_achat}",
                performed_by=request.user
            )
            
            activite.delete()
            
            return Response({
                "success": True,
                "message": "Activité supprimée avec succès"
            }, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Erreur suppression activité: {str(e)}")
            return Response({
                "success": False,
                "message": "Erreur lors de la suppression de l'activité"
            }, status=status.HTTP_400_BAD_REQUEST)

    def _notify_status_change(self, activite, ancien_statut, user):
        """Notification de changement de statut"""
        try:
            NotificationService.notifier_changement_statut_activite(
                activite=activite,
                ancien_statut=ancien_statut,
                nouveau_statut=activite.statut,
                modificateur=user
            )
            logger.info(f"✅ Notification changement statut envoyée")
        except Exception as e:
            logger.error(f"❌ Erreur notification changement statut: {e}")

@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ActivitesStatsAPIView(APIView):
    """
    API pour obtenir des statistiques sur les activités
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            activites = Activite.objects.all()
            
            # Statistiques générales
            total_activites = activites.count()
            
            # Statistiques par statut
            statuts = {
                statut: activites.filter(statut=statut).count() 
                for statut, _ in Activite.STATUT_CHOICES
            }
            
            # Statistiques par direction
            directions = {
                code: activites.filter(direction=code).count() 
                for code, _ in Activite.DIRECTION_CHOICES
            }
            
            # Montant total des marchés
            montant_total = sum(act.montant_marche for act in activites)
            
            # Activités récentes (30 derniers jours)
            date_limite = date.today() - timedelta(days=30)
            activites_recentes = activites.filter(
                date_enregistrement__date__gte=date_limite
            ).count()

            return Response({
                "total": total_activites,
                "statuts": statuts,
                "directions": directions,
                "montant_total": float(montant_total),
                "activites_recentes": activites_recentes,
                "en_cours": statuts.get('en_cours', 0),
                "execute": statuts.get('execute', 0),
                "livre": statuts.get('livre', 0),
                "annule": statuts.get('annule', 0),
            })

        except Exception as e:
            logger.error(f"Erreur calcul statistiques: {str(e)}")
            return Response(
                {"error": "Erreur lors du calcul des statistiques"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class ExportActivitesAPIView(APIView):
    """
    API pour exporter les activités (CSV/Excel)
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # Récupération des filtres (similaire à ActivitesAPIView)
            q = request.GET.get("q", "").strip()
            direction = request.GET.get("direction", "")
            statut = request.GET.get("statut", "")
            
            activites = Activite.objects.all()
            
            if q:
                activites = activites.filter(
                    Q(numero_demande_achat__icontains=q) | 
                    Q(numero_bon_commande__icontains=q) |
                    Q(description__icontains=q)
                )
            
            if direction and direction != "Toutes":
                activites = activites.filter(direction=direction)
            
            if statut and statut != "Tous":
                activites = activites.filter(statut=statut)

            # Formatage des données pour export
            data = [{
                'N° Ordre': act.numero_ordre,
                'Date DA': act.date_demande_achat.strftime('%d/%m/%Y'),
                'Date BC': act.date_bon_commande.strftime('%d/%m/%Y'),
                'N° DA': act.numero_demande_achat,
                'N° BC': act.numero_bon_commande,
                'Direction': act.get_direction_display(),
                'Montant': int(act.montant_marche),
                'Type Livraison': dict(Activite.TYPE_LIVRAISON_CHOICES).get(act.type_livraison),
                'Statut': dict(Activite.STATUT_CHOICES).get(act.statut),
                'Date Enregistrement': act.date_enregistrement.strftime('%d/%m/%Y %H:%M'),
            } for act in activites]

            # Création du fichier CSV
            import csv
            from django.http import HttpResponse
            
            response = HttpResponse(content_type='text/csv')
            response['Content-Disposition'] = 'attachment; filename="activites.csv"'
            
            writer = csv.DictWriter(response, fieldnames=data[0].keys() if data else [])
            writer.writeheader()
            writer.writerows(data)
            
            return response

        except Exception as e:
            logger.error(f"Erreur export activités: {str(e)}")
            return Response(
                {"error": "Erreur lors de l'export"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class DirectionsStatsAPIView(APIView):
    """
    API pour obtenir les statistiques détaillées par direction
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            periode = request.GET.get('periode', '30jours')
            
            # Calcul de la date de début selon la période
            date_debut = self._get_date_debut(periode)
            
            # Filtrer les activités selon la période
            activites = Activite.objects.all()
            if date_debut:
                activites = activites.filter(date_demande_achat__gte=date_debut)
            
            # Statistiques par direction
            directions_stats = []
            evolution_montant_total = 0
            evolution_commandes_total = 0
            
            for code, label in Activite.DIRECTION_CHOICES:
                activites_dir = activites.filter(direction=code)
                
                # Période précédente pour calculer l'évolution
                if date_debut:
                    duree = (date.today() - date_debut).days
                    date_debut_prec = date_debut - timedelta(days=duree)
                    activites_prec = Activite.objects.filter(
                        direction=code,
                        date_demande_achat__gte=date_debut_prec,
                        date_demande_achat__lt=date_debut
                    )
                    
                    montant_prec = sum(a.montant_marche for a in activites_prec)
                    commandes_prec = activites_prec.count()
                    
                    montant_actuel = sum(a.montant_marche for a in activites_dir)
                    commandes_actuel = activites_dir.count()
                    
                    evolution_montant = ((montant_actuel - montant_prec) / montant_prec * 100) if montant_prec > 0 else 0
                    evolution_commandes = ((commandes_actuel - commandes_prec) / commandes_prec * 100) if commandes_prec > 0 else 0
                else:
                    evolution_montant = 0
                    evolution_commandes = 0
                
                directions_stats.append({
                    'code': code,
                    'nom': label,
                    'nombre_commandes': activites_dir.count(),
                    'montant_total': float(sum(act.montant_marche for act in activites_dir)),
                    'activites_realisees': activites_dir.filter(statut__in=['execute', 'livre']).count(),
                    'activites_en_cours': activites_dir.filter(statut='en_cours').count(),
                    'evolution': evolution_montant,
                })
                
                evolution_montant_total += evolution_montant
                evolution_commandes_total += evolution_commandes
            
            # Délai moyen global
            delai_moyen = self._calculer_delai_moyen(activites)
            
            return Response({
                'directions': directions_stats,
                'evolution_montant': evolution_montant_total / len(directions_stats) if directions_stats else 0,
                'evolution_commandes': evolution_commandes_total / len(directions_stats) if directions_stats else 0,
                'delai_moyen': delai_moyen
            })
            
        except Exception as e:
            logger.error(f"Erreur stats directions: {str(e)}")
            return Response(
                {"error": "Erreur lors du calcul des statistiques par direction"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def _get_date_debut(self, periode):
        """Calcule la date de début selon la période"""
        aujourdhui = date.today()
        
        if periode == '7jours':
            return aujourdhui - timedelta(days=7)
        elif periode == '30jours':
            return aujourdhui - timedelta(days=30)
        elif periode == '3mois':
            return aujourdhui - timedelta(days=90)
        elif periode == '6mois':
            return aujourdhui - timedelta(days=180)
        elif periode == 'annee':
            return date(aujourdhui.year, 1, 1)
        return None
    
    def _calculer_delai_moyen(self, activites):
        """Calcule le délai moyen entre DA et BC"""
        durees = []
        for act in activites:
            if act.date_demande_achat and act.date_bon_commande:
                duree = (act.date_bon_commande - act.date_demande_achat).days
                if duree >= 0:
                    durees.append(duree)
        
        if durees:
            return sum(durees) // len(durees)
        return 0


@method_decorator([never_cache, ratelimit(key='user', rate='30/m', method='GET')], name='dispatch')
class MonthlyStatsAPIView(APIView):
    """
    API pour obtenir les statistiques mensuelles
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            periode = request.GET.get('periode', '30jours')
            nb_mois = self._get_nb_mois(periode)
            
            stats_mensuelles = []
            date_fin = date.today()
            
            for i in range(nb_mois):
                date_debut_mois = start_of_month(date_fin - relativedelta(months=i))
                date_fin_mois = end_of_month(date_fin - relativedelta(months=i))
                
                activites_mois = Activite.objects.filter(
                    date_demande_achat__gte=date_debut_mois,
                    date_demande_achat__lte=date_fin_mois
                )
                
                stats_mensuelles.append({
                    'mois': date_debut_mois.strftime('%Y-%m'),
                    'commandes': activites_mois.count(),
                    'montant': float(sum(act.montant_marche for act in activites_mois)),
                    'realisees': activites_mois.filter(statut__in=['execute', 'livre']).count()
                })
            
            # Trier par mois croissant
            stats_mensuelles.sort(key=lambda x: x['mois'])
            
            return Response(stats_mensuelles)
            
        except Exception as e:
            logger.error(f"Erreur stats mensuelles: {str(e)}")
            return Response(
                {"error": "Erreur lors du calcul des statistiques mensuelles"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def _get_nb_mois(self, periode):
        """Retourne le nombre de mois selon la période"""
        if periode == '7jours':
            return 1
        elif periode == '30jours':
            return 1
        elif periode == '3mois':
            return 3
        elif periode == '6mois':
            return 6
        elif periode == 'annee':
            return 12
        return 6

@method_decorator([never_cache, ratelimit(key='user', rate='10/m', method='GET')], name='dispatch')
class ExportDashboardAPIView(APIView):
    """
    API pour exporter le dashboard au format PDF
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            periode = request.GET.get('periode', '30jours')
            
            # Récupérer toutes les données nécessaires
            stats_response = ActivitesStatsAPIView().get(request)
            directions_response = DirectionsStatsAPIView().get(request)
            monthly_response = MonthlyStatsAPIView().get(request)
            
            # Création du PDF
            from reportlab.lib import colors
            from reportlab.lib.pagesizes import A4, landscape
            from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.lib.units import inch
            from reportlab.pdfgen import canvas
            from reportlab.lib.utils import ImageReader
            import io
            
            buffer = io.BytesIO()
            doc = SimpleDocTemplate(buffer, pagesize=landscape(A4))
            story = []
            styles = getSampleStyleSheet()
            
            # Titre
            title_style = ParagraphStyle(
                'CustomTitle',
                parent=styles['Heading1'],
                fontSize=24,
                textColor=colors.HexColor('#EF4444'),
                alignment=1,  # Center alignment
                spaceAfter=30
            )
            story.append(Paragraph("Tableau de bord des activités", title_style))
            story.append(Paragraph(f"Période: {periode}", styles['Normal']))
            story.append(Spacer(1, 20))
            
            # KPIs
            data = stats_response.data
            kpi_data = [
                ["Total commandes", "Montant total", "Activités réalisées", "Délai moyen"],
                [
                    str(data.get('total', 0)),
                    f"{data.get('montant_total', 0):,.0f} XOF",
                    str(data.get('execute', 0) + data.get('livre', 0)),
                    f"{directions_response.data.get('delai_moyen', 0)} jours"
                ]
            ]
            
            kpi_table = Table(kpi_data, colWidths=[2*inch]*4)
            kpi_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 12),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black)
            ]))
            story.append(kpi_table)
            story.append(Spacer(1, 30))
            
            # Statistiques par direction
            story.append(Paragraph("Statistiques par direction", styles['Heading2']))
            story.append(Spacer(1, 10))
            
            directions_data = [["Direction", "Commandes", "Montant", "Réalisées", "En cours", "Évolution"]]
            for dir_stat in directions_response.data.get('directions', []):
                directions_data.append([
                    dir_stat.get('nom', ''),
                    str(dir_stat.get('nombre_commandes', 0)),
                    f"{dir_stat.get('montant_total', 0):,.0f}",
                    str(dir_stat.get('activites_realisees', 0)),
                    str(dir_stat.get('activites_en_cours', 0)),
                    f"{dir_stat.get('evolution', 0):.1f}%"
                ])
            
            directions_table = Table(directions_data)
            directions_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
                ('FONTSIZE', (0, 1), (-1, -1), 9),
            ]))
            story.append(directions_table)
            
            # Générer le PDF
            doc.build(story)
            buffer.seek(0)
            
            # Retourner la réponse
            response = HttpResponse(buffer, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="dashboard_{format(date.today(), "yyyy-MM-dd")}.pdf"'
            
            return response
            
        except Exception as e:
            logger.error(f"Erreur export dashboard: {str(e)}")
            return Response(
                {"error": "Erreur lors de l'export du dashboard"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        