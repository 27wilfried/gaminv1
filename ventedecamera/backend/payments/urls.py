from django.urls import path

from .views import BankTransferSettingsView

urlpatterns = [
    path("bank-transfer/", BankTransferSettingsView.as_view(), name="bank-transfer-settings"),
]
