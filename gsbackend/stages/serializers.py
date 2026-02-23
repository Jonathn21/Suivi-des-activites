from rest_framework import serializers
from .models import (Notification
)




from utilisateurs.models import Utilisateur, Profil, VerificationCode

class UtilisateurSerializer(serializers.ModelSerializer):
    last_login = serializers.DateTimeField(format="%Y-%m-%dT%H:%M:%S", allow_null=True)
    date_joined = serializers.DateTimeField(format="%Y-%m-%dT%H:%M:%S", allow_null=True)
    class Meta:
        model = Utilisateur
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 
            'is_active', 'is_2fa_verified', 'last_login', 'date_joined',
        ]

class ProfilSerializer(serializers.ModelSerializer):
    user = UtilisateurSerializer(read_only=True)

    class Meta:
        model = Profil
        fields = '__all__'

class VerificationCodeSerializer(serializers.ModelSerializer):
    user = UtilisateurSerializer(read_only=True)

    class Meta:
        model = VerificationCode
        fields = '__all__'

from rest_framework import serializers
from django.contrib.auth import authenticate
from django.utils.translation import gettext_lazy as _

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get("email")
        password = attrs.get("password")

        if not email or not password:
            raise serializers.ValidationError(_("Veuillez remplir tous les champs."))

        user = authenticate(email=email, password=password)
        if not user:
            raise serializers.ValidationError(_("Email ou mot de passe incorrect."))

        attrs["user"] = user
        return attrs

class ProfilSerializer(serializers.Serializer):
    first_name = serializers.CharField(source='user.first_name', required=True)
    last_name = serializers.CharField(source='user.last_name', required=True)
    email = serializers.EmailField(source='user.email', read_only=True)


    def update(self, instance, validated_data):
        # instance = Profil
        user_data = validated_data.get('user', {})
        instance.user.first_name = user_data.get('first_name', instance.user.first_name)
        instance.user.last_name = user_data.get('last_name', instance.user.last_name)

        instance.user.save()
        instance.save()
        return instance
    
from rest_framework import serializers
from .models import Notification

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "titre",
            "message",
            "url",
            "lu",
            "date_creation",
            "type",
            "icone",
            "son"
        ]

from rest_framework import serializers
from .models import UserAction

class UserActionSerializer(serializers.ModelSerializer):
    performed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = UserAction
        fields = ["id", "timestamp", "action", "performed_by_name"]

    def get_performed_by_name(self, obj):
        if obj.performed_by:
            return f"{obj.performed_by.first_name} {obj.performed_by.last_name}"
        return "Système"


