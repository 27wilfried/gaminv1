from rest_framework.response import Response
from rest_framework.views import APIView

from .models import BankTransferSettings
from .serializers import BankTransferSettingsSerializer


class BankTransferSettingsView(APIView):
    """Public, read-only view of the bank transfer method availability and
    instructions — used by the frontend checkout to know whether to offer it."""

    def get(self, request):
        settings_obj = BankTransferSettings.load()
        serializer = BankTransferSettingsSerializer(settings_obj)
        return Response(serializer.data)
