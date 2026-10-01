from rest_framework import serializers

from .models import ContactMessage


class ContactMessageSerializer(serializers.ModelSerializer):
    # Honeypot: hidden in the form, only bots fill it in.
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = ContactMessage
        fields = ["name", "email", "subject", "message", "website"]
        extra_kwargs = {"message": {"max_length": 5000}}

    def create(self, validated_data):
        validated_data.pop("website", None)
        return super().create(validated_data)


class NewsletterSignupSerializer(serializers.Serializer):
    email = serializers.EmailField()
    website = serializers.CharField(required=False, allow_blank=True)
