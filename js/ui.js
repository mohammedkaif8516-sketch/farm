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
    els.pantry = document.getElementById("hud-pantry");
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
        // FIX_LOW_GFX_ANIMALS
        DF.UI.showToast(
          mode === "high"
            ? "High Graphics enabled (60 FPS)"
            : "Low Graphics enabled (30 FPS max, light animal motion)"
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
      // PHASE4_HEN_CARE_STALL
      if (els.pantry) {
        var st = DF.State.get();
        var eggTotal = DF.Economy.getTotalCarriedEggs();
        els.pantry.textContent = "Eggs: " + eggTotal + " · Feed: " + st.inventory.poultryFeed;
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
        // PHASE5_CHICKS_BREEDING
        var roleLabel = a.role === "rooster" ? "Rooster" : a.role === "chick" ? "Chick" : "Hen";
        els.inspectorTitle.textContent = a.name + " (" + roleLabel + ")";
        els.inspectorSub.textContent = b.name + " · Age: " + a.ageDays + " days" + (a.sick ? " · Needs Care" : "");
        var extra = a.role === "rooster"
          ? "Watches over the flock and enables fertile eggs."
          : a.role === "chick"
            ? "Growing up (" + Math.min(100, Math.round(((a.growTimer || 0) / DF.Data.POULTRY_CONFIG.chickGrowSeconds) * 100)) + "%)."
            : "Eggs: " + b.eggColor + " · Laying rate: " + Math.round(a.layingRate * 100) + "%.";
        els.inspectorBody.textContent =
          "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) + "% · Activity: " + a.aiState + ". " + extra;
      }

      // PHASE4_HEN_CARE_STALL
      var addBtn = function (label, cls, onClick, disabled) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hud-btn" + (cls ? " " + cls : "");
        btn.textContent = label;
        if (disabled) btn.disabled = true;
        btn.addEventListener("click", onClick);
        els.inspectorActions.appendChild(btn);
      };

      if (selection.type === "zone" && selection.id === "coop") {
        var stC = DF.State.get();
        var c = stC.coop;
        var nestEggs = DF.Animals.getCoopEggCount();
        els.inspectorBody.textContent =
          "Feed: " + Math.round(c.feed) + "% · Water: " + Math.round(c.water) +
          "% · Cleanliness: " + Math.round(c.cleanliness) + "% · Eggs in nest: " + nestEggs + ".";

        addBtn("Collect Eggs (" + nestEggs + ")", "btn-gold", function () {
          var got = DF.Animals.collectEggs();
          DF.Audio.playClick(620);
          DF.UI.refreshHUD();
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Collected " + got + " egg" + (got === 1 ? "" : "s") + "!");
        }, nestEggs === 0);

        addBtn("Feed Hens (1 bag)", "btn-primary", function () {
          if (DF.Animals.feedCoop()) {
            DF.Audio.playClick(500);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Filled the coop feed trough!");
          } else {
            DF.UI.showToast("Out of feed! Buy more at the Village Market Road.");
          }
        }, stC.inventory.poultryFeed <= 0);

        addBtn("Refill Water", "", function () {
          DF.Animals.waterCoop();
          DF.Audio.playClick(460);
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Refilled fresh pond water.");
        }, false);

        addBtn("Clean Coop", "", function () {
          DF.Animals.cleanCoop();
          DF.Audio.playClick(430);
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Swept the coop and laid fresh straw.");
        }, false);

        var hatchCount = c.hatching ? c.hatching.length : 0;
        var flockCount = DF.Animals.getPoultryCount();
        addBtn("Hatch Egg (" + flockCount + "/" + DF.Data.POULTRY_CONFIG.coopCapacity + (hatchCount ? " · " + hatchCount + " warming" : "") + ")", "btn-gold", function () {
          var res = DF.Animals.startHatchEgg();
          if (res.ok) {
            DF.Audio.playClick(560);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Set a fertile egg in the warm nest!");
          } else {
            DF.UI.showToast(res.reason);
          }
        }, false);
      } else if (selection.type === "zone" && selection.id === "market_gate") {
        var eggCount = DF.Economy.getTotalCarriedEggs();
        var eggVal = DF.Economy.getCarriedEggsValue();
        var cfg = DF.Data.STALL_PRICES;
        els.inspectorSub.textContent = "Simple Sell Stall & Odd Jobs";
        els.inspectorBody.textContent =
          "Sell fresh farm eggs, stock up on poultry feed, or mend the lane for extra coins.";

        addBtn("Sell All Eggs (" + eggCount + " · +" + eggVal + "c)", "btn-gold", function () {
          var res = DF.Economy.sellAllEggs();
          if (res.count > 0) {
            DF.Audio.playClick(660);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Sold " + res.count + " eggs for " + res.earned + " Coins!");
          }
        }, eggCount === 0);

        addBtn("Buy Feed (" + cfg.poultryFeedBundleQty + " bags · " + cfg.poultryFeedBundleCost + "c)", "btn-primary", function () {
          if (DF.Economy.buyPoultryFeed()) {
            DF.Audio.playClick(520);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Bought " + cfg.poultryFeedBundleQty + " bags of poultry feed.");
          } else {
            DF.UI.showToast("Not enough coins — do a quick odd job below!");
          }
        }, DF.Economy.getMoney() < cfg.poultryFeedBundleCost);

        addBtn("Odd Job: Mend Lane (+" + cfg.oddJobReward + "c)", "", function () {
          var earned = DF.Economy.doOddJob();
          DF.Audio.playClick(580);
          DF.UI.refreshHUD();
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Mended the market lane for +" + earned + " Coins!");
        }, false);

        var pCfg = DF.Data.POULTRY_CONFIG;
        addBtn("Buy Ameraucana Hen (" + pCfg.buyHenPrice + "c)", "btn-primary", function () {
          var res = DF.Animals.buyPoultry("ameraucana", "hen");
          if (res.ok) {
            DF.Audio.playClick(600);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Welcomed " + res.bird.name + " (Ameraucana Hen) to the coop!");
          } else {
            DF.UI.showToast(res.reason);
          }
        }, DF.Economy.getMoney() < pCfg.buyHenPrice);

        if (!DF.Animals.hasRooster()) {
          addBtn("Buy Rooster (" + pCfg.buyRoosterPrice + "c)", "", function () {
            var res = DF.Animals.buyPoultry("rhode_island", "rooster");
            if (res.ok) {
              DF.Audio.playClick(540);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Welcomed " + res.bird.name + " the Rooster!");
            } else {
              DF.UI.showToast(res.reason);
            }
          }, DF.Economy.getMoney() < pCfg.buyRoosterPrice);
        }
      } else if (selection.type === "animal") {
        var petTarget = selection.data;
        addBtn("Pet " + petTarget.name, "btn-primary", function () {
          DF.Animals.petAnimal(petTarget);
          DF.Audio.playClick(600);
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast(petTarget.name + " clucks happily! (+Mood)");
        }, false);

        var vetCost = DF.Data.POULTRY_CONFIG.vetTonicCost;
        if (petTarget.sick || petTarget.health < 90) {
          addBtn("Vet Tonic (" + vetCost + "c)", "btn-gold", function () {
            if (DF.Animals.nurseAnimal(petTarget)) {
              DF.Audio.playClick(640);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast(petTarget.name + " is feeling much better!");
            } else {
              DF.UI.showToast("Need " + vetCost + " Coins for Vet Tonic.");
            }
          }, DF.Economy.getMoney() < vetCost);
        }

        var sellVal = petTarget.role === "chick" ? DF.Data.POULTRY_CONFIG.sellChickPrice : petTarget.role === "rooster" ? DF.Data.POULTRY_CONFIG.sellRoosterPrice : DF.Data.POULTRY_CONFIG.sellHenPrice;
        addBtn("Sell (+" + sellVal + "c)", "", function () {
          var res = DF.Animals.sellPoultry(petTarget.id);
          if (res.ok) {
            DF.Audio.playClick(520);
            DF.UI.refreshHUD();
            DF.UI.hideInspector();
            DF.UI.showToast("Sold " + res.name + " for " + res.price + " Coins.");
          }
        }, false);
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