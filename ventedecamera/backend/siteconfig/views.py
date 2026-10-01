from rest_framework.response import Response
from rest_framework.views import APIView

from .models import SiteSettings


class SiteSettingsView(APIView):
    """Public, read-only shop details and currency — read by every page of the storefront."""

    def get(self, request):
        s = SiteSettings.load()
        return Response(
            {
                "tagline": s.tagline,
                "legal_name": s.legal_name,
                "uid": s.uid,
                "street": s.street,
                "postal_code": s.postal_code,
                "city": s.city,
                "country": s.country,
                "email": s.email,
                "phone": s.phone,
                "opening_hours": s.opening_hours,
                "currency": s.currency,
            }
        )
