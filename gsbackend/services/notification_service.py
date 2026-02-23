# services/notification_service.py
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from stages.models import Notification, Activite
from django.utils import timezone
import logging

logger = logging.getLogger(__name__)

class NotificationService:
    """Service centralisé pour gérer les notifications"""
    
    TYPE_MAPPING = {
        
        

        'validation_requise': {
            'type': 'alert',
            'icone': 'ExclamationTriangleIcon',
            'titre_template': 'Validation requise'
        },

        'message': {
            'type': 'message',
            'icone': 'ChatBubbleLeftRightIcon',
            'titre_template': 'Nouveau message'
        },

        'info': {
            'type': 'message',
            'icone': 'InformationCircleIcon',
            'titre_template': 'Information'
        },

        'success': {
            'type': 'message',
            'icone': 'CheckCircleIcon',
            'titre_template': 'Succès'
        },

        'error': {
            'type': 'alert',
            'icone': 'XCircleIcon',
            'titre_template': 'Erreur'
        },

        'securite': {
            'type': 'alert',
            'icone': 'ShieldCheckIcon',
            'titre_template': 'Alerte Sécurité'
        },

        'parametres': {
            'type': 'info',
            'icone': 'CogIcon',
            'titre_template': 'Paramètres modifiés'
        },
        'warning': {
        'type': 'alert',
        'icone': 'ExclamationTriangleIcon',
        'titre_template': 'Attention'
    },
    
    'export': {
        'type': 'info',
        'icone': 'DocumentArrowDownIcon',
        'titre_template': 'Export'
    },
    
    'activite_creee': {
        'type': 'success',
        'icone': 'DocumentPlusIcon',
        'titre_template': 'Nouvelle activité'
    },
    
    'activite_modifiee': {
        'type': 'info',
        'icone': 'PencilIcon',
        'titre_template': 'Activité modifiée'
    },
    
    'activite_supprimee': {
        'type': 'warning',
        'icone': 'TrashIcon',
        'titre_template': 'Activité supprimée'
    },
    
    'rappel': {
        'type': 'alert',
        'icone': 'BellAlertIcon',
        'titre_template': 'Rappel'
    },

    }

    @classmethod
    def envoyer_notification(cls, user, titre, message, type_notif='info', entretien=None, demande=None, url=None, son=None):
        """Méthode générique pour envoyer une notification"""
        try:
            # 📊 Récupérer les infos du type
            notif_config = cls.TYPE_MAPPING.get(type_notif, cls.TYPE_MAPPING['info'])
            
            # 🎵 Déterminer le son en fonction du type
            
        
            
            # ✅ CRÉER LA NOTIFICATION EN BASE DE DONNÉES
            notification = Notification.objects.create(
                user=user,
                titre=titre or notif_config['titre_template'],
                message=message,
                type=notif_config['type'],
                icone=notif_config['icone'],
                lu=False,
                date_creation=timezone.now()
            )
            
            logger.info(f"✅ Notification créée: {notification.id} pour user {user.id} (son: {son_final})")
            
            # 📡 ENVOYER VIA WEBSOCKET
            cls._envoyer_via_websocket(user, notification)
            
            return notification
            
        except Exception as e:
            logger.error(f"❌ Erreur lors de l'envoi de la notification: {e}")
            return None

    @classmethod
    def _envoyer_via_websocket(cls, user, notification):
        """Envoyer la notification via WebSocket"""
        try:
            channel_layer = get_channel_layer()
            
            # 📦 FORMAT DU MESSAGE WEBSOCKET (AVEC SON)
            notification_data = {
                'id': notification.id,
                'titre': notification.titre,
                'message': notification.message,
                'url': notification.url,
                'lu': notification.lu,
                'date_creation': notification.date_creation.isoformat(),
                'type': notification.type,
                'icone': notification.icone,
                'son': notification.son or 'default',  # 🔊 AJOUT DU SON
            }
            
            # 🚀 ENVOYER AU GROUPE DE L'UTILISATEUR
            async_to_sync(channel_layer.group_send)(
                f"user_{user.id}",
                {
                    'type': 'send_notification',
                    'notification': notification_data
                }
            )
            
            logger.info(f"📡 Notification WebSocket envoyée à user_{user.id} avec son: {notification.son}")
            
        except Exception as e:
            logger.error(f"❌ Erreur envoi WebSocket: {e}")

    @classmethod
    def notifier_message(cls, user, titre, message, url=None):
        """Notification générique de type message"""
        return cls.envoyer_notification(
            user=user,
            titre=titre,
            message=message,
            type_notif='message',
            url=url
        )

    @classmethod
    def notifier_success(cls, user, titre, message, url=None):
        """Notification de succès"""
        return cls.envoyer_notification(
            user=user,
            titre=titre,
            message=message,
            type_notif='success',
            url=url
        )

    @classmethod
    def notifier_error(cls, user, titre, message, url=None):
        """Notification d'erreur"""
        return cls.envoyer_notification(
            user=user,
            titre=titre,
            message=message,
            type_notif='error',
            url=url
        )

    

    # =========================================================================
    # MÉTHODES DE SÉCURITÉ
    # =========================================================================

    @classmethod
    def notifier_changement_securite(cls, user, action, details):
        """Notification pour les changements de sécurité (2FA, mot de passe, etc.)"""
        message = f"{action}. {details}"
        
        return cls.envoyer_notification(
            user=user,
            titre="Alerte Sécurité",
            message=message,
            type_notif='securite',
            url="/profil/securite"
        )

    @classmethod
    def notifier_connexion_suspecte(cls, user, ip_address, user_agent):
        """Notification pour les connexions suspectes"""
        message = (
            f"Connexion détectée depuis une nouvelle adresse IP {ip_address}. "
            f"Appareil: {user_agent}"
        )
        
        return cls.envoyer_notification(
            user=user,
            titre="Connexion suspecte détectée",
            message=message,
            type_notif='securite',
            url="/profil/securite"
        )

    @classmethod
    def notifier_changement_mot_de_passe(cls, user):
        """Notification pour le changement de mot de passe"""
        message = "Votre mot de passe a été modifié avec succès."
        
        return cls.envoyer_notification(
            user=user,
            titre="Mot de passe modifié",
            message=message,
            type_notif='securite',
            url="/profil/securite"
        )
    
    @classmethod
    def notifier_changement_alertes_connexion(cls, user, enabled, message):
        """Notification pour le changement des alertes de connexion"""
        action_text = "activées" if enabled else "désactivées"
        titre = f"Alertes de connexion {action_text}"
        
        return cls.envoyer_notification(
            user=user,
            titre=titre,
            message=message,
            type_notif='securite',
            url="/profil/securite"
        )

    @classmethod
    def notifier_nouvelle_connexion(cls, user, ip_address, user_agent, location=None):
        """Notification pour une nouvelle connexion détectée"""
        navigateur = cls.analyser_user_agent(user_agent)
        message = f"Nouvelle connexion détectée depuis {ip_address} ({navigateur})"
        if location:
            message += f" - {location}"
        
        return cls.envoyer_notification(
            user=user,
            titre="Nouvelle connexion détectée",
            message=message,
            type_notif='securite',
            url="/profil/activite"
        )

    @staticmethod
    def analyser_user_agent(user_agent):
        """Analyser le user agent pour identifier le navigateur"""
        try:
            if 'Chrome' in user_agent and 'Edg' not in user_agent:
                return 'Google Chrome'
            elif 'Firefox' in user_agent:
                return 'Mozilla Firefox'
            elif 'Safari' in user_agent and 'Chrome' not in user_agent:
                return 'Apple Safari'
            elif 'Edg' in user_agent:
                return 'Microsoft Edge'
            elif 'Opera' in user_agent:
                return 'Opera'
            else:
                return 'Navigateur inconnu'
        except:
            return 'Navigateur inconnu'
        
    @classmethod
    def notifier_changement_preference(cls, user, preference, message, enabled):
        """Notification pour le changement de préférence utilisateur"""
        return cls.envoyer_notification(
            user=user,
            titre="Préférence modifiée",
            message=message,
            type_notif='info',
            url="/profil/parametres"
        )

    @classmethod
    def notifier_parametres_mis_a_jour(cls, user, modifications):
        """Notification pour la mise à jour multiple des paramètres"""
        modifs_str = ", ".join(modifications)
        message = f"Vos paramètres ont été mis à jour : {modifs_str}"
        
        return cls.envoyer_notification(
            user=user,
            titre="Paramètres mis à jour",
            message=message,
            type_notif='success',
            url="/profil/parametres"
        )
    
    @classmethod
    def notifier_creation_utilisateur(cls, nouvel_utilisateur, createur):
        """Notification pour la création d'un nouvel utilisateur"""
        message = (
            f"Vous avez créé le compte utilisateur pour {nouvel_utilisateur.first_name} {nouvel_utilisateur.last_name} "
            f"({nouvel_utilisateur.email}) avec le rôle {nouvel_utilisateur.role}."
        )
        
        return cls.envoyer_notification(
            user=createur,
            titre="Nouvel utilisateur créé",
            message=message,
            type_notif='success',
            url=f"/utilisateurs/{nouvel_utilisateur.id}"
        )

    @classmethod
    def broadcast_creation_utilisateur(cls, nouvel_utilisateur, createur):
        """Diffuser la création d'un nouvel utilisateur à tous les utilisateurs"""
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        utilisateurs = User.objects.filter(is_active=True)
        for user in utilisateurs:
            if user != createur:
                message = (
                    f"Un nouvel utilisateur a été créé par {createur.get_full_name() or createur.email}: "
                    f"{nouvel_utilisateur.first_name} {nouvel_utilisateur.last_name} ({nouvel_utilisateur.role})"
                )
                
                cls.envoyer_notification(
                    user=user,
                    titre="Nouvel utilisateur ajouté",
                    message=message,
                    type_notif='info',
                    url=f"/utilisateurs/{nouvel_utilisateur.id}"
                )
        
        logger.info(f"📢 Broadcast création utilisateur envoyé à {utilisateurs.count()} utilisateurs")

    @classmethod
    def notifier_bienvenue_utilisateur(cls, nouvel_utilisateur):
        """Notification de bienvenue pour le nouvel utilisateur"""
        message = (
            f"Bienvenue sur la plateforme GES STAGE ! Votre compte a été créé avec succès. "
            f"Vous pouvez maintenant accéder à toutes les fonctionnalités selon votre rôle ({nouvel_utilisateur.role})."
        )
        
        return cls.envoyer_notification(
            user=nouvel_utilisateur,
            titre="Bienvenue sur GES STAGE",
            message=message,
            type_notif='info',
            url="/dashboard"
        )
    
    
    # =========================================================================
    # MÉTHODES POUR LES ACTIVITÉS
    # =========================================================================

    @classmethod
    def notifier_creation_activite(cls, activite, createur):
        """Notification pour la création d'une activité"""
        direction_label = activite.get_direction_display()
        message = (
            f"Vous avez créé l'activité n°{activite.numero_ordre} - {activite.numero_demande_achat} "
            f"pour la direction {direction_label} d'un montant de {activite.montant_marche:,.0f} XOF."
        )
        
        return cls.envoyer_notification(
            user=createur,
            titre="Activité créée avec succès",
            message=message,
            type_notif='success',
            url=f"/activites/{activite.numero_ordre}"
        )

    @classmethod
    def notifier_modification_activite(cls, activite, modificateur, champs_modifies):
        """Notification pour la modification d'une activité"""
        champs_str = ", ".join(champs_modifies)
        message = (
            f"Vous avez modifié l'activité n°{activite.numero_ordre} - {activite.numero_demande_achat}. "
            f"Champs modifiés : {champs_str}."
        )
        
        return cls.envoyer_notification(
            user=modificateur,
            titre="Activité modifiée",
            message=message,
            type_notif='info',
            url=f"/activites/{activite.numero_ordre}"
        )

    @classmethod
    def notifier_suppression_activite(cls, numero_ordre, numero_da, suppresseur):
        """Notification pour la suppression d'une activité"""
        message = (
            f"Vous avez supprimé l'activité n°{numero_ordre} - Demande d'achat n°{numero_da}."
        )
        
        return cls.envoyer_notification(
            user=suppresseur,
            titre="Activité supprimée",
            message=message,
            type_notif='warning',
            url=None  # Pas d'URL car l'activité n'existe plus
        )

    @classmethod
    def notifier_changement_statut_activite(cls, activite, ancien_statut, nouveau_statut, modificateur):
        """Notification pour le changement de statut d'une activité"""
        statut_labels = dict(Activite.STATUT_CHOICES)
        ancien_label = statut_labels.get(ancien_statut, ancien_statut)
        nouveau_label = statut_labels.get(nouveau_statut, nouveau_statut)
        
        message = (
            f"Vous avez changé le statut de l'activité n°{activite.numero_ordre} - {activite.numero_demande_achat} "
            f"de '{ancien_label}' à '{nouveau_label}'."
        )
        
        return cls.envoyer_notification(
            user=modificateur,
            titre="Statut d'activité mis à jour",
            message=message,
            type_notif='success',
            url=f"/activites/{activite.numero_ordre}"
        )

    @classmethod
    def notifier_activite_terminee(cls, activite, utilisateur):
        """Notification quand une activité est terminée"""
        message = (
            f"Félicitations ! L'activité n°{activite.numero_ordre} - {activite.numero_demande_achat} "
            f"est maintenant terminée et a été marquée comme '{activite.get_statut_display()}'."
        )
        
        return cls.envoyer_notification(
            user=utilisateur,
            titre="Activité terminée",
            message=message,
            type_notif='success',
            url=f"/activites/{activite.numero_ordre}"
        )

    @classmethod
    def notifier_activite_annulee(cls, activite, utilisateur):
        """Notification quand une activité est annulée"""
        message = (
            f"L'activité n°{activite.numero_ordre} - {activite.numero_demande_achat} "
            f"a été annulée."
        )
        
        return cls.envoyer_notification(
            user=utilisateur,
            titre="Activité annulée",
            message=message,
            type_notif='warning',
            url=f"/activites/{activite.numero_ordre}"
        )

    @classmethod
    def notifier_activite_livree(cls, activite, utilisateur):
        """Notification quand une activité est livrée"""
        message = (
            f"L'activité n°{activite.numero_ordre} - {activite.numero_demande_achat} "
            f"a été marquée comme livrée."
        )
        
        return cls.envoyer_notification(
            user=utilisateur,
            titre="Activité livrée",
            message=message,
            type_notif='info',
            url=f"/activites/{activite.numero_ordre}"
        )