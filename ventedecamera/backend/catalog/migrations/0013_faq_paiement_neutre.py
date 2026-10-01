from django.db import migrations

# Demande du client : ne plus parler de virement bancaire en dehors des pages
# légales. La FAQ « Comment se déroule le paiement ? » s'affiche sur chaque
# fiche produit : son texte d'origine est remplacé, sauf s'il a été modifié
# dans l'admin (on ne touche jamais à un texte réécrit par le client).
QUESTION = "Comment se déroule le paiement ?"
OLD = (
    "Après la validation de votre commande, vous recevez par e-mail un récapitulatif PDF avec "
    "nos coordonnées bancaires et la référence à indiquer. Votre commande est préparée dès "
    "réception de votre virement."
)
NEW = (
    "Après la validation de votre commande, vous recevez par e-mail un récapitulatif PDF avec "
    "les informations de paiement et la référence à indiquer. Votre commande est préparée dès "
    "réception de votre paiement."
)


def neutral(apps, schema_editor):
    apps.get_model("catalog", "FaqItem").objects.filter(question=QUESTION, answer=OLD).update(answer=NEW)


def original(apps, schema_editor):
    apps.get_model("catalog", "FaqItem").objects.filter(question=QUESTION, answer=NEW).update(answer=OLD)


class Migration(migrations.Migration):
    dependencies = [("catalog", "0012_deux_categories")]

    operations = [migrations.RunPython(neutral, original)]
