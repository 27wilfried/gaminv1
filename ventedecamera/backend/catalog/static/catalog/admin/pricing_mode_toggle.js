// Affiche uniquement la section de prix correspondant au "pricing_mode" choisi,
// pour éviter de montrer les 3 systèmes de prix en même temps sur la fiche produit.
(function () {
  "use strict";

  function findFieldsetByHeading(text) {
    var headings = document.querySelectorAll(".module h2, fieldset h2");
    for (var i = 0; i < headings.length; i++) {
      if (headings[i].textContent.trim().indexOf(text) !== -1) {
        return headings[i].closest("fieldset") || headings[i].closest(".module");
      }
    }
    return null;
  }

  function findInlineGroupByModel(modelName) {
    return document.getElementById(modelName + "_set-group") || document.querySelector(
      '[id$="-' + modelName + '-group"], [id*="' + modelName + '"][id$="-group"]'
    );
  }

  function toggle(el, show) {
    if (el) el.style.display = show ? "" : "none";
  }

  function applyMode(mode) {
    var woodSection = findInlineGroupByModel("productwoodoption");
    var simpleSection = findFieldsetByHeading("Prix et stock");
    var variantSection = findInlineGroupByModel("productvariant");

    toggle(woodSection, mode === "wood_options");
    toggle(simpleSection, mode === "simple");
    toggle(variantSection, mode === "variants");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var select = document.getElementById("id_pricing_mode");
    if (!select) return;

    applyMode(select.value);
    select.addEventListener("change", function () {
      applyMode(select.value);
    });
  });
})();
