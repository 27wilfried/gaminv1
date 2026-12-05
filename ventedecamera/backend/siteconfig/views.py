from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import SiteSettings
from .serializers import SiteSettingsSerializer


class SiteSettingsView(APIView):
    """Public read-only settings. Changes remain restricted to Django Admin."""
    permission_classes = [AllowAny]
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        return Response(SiteSettingsSerializer(SiteSettings.load()).data, headers={"Cache-Control": "no-store"})
