from django.db import models
from django.conf import settings
from utilisateurs.models import Utilisateur

class Notification(models.Model):
    user = models.ForeignKey(Utilisateur, on_delete=models.CASCADE, related_name='notifications')
    titre = models.CharField(max_length=255)
    message = models.TextField()
    url = models.URLField(blank=True, null=True)
    lu = models.BooleanField(default=False)
    date_creation = models.DateTimeField(auto_now_add=True)
    type = models.CharField(max_length=50, blank=True, null=True)
    icone = models.CharField(max_length=50, blank=True, null=True)
    
    # 🔊 NOUVEAU CHAMP SON
    son = models.CharField(
        max_length=50, 
        blank=True, 
        null=True,
        default='default',
        choices=[
            ('default', 'Son par défaut'),
            ('success', 'Succès'),
            ('warning', 'Alerte'),
            ('error', 'Erreur'),
            ('message', 'Message'),
            ('bell', 'Cloche'),
            ('chime', 'Carillon'),
            ('none', 'Aucun son'),
        ]
    )

    class Meta:
        ordering = ['-date_creation']

    def __str__(self):
        return f"Notification pour {self.user.first_name} : {self.titre}"
    
class UserSession(models.Model):
    user = models.ForeignKey(Utilisateur, on_delete=models.CASCADE, related_name='sessions')
    session_key = models.CharField(max_length=255, unique=True)  # Votre clé générée
    django_session_key = models.CharField(max_length=40, null=True, blank=True)  # Clé Django réelle
    user_agent = models.TextField(blank=True, null=True)
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    device_info = models.CharField(max_length=255, blank=True, null=True)
    location = models.CharField(max_length=255, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_activity = models.DateTimeField(auto_now=True)
    disconnected_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-last_activity']
        indexes = [
            models.Index(fields=['user', 'is_active']),
            models.Index(fields=['last_activity']),
        ]
    
    def __str__(self):
        return f"{self.user.email} - {self.device_info or 'Unknown'} - {self.created_at}"

class UserAction(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="actions")
    action = models.CharField(max_length=255)
    performed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="performed_actions")
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"{self.user} - {self.action} - {self.timestamp}"


from django.db import models
from django.utils import timezone
from datetime import date

class Activite(models.Model):
    # Choix pour les listes déroulantes - Directions spécifiques
    DIRECTION_CHOICES = [
        ('dg', 'DG - Direction Générale'),
        ('dm', 'DM - Direction des Marchés'),
        ('dt', 'DT - Direction Technique'),
        ('darh', 'DARH - Direction des Affaires et Ressources Humaines'),
        ('depp', 'DEPP - Direction des Études, Planification et Projets'),
        ('drb', 'DRB - Direction Régionale du Bénin'),
        ('drt', 'DRT - Direction Régionale du Togo'),
        ('dispatching', 'DISPATCHING - Direction du Dispatch'),
        ('dfc', 'DFC - Direction Financière et Comptable'),
        ('dcgis', 'DCGIS - Direction du Centre de Gestion de l\'Information et des Statistiques'),
    ]
    
    TYPE_LIVRAISON_CHOICES = [
        ('payer_livraison', 'Payer à la livraison'),
        ('livraison_cheque', 'Livraison contre chèque'),
    ]
    
    STATUT_CHOICES = [
        ('en_cours', 'En cours'),
        ('execute', 'Exécuté'),
        ('livre', 'Livré'),
        ('annule', 'Annulé'),
    ]
    
    # Numéro d'ordre (auto-incrémenté) - Garder tel quel
    numero_ordre = models.AutoField(primary_key=True, verbose_name="Numéro d'ordre")
    
    # Dates avec valeurs par défaut
    date_enregistrement = models.DateTimeField(auto_now_add=True, verbose_name="Date d'enregistrement")
    date_demande_achat = models.DateField(
        verbose_name="Date de la demande d'achat",
        default=date.today  # Valeur par défaut : date du jour
    )
    date_bon_commande = models.DateField(
        verbose_name="Date du bon de commande",
        default=date.today  # Valeur par défaut : date du jour
    )
    
    # Numéros de documents avec valeurs par défaut
    numero_demande_achat = models.CharField(
        max_length=50, 
        verbose_name="N° demande d'achat",
        default='À RENSEIGNER'  # Valeur par défaut
    )
    numero_bon_commande = models.CharField(
        max_length=50, 
        verbose_name="N° bon de commande",
        default='À RENSEIGNER'  # Valeur par défaut
    )
    
    # Informations principales avec valeurs par défaut
    direction = models.CharField(
        max_length=20, 
        choices=DIRECTION_CHOICES,
        verbose_name="Direction",
        default='dg'  # Direction Générale par défaut
    )
    montant_marche = models.DecimalField(
        max_digits=15, 
        decimal_places=2,
        verbose_name="Montant du marché",
        default=0.00  # Montant par défaut
    )
    type_livraison = models.CharField(
        max_length=50,
        choices=TYPE_LIVRAISON_CHOICES,
        verbose_name="Type de livraison",
        default='payer_livraison'  # Type par défaut
    )
    description = models.TextField(
        verbose_name="Description",
        default='Description à compléter'  # Description par défaut
    )
    
    # Statut (déjà avec default)
    statut = models.CharField(
        max_length=20,
        choices=STATUT_CHOICES,
        default='en_cours',
        verbose_name="Statut"
    )
    
    class Meta:
        verbose_name = "Activité"
        verbose_name_plural = "Activités"
        ordering = ['-date_enregistrement']
        indexes = [
            models.Index(fields=['numero_ordre']),
            models.Index(fields=['date_demande_achat']),
            models.Index(fields=['statut']),
            models.Index(fields=['direction']),
            models.Index(fields=['numero_demande_achat']),
            models.Index(fields=['numero_bon_commande']),
        ]
    
    def __str__(self):
        return f"Activité n°{self.numero_ordre} - DA: {self.numero_demande_achat}"
    
    def get_direction_display_with_code(self):
        """Retourne le code et le libellé complet de la direction"""
        return dict(self.DIRECTION_CHOICES).get(self.direction, self.direction)