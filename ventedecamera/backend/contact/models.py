from django.db import models


class ContactMessage(models.Model):
    """A message sent from the site's contact form. Also e-mailed to
    ADMIN_NOTIFICATION_EMAIL, but kept here so nothing is lost if the e-mail fails."""

    name = models.CharField("nom", max_length=150)
    email = models.EmailField("e-mail")
    subject = models.CharField("sujet", max_length=200, blank=True)
    message = models.TextField("message")
    is_handled = models.BooleanField("traité", default=False)
    created_at = models.DateTimeField("reçu le", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "message de contact"
        verbose_name_plural = "messages de contact"

    def __str__(self):
        return f"{self.name} — {self.subject or 'Sans sujet'}"


class NewsletterSubscriber(models.Model):
    """An e-mail address registered through the footer newsletter form."""

    email = models.EmailField("e-mail", unique=True)
    is_active = models.BooleanField(
        "abonné", default=True, help_text="Décochez pour désinscrire l'adresse sans la supprimer."
    )
    created_at = models.DateTimeField("inscrit le", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "abonné à la newsletter"
        verbose_name_plural = "abonnés à la newsletter"

    def __str__(self):
        return self.email
