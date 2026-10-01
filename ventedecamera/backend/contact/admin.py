import csv

from django.contrib import admin
from django.http import HttpResponse

from .models import ContactMessage, NewsletterSubscriber


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ["name", "email", "subject", "created_at", "is_handled"]
    list_filter = ["is_handled"]
    list_editable = ["is_handled"]
    search_fields = ["name", "email", "subject", "message"]
    readonly_fields = ["name", "email", "subject", "message", "created_at"]


@admin.action(description="Exporter les adresses sélectionnées (CSV)")
def export_subscribers_csv(modeladmin, request, queryset):
    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = 'attachment; filename="newsletter-abonnes.csv"'
    response.write("﻿")
    writer = csv.writer(response)
    writer.writerow(["email", "abonne", "inscrit_le"])
    for subscriber in queryset:
        writer.writerow([
            subscriber.email,
            "oui" if subscriber.is_active else "non",
            subscriber.created_at.strftime("%Y-%m-%d %H:%M"),
        ])
    return response


@admin.register(NewsletterSubscriber)
class NewsletterSubscriberAdmin(admin.ModelAdmin):
    list_display = ["email", "is_active", "created_at"]
    list_filter = ["is_active"]
    list_editable = ["is_active"]
    search_fields = ["email"]
    actions = [export_subscribers_csv]
