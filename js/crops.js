(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  DF.Crops = {
    init: function () {
      var st = DF.State.get();
      var grid = DF.Data.CROP_GRID;
      st.plots = [];

      for (var r = 0; r < grid.rows; r++) {
        for (var c = 0; c < grid.cols; c++) {
          st.plots.push({
            id: "plot_" + r + "_" + c,
            row: r,
            col: c,
            x: grid.originX + c * (grid.tileSize + grid.gap),
            y: grid.originY + r * (grid.tileSize + grid.gap),
            size: grid.tileSize,
            state: "fallow",
            moisture: 45,
            fertility: 70,
            cropId: null,
            stage: 0,
            // PHASE9A_FIELD_CROPS
            growProgress: 0,
            weeds: false,
            fertilised: false,
            lastFamily: null,
            threat: null
          });
        }
      }

      // PHASE9B_ORCHARDS_THREATS: Initialize 12 orchard tree slots
      var oc = DF.Data.ORCHARD_CONFIG;
      st.orchard.trees = [];
      for (var oy = 0; oy < oc.rows; oy++) {
        for (var ox = 0; ox < oc.cols; ox++) {
          var idx = oy * oc.cols + ox;
          var starterType = idx === 0 ? "apple" : idx === 1 ? "pear" : null;
          st.orchard.trees.push({
            id: "tree_" + oy + "_" + ox,
            x: oc.originX + ox * oc.stepX,
            y: oc.originY + oy * oc.stepY,
            cropId: starterType,
            stage: starterType ? 2 : 0,
            progress: starterType ? 70 : 0
          });
        }
      }
    },

    update: function (dt) {
      // PHASE8_HAY_CYCLE
      var m = DF.State.get().meadow;
      if (m) {
        var cfg = DF.Data.HAY_CONFIG;
        var raining = DF.Weather && DF.Weather.isRaining && DF.Weather.isRaining();

        // PHASE11_SEASONS: Meadow rests during Winter
        var curSeason = DF.Weather ? DF.Weather.getSeasonName() : "Spring";
        if (m.stage === "growing" && curSeason !== "Winter") {
          m.progress = Math.min(100, m.progress + (100 / cfg.regrowSeconds) * dt);
          if (m.progress >= 100) {
            m.stage = "ready";
            DF.State.markDirty();
          }
        } else if (m.stage === "mowed" || m.stage === "turned" || m.stage === "dry") {
          if (raining) {
            m.spoilTimer += dt;
            if (m.spoilTimer >= cfg.rainSpoilSeconds) {
              m.stage = "spoiled";
              m.progress = 0;
              m.spoilTimer = 0;
              DF.State.markDirty();
              if (DF.UI) DF.UI.showToast("Rain spoiled the cut hay in the meadow!");
            }
          } else if (m.stage === "mowed" || m.stage === "turned") {
            var rate = m.stage === "turned" ? 1.0 : 0.35;
            m.progress = Math.min(100, m.progress + (100 / cfg.drySeconds) * rate * dt);
            if (m.progress >= 100) {
              m.stage = "dry";
              DF.State.markDirty();
              if (DF.UI) DF.UI.showToast("Meadow hay is dry and ready to bale!");
            }
          }
        }
      }
      // PHASE9A_FIELD_CROPS: Plot growth, moisture & weeds
      var stC = DF.State.get();
      var plots = stC.plots;
      var isRain = DF.Weather && DF.Weather.isRaining && DF.Weather.isRaining();
      var changed = false;

      for (var i = 0; i < plots.length; i++) {
        var p = plots[i];
        // PHASE14_BUILDINGS_UPGRADES: Automatic sprinklers
        if (isRain || (stC.upgrades && stC.upgrades.sprinklers)) {
          p.moisture = Math.min(100, p.moisture + dt * 8);
        } else if (p.moisture > 10) {
          p.moisture = Math.max(10, p.moisture - dt * 0.45);
        }

        if (p.state === "planted" && p.cropId && p.stage < 3) {
          var spec = DF.Data.CROPS[p.cropId];
          if (!spec) continue;
          // Occasional weeds on moist planted plots
          if (!p.weeds && Math.random() < dt * 0.008) {
            p.weeds = true;
            changed = true;
          }
          var moistMult = p.moisture > 45 ? 1.15 : p.moisture > 20 ? 0.75 : 0.35;
          var fertMult = 0.7 + (p.fertility / 100) * 0.6;
          var weedMult = p.weeds ? 0.55 : 1.0;
          p.growProgress += (100 / spec.growSeconds) * moistMult * fertMult * weedMult * dt;
          var nextStage = p.growProgress >= 100 ? 3 : p.growProgress >= 66 ? 2 : p.growProgress >= 33 ? 1 : 0;
          if (nextStage !== p.stage) {
            p.stage = nextStage;
            changed = true;
          }
        }
      }
      if (changed) DF.State.markDirty();
      // PHASE9B_ORCHARDS_THREATS: Pests, birds & orchard tree growth
      var prot = stC.fieldProtections || {};
      for (var ti = 0; ti < plots.length; ti++) {
        var tp = plots[ti];
        if (tp.state === "planted" && tp.cropId && !tp.threat) {
          if (Math.random() < dt * 0.004) {
            tp.threat = "pests";
            DF.State.markDirty();
          } else if (tp.stage >= 2 && !prot.scarecrow && Math.random() < dt * 0.0045) {
            tp.threat = "birds";
            DF.State.markDirty();
          }
        }
        if (tp.threat && tp.stage < 3) {
          // Threats slow growth slightly until countered
          tp.growProgress = Math.max(0, tp.growProgress - dt * 1.1);
        }
      }

      var trees = stC.orchard ? stC.orchard.trees : [];
      var ocCfg = DF.Data.ORCHARD_CONFIG;
      for (var oi = 0; oi < trees.length; oi++) {
        var tr = trees[oi];
        if (!tr.cropId || tr.stage >= 3) continue;
        var tSpec = DF.Data.CROPS[tr.cropId];
        var dur = tr.stage === 2 ? ocCfg.fruitRegrowSeconds : (tSpec ? tSpec.growSeconds : 45);
        tr.progress += (100 / dur) * dt;
        var nSt = tr.progress >= 100 ? 3 : tr.progress >= 66 ? 2 : tr.progress >= 33 ? 1 : 0;
        if (nSt !== tr.stage) {
          tr.stage = nSt;
          DF.State.markDirty();
        }
      }
      // ANCHOR: crops_update
    },

    getPlotAt: function (worldX, worldY) {
      var plots = DF.State.get().plots;
      for (var i = 0; i < plots.length; i++) {
        var p = plots[i];
        if (
          worldX >= p.x &&
          worldX <= p.x + p.size &&
          worldY >= p.y &&
          worldY <= p.y + p.size
        ) {
          return p;
        }
      }
      return null;
    },

    // PHASE8_HAY_CYCLE
    mowMeadow: function () {
      var m = DF.State.get().meadow;
      if (m.stage !== "ready") return false;
      m.stage = "mowed";
      m.progress = 0;
      m.spoilTimer = 0;
      DF.State.markDirty();
      return true;
    },

    turnHay: function () {
      var m = DF.State.get().meadow;
      if (m.stage !== "mowed") return false;
      m.stage = "turned";
      DF.State.markDirty();
      return true;
    },

    baleHay: function () {
      var m = DF.State.get().meadow;
      if (m.stage !== "dry") return false;
      m.stage = "baled";
      m.balesOnField = DF.Data.HAY_CONFIG.balesPerHarvest;
      DF.State.markDirty();
      return true;
    },

    stackHay: function () {
      var st = DF.State.get();
      var m = st.meadow;
      if (m.stage !== "baled" || m.balesOnField <= 0) return 0;
      var cfg = DF.Data.HAY_CONFIG;
      var space = Math.max(0, cfg.maxHayStack - (st.inventory.hayBales || 0));
      var added = Math.min(m.balesOnField, space);
      if (added <= 0) return -1;
      st.inventory.hayBales = (st.inventory.hayBales || 0) + added;
      m.balesOnField = 0;
      m.stage = "growing";
      m.progress = 0;
      DF.State.markDirty();
      return added;
    },

    clearSpoiledHay: function () {
      var m = DF.State.get().meadow;
      if (m.stage !== "spoiled") return false;
      m.stage = "growing";
      m.progress = 0;
      m.spoilTimer = 0;
      DF.State.markDirty();
      return true;
    },

    useHayAsFeed: function () {
      var inv = DF.State.get().inventory;
      if ((inv.hayBales || 0) <= 0) return false;
      inv.hayBales -= 1;
      inv.cattleFeed = (inv.cattleFeed || 0) + 1;
      DF.State.markDirty();
      return true;
    },

    // PHASE9A_FIELD_CROPS
    applyToolToPlot: function (plot, tool, seedId) {
      if (!plot || !tool || tool === "pan") return { ok: false };
      var st = DF.State.get();
      var inv = st.inventory;

      if (tool === "plough") {
        if (plot.state === "fallow") {
          plot.state = "ploughed";
          plot.weeds = false;
          if (st.upgrades && st.upgrades.steelTools) {
            plot.fertility = Math.min(100, plot.fertility + 8);
          }
          DF.State.markDirty();
          return { ok: true, msg: "Ploughed soil." };
        }
        return { ok: false };
      }

      if (tool === "fertilise") {
        if (plot.fertilised || (inv.compost || 0) <= 0) return { ok: false };
        inv.compost -= 1;
        plot.fertilised = true;
        plot.fertility = Math.min(100, plot.fertility + 28);
        DF.State.markDirty();
        return { ok: true, msg: "Spread rich compost (+Fertility)." };
      }

      if (tool === "sow") {
        if (plot.state !== "ploughed") return { ok: false };
        var sId = seedId || st.selectedSeed || "wheat";
        var spec = DF.Data.CROPS[sId];
        if (!spec || spec.isOrchard) return { ok: false };
        // PHASE11_SEASONS: Check planting season
        var sowSeason = DF.Weather ? DF.Weather.getSeasonName() : "Spring";
        if (spec.seasons && spec.seasons.indexOf(sowSeason) === -1) {
          return { ok: false, wrongSeason: true, name: spec.name, seasons: spec.seasons, current: sowSeason };
        }
        if ((inv.seeds[sId] || 0) <= 0) return { ok: false, noSeeds: true };
        inv.seeds[sId] -= 1;
        plot.state = "planted";
        plot.cropId = sId;
        plot.stage = 0;
        plot.growProgress = 0;
        plot.weeds = false;
        DF.State.markDirty();
        return { ok: true, msg: "Sowed " + spec.name + "." };
      }

      if (tool === "water") {
        if (plot.moisture >= 95) return { ok: false };
        plot.moisture = 100;
        DF.State.markDirty();
        return { ok: true, msg: "Watered plot." };
      }

      // PHASE9B_ORCHARDS_THREATS
      if (tool === "protect") {
        if (!plot.threat) return { ok: false };
        var cleared = plot.threat;
        plot.threat = null;
        DF.State.markDirty();
        return { ok: true, msg: cleared === "birds" ? "Shooed away birds!" : "Cleared crop pests!" };
      }

      if (tool === "weed") {
        if (!plot.weeds) return { ok: false };
        plot.weeds = false;
        DF.State.markDirty();
        return { ok: true, msg: "Pulled weeds." };
      }

      if (tool === "harvest") {
        if (plot.state !== "planted" || !plot.cropId || plot.stage < 3) return { ok: false };
        var cSpec = DF.Data.CROPS[plot.cropId];
        var rotated = plot.lastFamily && plot.lastFamily !== cSpec.family;
        var beeMult = DF.Animals && DF.Animals.getPollinationBonusAt ? DF.Animals.getPollinationBonusAt(plot.x + plot.size * 0.5, plot.y + plot.size * 0.5) : 1.0;
        var yieldQty = (rotated || beeMult > 1.05) && Math.random() < 0.65 ? 2 : 1;
        var score = plot.fertility + (rotated ? 18 : 0) + (beeMult > 1 ? 15 : 0);
        var grade = score >= 95 ? "prize" : score >= 75 ? "choice" : "standard";
        var hKey = plot.cropId + "_" + grade;
        inv.harvest[hKey] = (inv.harvest[hKey] || 0) + yieldQty;
        // PHASE9B_ORCHARDS_THREATS: Seed saving & rare heirloom seed chance
        if ((grade === "choice" || grade === "prize") && Math.random() < 0.35) {
          inv.seeds[plot.cropId] = (inv.seeds[plot.cropId] || 0) + 1;
        }
        if (grade === "prize" && Math.random() < 0.18) {
          st.rareSeeds = (st.rareSeeds || 0) + 1;
        }
        plot.threat = null;

        plot.lastFamily = cSpec.family;
        plot.fertility = Math.max(30, plot.fertility - (rotated ? 8 : 16));
        plot.fertilised = false;
        plot.state = "fallow";
        plot.cropId = null;
        plot.stage = 0;
        plot.growProgress = 0;
        plot.weeds = false;
        DF.State.markDirty();
        return { ok: true, harvested: true, qty: yieldQty, name: cSpec.name, grade: grade, rotated: rotated };
      }
      return { ok: false };
    },

    buySeedPack: function (cropId, qty) {
      var spec = DF.Data.CROPS[cropId];
      if (!spec || spec.isOrchard) return false;
      var n = qty || 5;
      var cost = spec.seedCost * n;
      if (!DF.Economy.spendMoney(cost)) return false;
      var seeds = DF.State.get().inventory.seeds;
      seeds[cropId] = (seeds[cropId] || 0) + n;
      DF.State.markDirty();
      return true;
    },

    collectFarmCompost: function () {
      var inv = DF.State.get().inventory;
      inv.compost = (inv.compost || 0) + 3;
      DF.State.markDirty();
      return 3;
    },

    convertGrainToPoultryFeed: function () {
      var inv = DF.State.get().inventory;
      var grains = ["wheat", "corn", "oats", "barley"];
      var grades = ["standard", "choice", "prize"];
      for (var i = 0; i < grains.length; i++) {
        for (var g = 0; g < grades.length; g++) {
          var k = grains[i] + "_" + grades[g];
          if ((inv.harvest[k] || 0) > 0) {
            inv.harvest[k] -= 1;
            inv.poultryFeed += 2;
            DF.State.markDirty();
            return true;
          }
        }
      }
      return false;
    },

    convertAlfalfaToCattleFeed: function () {
      var inv = DF.State.get().inventory;
      var grades = ["standard", "choice", "prize"];
      for (var g = 0; g < grades.length; g++) {
        var k = "alfalfa_" + grades[g];
        if ((inv.harvest[k] || 0) > 0) {
          inv.harvest[k] -= 1;
          inv.cattleFeed += 2;
          DF.State.markDirty();
          return true;
        }
      }
      return false;
    },

    // PHASE9B_ORCHARDS_THREATS
    plantOrchardTree: function (cropId) {
      var spec = DF.Data.CROPS[cropId];
      if (!spec || !spec.isOrchard) return { ok: false, reason: "Invalid orchard tree." };
      var trees = DF.State.get().orchard.trees;
      var empty = null;
      for (var i = 0; i < trees.length; i++) {
        if (!trees[i].cropId) { empty = trees[i]; break; }
      }
      if (!empty) return { ok: false, reason: "All 12 orchard spots are planted!" };
      if (!DF.Economy.spendMoney(spec.seedCost)) return { ok: false, reason: "Need " + spec.seedCost + " Coins." };
      empty.cropId = cropId;
      empty.stage = 0;
      empty.progress = 0;
      DF.State.markDirty();
      return { ok: true, name: spec.name };
    },

    getRipeOrchardCount: function () {
      var trees = DF.State.get().orchard.trees;
      var n = 0;
      for (var i = 0; i < trees.length; i++) {
        if (trees[i].cropId && trees[i].stage >= 3) n++;
      }
      return n;
    },

    harvestAllOrchard: function () {
      var st = DF.State.get();
      var trees = st.orchard.trees;
      var total = 0;
      for (var i = 0; i < trees.length; i++) {
        var tr = trees[i];
        if (tr.cropId && tr.stage >= 3) {
          var beeM = DF.Animals && DF.Animals.getPollinationBonusAt ? DF.Animals.getPollinationBonusAt(tr.x, tr.y) : 1.0;
          var qty = beeM > 1.05 ? 2 : 1;
          var grade = beeM > 1.25 ? "prize" : "choice";
          var hKey = tr.cropId + "_" + grade;
          st.inventory.harvest[hKey] = (st.inventory.harvest[hKey] || 0) + qty;
          tr.stage = 2;
          tr.progress = 0;
          total += qty;
        }
      }
      if (total > 0) DF.State.markDirty();
      return total;
    },

    buildScarecrow: function () {
      var st = DF.State.get();
      var cost = DF.Data.FIELD_PROTECTIONS.scarecrowCost;
      if (st.fieldProtections.scarecrow) return { ok: false, reason: "Scarecrow already built." };
      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };
      st.fieldProtections.scarecrow = true;
      for (var i = 0; i < st.plots.length; i++) {
        if (st.plots[i].threat === "birds") st.plots[i].threat = null;
      }
      DF.State.markDirty();
      return { ok: true };
    },

    buyFrostCloth: function () {
      var st = DF.State.get();
      var cost = DF.Data.FIELD_PROTECTIONS.frostClothCost;
      if (st.fieldProtections.frostCloth) return { ok: false, reason: "Frost Cloths already owned." };
      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };
      st.fieldProtections.frostCloth = true;
      DF.State.markDirty();
      return { ok: true };
    },

    saveSeedsFromHarvest: function () {
      var inv = DF.State.get().inventory;
      var keys = Object.keys(inv.harvest || {});
      for (var i = 0; i < keys.length; i++) {
        if ((inv.harvest[keys[i]] || 0) <= 0) continue;
        var parts = keys[i].split("_");
        parts.pop();
        var cropId = parts.join("_");
        var spec = DF.Data.CROPS[cropId];
        if (spec && !spec.isOrchard) {
          inv.harvest[keys[i]] -= 1;
          inv.seeds[cropId] = (inv.seeds[cropId] || 0) + 3;
          DF.State.markDirty();
          return { ok: true, name: spec.name };
        }
      }
      return { ok: false, reason: "Harvest a field crop first to save seeds." };
    },

    getStorageCapacity: function (kind) {
      var st = DF.State.get().storage;
      var cfg = DF.Data.STORAGE_UPGRADES;
      var lvl = kind === "silo" ? st.siloLevel : kind === "barn" ? st.barnLevel : st.cellarLevel;
      return cfg.baseCapacity + (lvl - 1) * cfg.perLevelBonus;
    },

    upgradeStorage: function (kind) {
      var st = DF.State.get().storage;
      var cfg = DF.Data.STORAGE_UPGRADES;
      var prop = kind === "silo" ? "siloLevel" : kind === "barn" ? "barnLevel" : "cellarLevel";
      var cur = st[prop] || 1;
      if (cur >= cfg.maxLevel) return { ok: false, reason: "Already at max level." };
      var cost = cfg.levelCosts[cur];
      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };
      st[prop] = cur + 1;
      DF.State.markDirty();
      return { ok: true, level: st[prop], cap: this.getStorageCapacity(kind) };
    },

    // PHASE14_BUILDINGS_UPGRADES
    expandLand: function () {
      var st = DF.State.get();
      var grid = DF.Data.CROP_GRID;
      if (st.plots.length >= grid.cols * (grid.rows + 2)) return;
      for (var r = grid.rows; r < grid.rows + 2; r++) {
        for (var c = 0; c < grid.cols; c++) {
          st.plots.push({
            id: "plot_" + r + "_" + c,
            row: r,
            col: c,
            x: grid.originX + c * (grid.tileSize + grid.gap),
            y: grid.originY + r * (grid.tileSize + grid.gap),
            size: grid.tileSize,
            state: "fallow",
            moisture: 55,
            fertility: 80,
            cropId: null,
            stage: 0,
            growProgress: 0,
            weeds: false,
            fertilised: false,
            lastFamily: null,
            threat: null
          });
        }
      }
      DF.State.markDirty();
    },

    tractorPloughAll: function () {
      var plots = DF.State.get().plots;
      var count = 0;
      for (var i = 0; i < plots.length; i++) {
        var res = this.applyToolToPlot(plots[i], "plough");
        if (res.ok) count++;
      }
      return count;
    },

    tractorHarvestAll: function () {
      var plots = DF.State.get().plots;
      var count = 0;
      for (var i = 0; i < plots.length; i++) {
        var res = this.applyToolToPlot(plots[i], "harvest");
        if (res.ok) count += (res.qty || 1);
      }
      return count;
    }

    // ANCHOR: crops_methods
  };
})();