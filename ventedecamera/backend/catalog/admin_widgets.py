"""Widgets of the product admin form: a number with its unit (« 658 g ») and
the three dimensions on one line (« L × l × H cm »)."""
from django import forms


class UnitNumberInput(forms.NumberInput):
    template_name = "catalog/admin/unit_input.html"

    def __init__(self, unit, attrs=None):
        super().__init__({"class": "form-control", **(attrs or {})})
        self.unit = unit

    def get_context(self, name, value, attrs):
        context = super().get_context(name, value, attrs)
        context["widget"]["unit"] = self.unit
        return context


class DimensionsWidget(forms.MultiWidget):
    template_name = "catalog/admin/dimensions_widget.html"

    def __init__(self):
        super().__init__(
            [
                forms.NumberInput(
                    attrs={"class": "form-control", "step": "0.1", "min": "0", "placeholder": side, "aria-label": f"{side} (cm)"}
                )
                for side in ("Longueur", "Largeur", "Hauteur")
            ]
        )

    def decompress(self, value):
        return list(value) if value else [None, None, None]


class DimensionsField(forms.MultiValueField):
    widget = DimensionsWidget

    def __init__(self, **kwargs):
        fields = [forms.DecimalField(max_digits=6, decimal_places=1, min_value=0, required=False) for _ in range(3)]
        super().__init__(fields=fields, require_all_fields=False, required=False, **kwargs)

    def compress(self, data_list):
        return list(data_list) if data_list else [None, None, None]
