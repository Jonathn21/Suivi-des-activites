from django.db import models
from django.contrib.auth.models import (
    AbstractBaseUser,
    PermissionsMixin,
    BaseUserManager
)
from django.utils import timezone
from datetime import timedelta


# =========================
# MANAGER
# =========================
class UtilisateurManager(BaseUserManager):

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("L'utilisateur doit avoir un email.")

        email = self.normalize_email(email)
        extra_fields.setdefault("role", "Utilisateur")
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)

        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password, **extra_fields):
        extra_fields.setdefault("role", "Superutilisateur")
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Le superutilisateur doit avoir is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Le superutilisateur doit avoir is_superuser=True.")

        return self.create_user(email, password, **extra_fields)


# =========================
# UTILISATEUR
# =========================
class Utilisateur(AbstractBaseUser, PermissionsMixin):

    ROLE_CHOICES = [
        ("Utilisateur", "Utilisateur"),
        ("Administrateur", "Administrateur"),
        ("Superutilisateur", "Superutilisateur"),
    ]

    email = models.EmailField(unique=True)

    first_name = models.CharField(max_length=30, blank=True)
    last_name = models.CharField(max_length=30, blank=True)

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="Utilisateur"
    )

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)  

    date_joined = models.DateTimeField(auto_now_add=True)
    last_login = models.DateTimeField(blank=True, null=True)

    # =========================
    # 2FA
    # =========================
    is_2fa_verified = models.BooleanField(default=False)
    two_fa_code = models.CharField(max_length=6, blank=True, null=True)
    two_fa_expiration = models.DateTimeField(blank=True, null=True)
    two_fa_attempts = models.IntegerField(default=0)
    last_2fa_sent = models.DateTimeField(blank=True, null=True)

    objects = UtilisateurManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.email


# =========================
# CODE DE VÉRIFICATION
# =========================
class VerificationCode(models.Model):
    user = models.ForeignKey(
        Utilisateur,
        on_delete=models.CASCADE,
        related_name="verification_codes"
    )
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_expired(self):
        return timezone.now() > self.created_at + timedelta(minutes=10)

    def __str__(self):
        return f"{self.user.email} - {self.code}"


# =========================
# PROFIL
# =========================
class Profil(models.Model):
    user = models.OneToOneField(
        Utilisateur,
        on_delete=models.CASCADE,
        related_name="profil"
    )
    # Notifications
    login_alerts = models.BooleanField(default=True)
    email_securite = models.BooleanField(default=True)
    email_maj = models.BooleanField(default=False)

    push_connexion = models.BooleanField(default=True)
    push_securite = models.BooleanField(default=True)
    push_maj = models.BooleanField(default=False)

    # 2FA TOTP
    two_factor_enabled = models.BooleanField(default=False)
    totp_secret = models.CharField(max_length=32, blank=True, null=True)

    def __str__(self):
        return f"Profil de {self.user.email}"
