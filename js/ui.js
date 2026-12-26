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

      // PHASE9A_FIELD_CROPS: Field Toolbar
      els.seedSelect = document.getElementById("seed-select");
      els.toolBtns = document.querySelectorAll("#field-toolbar .tool-btn");
      if (els.toolBtns) {
        for (var ti = 0; ti < els.toolBtns.length; ti++) {
          (function (btn) {
            btn.addEventListener("click", function () {
              var tool = btn.getAttribute("data-tool");
              DF.State.get().activeTool = tool;
              for (var j = 0; j < els.toolBtns.length; j++) {
                els.toolBtns[j].classList.toggle("active", els.toolBtns[j] === btn);
              }
              DF.Audio.playClick(500);
              if (tool !== "pan") DF.UI.showToast("Tool: " + btn.textContent + " — drag across plots!");
              if (DF.UI.checkTutorialInteraction) DF.UI.checkTutorialInteraction("tool", tool);
            });
          })(els.toolBtns[ti]);
        }
      }
      if (els.seedSelect) {
        els.seedSelect.addEventListener("change", function () {
          DF.State.get().selectedSeed = els.seedSelect.value;
          DF.Audio.playClick(520);
        });
      }

      // PHASE10_DAY_WEATHER_FINANCE
      els.weather = document.getElementById("hud-weather");
      els.summaryModal = document.getElementById("day-summary-modal");
      els.summaryTitle = document.getElementById("summary-title");
      els.summarySub = document.getElementById("summary-subtitle");
      els.summaryRows = document.getElementById("summary-rows");
      els.summaryWeather = document.getElementById("summary-weather-note");
      els.btnCloseSummary = document.getElementById("btn-close-summary");
      if (els.btnCloseSummary) {
        els.btnCloseSummary.addEventListener("click", function () {
          DF.Audio.playClick(540);
          DF.UI.hideDaySummary();
        });
      }

      // PHASE12_FULL_MARKET_LEDGER
      els.btnOpenMarket = document.getElementById("btn-open-market");
      els.marketModal = document.getElementById("market-modal");
      els.btnCloseMarket = document.getElementById("btn-close-market");
      els.marketTabBody = document.getElementById("market-tab-body");
      els.marketTabs = document.querySelectorAll("#market-modal .market-tab");
      DF.UI._marketTab = "sell";
      if (els.btnOpenMarket) {
        els.btnOpenMarket.addEventListener("click", function () {
          DF.Audio.playClick(540);
          DF.UI.openMarketModal("sell");
          if (DF.UI.checkTutorialInteraction) DF.UI.checkTutorialInteraction("modal", "market");
        });
      }
      if (els.btnCloseMarket) {
        els.btnCloseMarket.addEventListener("click", function () {
          DF.Audio.playClick(420);
          DF.UI.closeMarketModal();
        });
      }
      if (els.marketTabs) {
        for (var mt = 0; mt < els.marketTabs.length; mt++) {
          (function (tBtn) {
            tBtn.addEventListener("click", function () {
              DF.UI._marketTab = tBtn.getAttribute("data-tab");
              DF.Audio.playClick(500);
              DF.UI.renderMarketModal();
            });
          })(els.marketTabs[mt]);
        }
      }

      // PHASE13_DAIRY_KITCHEN
      els.kitchenModal = document.getElementById("kitchen-modal");
      els.kitchenBody = document.getElementById("kitchen-body");
      els.btnCloseKitchen = document.getElementById("btn-close-kitchen");
      if (els.btnCloseKitchen) {
        els.btnCloseKitchen.addEventListener("click", function () {
          DF.Audio.playClick(420);
          DF.UI.closeKitchenModal();
        });
      }

      // PHASE14_BUILDINGS_UPGRADES
      els.upgradesModal = document.getElementById("upgrades-modal");
      els.upgradesBody = document.getElementById("upgrades-body");
      els.btnCloseUpgrades = document.getElementById("btn-close-upgrades");
      if (els.btnCloseUpgrades) {
        els.btnCloseUpgrades.addEventListener("click", function () {
          DF.Audio.playClick(420);
          DF.UI.closeUpgradesModal();
        });
      }

      // PHASE15_VILLAGERS_STORY
      els.btnOpenVillage = document.getElementById("btn-open-village");
      els.villageModal = document.getElementById("village-modal");
      els.villageBody = document.getElementById("village-body");
      els.btnCloseVillage = document.getElementById("btn-close-village");
      if (els.btnOpenVillage) {
        els.btnOpenVillage.addEventListener("click", function () {
          DF.Audio.playClick(540);
          DF.UI.openVillageModal();
        });
      }
      if (els.btnCloseVillage) {
        els.btnCloseVillage.addEventListener("click", function () {
          DF.Audio.playClick(420);
          DF.UI.closeVillageModal();
        });
      }

      // PHASE18_SAVE_TUTORIAL
      els.btnOpenSave = document.getElementById("btn-open-save");
      els.saveModal = document.getElementById("save-modal");
      els.btnCloseSave = document.getElementById("btn-close-save");
      els.btnSaveNow = document.getElementById("btn-save-now");
      els.btnExportDownload = document.getElementById("btn-export-download");
      els.btnExportCopy = document.getElementById("btn-export-copy");
      els.btnImportJson = document.getElementById("btn-import-json");
      els.btnResetFarm = document.getElementById("btn-reset-farm");
      els.saveJsonBox = document.getElementById("save-json-box");
      els.btnOpenTut = document.getElementById("btn-open-tutorial");
      els.tutBanner = document.getElementById("tutorial-banner");
      els.tutTitle = document.getElementById("tut-title");
      els.tutStepLabel = document.getElementById("tut-step-label");
      els.tutBody = document.getElementById("tut-body");
      els.btnTutClose = document.getElementById("btn-tut-close");
      els.btnTutFocus = document.getElementById("btn-tut-focus");
      els.btnTutPrev = document.getElementById("btn-tut-prev");
      els.btnTutNext = document.getElementById("btn-tut-next");

      if (els.btnOpenSave) {
        els.btnOpenSave.addEventListener("click", function () {
          DF.Audio.playClick(520);
          DF.UI.openSaveModal();
        });
      }
      if (els.btnCloseSave) {
        els.btnCloseSave.addEventListener("click", function () {
          DF.Audio.playClick(420);
          DF.UI.closeSaveModal();
        });
      }
      if (els.btnSaveNow) {
        els.btnSaveNow.addEventListener("click", function () {
          DF.State.saveToStorage();
          if (els.saveJsonBox) els.saveJsonBox.value = DF.State.exportSaveJSON();
          DF.Audio.playClick(620);
          DF.UI.showToast("Farm saved to browser storage!");
        });
      }
      if (els.btnExportDownload) {
        els.btnExportDownload.addEventListener("click", function () {
          var json = DF.State.exportSaveJSON();
          var blob = new Blob([json], { type: "application/json" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url; a.download = "dawnfield-farm-save.json";
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          URL.revokeObjectURL(url);
          DF.Audio.playClick(580);
          DF.UI.showToast("Downloaded dawnfield-farm-save.json");
        });
      }
      if (els.btnExportCopy) {
        els.btnExportCopy.addEventListener("click", function () {
          var json = DF.State.exportSaveJSON();
          if (els.saveJsonBox) { els.saveJsonBox.value = json; els.saveJsonBox.select(); }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(json);
          }
          DF.Audio.playClick(560);
          DF.UI.showToast("Save JSON copied!");
        });
      }
      if (els.btnImportJson) {
        els.btnImportJson.addEventListener("click", function () {
          var text = els.saveJsonBox ? els.saveJsonBox.value.trim() : "";
          if (DF.State.importSaveJSON(text)) {
            DF.Renderer.invalidateCache();
            DF.UI.refreshHUD();
            DF.UI.closeSaveModal();
            DF.Audio.playClick(660);
            DF.UI.showToast("Farm save imported successfully!");
          } else {
            DF.UI.showToast("Invalid save JSON. Check the pasted text.");
          }
        });
      }
      if (els.btnResetFarm) {
        els.btnResetFarm.addEventListener("click", function () {
          if (window.confirm("Reset Dawnfield Farm to Day 1? This clears your local save.")) {
            DF.State.resetSave();
          }
        });
      }
      if (els.btnOpenTut) {
        els.btnOpenTut.addEventListener("click", function () {
          DF.Audio.playClick(520);
          DF.UI.showTutorial(0);
        });
      }
      if (els.btnTutClose) {
        els.btnTutClose.addEventListener("click", function () {
          DF.Audio.playClick(420);
          DF.UI.hideTutorial(true);
        });
      }
      if (els.btnTutPrev) {
        els.btnTutPrev.addEventListener("click", function () {
          DF.Audio.playClick(460);
          DF.UI.showTutorial((DF.State.get().tutorial.step || 0) - 1);
        });
      }
      // IN_DEPTH_TUTORIAL_V2
      if (els.btnTutNext) {
        els.btnTutNext.addEventListener("click", function () {
          DF.Audio.playClick(560);
          var cur = DF.State.get().tutorial.step || 0;
          var last = DF.UI._tutorialSteps.length - 1;
          if (cur >= last) DF.UI.hideTutorial(true);
          else DF.UI.showTutorial(cur + 1);
        });
      }
      // MOBILE_FOCUS_VISIBLE_V5: Prevent canvas touch handlers from swallowing Focus Here taps
      if (els.btnTutFocus) {
        els.btnTutFocus.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
        els.btnTutFocus.addEventListener("touchstart", function (e) { e.stopPropagation(); }, { passive: true });
        els.btnTutFocus.addEventListener("click", function (e) {
          e.stopPropagation();
          DF.Audio.playClick(580);
          DF.UI.focusTutorialTarget(undefined, true);
        });
      }

      // PHASE19_JOURNAL_ACHIEVEMENTS
      els.btnOpenJournal = document.getElementById("btn-open-journal");
      els.journalModal = document.getElementById("journal-modal");
      els.journalSub = document.getElementById("journal-modal-sub");
      els.journalBody = document.getElementById("journal-body");
      els.btnCloseJournal = document.getElementById("btn-close-journal");
      els.journalTabs = document.querySelectorAll("#journal-modal .journal-tab");
      DF.UI._journalTab = "achievements";
      if (els.btnOpenJournal) {
        els.btnOpenJournal.addEventListener("click", function () {
          DF.Audio.playClick(540);
          DF.UI.openJournalModal("achievements");
        });
      }
      if (els.btnCloseJournal) {
        els.btnCloseJournal.addEventListener("click", function () {
          DF.Audio.playClick(420);
          DF.UI.closeJournalModal();
        });
      }
      if (els.journalTabs) {
        for (var jt = 0; jt < els.journalTabs.length; jt++) {
          (function (jBtn) {
            jBtn.addEventListener("click", function () {
              DF.UI._journalTab = jBtn.getAttribute("data-jtab");
              DF.Audio.playClick(500);
              DF.UI.renderJournalModal();
            });
          })(els.journalTabs[jt]);
        }
      }

      // PHASE20_POLISH_BALANCE: Close modals on backdrop click or Escape key
      var backdrops = document.querySelectorAll(".modal-backdrop");
      for (var bi = 0; bi < backdrops.length; bi++) {
        (function (bd) {
          bd.addEventListener("click", function (e) {
            if (e.target === bd) {
              bd.classList.add("hidden");
              DF.Audio.playClick(400);
            }
          });
        })(backdrops[bi]);
      }
      window.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          var openModals = document.querySelectorAll(".modal-backdrop:not(.hidden)");
          for (var mi = 0; mi < openModals.length; mi++) {
            openModals[mi].classList.add("hidden");
          }
        }
      });

      // FULLSCREEN_TOGGLE
      els.btnFullscreen = document.getElementById("btn-fullscreen");
      if (els.btnFullscreen) {
        var canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
        if (!canFs) {
          els.btnFullscreen.style.display = "none";
        } else {
          els.btnFullscreen.addEventListener("click", function () {
            DF.UI.toggleFullscreen();
          });
        }
      }
      var onFsChange = function () {
        var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        if (els.btnFullscreen) {
          els.btnFullscreen.textContent = isFs ? "Exit Full" : "Fullscreen";
        }
        if (DF.Renderer) DF.Renderer.resize();
      };
      document.addEventListener("fullscreenchange", onFsChange);
      document.addEventListener("webkitfullscreenchange", onFsChange);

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
        // PHASE7_COW_CARE
        var milkTotal = DF.Economy.getTotalCarriedMilk();
        var duckEggTotal = DF.Economy.getCarriedDuckEggs();
        var duckPart = duckEggTotal > 0 ? " · Duck Eggs: " + duckEggTotal : "";
        var woolN = DF.Economy.getCarriedWool();
        var gMilkN = DF.Economy.getCarriedGoatMilk();
        var honeyN = DF.Economy.getCarriedHoney();
        var hayN = DF.Economy.getCarriedHayBales();
        var penPart = (woolN > 0 ? " · Wool: " + woolN : "") + (gMilkN > 0 ? " · Goat Milk: " + gMilkN : "") + (honeyN > 0 ? " · Honey: " + honeyN : "") + (hayN > 0 ? " · Hay: " + hayN : "");
        els.pantry.textContent = "Eggs: " + eggTotal + duckPart + " · Milk: " + milkTotal + penPart + " · Feed: " + st.inventory.poultryFeed + "/" + st.inventory.cattleFeed;
      }
      // PHASE9A_FIELD_CROPS: Refresh seed dropdown counts
      if (els.seedSelect) {
        var stS = DF.State.get();
        var seeds = stS.inventory.seeds || {};
        var curVal = stS.selectedSeed || "wheat";
        els.seedSelect.innerHTML = "";
        var cKeys = Object.keys(DF.Data.CROPS);
        for (var ci = 0; ci < cKeys.length; ci++) {
          var sp = DF.Data.CROPS[cKeys[ci]];
          if (sp.isOrchard) continue;
          var opt = document.createElement("option");
          opt.value = sp.id;
          // PHASE11_SEASONS
          var uiSeason = DF.Weather ? DF.Weather.getSeasonName() : "Spring";
          var inSeason = sp.seasons && sp.seasons.indexOf(uiSeason) !== -1;
          opt.textContent = sp.name + " (" + (seeds[sp.id] || 0) + ")" + (inSeason ? " ★" : " [" + sp.seasons[0] + "]");
          if (sp.id === curVal) opt.selected = true;
          els.seedSelect.appendChild(opt);
        }
      }
      // PHASE10_DAY_WEATHER_FINANCE
      if (els.weather) {
        var wState = DF.State.get().weather;
        if (wState) {
          els.weather.textContent = DF.Weather.getWeatherLabel(wState.condition) + " · Next: " + DF.Weather.getWeatherLabel(wState.forecast);
        }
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
        if (a.species === "cow") {
          // PHASE6_COW_ART
          var cb = DF.Data.COW_BREEDS[a.breed] || DF.Data.COW_BREEDS.holstein;
          var cRole = a.role === "calf" ? "Calf" : "Dairy Cow";
          els.inspectorTitle.textContent = a.name + " (" + cRole + ")";
          els.inspectorSub.textContent = cb.name + " · Age: " + a.ageDays + " days" + (a.sick ? " · Needs Care" : "");
          var cowExtra = a.role === "calf"
            ? " Growing (" + Math.min(100, Math.round(((a.growTimer || 0) / DF.Data.COW_CONFIG.calfGrowSeconds) * 100)) + "%)."
            : a.milkReady
              ? " Ready to milk (" + DF.Data.MILK_QUALITIES[DF.Animals.getMilkQualityForCow(a)].name + ")."
              : " Grazing to produce milk.";
          els.inspectorBody.textContent =
            "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) +
            "% · Trust: " + Math.round(a.trust || 0) + "%." + cowExtra;
        } else if (a.species === "duck") {
          // PHASE7A_DUCKS_POND
          var db = DF.Data.DUCK_BREEDS[a.breed] || DF.Data.DUCK_BREEDS.pekin;
          var dRole = a.role === "duckling" ? "Duckling" : "Duck";
          els.inspectorTitle.textContent = a.name + " (" + dRole + ")";
          els.inspectorSub.textContent = db.name + " · Age: " + a.ageDays + " days" + (a.sick ? " · Needs Care" : "");
          var dExtra = a.role === "duckling"
            ? " Growing (" + Math.min(100, Math.round(((a.growTimer || 0) / DF.Data.DUCK_CONFIG.ducklingGrowSeconds) * 100)) + "%)."
            : (a.inWater ? " Swimming happily in the pond." : " Waddling along the shore.");
          els.inspectorBody.textContent =
            "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) + "%." + dExtra;
        } else if (a.species === "sheep") {
          // PHASE7B_SHEEP_GOATS
          var sb = DF.Data.SHEEP_BREEDS[a.breed] || DF.Data.SHEEP_BREEDS.merino;
          var sRole = a.role === "lamb" ? "Lamb" : "Sheep";
          els.inspectorTitle.textContent = a.name + " (" + sRole + ")";
          els.inspectorSub.textContent = sb.name + " · Age: " + a.ageDays + " days" + (a.sick ? " · Needs Care" : "");
          var sExtra = a.role === "lamb"
            ? " Growing (" + Math.min(100, Math.round(((a.growTimer || 0) / DF.Data.PEN_CONFIG.youngGrowSeconds) * 100)) + "%)."
            : a.woolReady ? " Fleece is thick and ready to shear!" : " Wool regrowing.";
          els.inspectorBody.textContent = "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) + "%." + sExtra;
        } else if (a.species === "goat") {
          var gb = DF.Data.GOAT_BREEDS[a.breed] || DF.Data.GOAT_BREEDS.alpine;
          var gRole = a.role === "kid" ? "Kid" : "Dairy Goat";
          els.inspectorTitle.textContent = a.name + " (" + gRole + ")";
          els.inspectorSub.textContent = gb.name + " · Age: " + a.ageDays + " days" + (a.sick ? " · Needs Care" : "");
          var gExtra = a.role === "kid"
            ? " Growing (" + Math.min(100, Math.round(((a.growTimer || 0) / DF.Data.PEN_CONFIG.youngGrowSeconds) * 100)) + "%)."
            : a.milkReady ? " Ready to milk for Goat Milk!" : " Grazing peacefully.";
          els.inspectorBody.textContent = "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) + "%." + gExtra;
        } else if (a.species === "horse") {
          // PHASE7C_HORSE_RABBITS
          els.inspectorTitle.textContent = a.name + " (Farm Horse)";
          els.inspectorSub.textContent = "Chestnut · Trust: " + Math.round(a.trust || 70) + "%";
          var stH = DF.State.get().stable;
          var hNote = stH.riding ? " Currently mounted — tap anywhere to ride!" : stH.cartHitched ? " Hitched to the market cart." : " Resting in the paddock.";
          els.inspectorBody.textContent = "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) + "%." + hNote;
        } else if (a.species === "rabbit") {
          var rb = DF.Data.RABBIT_BREEDS[a.breed] || DF.Data.RABBIT_BREEDS.dutch;
          var rRole = a.role === "kit" ? "Baby Kit" : "Pet Rabbit";
          els.inspectorTitle.textContent = a.name + " (" + rRole + ")";
          els.inspectorSub.textContent = rb.name + " · Age: " + a.ageDays + " days";
          var rNote = a.role === "kit" ? " Growing (" + Math.min(100, Math.round(((a.growTimer || 0) / DF.Data.RABBIT_CONFIG.kitGrowSeconds) * 100)) + "%)." : " Friendly and ready for village adoption.";
          els.inspectorBody.textContent = "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) + "%." + rNote;
        } else if (a.species === "dog") {
          // PHASE16_DOG_EVENTS_FAIRS
          els.inspectorTitle.textContent = a.name + " (Farm Dog)";
          els.inspectorSub.textContent = "Border Collie · Loyal Companion";
          els.inspectorBody.textContent = "Mood: " + Math.round(a.mood) + "% · Trust: " + Math.round(a.trust || 85) + "%. Loves patrolling the fields and shooing away birds.";
        } else {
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
          // PHASE17_AUDIO
          DF.Audio.playAnimal(petTarget.species);
          DF.UI.showInspector(DF.State.get().selection);
          var petMsg = petTarget.species === "cow" ? " moos contentedly!"
            : petTarget.species === "duck" ? " quacks cheerfully!"
            : petTarget.species === "sheep" ? " baas happily!"
            : petTarget.species === "goat" ? " bleats playfully!"
            : petTarget.species === "horse" ? " whinnies softly!"
            : petTarget.species === "rabbit" ? " twitches its nose happily!"
            : petTarget.species === "dog" ? " wags its tail happily!"
            : " clucks happily!";
          DF.UI.showToast(petTarget.name + petMsg + " (+Mood)");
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

        if (petTarget.species === "poultry") {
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
      }

      // PHASE7_COW_CARE
      if (selection.type === "zone" && selection.id === "barn") {
        var stB = DF.State.get();
        var readyMilk = DF.Animals.getReadyMilkCount();
        var herdN = DF.Animals.getCowCount();
        els.inspectorBody.textContent =
          "Hay: " + Math.round(stB.barn.hay) + "% · Bedding: " + Math.round(stB.barn.bedding) +
          "% · Herd: " + herdN + "/" + DF.Data.COW_CONFIG.barnCapacity + " · Ready to milk: " + readyMilk + ".";

        addBtn("Milk Ready (" + readyMilk + ")", "btn-gold", function () {
          var got = DF.Animals.milkAllReadyCows();
          DF.Audio.playClick(620);
          DF.UI.refreshHUD();
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Milked " + got + " cow" + (got === 1 ? "" : "s") + "!");
        }, readyMilk === 0);

        addBtn("Feed Herd (1 bale)", "btn-primary", function () {
          if (DF.Animals.feedBarn()) {
            DF.Audio.playClick(490);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Filled the barn hay rack!");
          } else {
            DF.UI.showToast("Out of cattle feed! Buy bales at the Village Market Road.");
          }
        }, stB.inventory.cattleFeed <= 0);

        addBtn("Fresh Bedding", "", function () {
          DF.Animals.refreshBedding();
          DF.Audio.playClick(430);
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Laid fresh golden straw bedding.");
        }, false);

        addBtn("Breed Calf", "", function () {
          var res = DF.Animals.breedCalf();
          if (res.ok) {
            DF.Audio.playClick(590);
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("A calf named " + res.calf.name + " was born!");
          } else {
            DF.UI.showToast(res.reason);
          }
        }, false);
      } else if (selection.type === "animal" && selection.data.species === "cow") {
        var cowTarget = selection.data;
        if (cowTarget.role === "cow") {
          addBtn(cowTarget.milkReady ? "Milk " + cowTarget.name : "Milked", "btn-gold", function () {
            var q = DF.Animals.milkCow(cowTarget);
            if (q) {
              DF.Audio.playClick(640);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Collected " + DF.Data.MILK_QUALITIES[q].name + " from " + cowTarget.name + "!");
            }
          }, !cowTarget.milkReady || cowTarget.sick);
        }

        addBtn("Brush (+Trust)", "btn-primary", function () {
          DF.Animals.brushCow(cowTarget);
          DF.Audio.playClick(540);
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Brushed " + cowTarget.name + "'s coat! (+Trust & Mood)");
        }, false);

        var cSell = cowTarget.role === "calf" ? DF.Data.COW_CONFIG.sellCalfPrice : DF.Data.COW_CONFIG.sellCowPrice;
        addBtn("Sell (+" + cSell + "c)", "", function () {
          var res = DF.Animals.sellCow(cowTarget.id);
          if (res.ok) {
            DF.Audio.playClick(510);
            DF.UI.refreshHUD();
            DF.UI.hideInspector();
            DF.UI.showToast("Sold " + res.name + " for " + res.price + " Coins.");
          }
        }, false);
      } else if (selection.type === "zone" && selection.id === "market_gate") {
        var milkCount = DF.Economy.getTotalCarriedMilk();
        var milkVal = DF.Economy.getCarriedMilkValue();
        var cowCfg = DF.Data.COW_CONFIG;
        addBtn("Sell All Milk (" + milkCount + " · +" + milkVal + "c)", "btn-gold", function () {
          var res = DF.Economy.sellAllMilk();
          if (res.count > 0) {
            DF.Audio.playClick(660);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Sold " + res.count + " milk for " + res.earned + " Coins!");
          }
        }, milkCount === 0);

        addBtn("Buy Cattle Feed (" + cowCfg.cattleFeedBundleQty + " · " + cowCfg.cattleFeedBundleCost + "c)", "btn-primary", function () {
          if (DF.Economy.buyCattleFeed()) {
            DF.Audio.playClick(510);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Bought " + cowCfg.cattleFeedBundleQty + " bales of cattle feed.");
          }
        }, DF.Economy.getMoney() < cowCfg.cattleFeedBundleCost);

        addBtn("Buy Brown Swiss Cow (" + cowCfg.buyCowPrice + "c)", "", function () {
          var res = DF.Animals.buyCow("brown_swiss");
          if (res.ok) {
            DF.Audio.playClick(610);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Welcomed " + res.cow.name + " (Brown Swiss) to the pasture!");
          } else {
            DF.UI.showToast(res.reason);
          }
        }, DF.Economy.getMoney() < cowCfg.buyCowPrice);
      }

      // PHASE7A_DUCKS_POND
      if (selection.type === "zone" && selection.id === "pond") {
        var stP = DF.State.get();
        var dCfg = DF.Data.DUCK_CONFIG;
        if (!stP.pond.shelterBuilt) {
          els.inspectorBody.textContent =
            "Clear spring-fed pond. Build a cedar Duck Shelter (" + dCfg.shelterCost + " Coins) to welcome your first two ducks!";
          addBtn("Build Duck Shelter (" + dCfg.shelterCost + "c)", "btn-gold", function () {
            var res = DF.Animals.buildDuckShelter();
            if (res.ok) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Built Duck Shelter! Puddles & Quackers splashed in!");
            } else {
              DF.UI.showToast(res.reason);
            }
          }, DF.Economy.getMoney() < dCfg.shelterCost);
        } else {
          var duckN = DF.Animals.getDuckCount();
          var pEggs = stP.pond.eggs || 0;
          els.inspectorBody.textContent =
            "Feed: " + Math.round(stP.pond.feed) + "% · Ducks: " + duckN + "/" + dCfg.pondCapacity + " · Duck Eggs in nest: " + pEggs + ".";

          addBtn("Collect Duck Eggs (" + pEggs + ")", "btn-gold", function () {
            var got = DF.Animals.collectDuckEggs();
            DF.Audio.playClick(620);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Collected " + got + " duck egg" + (got === 1 ? "" : "s") + "!");
          }, pEggs === 0);

          addBtn("Feed Ducks (1 bag)", "btn-primary", function () {
            if (DF.Animals.feedDucks()) {
              DF.Audio.playClick(500);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Tossed grain for the ducks!");
            } else {
              DF.UI.showToast("Out of poultry feed! Buy more at Village Market Road.");
            }
          }, stP.inventory.poultryFeed <= 0);

          addBtn("Hatch Duckling", "", function () {
            var res = DF.Animals.hatchDuckling();
            if (res.ok) {
              DF.Audio.playClick(590);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("A duckling named " + res.duck.name + " hatched!");
            } else {
              DF.UI.showToast(res.reason);
            }
          }, false);

          addBtn("Buy Runner Duck (" + dCfg.buyDuckPrice + "c)", "", function () {
            var res = DF.Animals.buyDuck("runner");
            if (res.ok) {
              DF.Audio.playClick(560);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Welcomed " + res.duck.name + " (Indian Runner)!");
            } else {
              DF.UI.showToast(res.reason);
            }
          }, DF.Economy.getMoney() < dCfg.buyDuckPrice);
        }
      } else if (selection.type === "animal" && selection.data.species === "duck") {
        var duckTarget = selection.data;
        var dSell = duckTarget.role === "duckling" ? DF.Data.DUCK_CONFIG.sellDucklingPrice : DF.Data.DUCK_CONFIG.sellDuckPrice;
        addBtn("Sell (+" + dSell + "c)", "", function () {
          var res = DF.Animals.sellDuck(duckTarget.id);
          if (res.ok) {
            DF.Audio.playClick(510);
            DF.UI.refreshHUD();
            DF.UI.hideInspector();
            DF.UI.showToast("Sold " + res.name + " for " + res.price + " Coins.");
          }
        }, false);
      } else if (selection.type === "zone" && selection.id === "market_gate") {
        var dEggs = DF.Economy.getCarriedDuckEggs();
        if (dEggs > 0) {
          var dVal = dEggs * DF.Data.DUCK_CONFIG.duckEggPrice;
          addBtn("Sell Duck Eggs (" + dEggs + " · +" + dVal + "c)", "btn-gold", function () {
            var res = DF.Economy.sellAllDuckEggs();
            if (res.count > 0) {
              DF.Audio.playClick(660);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Sold " + res.count + " duck eggs for " + res.earned + " Coins!");
            }
          }, false);
        }
      }

      // PHASE7B_SHEEP_GOATS
      if (selection.type === "zone" && selection.id === "sheep_pen") {
        var stS = DF.State.get();
        var pCfg = DF.Data.PEN_CONFIG;
        if (!stS.sheepPen.built) {
          els.inspectorBody.textContent =
            "Breezy clover paddock. Build the Sheep & Goat Pen (" + pCfg.buildCost + " Coins) to welcome Woolly the sheep and Nanny the goat!";
          addBtn("Build Pen (" + pCfg.buildCost + "c)", "btn-gold", function () {
            var res = DF.Animals.buildSheepPen();
            if (res.ok) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Built Sheep & Goat Pen! Woolly & Nanny moved in!");
            } else {
              DF.UI.showToast(res.reason);
            }
          }, DF.Economy.getMoney() < pCfg.buildCost);
        } else {
          var rWool = DF.Animals.getReadyWoolCount();
          var rGMilk = DF.Animals.getReadyGoatMilkCount();
          els.inspectorBody.textContent =
            "Hay: " + Math.round(stS.sheepPen.hay) + "% · Animals: " + DF.Animals.getSheepPenCount() + "/" + pCfg.capacity +
            " · Ready Wool: " + rWool + " · Ready Goat Milk: " + rGMilk + ".";

          addBtn("Shear All (" + rWool + ")", "btn-gold", function () {
            var got = DF.Animals.shearAllReadySheep();
            DF.Audio.playClick(620);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Sheared " + got + " fleece" + (got === 1 ? "" : "s") + "!");
          }, rWool === 0);

          addBtn("Milk Goats (" + rGMilk + ")", "btn-gold", function () {
            var got = DF.Animals.milkAllReadyGoats();
            DF.Audio.playClick(600);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Milked " + got + " goat" + (got === 1 ? "" : "s") + "!");
          }, rGMilk === 0);

          addBtn("Feed Pen (1 bale)", "btn-primary", function () {
            if (DF.Animals.feedSheepPen()) {
              DF.Audio.playClick(490);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Filled the sheep & goat hay rack!");
            } else {
              DF.UI.showToast("Out of cattle feed! Buy bales at Village Market Road.");
            }
          }, stS.inventory.cattleFeed <= 0);

          addBtn("Breed Lamb", "", function () {
            var res = DF.Animals.breedPenYoung("sheep");
            if (res.ok) {
              DF.Audio.playClick(580);
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("A lamb named " + res.animal.name + " was born!");
            } else { DF.UI.showToast(res.reason); }
          }, false);

          addBtn("Breed Kid", "", function () {
            var res = DF.Animals.breedPenYoung("goat");
            if (res.ok) {
              DF.Audio.playClick(580);
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("A goat kid named " + res.animal.name + " was born!");
            } else { DF.UI.showToast(res.reason); }
          }, false);

          addBtn("Buy Sheep (" + pCfg.buySheepPrice + "c)", "", function () {
            var res = DF.Animals.buyPenAnimal("sheep");
            if (res.ok) {
              DF.Audio.playClick(560);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Welcomed " + res.animal.name + " (Suffolk Sheep)!");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < pCfg.buySheepPrice);

          addBtn("Buy Goat (" + pCfg.buyGoatPrice + "c)", "", function () {
            var res = DF.Animals.buyPenAnimal("goat");
            if (res.ok) {
              DF.Audio.playClick(560);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Welcomed " + res.animal.name + " (Saanen Goat)!");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < pCfg.buyGoatPrice);
        }
      } else if (selection.type === "animal" && (selection.data.species === "sheep" || selection.data.species === "goat")) {
        var paTarget = selection.data;
        if (paTarget.species === "sheep" && paTarget.role === "sheep") {
          addBtn(paTarget.woolReady ? "Shear Wool" : "Sheared", "btn-gold", function () {
            if (DF.Animals.shearSheep(paTarget)) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Sheared soft wool from " + paTarget.name + "!");
            }
          }, !paTarget.woolReady || paTarget.sick);
        } else if (paTarget.species === "goat" && paTarget.role === "goat") {
          addBtn(paTarget.milkReady ? "Milk Goat" : "Milked", "btn-gold", function () {
            if (DF.Animals.milkGoat(paTarget)) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Collected fresh Goat Milk from " + paTarget.name + "!");
            }
          }, !paTarget.milkReady || paTarget.sick);
        }
        var pSell = (paTarget.role === "lamb" || paTarget.role === "kid") ? DF.Data.PEN_CONFIG.sellYoungPrice : paTarget.species === "sheep" ? DF.Data.PEN_CONFIG.sellSheepPrice : DF.Data.PEN_CONFIG.sellGoatPrice;
        addBtn("Sell (+" + pSell + "c)", "", function () {
          var res = DF.Animals.sellPenAnimal(paTarget.id);
          if (res.ok) {
            DF.Audio.playClick(510);
            DF.UI.refreshHUD();
            DF.UI.hideInspector();
            DF.UI.showToast("Sold " + res.name + " for " + res.price + " Coins.");
          }
        }, false);
      } else if (selection.type === "zone" && selection.id === "market_gate") {
        var wN = DF.Economy.getCarriedWool();
        if (wN > 0) {
          addBtn("Sell Wool (" + wN + " · +" + (wN * DF.Data.PEN_CONFIG.woolPrice) + "c)", "btn-gold", function () {
            var res = DF.Economy.sellAllWool();
            if (res.count > 0) {
              DF.Audio.playClick(660);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Sold " + res.count + " wool for " + res.earned + " Coins!");
            }
          }, false);
        }
        var gmN = DF.Economy.getCarriedGoatMilk();
        if (gmN > 0) {
          addBtn("Sell Goat Milk (" + gmN + " · +" + (gmN * DF.Data.PEN_CONFIG.goatMilkPrice) + "c)", "btn-gold", function () {
            var res = DF.Economy.sellAllGoatMilk();
            if (res.count > 0) {
              DF.Audio.playClick(660);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Sold " + res.count + " goat milk for " + res.earned + " Coins!");
            }
          }, false);
        }
      }

      // PHASE7C_HORSE_RABBITS
      if (selection.type === "zone" && selection.id === "horse_stable") {
        var stSt = DF.State.get();
        var hCost = DF.Data.HORSE_CONFIG.buildCost;
        if (!stSt.stable.built) {
          els.inspectorBody.textContent = "Build the Horse Stable (" + hCost + " Coins) to welcome Chestnut and your wooden market cart.";
          addBtn("Build Stable (" + hCost + "c)", "btn-gold", function () {
            var res = DF.Animals.buildHorseStable();
            if (res.ok) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Built Horse Stable! Welcome Chestnut!");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < hCost);
        } else {
          els.inspectorBody.textContent = "Hay: " + Math.round(stSt.stable.hay) + "% · Cart: " + (stSt.stable.cartHitched ? "Hitched & Ready" : "Parked") + ".";
          addBtn(stSt.stable.riding ? "Dismount Horse" : "Ride Chestnut", "btn-gold", function () {
            var riding = DF.Animals.toggleRideHorse();
            DF.Audio.playClick(560);
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast(riding ? "Mounted Chestnut! Tap anywhere on the farm to ride." : "Dismounted Chestnut.");
          }, false);
          addBtn(stSt.stable.cartHitched ? "Unhitch Cart" : "Hitch Market Cart", "btn-primary", function () {
            var hitched = DF.Animals.toggleHitchCart();
            DF.Audio.playClick(500);
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast(hitched ? "Cart hitched and ready for market runs!" : "Cart parked by the stable.");
          }, false);
          addBtn("Feed Horse (1 bale)", "", function () {
            if (DF.Animals.feedHorse()) {
              DF.Audio.playClick(490);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Filled Chestnut's hay rack!");
            } else { DF.UI.showToast("Out of cattle feed!"); }
          }, stSt.inventory.cattleFeed <= 0);
        }
      } else if (selection.type === "animal" && selection.data.species === "horse") {
        var hTarget = selection.data;
        var isR = DF.State.get().stable.riding;
        addBtn(isR ? "Dismount" : "Ride", "btn-gold", function () {
          var riding = DF.Animals.toggleRideHorse();
          DF.Audio.playClick(560);
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast(riding ? "Mounted Chestnut! Tap anywhere on the farm to ride." : "Dismounted Chestnut.");
        }, false);
        addBtn("Brush (+Trust)", "btn-primary", function () {
          DF.Animals.brushHorse(hTarget);
          DF.Audio.playClick(540);
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Brushed Chestnut's coat! (+Trust & Mood)");
        }, false);
      } else if (selection.type === "zone" && selection.id === "rabbit_hutch") {
        var stR = DF.State.get();
        var rCfg = DF.Data.RABBIT_CONFIG;
        if (!stR.hutch.built) {
          els.inspectorBody.textContent = "Build the Rabbit Hutch (" + rCfg.buildCost + " Coins) to raise pet rabbits for village families.";
          addBtn("Build Hutch (" + rCfg.buildCost + "c)", "btn-gold", function () {
            var res = DF.Animals.buildRabbitHutch();
            if (res.ok) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Built Rabbit Hutch! Clover & Mochi hopped in!");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < rCfg.buildCost);
        } else {
          els.inspectorBody.textContent = "Feed: " + Math.round(stR.hutch.feed) + "% · Clean: " + Math.round(stR.hutch.clean) + "% · Rabbits: " + DF.Animals.getRabbitCount() + "/" + rCfg.capacity + ".";
          addBtn("Feed Rabbits (1 bag)", "btn-primary", function () {
            if (DF.Animals.feedRabbits()) {
              DF.Audio.playClick(490);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Fed the rabbits fresh greens & grain!");
            } else { DF.UI.showToast("Out of poultry feed!"); }
          }, stR.inventory.poultryFeed <= 0);
          addBtn("Clean Hutch", "", function () {
            DF.Animals.cleanHutch();
            DF.Audio.playClick(430);
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Refreshed the rabbit hutch bedding.");
          }, false);
          addBtn("Breed Baby Kit", "btn-gold", function () {
            var res = DF.Animals.breedRabbitKit();
            if (res.ok) {
              DF.Audio.playClick(600);
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("A baby kit named " + res.rabbit.name + " was born!");
            } else { DF.UI.showToast(res.reason); }
          }, false);
        }
      } else if (selection.type === "animal" && selection.data.species === "rabbit") {
        var rTarget = selection.data;
        var adoptVal = rTarget.role === "kit" ? DF.Data.RABBIT_CONFIG.adoptKitPrice : DF.Data.RABBIT_CONFIG.adoptAdultPrice;
        addBtn("Adopt Out as Pet (+" + adoptVal + "c)", "btn-gold", function () {
          var res = DF.Animals.adoptOutRabbit(rTarget.id);
          if (res.ok) {
            DF.Audio.playClick(640);
            DF.UI.refreshHUD();
            DF.UI.hideInspector();
            DF.UI.showToast(res.name + " was adopted by a village family! (+" + res.price + "c)");
          }
        }, false);
      }

      // PHASE7D_BEES_HIVES
      if (selection.type === "zone" && selection.id === "apiary") {
        var stA = DF.State.get();
        var bCfg = DF.Data.BEE_CONFIG;
        if (!stA.apiary.built) {
          els.inspectorBody.textContent = "Build the Apiary (" + bCfg.buildCost + " Coins) to place your first beehive. Bees make golden honey and boost nearby crop & orchard yields by +25%!";
          addBtn("Build Apiary (" + bCfg.buildCost + "c)", "btn-gold", function () {
            var res = DF.Animals.buildApiary();
            if (res.ok) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Built Apiary! Honeybees are buzzing!");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < bCfg.buildCost);
        } else {
          var bonusPct = Math.round((bCfg.basePollinationBonus + (stA.apiary.hives - 1) * bCfg.perExtraHiveBonus) * 100);
          els.inspectorBody.textContent =
            "Hives: " + stA.apiary.hives + "/" + bCfg.maxHives + " · Care: " + Math.round(stA.apiary.care) +
            "% · Ready Honey: " + stA.apiary.honey + " · Pollination Bonus: +" + bonusPct + "%.";

          addBtn("Harvest Honey (" + stA.apiary.honey + ")", "btn-gold", function () {
            var got = DF.Animals.harvestHoney();
            DF.Audio.playClick(640);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Harvested " + got + " jar" + (got === 1 ? "" : "s") + " of golden honey!");
          }, stA.apiary.honey === 0);

          addBtn("Tend Hives", "btn-primary", function () {
            DF.Animals.tendApiary();
            DF.Audio.playAnimal("bee");
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Checked frames and tended the hives.");
          }, false);

          if (stA.apiary.hives < bCfg.maxHives) {
            addBtn("Add Beehive (" + bCfg.extraHiveCost + "c)", "", function () {
              var res = DF.Animals.addBeehive();
              if (res.ok) {
                DF.Audio.playClick(580);
                DF.UI.refreshHUD();
                DF.UI.showInspector(DF.State.get().selection);
                DF.UI.showToast("Added Beehive #" + res.hives + "! (+5% Pollination)");
              } else { DF.UI.showToast(res.reason); }
            }, DF.Economy.getMoney() < bCfg.extraHiveCost);
          }
        }
      } else if (selection.type === "zone" && selection.id === "market_gate") {
        var hN = DF.Economy.getCarriedHoney();
        if (hN > 0) {
          addBtn("Sell Honey (" + hN + " · +" + (hN * DF.Data.BEE_CONFIG.honeyPrice) + "c)", "btn-gold", function () {
            var res = DF.Economy.sellAllHoney();
            if (res.count > 0) {
              DF.Audio.playClick(660);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Sold " + res.count + " jars of honey for " + res.earned + " Coins!");
            }
          }, false);
        }
      }

      // PHASE8_HAY_CYCLE
      if (selection.type === "zone" && selection.id === "meadow") {
        var stM = DF.State.get();
        var m = stM.meadow;
        var hayStk = stM.inventory.hayBales || 0;
        var stageDesc = m.stage === "ready" ? "Lush grass ready to mow."
          : m.stage === "mowed" ? "Freshly mowed — turn it so it dries faster (" + Math.round(m.progress) + "%)."
          : m.stage === "turned" ? "Turned and drying in the sun (" + Math.round(m.progress) + "%)."
          : m.stage === "dry" ? "Golden and dry — ready to bale!"
          : m.stage === "baled" ? m.balesOnField + " hay bales ready to stack into the barn."
          : m.stage === "spoiled" ? "Rain spoiled the cut hay — clear it to regrow."
          : "Regrowing meadow grass (" + Math.round(m.progress) + "%).";
        els.inspectorBody.textContent = stageDesc + " Stacked Winter Hay: " + hayStk + "/" + DF.Data.HAY_CONFIG.maxHayStack + ".";

        if (m.stage === "ready") {
          addBtn("Mow Meadow", "btn-primary", function () {
            if (DF.Crops.mowMeadow()) {
              DF.Audio.playClick(460);
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Mowed the meadow into fresh windrows!");
            }
          }, false);
        } else if (m.stage === "mowed") {
          addBtn("Turn Hay (Dry Faster)", "btn-primary", function () {
            if (DF.Crops.turnHay()) {
              DF.Audio.playClick(500);
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Turned the hay — drying rapidly!");
            }
          }, false);
        } else if (m.stage === "dry") {
          addBtn("Bale Dry Hay", "btn-gold", function () {
            if (DF.Crops.baleHay()) {
              DF.Audio.playClick(560);
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Rolled 4 golden hay bales!");
            }
          }, false);
        } else if (m.stage === "baled") {
          addBtn("Stack Bales to Barn (+" + m.balesOnField + ")", "btn-gold", function () {
            var got = DF.Crops.stackHay();
            if (got > 0) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Stacked " + got + " hay bales by the barn!");
            } else {
              DF.UI.showToast("Barn haystack is full! Sell surplus hay at the market.");
            }
          }, false);
        } else if (m.stage === "spoiled") {
          addBtn("Clear Spoiled Hay", "", function () {
            DF.Crops.clearSpoiledHay();
            DF.Audio.playClick(420);
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Cleared spoiled hay — meadow is regrowing.");
          }, false);
        }

        if (hayStk > 0) {
          addBtn("Use 1 Hay → Cattle Feed", "", function () {
            if (DF.Crops.useHayAsFeed()) {
              DF.Audio.playClick(520);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Moved 1 hay bale to Cattle Feed!");
            }
          }, false);
        }
      } else if (selection.type === "zone" && selection.id === "market_gate") {
        var hb = DF.Economy.getCarriedHayBales();
        if (hb > 0) {
          addBtn("Sell Surplus Hay (" + hb + " · +" + (hb * DF.Data.HAY_CONFIG.hayBalePrice) + "c)", "btn-gold", function () {
            var res = DF.Economy.sellAllHayBales();
            if (res.count > 0) {
              DF.Audio.playClick(660);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Sold " + res.count + " hay bales for " + res.earned + " Coins!");
            }
          }, false);
        }
      }

      // PHASE9A_FIELD_CROPS
      if (selection.type === "plot") {
        var pl = selection.data;
        var pSpec = pl.cropId ? DF.Data.CROPS[pl.cropId] : null;
        els.inspectorSub.textContent = "Soil · " + (pSpec ? pSpec.name + " (Stage " + (pl.stage + 1) + "/4)" : pl.state.toUpperCase());
        els.inspectorBody.textContent =
          "Moisture: " + Math.round(pl.moisture) + "% · Fertility: " + Math.round(pl.fertility) + "%" +
          (pl.weeds ? " · Weedy!" : "") + (pl.lastFamily ? " · Last family: " + pl.lastFamily : "") + ".";
      } else if (selection.type === "zone" && selection.id === "silo") {
        var hSum = DF.Economy.getHarvestSummary();
        els.inspectorBody.textContent = "Stored Harvest: " + hSum.count + " crops · Compost: " + (DF.State.get().inventory.compost || 0) + ". Mill grain into poultry feed or alfalfa into cattle feed.";
        addBtn("Mill Grain → +2 Poultry Feed", "btn-primary", function () {
          if (DF.Crops.convertGrainToPoultryFeed()) {
            DF.Audio.playClick(540);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Milled 1 grain into 2 bags of Poultry Feed!");
          } else { DF.UI.showToast("Harvest wheat, corn, oats, or barley first!"); }
        }, false);
        addBtn("Pack Alfalfa → +2 Cattle Feed", "btn-primary", function () {
          if (DF.Crops.convertAlfalfaToCattleFeed()) {
            DF.Audio.playClick(540);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Packed 1 alfalfa into 2 bales of Cattle Feed!");
          } else { DF.UI.showToast("Harvest alfalfa first!"); }
        }, false);
        addBtn("Collect Farm Compost (+3)", "", function () {
          DF.Crops.collectFarmCompost();
          DF.Audio.playClick(480);
          DF.UI.showInspector(DF.State.get().selection);
          DF.UI.showToast("Collected 3 bags of rich farm compost!");
        }, false);
      } else if (selection.type === "zone" && selection.id === "market_gate") {
        var mSum = DF.Economy.getHarvestSummary();
        if (mSum.count > 0) {
          addBtn("Sell All Crops (" + mSum.count + " · +" + mSum.value + "c)", "btn-gold", function () {
            var res = DF.Economy.sellAllHarvest();
            if (res.count > 0) {
              DF.Audio.playClick(660);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Sold " + res.count + " crops for " + res.earned + " Coins!");
            }
          }, false);
        }
        var selS = DF.State.get().selectedSeed || "wheat";
        var sSpec = DF.Data.CROPS[selS];
        if (sSpec && !sSpec.isOrchard) {
          var packCost = sSpec.seedCost * 5;
          addBtn("Buy 5 " + sSpec.name + " Seeds (" + packCost + "c)", "btn-primary", function () {
            if (DF.Crops.buySeedPack(selS, 5)) {
              DF.Audio.playClick(540);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Bought 5 " + sSpec.name + " seeds!");
            } else { DF.UI.showToast("Need " + packCost + " Coins."); }
          }, DF.Economy.getMoney() < packCost);
        }
      }

      // PHASE9B_ORCHARDS_THREATS
      if (selection.type === "plot" && selection.data.threat) {
        els.inspectorBody.textContent += " Active threat: " + selection.data.threat.toUpperCase() + " — use the Protect tool to clear!";
      } else if (selection.type === "zone" && selection.id === "orchard") {
        var trees = DF.State.get().orchard.trees;
        var plantedN = 0;
        for (var ot = 0; ot < trees.length; ot++) if (trees[ot].cropId) plantedN++;
        var ripeN = DF.Crops.getRipeOrchardCount();
        els.inspectorBody.textContent = "Trees planted: " + plantedN + "/12 · Ripe fruiting trees: " + ripeN + ". Bees from the Apiary boost orchard yields!";
        addBtn("Harvest Ripe Fruit (" + ripeN + ")", "btn-gold", function () {
          var got = DF.Crops.harvestAllOrchard();
          if (got > 0) {
            DF.Audio.playClick(640);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Harvested " + got + " baskets of orchard fruit!");
          }
        }, ripeN === 0);
        addBtn("Plant Apple Sapling (28c)", "btn-primary", function () {
          var res = DF.Crops.plantOrchardTree("apple");
          if (res.ok) {
            DF.Audio.playClick(540);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Planted an Apple sapling!");
          } else { DF.UI.showToast(res.reason); }
        }, DF.Economy.getMoney() < 28);
        addBtn("Plant Pear Sapling (30c)", "btn-primary", function () {
          var res = DF.Crops.plantOrchardTree("pear");
          if (res.ok) {
            DF.Audio.playClick(540);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Planted a Pear sapling!");
          } else { DF.UI.showToast(res.reason); }
        }, DF.Economy.getMoney() < 30);
      } else if (selection.type === "zone" && selection.id === "cellar") {
        var cLvl = DF.State.get().storage.cellarLevel;
        var cCap = DF.Crops.getStorageCapacity("cellar");
        var uCfg = DF.Data.STORAGE_UPGRADES;
        els.inspectorBody.textContent = "Root Cellar Level " + cLvl + "/" + uCfg.maxLevel + " (Capacity: " + cCap + "). Save seeds from your best harvests or expand cool storage.";
        addBtn("Save 3 Seeds from 1 Crop", "btn-primary", function () {
          var res = DF.Crops.saveSeedsFromHarvest();
          if (res.ok) {
            DF.Audio.playClick(580);
            DF.UI.refreshHUD();
            DF.UI.showToast("Saved 3 " + res.name + " seeds!");
          } else { DF.UI.showToast(res.reason); }
        }, false);
        if (cLvl < uCfg.maxLevel) {
          var cCost = uCfg.levelCosts[cLvl];
          addBtn("Upgrade Cellar (" + cCost + "c)", "btn-gold", function () {
            var res = DF.Crops.upgradeStorage("cellar");
            if (res.ok) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Root Cellar upgraded to Level " + res.level + "!");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < cCost);
        }
      } else if (selection.type === "zone" && selection.id === "silo") {
        var sLvl = DF.State.get().storage.siloLevel;
        var sCfg = DF.Data.STORAGE_UPGRADES;
        if (sLvl < sCfg.maxLevel) {
          var sCost = sCfg.levelCosts[sLvl];
          addBtn("Upgrade Silo Lv." + (sLvl + 1) + " (" + sCost + "c)", "btn-gold", function () {
            var res = DF.Crops.upgradeStorage("silo");
            if (res.ok) {
              DF.Audio.playClick(620);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Grain Silo upgraded to Level " + res.level + "!");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < sCost);
        }
      } else if (selection.type === "zone" && selection.id === "crops") {
        var fp = DF.State.get().fieldProtections;
        var fCfg = DF.Data.FIELD_PROTECTIONS;
        if (!fp.scarecrow) {
          addBtn("Build Scarecrow (" + fCfg.scarecrowCost + "c)", "btn-gold", function () {
            var res = DF.Crops.buildScarecrow();
            if (res.ok) {
              DF.Audio.playClick(600);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Built Scarecrow! Birds will stay away from crops.");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < fCfg.scarecrowCost);
        }
        if (!fp.frostCloth) {
          addBtn("Buy Frost Cloths (" + fCfg.frostClothCost + "c)", "btn-primary", function () {
            var res = DF.Crops.buyFrostCloth();
            if (res.ok) {
              DF.Audio.playClick(560);
              DF.UI.refreshHUD();
              DF.UI.showInspector(DF.State.get().selection);
              DF.UI.showToast("Frost Cloths ready to protect crops from cold snaps!");
            } else { DF.UI.showToast(res.reason); }
          }, DF.Economy.getMoney() < fCfg.frostClothCost);
        }
      } else if (selection.type === "zone" && selection.id === "market_gate") {
        var rSeeds = DF.State.get().rareSeeds || 0;
        if (rSeeds > 0) {
          var rVal = rSeeds * DF.Data.FIELD_PROTECTIONS.rareSeedSellPrice;
          addBtn("Sell Rare Seeds (" + rSeeds + " · +" + rVal + "c)", "btn-gold", function () {
            DF.State.get().rareSeeds = 0;
            DF.Economy.addMoney(rVal);
            DF.Audio.playClick(680);
            DF.UI.refreshHUD();
            DF.UI.showInspector(DF.State.get().selection);
            DF.UI.showToast("Sold " + rSeeds + " Rare Heirloom Seeds for " + rVal + " Coins!");
          }, false);
        }
      }

      // PHASE10_DAY_WEATHER_FINANCE
      if (selection.type === "zone" && selection.id === "farmhouse") {
        var fin = DF.State.get().finance;
        els.inspectorBody.textContent =
          "Today's Income: +" + Math.round(fin.todayIncome) + "c · Expenses: -" + Math.round(fin.todayExpense) + "c. Rest for the night to start a fresh morning.";
        addBtn("Sleep to Next Morning", "btn-gold", function () {
          DF.Audio.playClick(520);
          DF.UI.hideInspector();
          DF.Weather.advanceDay();
        }, false);
      }

      // PHASE12_FULL_MARKET_LEDGER
      if (selection.type === "zone" && selection.id === "market_gate") {
        addBtn("Open Full Market & Ledger", "btn-gold", function () {
          DF.Audio.playClick(560);
          DF.UI.openMarketModal("sell");
        }, false);
      }

      // PHASE13_DAIRY_KITCHEN
      if (selection.type === "zone" && (selection.id === "farmhouse" || selection.id === "barn" || selection.id === "cellar")) {
        var cSum = DF.Economy.getCraftedSummary();
        addBtn("Dairy & Kitchen" + (cSum.count > 0 ? " (" + cSum.count + ")" : ""), "btn-primary", function () {
          DF.Audio.playClick(540);
          DF.UI.openKitchenModal();
        }, false);
      }

      // PHASE14_BUILDINGS_UPGRADES
      if (selection.type === "zone" && selection.id === "farmhouse") {
        addBtn("Repairs & Upgrades", "btn-primary", function () {
          DF.Audio.playClick(540);
          DF.UI.openUpgradesModal();
        }, false);
      } else if (selection.type === "zone" && selection.id === "crops") {
        if (DF.State.get().upgrades && DF.State.get().upgrades.tractor) {
          addBtn("Tractor: Plough All", "btn-primary", function () {
            var n = DF.Crops.tractorPloughAll();
            DF.Audio.playClick(500);
            DF.UI.showToast(n > 0 ? "Tractor ploughed " + n + " plots!" : "No fallow plots to plough.");
          }, false);
          addBtn("Tractor: Harvest All", "btn-gold", function () {
            var n = DF.Crops.tractorHarvestAll();
            DF.Audio.playClick(640);
            DF.UI.refreshHUD();
            DF.UI.showToast(n > 0 ? "Tractor harvested " + n + " crops!" : "No ripe crops ready yet.");
          }, false);
        }
      }

      // PHASE15_VILLAGERS_STORY
      if (selection.type === "zone" && selection.id === "farmhouse") {
        addBtn("Village & Story", "", function () {
          DF.Audio.playClick(540);
          DF.UI.openVillageModal();
        }, false);
      }

      // PHASE16_DOG_EVENTS_FAIRS
      if (selection.type === "animal" && selection.data.species === "dog") {
        addBtn("Patrol Fields (Shoo Birds)", "btn-gold", function () {
          var cleared = DF.Animals.dogPatrolFields();
          DF.Audio.playClick(600);
          DF.UI.showToast(cleared > 0 ? "Scout barked and chased birds off " + cleared + " plots!" : "Scout patrolled the fields — all clear!");
        }, false);
      }

      // INTERACTIVE_TUTORIAL_V3
      if (DF.UI.checkTutorialInteraction) {
        if (selection.type === "zone") DF.UI.checkTutorialInteraction("zone", selection.id);
        else if (selection.type === "animal" && selection.data) DF.UI.checkTutorialInteraction("species", selection.data.species);
      }

      // ANCHOR: ui_inspector_render
      els.inspector.classList.remove("hidden");
    },

    hideInspector: function () {
      els.inspector.classList.add("hidden");
    },

    // PHASE20_POLISH_BALANCE
    showToast: function (message) {
      while (els.toasts.children.length >= 3) {
        els.toasts.removeChild(els.toasts.firstChild);
      }
      var toast = document.createElement("div");
      toast.className = "toast";
      toast.textContent = message;
      els.toasts.appendChild(toast);

      window.setTimeout(function () {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 2200);
    },

    // PHASE10_DAY_WEATHER_FINANCE
    showDaySummary: function (summary) {
      if (!els.summaryModal || !summary) return;
      els.summaryTitle.textContent = summary.season + " · Day " + summary.day + " Complete";
      els.summarySub.textContent = "Daily Financial Summary";
      var sign = summary.profit >= 0 ? "+" : "";
      els.summaryRows.innerHTML =
        "<div class=\"summary-row\"><span>Income</span><span>+" + summary.income + " Coins</span></div>" +
        "<div class=\"summary-row\"><span>Expenses</span><span>-" + summary.expense + " Coins</span></div>" +
        "<div class=\"summary-row total\"><span>Net Profit</span><span>" + sign + summary.profit + " Coins</span></div>" +
        "<div class=\"summary-row\"><span>Farm Balance</span><span>" + summary.balance + " Coins</span></div>";
      els.summaryWeather.textContent = summary.weatherNote || "";
      els.summaryModal.classList.remove("hidden");
    },

    hideDaySummary: function () {
      if (els.summaryModal) {
        els.summaryModal.classList.add("hidden");
      }
    },

    // PHASE12_FULL_MARKET_LEDGER
    openMarketModal: function (tab) {
      if (!els.marketModal) return;
      if (tab) this._marketTab = tab;
      this.renderMarketModal();
      els.marketModal.classList.remove("hidden");
    },

    closeMarketModal: function () {
      if (els.marketModal) {
        els.marketModal.classList.add("hidden");
      }
    },

    renderMarketModal: function () {
      if (!els.marketTabBody) return;
      var tab = this._marketTab || "sell";
      for (var i = 0; i < els.marketTabs.length; i++) {
        els.marketTabs[i].classList.toggle("active", els.marketTabs[i].getAttribute("data-tab") === tab);
      }
      els.marketTabBody.innerHTML = "";

      var makeCard = function (html, btnLabel, btnCls, onClick, disabled) {
        var card = document.createElement("div");
        card.className = "market-card";
        var info = document.createElement("div");
        info.className = "market-card-info";
        info.innerHTML = html;
        card.appendChild(info);
        if (btnLabel) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "hud-btn" + (btnCls ? " " + btnCls : "");
          b.textContent = btnLabel;
          if (disabled) b.disabled = true;
          b.addEventListener("click", onClick);
          card.appendChild(b);
        }
        els.marketTabBody.appendChild(card);
      };

      if (tab === "sell") {
        var sum = DF.Economy.getAllSellableSummary();
        var season = DF.Weather.getSeasonName();
        var cM = Math.round(DF.Economy.getSeasonalMultiplier("crops") * 100);
        var dM = Math.round(DF.Economy.getSeasonalMultiplier("dairy") * 100);
        var wM = Math.round(DF.Economy.getSeasonalMultiplier("wool") * 100);
        var hM = Math.round(DF.Economy.getSeasonalMultiplier("honey") * 100);
        makeCard(
          "<strong>" + season + " Market Rates</strong><br>" +
          "Crops: " + cM + "% · Dairy/Eggs: " + dM + "% · Wool: " + wM + "% · Honey: " + hM + "%" +
          (sum.cartBonus ? "<br><span class=\"market-badge\">Horse Cart Hitched (+15% Bonus!)</span>" : "<br>Tip: Hitch Chestnut's cart at the Stable for +15% sales!"),
          null
        );
        makeCard(
          "<strong>Bulk Farm Sale</strong><br>All Eggs, Milk, Wool, Honey, Hay, Crops &amp; Kitchen Goods (" + sum.totalCount + " items)",
          "Sell All (+" + sum.totalValue + "c)",
          "btn-gold",
          function () {
            var res = DF.Economy.sellAllFarmGoods();
            if (res.count > 0) {
              DF.Audio.playClick(680);
              DF.UI.refreshHUD();
              DF.UI.renderMarketModal();
              DF.UI.showToast("Sold " + res.count + " goods for " + res.earned + " Coins" + (res.cartBonus ? " (incl. +15% Cart Bonus)!" : "!"));
            }
          },
          sum.totalCount === 0
        );
      } else if (tab === "orders") {
        var orders = (DF.State.get().market && DF.State.get().market.orders) || [];
        for (var oi = 0; oi < orders.length; oi++) {
          (function (ord) {
            var ready = DF.Economy.canFulfillOrder(ord);
            var pay = Math.round(ord.reward * DF.Economy.getCartMultiplier());
            makeCard(
              "<strong>" + ord.title + "</strong><br>Needs " + ord.qty + " " + ord.label,
              "Deliver (+" + pay + "c)",
              "btn-gold",
              function () {
                var res = DF.Economy.fulfillOrder(ord.id);
                if (res.ok) {
                  DF.Audio.playClick(680);
                  DF.UI.refreshHUD();
                  DF.UI.renderMarketModal();
                  DF.UI.showToast("Fulfilled " + res.title + " order for +" + res.earned + " Coins!");
                }
              },
              !ready
            );
          })(orders[oi]);
        }
        var jobs = [
          { name: "Mend Market Lane", pay: 12 },
          { name: "Stack Village Firewood", pay: 14 },
          { name: "Deliver Village Mail", pay: 15 }
        ];
        for (var ji = 0; ji < jobs.length; ji++) {
          (function (job) {
            makeCard(
              "<strong>Odd Job: " + job.name + "</strong><br>Free village chore — always available",
              "Do Job (+" + job.pay + "c)",
              "btn-primary",
              function () {
                DF.Economy.doNamedOddJob(job.pay);
                DF.Audio.playClick(580);
                DF.UI.refreshHUD();
                DF.UI.renderMarketModal();
                DF.UI.showToast(job.name + " complete! +" + job.pay + " Coins.");
              },
              false
            );
          })(jobs[ji]);
        }
      } else {
        var fin = DF.State.get().finance;
        var tInc = Math.round(fin.todayIncome || 0);
        var tExp = Math.round(fin.todayExpense || 0);
        var tProf = tInc - tExp;
        makeCard(
          "<strong>Today (" + DF.Weather.getSeasonName() + " Day " + DF.State.get().time.day + ")</strong><br>" +
          "Income: +" + tInc + "c · Expenses: -" + tExp + "c · Net: " + (tProf >= 0 ? "+" : "") + tProf + "c",
          null
        );
        if (!fin.history || fin.history.length === 0) {
          makeCard("No past days recorded yet. Sleep at the Farmhouse to close your first day!", null);
        } else {
          for (var hi = 0; hi < fin.history.length; hi++) {
            var row = fin.history[hi];
            makeCard(
              "<strong>" + row.season + " · Day " + row.day + "</strong><br>" +
              "+" + row.income + "c in · -" + row.expense + "c out · Net " + (row.profit >= 0 ? "+" : "") + row.profit + "c (Bal: " + row.balance + "c)",
              null
            );
          }
        }
      }
    },

    // PHASE13_DAIRY_KITCHEN
    openKitchenModal: function () {
      if (!els.kitchenModal) return;
      this.renderKitchenModal();
      els.kitchenModal.classList.remove("hidden");
    },

    closeKitchenModal: function () {
      if (els.kitchenModal) {
        els.kitchenModal.classList.add("hidden");
      }
    },

    renderKitchenModal: function () {
      if (!els.kitchenBody) return;
      els.kitchenBody.innerHTML = "";
      var crafted = DF.State.get().inventory.crafted || {};
      var list = DF.Data.RECIPES || [];
      for (var i = 0; i < list.length; i++) {
        (function (rec) {
          var ready = DF.Economy.canCraftRecipe(rec);
          var owned = crafted[rec.id] || 0;
          var card = document.createElement("div");
          card.className = "market-card";
          var info = document.createElement("div");
          info.className = "market-card-info";
          info.innerHTML =
            "<strong>" + rec.name + "</strong> <span class=\"market-badge\">" + rec.category + "</span><br>" +
            "Needs: " + rec.desc + " · Value: " + rec.sellPrice + "c · Owned: " + owned;
          card.appendChild(info);
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "hud-btn btn-gold";
          btn.textContent = "Craft";
          if (!ready) btn.disabled = true;
          btn.addEventListener("click", function () {
            var res = DF.Economy.craftRecipe(rec.id);
            if (res.ok) {
              DF.Audio.playClick(640);
              DF.UI.refreshHUD();
              DF.UI.renderKitchenModal();
              DF.UI.showToast("Crafted " + res.name + "! (Worth " + res.sellPrice + "c)");
            }
          });
          card.appendChild(btn);
          els.kitchenBody.appendChild(card);
        })(list[i]);
      }
    },

    // PHASE14_BUILDINGS_UPGRADES
    openUpgradesModal: function () {
      if (!els.upgradesModal) return;
      this.renderUpgradesModal();
      els.upgradesModal.classList.remove("hidden");
    },

    closeUpgradesModal: function () {
      if (els.upgradesModal) {
        els.upgradesModal.classList.add("hidden");
      }
    },

    renderUpgradesModal: function () {
      if (!els.upgradesBody) return;
      els.upgradesBody.innerHTML = "";
      var upg = DF.State.get().upgrades || {};
      var list = DF.Data.UPGRADES || [];
      var coins = DF.Economy.getMoney();
      for (var i = 0; i < list.length; i++) {
        (function (item) {
          var owned = !!upg[item.id];
          var card = document.createElement("div");
          card.className = "market-card";
          var info = document.createElement("div");
          info.className = "market-card-info";
          info.innerHTML =
            "<strong>" + item.name + "</strong> <span class=\"market-badge\">" + item.category + "</span><br>" + item.desc;
          card.appendChild(info);
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "hud-btn " + (owned ? "" : "btn-gold");
          btn.textContent = owned ? "Owned" : "Buy (" + item.cost + "c)";
          if (owned || coins < item.cost) btn.disabled = true;
          btn.addEventListener("click", function () {
            var res = DF.Economy.buyUpgrade(item.id);
            if (res.ok) {
              DF.Audio.playClick(660);
              DF.UI.refreshHUD();
              DF.UI.renderUpgradesModal();
              DF.UI.showToast("Completed: " + res.name + "!");
            } else {
              DF.UI.showToast(res.reason);
            }
          });
          card.appendChild(btn);
          els.upgradesBody.appendChild(card);
        })(list[i]);
      }
    },

    // PHASE15_VILLAGERS_STORY
    openVillageModal: function () {
      if (!els.villageModal) return;
      this.renderVillageModal();
      els.villageModal.classList.remove("hidden");
    },

    closeVillageModal: function () {
      if (els.villageModal) {
        els.villageModal.classList.add("hidden");
      }
    },

    renderVillageModal: function () {
      if (!els.villageBody) return;
      els.villageBody.innerHTML = "";
      var st = DF.State.get();
      var story = st.story || { claimedChapters: {}, friendship: {}, completedRequests: {} };

      // PHASE16_DOG_EVENTS_FAIRS: Seasonal Fair Card
      var fCfg = DF.Data.FAIR_CONFIG;
      var curS = DF.Weather.getSeasonName();
      var fairKey = st.time.year + "_" + curS;
      var fairName = fCfg.names[curS] || "Seasonal Fair";
      var fairScore = DF.Economy.getFairScore();
      var fairEntered = st.fairs && st.fairs.entered[fairKey];
      var isFairDay = st.time.day === fCfg.fairDay;
      var fCard = document.createElement("div");
      fCard.className = "market-card";
      var fInfo = document.createElement("div");
      fInfo.className = "market-card-info";
      fInfo.innerHTML =
        "<strong>" + fairName + "</strong> <span class=\"market-badge\">Blue Ribbons: " + ((st.fairs && st.fairs.ribbons) || 0) + "</span><br>" +
        (fairEntered ? "Result: " + fairEntered : "Farm Showcase Score: " + fairScore + "/100 · Held on Day " + fCfg.fairDay + " of " + curS + ".");
      fCard.appendChild(fInfo);
      if (!fairEntered) {
        var fBtn = document.createElement("button");
        fBtn.type = "button";
        fBtn.className = "hud-btn btn-gold";
        fBtn.textContent = isFairDay ? "Enter Fair!" : "Day " + fCfg.fairDay + " Only";
        if (!isFairDay) fBtn.disabled = true;
        fBtn.addEventListener("click", function () {
          var res = DF.Economy.enterSeasonalFair();
          if (res.ok) {
            DF.Audio.playClick(700);
            DF.UI.refreshHUD();
            DF.UI.renderVillageModal();
            DF.UI.showToast(res.fairName + ": " + res.label + " (+" + res.reward + " Coins!)");
          } else { DF.UI.showToast(res.reason); }
        });
        fCard.appendChild(fBtn);
      }
      els.villageBody.appendChild(fCard);

      // 1. Restoration Story Chapters
      var chs = DF.Data.STORY_CHAPTERS || [];
      for (var c = 0; c < chs.length; c++) {
        (function (ch) {
          var claimed = !!story.claimedChapters[ch.id];
          var ready = !claimed && DF.Economy.isStoryChapterReady(ch.id);
          var card = document.createElement("div");
          card.className = "market-card";
          var info = document.createElement("div");
          info.className = "market-card-info";
          info.innerHTML =
            "<strong>" + ch.title + "</strong>" + (claimed ? " <span class=\"market-badge\">Complete</span>" : "") + "<br>" +
            (claimed ? ch.note : ch.goal + " (Reward: +" + ch.reward + "c)");
          card.appendChild(info);
          if (!claimed) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "hud-btn btn-gold";
            btn.textContent = ready ? "Claim +" + ch.reward + "c" : "In Progress";
            if (!ready) btn.disabled = true;
            btn.addEventListener("click", function () {
              var res = DF.Economy.claimStoryChapter(ch.id);
              if (res.ok) {
                DF.Audio.playClick(680);
                DF.UI.refreshHUD();
                DF.UI.renderVillageModal();
                DF.UI.showToast(res.title + " complete! +" + res.reward + " Coins!");
              }
            });
            card.appendChild(btn);
          }
          els.villageBody.appendChild(card);
        })(chs[c]);
      }

      // 2. Dawnfield Villagers & Requests
      var vils = DF.Data.VILLAGERS || [];
      for (var i = 0; i < vils.length; i++) {
        (function (v) {
          var hearts = story.friendship[v.id] || 1;
          var done = !!story.completedRequests[v.id];
          var canDo = !done && DF.Economy.canFulfillVillagerRequest(v);
          var heartStr = "";
          for (var h = 0; h < 5; h++) heartStr += h < hearts ? "♥" : "♡";
          var card = document.createElement("div");
          card.className = "market-card";
          var info = document.createElement("div");
          info.className = "market-card-info";
          info.innerHTML =
            "<strong>" + v.name + "</strong> · " + v.role + " <span class=\"market-badge\">" + heartStr + "</span><br>" +
            "\"" + v.story + "\"<br>" +
            (done ? "Request fulfilled — thank you!" : "Request: " + v.reqLabel + " (+" + v.reward + "c)");
          card.appendChild(info);
          if (!done) {
            var rBtn = document.createElement("button");
            rBtn.type = "button";
            rBtn.className = "hud-btn btn-gold";
            rBtn.textContent = "Give (+" + v.reward + "c)";
            if (!canDo) rBtn.disabled = true;
            rBtn.addEventListener("click", function () {
              var res = DF.Economy.fulfillVillagerRequest(v.id);
              if (res.ok) {
                DF.Audio.playClick(680);
                DF.UI.refreshHUD();
                DF.UI.renderVillageModal();
                DF.UI.showToast(res.name + " is thrilled! +" + res.reward + " Coins & +2 Friendship!");
              }
            });
            card.appendChild(rBtn);
          }
          els.villageBody.appendChild(card);
        })(vils[i]);
      }
    },

    // PHASE18_SAVE_TUTORIAL
    openSaveModal: function () {
      if (!els.saveModal) return;
      if (els.saveJsonBox) els.saveJsonBox.value = DF.State.exportSaveJSON();
      els.saveModal.classList.remove("hidden");
    },

    closeSaveModal: function () {
      if (els.saveModal) els.saveModal.classList.add("hidden");
    },

    // INTERACTIVE_TUTORIAL_V3
    _tutorialSteps: [
      {
        title: "1. Welcome & Controls",
        body: "Drag to pan, scroll or pinch to zoom, and tap/click any building, animal, or plot to inspect it. Press F (or Fullscreen at top-right) for distraction-free play.",
        x: 1160, y: 380,
        task: "Tip: Use Focus Here anytime to re-center on the glowing ring."
      },
      {
        title: "2. Grandparents' Farmhouse",
        body: "Click/tap the Farmhouse under the glowing ring. Inside its bottom card, click Sleep to Next Morning, Dairy & Kitchen (butter/cheese/baking), or Repairs & Upgrades.",
        x: 1160, y: 380,
        expectZone: "farmhouse",
        task: "Try it: Click/tap the Farmhouse on the map."
      },
      {
        title: "3. Hen Coop & Poultry",
        body: "Click/tap the Hen Coop to open its card. Click Collect Eggs, Feed Hens, Refill Water, Clean Straw, or Hatch Chick (needs Barnaby the rooster).",
        x: 1600, y: 420,
        expectZone: "coop",
        task: "Try it: Click/tap the Hen Coop on the map."
      },
      {
        title: "4. Dairy Barn & Cattle",
        body: "Click/tap the red Dairy Barn to Milk Cows, Stock Hay, Lay Bedding, or Breed Calf. Click any cow directly and press Brush (+Trust) to upgrade milk to Rich & Artisan!",
        x: 580, y: 455,
        expectZone: "barn",
        task: "Try it: Click/tap the Dairy Barn on the map."
      },
      {
        title: "5. Main Crop Fields (Drag-to-Work)",
        body: "Look at the highlighted Field Toolbar at the bottom. 1) Click Plough, then press & drag across brown plots. 2) Pick a ★ in-season seed in the dropdown, click Sow, and drag. 3) Click Water and drag! Switch back to Pan to move the map. Tap the field border to buy a Scarecrow or Frost Cloths.",
        x: 1180, y: 940,
        highlight: "#field-toolbar",
        expectTool: "plough",
        task: "Try it: Click Plough in the bottom toolbar, then drag across a plot!"
      },
      {
        title: "6. Hay Meadow (Free Forage)",
        body: "Click/tap the green Hay Meadow under the glowing ring. Follow the 5 buttons in its card: 1) Mow Meadow → 2) Turn Hay (dries faster) → wait until golden Dry (avoid Rain!) → 3) Bale Dry Hay → 4) Stack Bales to Barn (+4). Then click Use 1 Hay → Cattle Feed for free feed!",
        x: 470, y: 960,
        expectZone: "meadow",
        task: "Try it: Click/tap the Hay Meadow on the map and press Mow Meadow."
      },
      {
        title: "7. Grain Silo & Root Cellar",
        body: "Click/tap the tall Grain Silo (glowing ring) to click Mill Grain → +2 Poultry Feed, Pack Alfalfa → +2 Cattle Feed, or Collect Farm Compost (+3). Right beside it, tap the Root Cellar to click Save 3 Seeds from 1 Crop or Upgrade Cellar.",
        x: 940, y: 560,
        expectZone: "silo",
        task: "Try it: Click/tap the Grain Silo on the map."
      },
      {
        title: "8. Apple & Pear Orchard",
        body: "Click/tap the Orchard under the glowing ring (2 starter trees are already growing). In its card, click Plant Apple Sapling (28c) or Plant Pear Sapling (30c). When red apples or golden pears appear, click Harvest Ripe Fruit!",
        x: 1840, y: 915,
        expectZone: "orchard",
        task: "Try it: Click/tap the Apple & Pear Orchard on the map."
      },
      {
        title: "9. Spring Pond & Ducks",
        body: "Click/tap the blue Spring Pond under the glowing ring. Click Build Duck Shelter (70c) to welcome swimming ducks. Afterwards, tap the pond anytime to Collect Duck Eggs, Feed Ducks, or Hatch Duckling.",
        x: 1960, y: 400,
        expectZone: "pond",
        task: "Try it: Click/tap the Spring Pond on the map."
      },
      {
        title: "10. Rabbit Hutch (Pet Adoption)",
        body: "Click/tap the fenced Rabbit Hutch south of the pond. Click Build Hutch (75c) for Clover & Mochi. Click Feed Rabbits, Clean Hutch, and Breed Baby Kit. Tap any rabbit directly and click Adopt Out as Pet (+35c)!",
        x: 1970, y: 600,
        expectZone: "rabbit_hutch",
        task: "Try it: Click/tap the Rabbit Hutch on the map."
      },
      {
        title: "11. Sheep & Goat Pen",
        body: "Click/tap the Sheep & Goat Pen south of the Hay Meadow. Click Build Pen (110c) for Woolly & Nanny. Later, click Shear All for Wool (+14c), Milk Goats for Goat Milk (+12c), Feed Pen, or Breed Lamb/Kid.",
        x: 490, y: 1350,
        expectZone: "sheep_pen",
        task: "Try it: Click/tap the Sheep & Goat Pen on the map."
      },
      {
        title: "12. Beehives & Apiary",
        body: "Click/tap the wildflower Apiary south of the crop fields. Click Build Apiary (90c) to place your first hive and see its golden Pollination Ring (+25% to +40% crop & orchard yields). Click Harvest Honey & Add Beehive (up to 4 hives).",
        x: 1455, y: 1285,
        expectZone: "apiary",
        task: "Try it: Click/tap the Beehives & Apiary on the map."
      },
      {
        title: "13. Horse Stable & Market Cart",
        body: "Click/tap the Horse Stable south of the Orchard and click Build Stable (160c) for Chestnut. Click Ride Chestnut (then tap anywhere to gallop!) or click Hitch Market Cart for a +15% bonus on all bulk market sales.",
        x: 1750, y: 1330,
        expectZone: "horse_stable",
        task: "Try it: Click/tap the Horse Stable on the map."
      },
      {
        title: "14. Scout the Farm Dog",
        body: "Look for Scout (the Border Collie with a red bandana) patrolling below the Farmhouse. Click/tap Scout directly to Pet him (+Mood) or click Patrol Fields (Shoo Birds) to clear birds off your crops instantly.",
        x: 1085, y: 535,
        expectSpecies: "dog",
        task: "Try it: Click/tap Scout the Farm Dog on the map."
      },
      {
        title: "15. Market, Village & Fairs",
        body: "Click the highlighted Market button at the top-right to Sell All, deliver +35% Village Orders, or do free Odd Jobs. Click Village next to it for neighbor requests, story chapters & Day 7 Seasonal Fairs!",
        x: 1200, y: 1380,
        highlight: "#btn-open-market",
        expectModal: "market",
        task: "Try it: Click the highlighted Market button in the top-right bar."
      }
    ],

    // INTERACTIVE_TUTORIAL_V3
    _clearTutHighlights: function () {
      var old = document.querySelectorAll(".tut-highlight");
      for (var i = 0; i < old.length; i++) old[i].classList.remove("tut-highlight");
    },

    getActiveTutorialTarget: function () {
      if (!els.tutBanner || els.tutBanner.classList.contains("hidden")) return null;
      var idx = typeof this._currentTutStep === "number" ? this._currentTutStep : 0;
      return this._tutorialSteps[idx] || null;
    },

    _ensureTutTaskEl: function () {
      if (els.tutTask) return els.tutTask;
      if (!els.tutBody || !els.tutBody.parentNode) return null;
      var div = document.createElement("div");
      div.id = "tut-task-pill";
      div.className = "tut-task-pill";
      els.tutBody.parentNode.insertBefore(div, els.tutBody.nextSibling);
      els.tutTask = div;
      return div;
    },

    _completeCurrentTutTask: function () {
      var taskEl = this._ensureTutTaskEl();
      if (!taskEl || taskEl.classList.contains("done")) return;
      taskEl.classList.add("done");
      taskEl.textContent = "✓ Done! Tap Next to continue.";
      DF.Audio.playClick(680);
    },

    checkTutorialInteraction: function (kind, value) {
      var s = this.getActiveTutorialTarget();
      if (!s) return;
      if (kind === "zone" && s.expectZone && s.expectZone === value) this._completeCurrentTutTask();
      if (kind === "species" && s.expectSpecies && s.expectSpecies === value) this._completeCurrentTutTask();
      if (kind === "tool" && s.expectTool && s.expectTool === value) this._completeCurrentTutTask();
      if (kind === "modal" && s.expectModal && s.expectModal === value) this._completeCurrentTutTask();
    },

    // TUTORIAL_PAUSE_DAY_TIMERS
    isTutorialActive: function () {
      return !!(els.tutBanner && !els.tutBanner.classList.contains("hidden"));
    },

    showTutorial: function (stepIdx) {
      if (!els.tutBanner) return;
      this._clearTutHighlights();
      var steps = this._tutorialSteps;
      var idx = Math.max(0, Math.min(steps.length - 1, stepIdx || 0));
      var st = DF.State.get();
      if (typeof this._tutPrevPaused !== "boolean") {
        this._tutPrevPaused = !!st.paused;
      }
      st.paused = true;
      if (!st.tutorial) st.tutorial = { step: 0, dismissed: false };
      st.tutorial.step = idx;
      st.tutorial.dismissed = false;
      this._currentTutStep = idx;
      var s = steps[idx];
      els.tutTitle.textContent = s.title;
      els.tutStepLabel.textContent = "Step " + (idx + 1) + " of " + steps.length;
      els.tutBody.textContent = s.body;
      var taskEl = this._ensureTutTaskEl();
      if (taskEl) {
        taskEl.classList.remove("done");
        taskEl.textContent = s.task || "";
        taskEl.style.display = s.task ? "block" : "none";
      }
      if (s.highlight) {
        var hEl = document.querySelector(s.highlight);
        if (hEl) hEl.classList.add("tut-highlight");
      }
      if (els.btnTutPrev) els.btnTutPrev.disabled = idx === 0;
      if (els.btnTutNext) els.btnTutNext.textContent = idx === steps.length - 1 ? "Done" : "Next";
      els.tutBanner.classList.remove("hidden");
      this.focusTutorialTarget(idx);
    },

    hideTutorial: function (dismiss) {
      this._clearTutHighlights();
      if (els.tutBanner) els.tutBanner.classList.add("hidden");
      var st = DF.State.get();
      if (typeof this._tutPrevPaused === "boolean") {
        st.paused = this._tutPrevPaused;
        this._tutPrevPaused = null;
      } else {
        st.paused = false;
      }
      if (dismiss) {
        if (!st.tutorial) st.tutorial = { step: 0, dismissed: true };
        st.tutorial.dismissed = true;
        DF.State.saveToStorage();
      }
    },

    // MOBILE_FOCUS_VISIBLE_V5
    getTutorialFocusPing: function () {
      if (!this._focusPingUntil) return null;
      var rem = this._focusPingUntil - performance.now();
      if (rem <= 0) return null;
      return {
        progress: 1 - rem / 2200,
        label: this._focusPingLabel || ""
      };
    },

    focusTutorialTarget: function (stepIdx, userTriggered) {
      var self = this;
      var st = DF.State.get();
      var idx = typeof stepIdx === "number"
        ? stepIdx
        : (typeof this._currentTutStep === "number" ? this._currentTutStep : ((st.tutorial && st.tutorial.step) || 0));
      var s = this._tutorialSteps[idx];
      if (!s || !st.camera) return;
      if (st.stable && st.stable.riding) {
        st.stable.riding = false;
      }
      if (DF.Main) {
        DF.Main._toolDragging = false;
      }

      var applyFocus = function () {
        var cam = st.camera;
        var canvas = document.getElementById("farm-canvas") || document.querySelector("canvas");
        var vh = (canvas && canvas.clientHeight) || window.innerHeight || 700;
        var isMobile = window.innerWidth <= 680;
        var zoom = cam.zoom || 1;
        if (isMobile) {
          zoom = Math.max(0.58, Math.min(zoom, 0.78));
          cam.zoom = zoom;
          if (typeof cam.targetZoom === "number") cam.targetZoom = zoom;
        }

        // Center target inside the open viewport between #hud-top and bottom banner/toolbar
        var yShiftWorld = 0;
        if (isMobile) {
          var hudTop = document.getElementById("hud-top");
          var hudRect = hudTop ? hudTop.getBoundingClientRect() : null;
          var tutRect = els.tutBanner && !els.tutBanner.classList.contains("hidden")
            ? els.tutBanner.getBoundingClientRect()
            : null;
          var topSafe = (hudRect && hudRect.height > 0) ? (hudRect.bottom + 8) : 110;
          var bottomSafe = (tutRect && tutRect.height > 0 && tutRect.top > vh * 0.42)
            ? (tutRect.top - 8)
            : (vh - 220);
          var desiredScreenY = Math.max(vh * 0.28, Math.min(vh * 0.56, (topSafe + bottomSafe) * 0.5));
          // Positive cam.y shift moves the target UP into the clear window above the bottom card
          yShiftWorld = (vh * 0.5 - desiredScreenY) / zoom;
        }

        cam.targetX = s.x;
        cam.targetY = s.y + yShiftWorld;
        cam.x = cam.targetX;
        cam.y = cam.targetY;
        cam.vx = 0;
        cam.vy = 0;
        if (DF.Renderer && DF.Renderer.setCamera) {
          DF.Renderer.setCamera(cam.x, cam.y, cam.zoom);
        }
        DF.State.markDirty();
      };

      this._focusPingUntil = performance.now() + 2200;
      this._focusPingLabel = s.title;
      applyFocus();
      // Re-measure once after layout paint so newly opened mobile banner height is accurate
      window.requestAnimationFrame(applyFocus);
      if (userTriggered && this.showToast) {
        this.showToast("Focused: " + s.title);
      }
    },

    // PHASE19_JOURNAL_ACHIEVEMENTS
    openJournalModal: function (tab) {
      if (!els.journalModal) return;
      if (tab) this._journalTab = tab;
      this.renderJournalModal();
      els.journalModal.classList.remove("hidden");
    },

    closeJournalModal: function () {
      if (els.journalModal) els.journalModal.classList.add("hidden");
    },

    renderJournalModal: function () {
      if (!els.journalBody) return;
      var tab = this._journalTab || "achievements";
      for (var t = 0; t < els.journalTabs.length; t++) {
        els.journalTabs[t].classList.toggle("active", els.journalTabs[t].getAttribute("data-jtab") === tab);
      }
      els.journalBody.innerHTML = "";
      var st = DF.State.get();
      var claimedMap = (st.achievements && st.achievements.claimed) || {};
      var list = DF.Data.ACHIEVEMENTS || [];
      var claimedCount = 0;
      for (var c = 0; c < list.length; c++) if (claimedMap[list[c].id]) claimedCount++;
      if (els.journalSub) {
        els.journalSub.textContent = "Achievements: " + claimedCount + "/" + list.length + " · Year " + st.time.year + " · " + DF.Weather.getSeasonName() + " Day " + st.time.day;
      }

      if (tab === "achievements") {
        for (var i = 0; i < list.length; i++) {
          (function (ach) {
            var claimed = !!claimedMap[ach.id];
            var ready = !claimed && DF.Economy.isAchievementReady(ach.id);
            var card = document.createElement("div");
            card.className = "market-card";
            var info = document.createElement("div");
            info.className = "market-card-info";
            info.innerHTML =
              "<strong>" + ach.title + "</strong>" + (claimed ? " <span class=\"market-badge\">Unlocked</span>" : "") + "<br>" +
              ach.desc + " (+" + ach.reward + "c)";
            card.appendChild(info);
            if (!claimed) {
              var btn = document.createElement("button");
              btn.type = "button";
              btn.className = "hud-btn btn-gold";
              btn.textContent = ready ? "Claim +" + ach.reward + "c" : "Locked";
              if (!ready) btn.disabled = true;
              btn.addEventListener("click", function () {
                var res = DF.Economy.claimAchievement(ach.id);
                if (res.ok) {
                  DF.Audio.playClick(700);
                  DF.UI.refreshHUD();
                  DF.UI.renderJournalModal();
                  DF.UI.showToast("Achievement Unlocked: " + res.title + " (+" + res.reward + "c)!");
                }
              });
              card.appendChild(btn);
            }
            els.journalBody.appendChild(card);
          })(list[i]);
        }
      } else {
        var addInfoCard = function (title, html) {
          var card = document.createElement("div");
          card.className = "market-card";
          var info = document.createElement("div");
          info.className = "market-card-info";
          info.innerHTML = "<strong>" + title + "</strong><br>" + html;
          card.appendChild(info);
          els.journalBody.appendChild(card);
        };

        var uObj = st.upgrades || {};
        var uOwned = 0;
        var uKeys = Object.keys(uObj);
        for (var ui = 0; ui < uKeys.length; ui++) if (uObj[uKeys[ui]]) uOwned++;
        var chClaimed = Object.keys((st.story && st.story.claimedChapters) || {}).length;
        addInfoCard(
          "Homestead Records",
          "Animals on Farm: " + st.animals.length + " · Blue Ribbons: " + ((st.fairs && st.fairs.ribbons) || 0) +
          " · Upgrades: " + uOwned + "/" + DF.Data.UPGRADES.length + " · Story Chapters: " + chClaimed + "/4"
        );

        var cropLines = [];
        var cKeys = Object.keys(DF.Data.CROPS);
        for (var ci = 0; ci < cKeys.length; ci++) {
          var cr = DF.Data.CROPS[cKeys[ci]];
          cropLines.push(cr.name + " (" + cr.seasons.join("/") + " · " + cr.sellPrice + "c)");
        }
        addInfoCard("Crops & Orchards Almanac (" + cKeys.length + ")", cropLines.join(" · "));

        var recLines = [];
        var recs = DF.Data.RECIPES || [];
        for (var ri = 0; ri < recs.length; ri++) {
          recLines.push(recs[ri].name + ": " + recs[ri].desc + " → " + recs[ri].sellPrice + "c");
        }
        addInfoCard("Dairy & Kitchen Recipes (" + recs.length + ")", recLines.join("<br>"));
      }
    },

    // FULLSCREEN_TOGGLE
    toggleFullscreen: function () {
      var doc = document;
      var el = document.getElementById("game-shell") || document.documentElement;
      var isFs = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
      DF.Audio.playClick(isFs ? 420 : 560);
      if (!isFs) {
        if (el.requestFullscreen) {
          el.requestFullscreen().catch(function () {
            DF.UI.showToast("Fullscreen is not available in this browser.");
          });
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
        }
      } else {
        if (doc.exitFullscreen) {
          doc.exitFullscreen().catch(function () {});
        } else if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen();
        }
      }
    }

    // ANCHOR: ui_methods
  };
})();