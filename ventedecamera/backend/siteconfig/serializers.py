from rest_framework import serializers
from .models import SiteSettings


class SiteSettingsSerializer(serializers.ModelSerializer):
    """Public company details only. Payment accounts and SMTP settings are excluded."""
    class Meta:
        model = SiteSettings
        fields = ["tagline", "legal_name", "uid", "registry_court", "registry_number", "euid", "street", "postal_code", "city", "country", "email", "phone", "opening_hours", "currency"]
        read_only_fields = fields
