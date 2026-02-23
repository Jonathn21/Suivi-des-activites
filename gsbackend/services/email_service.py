import logging
import threading
from typing import Dict, List, Optional
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from datetime import datetime
from django.utils import timezone
from services.email_templates_extended import BenchmarkEmailTemplateService, SecurityEmailTemplates, PreferenceEmailTemplates

logger = logging.getLogger(__name__)


class EmailTemplateService:
    """Service de templates d'emails avec header/footer cohérents"""
    
    @staticmethod
    def get_base_styles() -> str:
        """Retourne les styles CSS de base pour tous les emails"""
        return """
        <style>
            body {
                background-color: #EBF5FE !important;
                margin: 0 !important;
                padding: 0 !important;
                width: 100% !important;
                min-width: 100% !important;
                font-family: Arial, Helvetica, sans-serif;
            }
            
            table {
                border-collapse: collapse;
                mso-table-lspace: 0pt;
                mso-table-rspace: 0pt;
            }
            
            img {
                border: 0;
                height: auto;
                line-height: 100%;
                outline: none;
                text-decoration: none;
                -ms-interpolation-mode: bicubic;
            }
            
            .container {
                width: 100%;
                max-width: 600px;
                margin: 0 auto;
            }
            
            .header-container {
                background-color: #FFFFFF;
                padding: 20px;
            }
            
            .content-container {
                background-color: #FFFFFF;
                padding: 20px 30px;
                color: #383838;
                font-size: 14px;
                line-height: 1.6;
            }
            
            .greeting {
                color: #0D652D;
                font-size: 16px;
                font-weight: bold;
                margin-bottom: 20px;
            }
            
            .content-box {
                margin: 25px 0;
                padding: 20px;
                background-color: #F8F9FA;
                border-left: 4px solid #0D652D;
                border-radius: 4px;
            }
            
            .data-table {
                width: 100%;
                border-collapse: collapse;
                margin: 20px 0;
            }
            
            .data-table td, .data-table th {
                padding: 12px 8px;
                border-bottom: 1px solid #E8EAED;
                text-align: left;
            }
            
            .data-table th {
                background-color: #F8F9FA;
                font-weight: 600;
                color: #3C4043;
            }
            
            .tracking-box {
                background: #F8F9FA;
                border: 1px solid #E8EAED;
                border-radius: 6px;
                padding: 20px;
                text-align: center;
                margin: 25px 0;
            }
            
            .tracking-label {
                font-size: 12px;
                color: #666666;
                text-transform: uppercase;
                letter-spacing: 1px;
                margin-bottom: 8px;
            }
            
            .tracking-id {
                font-size: 18px;
                font-weight: 600;
                color: #0D652D;
                font-family: 'Courier New', monospace;
            }
            
            .footer-container {
                background-color: #E3E3E3;
                padding: 30px 20px;
                color: #666666;
                font-size: 11px;
                line-height: 1.4;
            }
            
            .footer-links {
                text-align: center;
                margin: 20px 0;
            }
            
            .footer-links a {
                color: #000000;
                text-decoration: underline;
                margin: 0 10px;
            }
            
            .footer-info {
                text-align: center;
                margin-top: 20px;
                color: #666666;
                font-size: 11px;
            }
            
            @media only screen and (max-width: 480px) {
                .container {
                    width: 95% !important;
                }
                
                .content-container {
                    padding: 15px 20px !important;
                }
            }
        </style>
        """
    
    @classmethod
    def build_email(
        cls,
        greeting: str,
        content_html: str,
        subtitle: str = "Service de Gestion des Stages"
    ) -> str:
        """
        Construit un email complet avec le style Benchmark
        
        Args:
            greeting: Formule de salutation
            content_html: Contenu HTML de l'email
            subtitle: Sous-titre du header
        
        Returns:
            HTML complet de l'email
        """
        
        email_html = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CEB Stages - Email</title>
    {cls.get_base_styles()}
</head>
<body topmargin="0" leftmargin="0" style="background-color: #EBF5FE; height: 100% !important; margin: 0; padding: 0; width: 100% !important; min-width: 100%;">

<table border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="#EBF5FE">
    <tr>
        <td align="center" valign="top">
            <table class="container" border="0" cellpadding="0" cellspacing="0" width="600">
                <tr>
                    <td height="20"></td>
                </tr>
                
                <tr>
                    <td class="header-container" align="center">
                        <table border="0" cellpadding="0" cellspacing="0" width="100%">
                            <tr>
                                <td align="center" style="padding: 25px 20px;">
                                    <table border="0" cellpadding="0" cellspacing="0" align="center">
                                        <tr>
                                            <td align="center" valign="middle" style="padding-right: 5px;">
                                                <img src="https://i.postimg.cc/zf3NTMSK/ceb-logo.png" 
                                                    alt="CEB" 
                                                    width="50" 
                                                    style="max-width: 80px; height: auto; display: block;">
                                            </td>
                                            <td align="left" valign="middle" style="padding-left: 5px;">
                                                <div style="font-family: Arial, sans-serif;">
                                                   
                                                    <div style="font-size: 15px; color: #4A5568; padding-top: 8px; font-weight: 500;">
                                                        {subtitle}
                                                    </div>
                                                    <div style="font-size: 12px; color: #718096; padding-top: 4px;">
                                                        Communauté Électrique du Bénin
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
                
                <tr>
                    <td class="content-container">
                        <div class="greeting">
                            {greeting}
                        </div>
                        {content_html}
                    </td>
                </tr>
                
               
                
                <tr>
                    <td height="20"></td>
                </tr>
            </table>
        </td>
    </tr>
</table>

</body>
</html>
        """
        
        return email_html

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

class EmailContentService:
    """Service pour générer le contenu spécifique de chaque type d'email"""

    @staticmethod
    def _generate_text_version(subject: str, greeting: str, html_content: str) -> str:
        """Génère une version texte simplifiée de l'email"""
        import re
        
        # Supprimer les balises HTML
        text = re.sub('<[^<]+?>', '', html_content)
        # Supprimer les espaces multiples
        text = re.sub(r'\s+', ' ', text)
        # Nettoyer
        text = text.strip()
        
        current_year = datetime.now().year
        
        return f"""
{subject}

{greeting}

{text}

---
Service des Stages - CEB
Email: stages@ceb.bj
Téléphone: +229 21 30 05 06

© {current_year} Communauté Électrique du Bénin
        """


class EmailSenderService:
    """Service d'envoi d'emails avec gestion asynchrone"""
    
    @staticmethod
    def send_email(
        to_email: str,
        subject: str,
        html_content: str,
        text_content: str,
        async_send: bool = True,
        reply_to: Optional[List[str]] = None,
        cc: Optional[List[str]] = None,
        attachments: Optional[List[Dict]] = None  # ✅ AJOUT
    ) -> bool:
        """
        Envoie un email avec gestion asynchrone optionnelle
        
        Args:
            attachments: Liste de dict avec 'filename', 'content', 'mimetype'
                        Ex: [{'filename': 'convention.pdf', 'content': file_content, 'mimetype': 'application/pdf'}]
        """
        
        if reply_to is None:
            reply_to = ['stages@ceb.bj']
        
        def send_task():
            try:
                email = EmailMultiAlternatives(
                    subject=subject,
                    body=text_content,
                    from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@ceb.bj'),
                    to=[to_email],
                    reply_to=reply_to,
                    cc=cc
                )
                
                email.attach_alternative(html_content, "text/html")
                
                # ✅ AJOUT : Gestion des pièces jointes
                if attachments:
                    for attachment in attachments:
                        email.attach(
                            attachment['filename'],
                            attachment['content'],
                            attachment['mimetype']
                        )
                        logger.info(f"📎 Pièce jointe ajoutée : {attachment['filename']}")
                
                result = email.send(fail_silently=False)
                
                logger.info(f"✅ Email envoyé à {to_email} - Sujet: {subject[:50]}...")
                return True
                
            except Exception as e:
                logger.error(f"❌ Erreur envoi email à {to_email}: {e}")
                return False
        
        if async_send:
            thread = threading.Thread(target=send_task, name=f"email-{to_email[:20]}")
            thread.daemon = True
            thread.start()
            return True
        else:
            return send_task()
    
   
    @classmethod
    def send_password_reset_request(cls, user, reset_link: str, async_send: bool = True) -> bool:
        """Envoie l'email de demande de réinitialisation de mot de passe"""
        email_data = SecurityEmailTemplates.password_reset_request(user, reset_link)
        return cls.send_email(
            to_email=user.email,
            subject=email_data['subject'],
            html_content=email_data['html'],
            text_content=email_data['text'],
            async_send=async_send
        )

    @classmethod
    def send_password_changed_notification(cls, user, async_send: bool = True) -> bool:
        """Envoie l'email de confirmation de changement de mot de passe"""
        email_data = SecurityEmailTemplates.password_changed(user)
        return cls.send_email(
            to_email=user.email,
            subject=email_data['subject'],
            html_content=email_data['html'],
            text_content=email_data['text'],
            async_send=async_send
        )
    
    @classmethod
    def send_account_created(cls, user, password: str, async_send: bool = True) -> bool:
        """Envoie l'email de bienvenue pour un nouveau compte"""
        from services.email_templates_extended import SecurityEmailTemplates
        
        email_data = SecurityEmailTemplates.account_created(user, password)
        return cls.send_email(
            to_email=user.email,
            subject=email_data['subject'],
            html_content=email_data['html'],
            text_content=email_data['text'],
            async_send=async_send,
            reply_to=['stages@ceb.bj']
        )
    
    @classmethod
    def send_newsletter_welcome(cls, user, async_send: bool = True) -> bool:
        """Envoie l'email de bienvenue pour abonnement aux nouveautés"""
        from services.email_templates_extended import PreferenceEmailTemplates
        
        email_data = PreferenceEmailTemplates.newsletter_welcome(user)
        return cls.send_email(
            to_email=user.email,
            subject=email_data['subject'],
            html_content=email_data['html'],
            text_content=email_data['text'],
            async_send=async_send,
            reply_to=['support@ceb.bj']
        )
    
    @classmethod
    def send_2fa_code(cls, user, code: str, async_send: bool = True) -> bool:
        """
        Envoie l'email avec le code de vérification 2FA
        
        Args:
            user: Utilisateur concerné
            code: Code 2FA à 6 chiffres
            async_send: Envoi asynchrone ou non
            
        Returns:
            True si l'envoi a été initié avec succès
        """
        from services.email_templates_extended import SecurityEmailTemplates
        
        email_data = SecurityEmailTemplates.two_factor_code(user, code)
        return cls.send_email(
            to_email=user.email,
            subject=email_data['subject'],
            html_content=email_data['html'],
            text_content=email_data['text'],
            async_send=async_send,
            reply_to=['securite@ceb.bj']
        )
    
    