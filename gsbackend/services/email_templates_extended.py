"""
Templates d'emails additionnels pour d'autres fonctionnalités
Fichier: services/email_templates_extended.py
"""
from typing import Dict
from django.conf import settings
from django.utils import timezone
# Remplacer par :
from typing import TYPE_CHECKING
if TYPE_CHECKING:
    from services.email_service import EmailTemplateService, EmailContentService

def get_user_display_name(user) -> str:
    """Fonction utilitaire pour récupérer le nom d'affichage"""
    if hasattr(user, 'get_full_name'):
        full_name = user.get_full_name()
        if full_name and full_name.strip():
            return full_name
    
    if hasattr(user, 'first_name') and hasattr(user, 'last_name'):
        if user.first_name and user.last_name:
            return f"{user.first_name} {user.last_name}".strip()
        elif user.first_name:
            return user.first_name.strip()
    
    if hasattr(user, 'username') and user.username:
        return user.username
    
    return user.email


def get_gender_based_greeting(first_name: str, gender: str = None) -> str:
    """
    Retourne la salutation appropriée selon le genre.
    
    Args:
        first_name: Le prénom de la personne
        gender: 'Masculin' ou 'Féminin' ou 'Autre'
    
    Returns:
        'Cher Prénom' ou 'Chère Prénom' ou 'Cher(e) Prénom' si genre inconnu
    """
    if not first_name:
        return "Bonjour,"
    
    if gender == 'Masculin':
        return f"Cher {first_name}"
    elif gender == 'Féminin':
        return f"Chère {first_name}"
    else:
        # Pour 'Autre' ou genre non spécifié
        return f"Cher(e) {first_name}"


def get_formal_greeting(last_name: str, gender: str = None) -> str:
    """
    Retourne une salutation formelle selon le genre.
    
    Args:
        last_name: Le nom de famille
        gender: 'Masculin' ou 'Féminin' ou 'Autre'
    
    Returns:
        'Monsieur Nom' ou 'Madame Nom' ou 'Madame, Monsieur Nom' si genre inconnu
    """
    if gender == 'Masculin':
        return f"Monsieur {last_name}"
    elif gender == 'Féminin':
        return f"Madame {last_name}"
    else:
        return f"Madame, Monsieur {last_name}"


class BenchmarkEmailTemplateService:
    """Service pour la construction des emails style Benchmark"""
    
    @staticmethod
    def build_benchmark_email(
        greeting: str, 
        content: str, 
        sender_info: str = None,
        custom_footer: str = None
    ) -> str:
        """Construit un email avec style Benchmark (boîte blanche sur fond gris)"""
        
        # Pour utiliser votre EmailTemplateService existant au lieu de dupliquer le code
        from services.email_service import EmailTemplateService
        
        return EmailTemplateService.build_email(
            greeting=greeting,
            content_html=content,
            subtitle=sender_info or "Service de Gestion des Stages"
        )


class SecurityEmailTemplates:
    """Templates pour les emails de sécurité"""
    
    @staticmethod
    def two_factor_code(user, code: str) -> dict:
        """Génère l'email contenant le code de vérification 2FA"""
        
        content = f"""
<div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; color: #333;">

    
    <!-- Message principal -->
    <div style="margin-bottom: 30px;">
        <p style="color: #383838; font-size: 15px; line-height: 1.6; margin-bottom: 20px;">
            Un code de vérification à deux facteurs vous a été envoyé pour sécuriser votre accès.
        </p>
    </div>
    
    <!-- Code de sécurité -->
    <div style="text-align: center; margin: 30px 0; padding: 25px; background-color: #f0f7f0; border-radius: 8px;">
        <div style="font-size: 16px; color: #0D652D; margin-bottom: 15px; font-weight: bold;">
            Votre code de sécurité
        </div>
        <div style="font-size: 32px; font-weight: bold; color: #0D652D; letter-spacing: 8px; font-family: monospace;">
            {code}
        </div>
    </div>
    
    <!-- Informations importantes -->
    <div style="background-color: #fff8f8; border: 1px solid #ffebee; border-radius: 6px; padding: 20px; margin-bottom: 25px;">
        <h3 style="color: #d32f2f; margin: 0 0 15px 0; font-size: 16px; font-weight: bold;">
            Informations importantes
        </h3>
        
        <ul style="color: #666; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
            <li style="margin-bottom: 10px;">Ce code expire dans 5 minutes</li>
            <li style="margin-bottom: 10px;">Ne partagez jamais ce code avec qui que ce soit</li>
            <li style="margin-bottom: 10px;">5 tentatives maximum autorisées</li>
            <li>En cas de doute, contactez-nous immédiatement</li>
        </ul>
    </div>
    
    <!-- Pied de page -->
    <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e0e0e0; margin-top: 30px;">
        <p style="color: #999; font-size: 13px; margin: 0; line-height: 1.5;">
            Si vous n'avez pas demandé ce code, veuillez sécuriser votre compte.<br>
            Cet email a été envoyé automatiquement. Veuillez ne pas y répondre.
        </p>
    </div>
</div>
        """
        
        greeting = f"Bonjour {user.first_name}," if user.first_name else "Bonjour,"
        subject = "Code de vérification - GES STAGE"
        
        return {
            'subject': subject,
            'html': BenchmarkEmailTemplateService.build_benchmark_email(
                greeting, 
                content, 
                "Service d'Authentification Sécurisée"
            ),
            'text': f"""{subject}

{greeting}

Un code de vérification à deux facteurs vous a été envoyé pour sécuriser votre accès.

VOTRE CODE DE SÉCURITÉ : {code}

IMPORTANT :
• Ce code expire dans 5 minutes
• Ne partagez jamais ce code
• 5 tentatives maximum autorisées

Si vous n'avez pas demandé ce code, sécurisez immédiatement votre compte.

---
Service d'Authentification Sécurisée
Communauté Électrique du Bénin
Email: securite@ceb.bj"""
        }
    
    @staticmethod
    def login_alert(user, ip_address: str, user_agent: str) -> dict:
        """Email d'alerte de connexion"""
        
        content = f"""
<div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; color: #333;">
   
    
    <!-- Message principal -->
    <div style="margin-bottom: 30px;">
        <p style="color: #383838; font-size: 15px; line-height: 1.6; margin-bottom: 20px;">
            Une nouvelle connexion à votre compte a été détectée depuis un appareil non reconnu.
        </p>
    </div>
    
    <!-- Détails de connexion -->
    <div style="background-color: #f8f9fa; border: 1px solid #e9ecef; border-radius: 6px; padding: 20px; margin-bottom: 30px;">
        <h3 style="color: #0D652D; margin: 0 0 15px 0; font-size: 16px; font-weight: bold;">
            Détails de la connexion
        </h3>
        
        <table style="width: 100%; font-size: 14px;">
            <tr>
                <td style="padding: 10px 0; width: 180px; color: #666; font-weight: 600;">Date et heure :</td>
                <td style="padding: 10px 0; color: #333;">{user.last_login.strftime('%d/%m/%Y à %H:%M') if user.last_login else 'N/A'}</td>
            </tr>
            <tr>
                <td style="padding: 10px 0; color: #666; font-weight: 600;">Adresse IP :</td>
                <td style="padding: 10px 0; color: #333;">{ip_address}</td>
            </tr>
            <tr>
                <td style="padding: 10px 0; color: #666; font-weight: 600;">Appareil :</td>
                <td style="padding: 10px 0; color: #333;">{user_agent[:80]}</td>
            </tr>
            <tr>
                <td style="padding: 10px 0; color: #666; font-weight: 600;">Compte :</td>
                <td style="padding: 10px 0; color: #333;">{user.email}</td>
            </tr>
        </table>
    </div>
    
    <!-- Section sécurité -->
    <div style="background-color: #fff8f8; border: 1px solid #ffebee; border-radius: 6px; padding: 20px; margin-bottom: 25px;">
        <h3 style="color: #d32f2f; margin: 0 0 15px 0; font-size: 16px; font-weight: bold;">
            Si ce n'était pas vous
        </h3>
        
        <ol style="color: #666; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
            <li style="margin-bottom: 10px;">Changez immédiatement votre mot de passe</li>
            <li style="margin-bottom: 10px;">Contactez l'administrateur système</li>
            <li>Activez l'authentification à deux facteurs pour plus de sécurité</li>
        </ol>
    </div>
    
    <!-- Recommandation -->
    <div style="text-align: center; background-color: #f0f7f0; padding: 20px; border-radius: 6px; margin-top: 20px;">
        <p style="color: #0D652D; font-size: 14px; margin: 0; font-weight: bold;">
            Recommandation de sécurité
        </p>
        <p style="color: #666; font-size: 14px; margin: 10px 0 0 0; line-height: 1.5;">
            Nous recommandons de maintenir l'authentification à deux facteurs activée pour une meilleure protection.
        </p>
    </div>
</div>
        """
        
        greeting = f"Bonjour {user.first_name}," if user.first_name else "Bonjour,"
        subject = "Alerte de sécurité - Nouvelle connexion détectée"
        
        return {
            'subject': subject,
            'html': BenchmarkEmailTemplateService.build_benchmark_email(
                greeting, 
                content, 
                "Service de Sécurité et Authentification"
            ),
            'text': f"""{subject}

{greeting}

Une nouvelle connexion à votre compte a été détectée depuis un appareil non reconnu.

DÉTAILS DE LA CONNEXION :
• Date et heure : {user.last_login.strftime('%d/%m/%Y à %H:%M') if user.last_login else 'N/A'}
• Adresse IP : {ip_address}
• Appareil : {user_agent[:80]}
• Compte : {user.email}

ACTIONS RECOMMANDÉES :
Si ce n'était pas vous :
1. Changez immédiatement votre mot de passe
2. Contactez l'administrateur système
3. Activez l'authentification à deux facteurs

---
Service de Sécurité et Authentification
Communauté Électrique du Bénin
Email: securite@ceb.bj
Téléphone: +229 21 30 05 06"""
        }
    
    @staticmethod
    def password_changed(user) -> dict:
        """Email de confirmation de changement de mot de passe"""
        
        content = f"""
<div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; color: #333;">
   
    
    <!-- Message principal -->
    <div style="margin-bottom: 30px;">
        <p style="color: #383838; font-size: 15px; line-height: 1.6; margin-bottom: 20px;">
            Votre mot de passe a été modifié avec succès.
        </p>
        
        <div style="background-color: #f8f9fa; border: 1px solid #e9ecef; border-radius: 6px; padding: 15px;">
            <p style="margin: 0; color: #0D652D; font-size: 14px; font-weight: bold; margin-bottom: 10px;">
                Détails de l'opération
            </p>
            <table style="width: 100%; font-size: 14px;">
                <tr>
                    <td style="padding: 8px 0; width: 160px; color: #666; font-weight: 600;">Date et heure :</td>
                    <td style="padding: 8px 0; color: #333;">{user.last_login.strftime('%d/%m/%Y à %H:%M') if user.last_login else 'Maintenant'}</td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; color: #666; font-weight: 600;">Compte :</td>
                    <td style="padding: 8px 0; color: #333;">{user.email}</td>
                </tr>
            </table>
        </div>
    </div>
    
    <!-- Section sécurité -->
    <div style="background-color: #fff8f8; border: 1px solid #ffebee; border-radius: 6px; padding: 20px; margin-bottom: 25px;">
        <h3 style="color: #d32f2f; margin: 0 0 15px 0; font-size: 16px; font-weight: bold;">
            Important : vérification de sécurité
        </h3>
        
        <p style="color: #666; font-size: 14px; margin-bottom: 15px; line-height: 1.5;">
            Si vous n'avez pas initié ce changement de mot de passe, veuillez :
        </p>
        
        <ul style="color: #666; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
            <li style="margin-bottom: 8px;">Contacter immédiatement l'administrateur système</li>
            <li style="margin-bottom: 8px;">Réinitialiser votre mot de passe via la procédure de récupération</li>
            <li>Activer l'authentification à deux facteurs pour renforcer la sécurité</li>
        </ul>
    </div>
    
    <!-- Bonnes pratiques -->
    <div style="background-color: #f0f7f0; border-radius: 6px; padding: 18px; margin-bottom: 25px;">
        <h4 style="color: #0D652D; margin: 0 0 10px 0; font-size: 15px; font-weight: bold;">
            Recommandations de sécurité
        </h4>
        <p style="color: #666; font-size: 14px; margin: 0; line-height: 1.5;">
            Pour protéger votre compte, utilisez un mot de passe unique et complexe, 
            différent de ceux utilisés sur d'autres services. L'authentification à deux 
            facteurs est fortement recommandée pour une sécurité optimale.
        </p>
    </div>
</div>
        """
        
        greeting = f"Bonjour {user.first_name}," if user.first_name else "Bonjour,"
        subject = "Confirmation de modification de votre mot de passe"
        
        return {
            'subject': subject,
            'html': BenchmarkEmailTemplateService.build_benchmark_email(
                greeting, 
                content, 
                "Service de Sécurité"
            ),
            'text': f"""{subject}
{'-' * 50}

{greeting}

Votre mot de passe a été modifié avec succès.

INFORMATIONS SUR L'OPERATION :
• Date et heure : {user.last_login.strftime('%d/%m/%Y à %H:%M') if user.last_login else 'Maintenant'}
• Compte concerné : {user.email}

IMPORTANT - VERIFICATION DE SECURITE :
Si vous n'êtes pas à l'origine de cette modification :
1. Contactez immédiatement l'administrateur système
2. Réinitialisez votre mot de passe via la procédure de récupération
3. Activez l'authentification à deux facteurs

RECOMMANDATIONS :
- Utilisez un mot de passe unique et complexe
- N'utilisez pas le même mot de passe sur plusieurs services
- Activez l'authentification à deux facteurs pour plus de sécurité

---
Service de Sécurité
Communauté Électrique du Bénin
Email: securite@ceb.bj"""
        }
    
    @staticmethod
    def account_created(user, password: str) -> dict:
        """Email de bienvenue pour nouveau compte"""
        
        FRONTEND_URL = getattr(settings, 'FRONTEND_URL', 'http://localhost:8080')
        
        content = f"""
<div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; color: #333;">
   
    
    <!-- Message principal -->
    <div style="margin-bottom: 30px;">
        <p style="color: #383838; font-size: 15px; line-height: 1.6; margin-bottom: 20px;">
            Votre compte a été créé avec succès. Vous avez maintenant accès à la plateforme de gestion des stages.
        </p>
    </div>
    
    <!-- Identifiants -->
    <div style="background-color: #f8f9fa; border: 1px solid #e9ecef; border-radius: 6px; padding: 20px; margin-bottom: 30px;">
        <h3 style="color: #0D652D; margin: 0 0 15px 0; font-size: 16px; font-weight: bold;">
            Vos identifiants de connexion
        </h3>
        
        <table style="width: 100%; font-size: 14px;">
            <tr>
                <td style="padding: 10px 0; width: 180px; color: #666; font-weight: 600;">Adresse email :</td>
                <td style="padding: 10px 0; color: #333;">{user.email}</td>
            </tr>
            <tr>
                <td style="padding: 10px 0; color: #666; font-weight: 600;">Mot de passe temporaire :</td>
                <td style="padding: 10px 0; color: #333; font-family: monospace;">{password}</td>
            </tr>
            <tr>
                <td style="padding: 10px 0; color: #666; font-weight: 600;">Rôle :</td>
                <td style="padding: 10px 0; color: #333;">{user.role}</td>
            </tr>
            <tr>
                <td style="padding: 10px 0; color: #666; font-weight: 600;">Date de création :</td>
                <td style="padding: 10px 0; color: #333;">{user.date_joined.strftime('%d/%m/%Y')}</td>
            </tr>
        </table>
    </div>
    
    <!-- Consignes de sécurité -->
    <div style="background-color: #fff8f8; border: 1px solid #ffebee; border-radius: 6px; padding: 20px; margin-bottom: 25px;">
        <h3 style="color: #d32f2f; margin: 0 0 15px 0; font-size: 16px; font-weight: bold;">
            Consignes de sécurité importantes
        </h3>
        
        <ul style="color: #666; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
            <li style="margin-bottom: 10px;">Changez votre mot de passe dès votre première connexion</li>
            <li style="margin-bottom: 10px;">Utilisez un mot de passe fort et unique</li>
            <li style="margin-bottom: 10px;">Ne partagez jamais vos identifiants</li>
            <li>Signalez toute activité suspecte</li>
        </ul>
    </div>
    
    <!-- Lien de connexion -->
    <div style="text-align: center; margin: 30px 0; padding: 20px; background-color: #f0f7f0; border-radius: 6px;">
        <p style="color: #0D652D; font-size: 15px; margin: 0 0 10px 0; font-weight: bold;">
            Accédez à la plateforme
        </p>
        <p style="color: #666; font-size: 14px; margin: 0;">
            <a href="stageemploi@cebnet.org" style="color: #0D652D; text-decoration: underline;">
                stageemploi@cebnet.org/
            </a>
        </p>
    </div>
</div>
        """
        
        greeting = f"Bonjour {user.first_name}," if user.first_name else "Bonjour,"
        subject = "Bienvenue sur GES STAGE - Communauté Électrique du Bénin"
        
        return {
            'subject': subject,
            'html': BenchmarkEmailTemplateService.build_benchmark_email(
                greeting, 
                content, 
                "Plateforme GES STAGE"
            ),
            'text': f"""{subject}

{greeting}

Votre compte a été créé avec succès sur la plateforme de gestion des stages.

VOS IDENTIFIANTS :
• Email : {user.email}
• Mot de passe temporaire : {password}
• Rôle : {user.role}
• Date de création : {user.date_joined.strftime('%d/%m/%Y')}

IMPORTANT - SÉCURITÉ :
Changez votre mot de passe dès votre première connexion et utilisez un mot de passe fort et unique.

ACCÈS À LA PLATEFORME :
stageemploi@cebnet.org/

---
Service des Stages
Communauté Électrique du Bénin
Email: stageemploi@cebnet.org
Téléphone: +229 21 30 05 06"""
        }

    @staticmethod
    def password_reset_request(user, reset_link: str) -> dict:
        """Email de demande de réinitialisation de mot de passe"""
        
        content = f"""
<div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; color: #333;">
 
    
    <!-- Message principal -->
    <div style="margin-bottom: 30px;">
        <p style="color: #383838; font-size: 15px; line-height: 1.6; margin-bottom: 20px;">
            Vous avez demandé la réinitialisation de votre mot de passe GES STAGE.
        </p>
    </div>
    
    <!-- Lien de réinitialisation -->
    <div style="background-color: #f0f7f0; border-radius: 6px; padding: 25px; text-align: center; margin: 30px 0;">
        <p style="color: #0D652D; font-size: 15px; margin: 0 0 15px 0; font-weight: bold;">
            Lien de réinitialisation
        </p>
        <p style="color: #666; font-size: 14px; margin: 0; word-break: break-all;">
            <a href="{reset_link}" style="color: #0D652D; text-decoration: underline;">
                {reset_link}
            </a>
        </p>
    </div>
    
    <!-- Informations importantes -->
    <div style="background-color: #fff8f8; border: 1px solid #ffebee; border-radius: 6px; padding: 20px; margin-bottom: 25px;">
        <h3 style="color: #d32f2f; margin: 0 0 15px 0; font-size: 16px; font-weight: bold;">
            Informations importantes
        </h3>
        
        <ul style="color: #666; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
            <li style="margin-bottom: 10px;">Ce lien est valable pendant 24 heures</li>
            <li style="margin-bottom: 10px;">Le lien ne peut être utilisé qu'une seule fois</li>
            <li>Si vous n'avez pas fait cette demande, ignorez cet email</li>
        </ul>
    </div>
    
    <!-- Note de sécurité -->
    <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e0e0e0; margin-top: 30px;">
        <p style="color: #999; font-size: 13px; margin: 0; line-height: 1.5;">
            Si vous n'avez pas demandé cette réinitialisation, contactez immédiatement le support.<br>
            Cet email a été envoyé automatiquement. Veuillez ne pas y répondre.
        </p>
    </div>
</div>
        """
        
        greeting = f"Bonjour {user.first_name}," if user.first_name else "Bonjour,"
        subject = "Réinitialisation de votre mot de passe - GES STAGE"
        
        return {
            'subject': subject,
            'html': BenchmarkEmailTemplateService.build_benchmark_email(
                greeting, 
                content, 
                "Service de Sécurité"
            ),
            'text': f"""{subject}

{greeting}

Vous avez demandé la réinitialisation de votre mot de passe GES STAGE.

LIEN DE RÉINITIALISATION :
{reset_link}

VALIDITÉ :
• Ce lien est valable 24 heures
• Utilisable une seule fois

CONSEILS DE SÉCURITÉ :
• Choisissez un mot de passe fort et unique
• Activez l'authentification à deux facteurs

---
Service de Sécurité - GES STAGE
Email: securite@ceb.bj
Téléphone: +229 21 30 05 06"""
        }



class PreferenceEmailTemplates:
    """Templates pour les emails liés aux préférences"""
    
    @staticmethod
    def newsletter_welcome(user) -> dict:
        """Email de bienvenue pour l'abonnement aux nouveautés"""
        
        user_name = get_user_display_name(user)
        
        content = f"""
<div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; color: #333;">
   
    
    <!-- Message principal -->
    <div style="margin-bottom: 30px;">
        <p style="color: #383838; font-size: 15px; line-height: 1.6; margin-bottom: 20px;">
            Vous êtes maintenant abonné(e) aux emails des nouveautés de la plateforme Stages CEB.
        </p>
    </div>
    
    <!-- Contenu des newsletters -->
    <div style="background-color: #f8f9fa; border: 1px solid #e9ecef; border-radius: 6px; padding: 20px; margin-bottom: 30px;">
        <h3 style="color: #0D652D; margin: 0 0 15px 0; font-size: 16px; font-weight: bold;">
            Ce que vous recevrez
        </h3>
        
        <ul style="color: #666; font-size: 14px; line-height: 1.6; padding-left: 20px; margin: 0;">
            <li style="margin-bottom: 10px;">Nouvelles fonctionnalités de la plateforme</li>
            <li style="margin-bottom: 10px;">Mises à jour importantes</li>
            <li style="margin-bottom: 10px;">Conseils d'utilisation</li>
            <li>Annonces importantes de la CEB</li>
        </ul>
    </div>
    
    <!-- Gestion des préférences -->
    <div style="text-align: center; background-color: #f0f7f0; padding: 20px; border-radius: 6px; margin-top: 20px;">
        <p style="color: #0D652D; font-size: 15px; margin: 0; font-weight: bold;">
            Gestion de vos préférences
        </p>
        <p style="color: #666; font-size: 14px; margin: 10px 0 0 0; line-height: 1.5;">
            Vous pouvez modifier vos préférences dans la section "Paramètres" de votre profil.
        </p>
    </div>
</div>
        """
        
        greeting = f"Bonjour {user_name}," if user_name else "Bonjour,"
        subject = "Bienvenue dans les nouveautés CEB"
        
        return {
            'subject': subject,
            'html': BenchmarkEmailTemplateService.build_benchmark_email(
                greeting, 
                content, 
                "Service Communication"
            ),
            'text': f"""{subject}

{greeting}

Vous êtes maintenant abonné(e) aux emails des nouveautés de la plateforme Stages CEB.

CE QUE VOUS RECEVREZ :
• Nouvelles fonctionnalités de la plateforme
• Mises à jour importantes
• Conseils d'utilisation
• Annonces importantes de la CEB

GESTION DE VOS PRÉFÉRENCES :
Vous pouvez modifier vos préférences dans la section "Paramètres" de votre profil.

---
Service Communication
Communauté Électrique du Bénin"""
        }

