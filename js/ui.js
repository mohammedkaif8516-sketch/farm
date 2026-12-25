(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  var els = {};

  function cacheElements() {
    els.date = document.getElementById("hud-date");
    els.money = document.getElementById("hud-money");
    els.btnGraphics = document.getElementById("btn-graphics");
    els.btnAudio = document.getElementById("btn-audio");
    els.btnZoomIn = document.getElementById("btn-zoom-in");
    els.btnZoomOut = document.getElementById("btn-zoom-out");
    els.btnRecenter = document.getElementById("btn-recenter");
    els.inspector = document.getElementById("inspector-card");
    els.inspectorTitle = document.getElementById("inspector-title");
    els.inspectorSub = document.getElementById("inspector-subtitle");
    els.inspectorBody = document.getElementById("inspector-body");
    els.inspectorActions = document.getElementById("inspector-actions");
    els.btnCloseInspector = document.getElementById("btn-close-inspector");
    els.toasts = document.getElementById("toast-container");
  }

  DF.UI = {
    init: function () {
      cacheElements();

      els.btnGraphics.addEventListener("click", function () {
        var mode = DF.State.toggleGraphicsMode();
        DF.Renderer.resize();
        DF.Renderer.invalidateCache();
        DF.Audio.playClick(mode === "high" ? 540 : 360);
        DF.UI.refreshHUD();
        DF.UI.showToast(
          mode === "high"
            ? "High Graphics enabled (60 FPS)"
            : "Low Graphics enabled (30 FPS, redraw on change)"
        );
      });

      els.btnAudio.addEventListener("click", function () {
        var isMuted = DF.Audio.toggleMute();
        DF.UI.refreshHUD();
        DF.UI.showToast(isMuted ? "Sound muted" : "Sound enabled");
      });

      els.btnZoomIn.addEventListener("click", function () {
        DF.Audio.playClick(500);
        DF.Main.zoomBy(1.2);
      });

      els.btnZoomOut.addEventListener("click", function () {
        DF.Audio.playClick(380);
        DF.Main.zoomBy(1 / 1.2);
      });

      els.btnRecenter.addEventListener("click", function () {
        DF.Audio.playClick(460);
        DF.Main.recenterCamera();
      });

      els.btnCloseInspector.addEventListener("click", function () {
        DF.Audio.playClick(340);
        DF.State.setSelection(null);
        DF.UI.hideInspector();
      });

      // PHASE2_SCENERY_LIGHTING
      els.btnLight = document.getElementById("btn-light-cycle");
      if (els.btnLight) {
        els.btnLight.addEventListener("click", function () {
          var label = DF.Weather.cyclePreviewTime();
          DF.Audio.playClick(480);
          DF.UI.refreshHUD();
          DF.UI.showToast("Lighting: " + label);
        });
      }

      // ANCHOR: ui_init_bindings
      this.refreshHUD();
    },

    refreshHUD: function () {
      var gfx = DF.State.getGraphicsConfig();
      els.date.textContent = DF.Weather.getClockString();
      els.money.textContent = DF.Economy.formatMoney(DF.Economy.getMoney());
      els.btnGraphics.textContent = gfx.label;
      els.btnAudio.textContent = DF.Audio.isMuted() ? "Sound: Off" : "Sound: On";
      if (els.btnLight) {
        els.btnLight.textContent = "Light: " + DF.Weather.getTimeOfDayLabel();
      }
      // ANCHOR: ui_refresh_hud
    },

    showInspector: function (selection) {
      if (!selection) {
        this.hideInspector();
        return;
      }

      els.inspectorActions.innerHTML = "";

      if (selection.type === "plot") {
        var p = selection.data;
        els.inspectorTitle.textContent = "Soil Plot (" + (p.col + 1) + ", " + (p.row + 1) + ")";
        els.inspectorSub.textContent = "Main Crop Fields · " + p.state.toUpperCase();
        els.inspectorBody.textContent =
          "Moisture: " + p.moisture + "% · Fertility: " + p.fertility + "%. Ready for ploughing and seasonal crops.";
      } else if (selection.type === "zone") {
        var z = selection.data;
        els.inspectorTitle.textContent = z.name;
        els.inspectorSub.textContent = z.category;
        els.inspectorBody.textContent = z.description;
      }

      // PHASE3_HEN_ART
      if (selection.type === "animal") {
        var a = selection.data;
        var b = DF.Data.HEN_BREEDS[a.breed] || DF.Data.HEN_BREEDS.rhode_island;
        var roleLabel = a.role === "rooster" ? "Rooster" : "Hen";
        els.inspectorTitle.textContent = a.name + " (" + roleLabel + ")";
        els.inspectorSub.textContent = b.name + " · Age: " + a.ageDays + " days";
        var extra = a.role === "rooster"
          ? "Watches over the flock and enables fertile eggs."
          : "Eggs: " + b.eggColor + " · Laying rate: " + Math.round(a.layingRate * 100) + "%.";
        els.inspectorBody.textContent =
          "Mood: " + a.mood + "% · Health: " + a.health + "% · Activity: " + a.aiState + ". " + extra;
      }

      // ANCHOR: ui_inspector_render
      els.inspector.classList.remove("hidden");
    },

    hideInspector: function () {
      els.inspector.classList.add("hidden");
    },

    showToast: function (message) {
      var toast = document.createElement("div");
      toast.className = "toast";
      toast.textContent = message;
      els.toasts.appendChild(toast);

      window.setTimeout(function () {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 2200);
    }

    // ANCHOR: ui_methods
  };
})();