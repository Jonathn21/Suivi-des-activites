from pathlib import Path
import os
from datetime import timedelta

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent
TEMPLATE_DIR = os.path.join(BASE_DIR, 'templates')



# ======================
# DJANGO CONFIG
# ======================
SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY', 'django-insecure-lo8@=+2uy^&!0ksxfx3*%4e4qg+gnx4kax-nxrw(ri(u9+rxbw')
DEBUG = os.environ.get('DJANGO_DEBUG', 'True').lower() == 'true'

# ⚠️ CORRECTION : ALLOWED_HOSTS
ALLOWED_HOSTS = [
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    'backend',
   
]

# Ajouter dynamiquement les domaines de l'environnement
if os.environ.get('DJANGO_ALLOWED_HOSTS'):
    env_hosts = os.environ.get('DJANGO_ALLOWED_HOSTS').split(',')
    for host in env_hosts:
        host = host.strip()
        if host and host not in ALLOWED_HOSTS:
            ALLOWED_HOSTS.append(host)

# ⚠️ CORRECTION : CSRF_TRUSTED_ORIGINS avec tous les domaines frontend
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:8080",
    "http://localhost:8000",
    "http://127.0.0.1:8080",
   
]

# Ajouter les origines de l'environnement
if os.environ.get('CSRF_TRUSTED_ORIGINS'):
    env_origins = os.environ.get('CSRF_TRUSTED_ORIGINS').split(',')
    for origin in env_origins:
        origin = origin.strip()
        if origin and origin not in CSRF_TRUSTED_ORIGINS:
            CSRF_TRUSTED_ORIGINS.append(origin)

# ======================
# INSTALLED APPS
# ======================
INSTALLED_APPS = [
    'daphne',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.humanize',

    'django_otp',
    'django_otp.plugins.otp_static',
    'django_otp.plugins.otp_totp',
    'django_otp.plugins.otp_email',
    'two_factor',

    'channels',
    'django_apscheduler',

    'stages',
    'utilisateurs',

    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
]

# ======================
# ASGI / WSGI
# ======================
ASGI_APPLICATION = 'gsbackend.asgi.application'
WSGI_APPLICATION = 'gsbackend.wsgi.application'

# ======================
# CHANNELS
# ======================
if os.environ.get('DOCKERIZED', False):
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels_redis.core.RedisChannelLayer",
            "CONFIG": {
                "hosts": [("redis", 6379)],
            },
        },
    }
else:
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels.layers.InMemoryChannelLayer",
        }
    }

# ======================
# REST FRAMEWORK / JWT
# ======================
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 10,
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'AUTH_HEADER_TYPES': ('Bearer',),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    
}


# ======================
# CORS - CONFIGURATION COMPLÈTE
# ======================
CORS_ALLOWED_ORIGINS = [
    "http://localhost:8080",
    "http://localhost:8000",
    "http://127.0.0.1:8080",

]

# Ajouter les origines de l'environnement
if os.environ.get('CORS_ALLOWED_ORIGINS'):
    env_cors = os.environ.get('CORS_ALLOWED_ORIGINS').split(',')
    for origin in env_cors:
        origin = origin.strip()
        if origin and origin not in CORS_ALLOWED_ORIGINS:
            CORS_ALLOWED_ORIGINS.append(origin)


CORS_ALLOW_CREDENTIALS = True

CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
    'access-control-allow-origin',
]

CORS_ALLOW_METHODS = [
    'DELETE',
    'GET',
    'OPTIONS',
    'PATCH',
    'POST',
    'PUT',
]

# Headers CORS exposés au frontend
CORS_EXPOSE_HEADERS = [
    'Content-Type',
    'X-CSRFToken',
    'Content-Length',
]

# Pré-flight request (OPTIONS) timeout
CORS_PREFLIGHT_MAX_AGE = 86400

# ======================
# MIDDLEWARE
# ======================
MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

# ======================
# ROOT / TEMPLATES
# ======================
ROOT_URLCONF = 'gsbackend.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [TEMPLATE_DIR],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
                'stages.context_processors.sidebar_counts',
            ],
        },
    },
]

# ======================
# DATABASE
# ======================
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': os.environ.get('DB_NAME', 'dbmarket'),
        'USER': os.environ.get('DB_USER', 'root'),
        'PASSWORD': os.environ.get('DB_PASSWORD', ''),
        'HOST': os.environ.get('DB_HOST', 'localhost'),
        'PORT': os.environ.get('DB_PORT', '3306'),
        'OPTIONS': {
            'charset': 'utf8mb4',
            'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
        }
    }
}

if os.environ.get('DB_HOST') == 'db':
    DATABASES['default']['HOST'] = 'db'
    DATABASES['default']['PORT'] = '3306'

# ======================
# AUTH
# ======================
AUTH_USER_MODEL = 'utilisateurs.Utilisateur'
LOGIN_URL = '/login/'
LOGOUT_REDIRECT_URL = 'login'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',},
]

# ======================
# INTERNATIONALIZATION
# ======================
LANGUAGE_CODE = 'fr-FR'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# ======================
# STATIC / MEDIA
# ======================
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media')

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ======================
# EMAIL
# ======================
EMAIL_BACKEND = os.environ.get('EMAIL_BACKEND', 'django.core.mail.backends.smtp.EmailBackend')
EMAIL_HOST = os.environ.get('EMAIL_HOST', 'smtp.gmail.com')
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', '587'))
EMAIL_USE_TLS = os.environ.get('EMAIL_USE_TLS', 'True').lower() == 'true'
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', 'jonathantchangani876@gmail.com')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', 'vqyn gqcf kjfk ttix')
DEFAULT_FROM_EMAIL = os.getenv('DEFAULT_FROM_EMAIL', 'noreply@cebnet.org')
SERVER_EMAIL = os.getenv('DEFAULT_FROM_EMAIL', 'noreply@cebnet.org')
# ======================
# FRONTEND
# ======================
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:8080')

# ======================
# CLOUD / REVERSE PROXY
# ======================
USE_X_FORWARDED_HOST = True
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# ======================
# SESSIONS / CSRF
# ======================
SESSION_COOKIE_AGE = 3600
SESSION_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = 'Lax'

CSRF_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_HTTPONLY = True
CSRF_COOKIE_SAMESITE = 'Lax'

# ⚠️ IMPORTANT : Pour les APIs REST avec JWT
CSRF_USE_SESSIONS = False
CSRF_COOKIE_NAME = 'csrftoken'

# ======================
# GEMINI
# ======================
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "AIzaSyCssh-ogG_y5iAkoqaIBwl57ApCWB7SrUU")
GEMINI_AVAILABLE_MODELS = [
    "models/gemini-2.0-flash",
    "models/gemini-2.0-flash-001",
    "models/gemini-2.5-flash",
    "models/gemini-flash-latest",
    "models/gemini-pro-latest",
    "models/gemini-2.0-flash-lite",
]

# ======================
# LOGGING - AMÉLIORÉ POUR DEBUG CORS
# ======================
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '{levelname} {asctime} {module} {message}',
            'style': '{',
        },
        'simple': {
            'format': '{levelname} {message}',
            'style': '{',
        },
        'websocket': {
            'format': '{levelname} {asctime} [WebSocket] {message}',
            'style': '{',
        },
        'cors': {
            'format': '{levelname} {asctime} [CORS] {message}',
            'style': '{',
        },
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'verbose',
        },
        'websocket_console': {
            'class': 'logging.StreamHandler',
            'formatter': 'websocket',
        },
        'cors_console': {
            'class': 'logging.StreamHandler',
            'formatter': 'cors',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'INFO',
    },
    'loggers': {
        'django': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
        'channels': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
        'daphne': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
        'stages': {
            'handlers': ['console'],
            'level': 'DEBUG',
            'propagate': False,
        },
        'stages.consumers': {
            'handlers': ['websocket_console'],
            'level': 'DEBUG',
            'propagate': False,
        },
        'stages.middleware': {
            'handlers': ['websocket_console'],
            'level': 'DEBUG',
            'propagate': False,
        },
        'corsheaders': {
            'handlers': ['cors_console'],
            'level': 'DEBUG',
            'propagate': False,
        },
    },
}

# ======================
# WEBSOCKET
# ======================
# Accepter les connexions WebSocket via le proxy Cloudflare
if os.environ.get('DOCKERIZED', False):
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels_redis.core.RedisChannelLayer",
            "CONFIG": {
                "hosts": [("redis", 6379)],
                "capacity": 1500,
                "expiry": 10,
            },
        },
    }
else:
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels.layers.InMemoryChannelLayer",
        }
    }

# Headers pour WebSocket via proxy
ASGI_THREADS = 4

# ======================
# SECURITY
# ======================
if not DEBUG:
    # En production
    SECURE_HSTS_SECONDS = 31536000  # 1 year
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_BROWSER_XSS_FILTER = True
    X_FRAME_OPTIONS = 'SAMEORIGIN'
else:
    # En développement
    CORS_ALLOW_ALL_ORIGINS = False  # Toujours spécifique en prod
    CSRF_COOKIE_SECURE = False
    SESSION_COOKIE_SECURE = False
    X_FRAME_OPTIONS = 'SAMEORIGIN'

    