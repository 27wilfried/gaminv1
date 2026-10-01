from django.db import migrations


def create_site_settings(apps, schema_editor):
    # The single settings row, with the model defaults (contact@numeriquephoto.ch,
    # CHF…), so it is listed in the admin straight away.
    SiteSettings = apps.get_model("siteconfig", "SiteSettings")
    SiteSettings.objects.get_or_create(pk=1)


class Migration(migrations.Migration):

    dependencies = [
        ("siteconfig", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(create_site_settings, migrations.RunPython.noop),
    ]
