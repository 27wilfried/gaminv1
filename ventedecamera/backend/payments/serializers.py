from rest_framework import serializers

from .models import BankTransferSettings


class BankTransferSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankTransferSettings
        fields = ["is_enabled", "title", "instructions"]
