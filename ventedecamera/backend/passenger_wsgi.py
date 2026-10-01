import os
import sys

# Absolute app folder, also used as working directory: whatever folder Passenger
# starts from, Django is imported from here and python-decouple finds the .env
# next to manage.py (otherwise: default settings, DisallowedHost in production).
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
os.chdir(BASE_DIR)
sys.path.insert(0, BASE_DIR)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from django.core.wsgi import get_wsgi_application  # noqa: E402

application = get_wsgi_application()
