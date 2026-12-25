#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "PHASE9B_ORCHARDS_THREATS";

function readNormalized(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  return { text: raw.replace(/\r\n/g, "\n"), eol };
}

function writeWithEol(filePath, text, eol) {
  const out = eol === "\r\n" ? text.replace(/\n/g, "\r\n") : text;
  fs.writeFileSync(filePath, out, "utf8");
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let pos = 0;
  while (true) {
    const idx = haystack.indexOf(needle, pos);
    if (idx === -1) break;
    count++;
    pos = idx + needle.length;
  }
  return count;
}

const PATCHES = [
  {
    file: "index.html",
    edits: [
      {
        desc: "Add Protect tool button to Field Toolbar",
        search: '      <button class="hud-btn tool-btn" data-tool="weed" type="button">Weed</button>',
        replace:
          '      <button class="hud-btn tool-btn" data-tool="weed" type="button">Weed</button>\n' +
          '      <!-- PHASE9B_ORCHARDS_THREATS -->\n' +
          '      <button class="hud-btn tool-btn" data-tool="protect" type="button">Protect</button>'
      }
    ]
  },
  {
    file: "js/data.js",
    edits: [
      {
        desc: "Add orchard, storage upgrade, protection, and rare seed configs",
        search:
          '      pear:       { id: "pear",       name: "Pear",       family: "orchard",seasons: ["Autumn"],                     seedCost: 30, sellPrice: 20, growSeconds: 45, color: "#4d7d36", ripeColor: "#c9c44b", storage: "cellar", isOrchard: true }\n' +
          "    }\n\n" +
          "    // ANCHOR: data_extra",
        replace:
          '      pear:       { id: "pear",       name: "Pear",       family: "orchard",seasons: ["Autumn"],                     seedCost: 30, sellPrice: 20, growSeconds: 45, color: "#4d7d36", ripeColor: "#c9c44b", storage: "cellar", isOrchard: true }\n' +
          "    },\n\n" +
          "    // PHASE9B_ORCHARDS_THREATS\n" +
          "    ORCHARD_CONFIG: {\n" +
          "      cols: 4,\n" +
          "      rows: 3,\n" +
          "      originX: 1688,\n" +
          "      originY: 798,\n" +
          "      stepX: 106,\n" +
          "      stepY: 118,\n" +
          "      fruitRegrowSeconds: 26\n" +
          "    },\n\n" +
          "    FIELD_PROTECTIONS: {\n" +
          "      scarecrowCost: 45,\n" +
          "      frostClothCost: 55,\n" +
          "      rareSeedSellPrice: 35\n" +
          "    },\n\n" +
          "    STORAGE_UPGRADES: {\n" +
          "      baseCapacity: 40,\n" +
          "      perLevelBonus: 35,\n" +
          "      maxLevel: 3,\n" +
          "      levelCosts: [0, 80, 150]\n" +
          "    }\n\n" +
          "    // ANCHOR: data_extra"
      }
    ]
  },
  {
    file: "js/state.js",
    edits: [
      {
        desc: "Add orchard trees, field protections, storage levels, and rareSeeds to state",
        search:
          "      // PHASE9A_FIELD_CROPS\n" +
          '      activeTool: "pan",\n' +
          '      selectedSeed: "wheat"\n' +
          "      // ANCHOR: state_fields",
        replace:
          "      // PHASE9A_FIELD_CROPS\n" +
          '      activeTool: "pan",\n' +
          '      selectedSeed: "wheat",\n' +
          "      // PHASE9B_ORCHARDS_THREATS\n" +
          "      orchard: {\n" +
          "        trees: []\n" +
          "      },\n" +
          "      fieldProtections: {\n" +
          "        scarecrow: false,\n" +
          "        frostCloth: false\n" +
          "      },\n" +
          "      storage: {\n" +
          "        siloLevel: 1,\n" +
          "        barnLevel: 1,\n" +
          "        cellarLevel: 1\n" +
          "      },\n" +
          "      rareSeeds: 0\n" +
          "      // ANCHOR: state_fields"
      }
    ]
  },
  {
    file: "js/crops.js",
    edits: [
      {
        desc: "Initialize 12 orchard tree slots with 2 starter trees in crops.init",
        search:
          "            fertilised: false,\n" +
          "            lastFamily: null\n" +
          "          });\n" +
          "        }\n" +
          "      }\n" +
          "    },",
        replace:
          "            fertilised: false,\n" +
          "            lastFamily: null,\n" +
          "            threat: null\n" +
          "          });\n" +
          "        }\n" +
          "      }\n\n" +
          "      // PHASE9B_ORCHARDS_THREATS: Initialize 12 orchard tree slots\n" +
          "      var oc = DF.Data.ORCHARD_CONFIG;\n" +
          "      st.orchard.trees = [];\n" +
          "      for (var oy = 0; oy < oc.rows; oy++) {\n" +
          "        for (var ox = 0; ox < oc.cols; ox++) {\n" +
          "          var idx = oy * oc.cols + ox;\n" +
          "          var starterType = idx === 0 ? \"apple\" : idx === 1 ? \"pear\" : null;\n" +
          "          st.orchard.trees.push({\n" +
          '            id: "tree_" + oy + "_" + ox,\n' +
          "            x: oc.originX + ox * oc.stepX,\n" +
          "            y: oc.originY + oy * oc.stepY,\n" +
          "            cropId: starterType,\n" +
          "            stage: starterType ? 2 : 0,\n" +
          "            progress: starterType ? 70 : 0\n" +
          "          });\n" +
          "        }\n" +
          "      }\n" +
          "    },"
      },
      {
        desc: "Update orchard tree growth and occasional pest/bird threats in crops.update",
        search: "      // ANCHOR: crops_update",
        replace:
          "      // PHASE9B_ORCHARDS_THREATS: Pests, birds & orchard tree growth\n" +
          "      var prot = stC.fieldProtections || {};\n" +
          "      for (var ti = 0; ti < plots.length; ti++) {\n" +
          "        var tp = plots[ti];\n" +
          '        if (tp.state === "planted" && tp.cropId && !tp.threat) {\n' +
          "          if (Math.random() < dt * 0.004) {\n" +
          '            tp.threat = "pests";\n' +
          "            DF.State.markDirty();\n" +
          "          } else if (tp.stage >= 2 && !prot.scarecrow && Math.random() < dt * 0.0045) {\n" +
          '            tp.threat = "birds";\n' +
          "            DF.State.markDirty();\n" +
          "          }\n" +
          "        }\n" +
          "        if (tp.threat && tp.stage < 3) {\n" +
          "          // Threats slow growth slightly until countered\n" +
          "          tp.growProgress = Math.max(0, tp.growProgress - dt * 1.1);\n" +
          "        }\n" +
          "      }\n\n" +
          "      var trees = stC.orchard ? stC.orchard.trees : [];\n" +
          "      var ocCfg = DF.Data.ORCHARD_CONFIG;\n" +
          "      for (var oi = 0; oi < trees.length; oi++) {\n" +
          "        var tr = trees[oi];\n" +
          "        if (!tr.cropId || tr.stage >= 3) continue;\n" +
          "        var tSpec = DF.Data.CROPS[tr.cropId];\n" +
          "        var dur = tr.stage === 2 ? ocCfg.fruitRegrowSeconds : (tSpec ? tSpec.growSeconds : 45);\n" +
          "        tr.progress += (100 / dur) * dt;\n" +
          "        var nSt = tr.progress >= 100 ? 3 : tr.progress >= 66 ? 2 : tr.progress >= 33 ? 1 : 0;\n" +
          "        if (nSt !== tr.stage) {\n" +
          "          tr.stage = nSt;\n" +
          "          DF.State.markDirty();\n" +
          "        }\n" +
          "      }\n" +
          "      // ANCHOR: crops_update"
      },
      {
        desc: "Add Protect tool handling to applyToolToPlot",
        search: '      if (tool === "weed") {',
        replace:
          "      // PHASE9B_ORCHARDS_THREATS\n" +
          '      if (tool === "protect") {\n' +
          "        if (!plot.threat) return { ok: false };\n" +
          "        var cleared = plot.threat;\n" +
          "        plot.threat = null;\n" +
          "        DF.State.markDirty();\n" +
          '        return { ok: true, msg: cleared === "birds" ? "Shooed away birds!" : "Cleared crop pests!" };\n' +
          "      }\n\n" +
          '      if (tool === "weed") {'
      },
      {
        desc: "Add seed-saving and rare heirloom seed chance on harvest",
        search: "        inv.harvest[hKey] = (inv.harvest[hKey] || 0) + yieldQty;",
        replace:
          "        inv.harvest[hKey] = (inv.harvest[hKey] || 0) + yieldQty;\n" +
          "        // PHASE9B_ORCHARDS_THREATS: Seed saving & rare heirloom seed chance\n" +
          '        if ((grade === "choice" || grade === "prize") && Math.random() < 0.35) {\n' +
          "          inv.seeds[plot.cropId] = (inv.seeds[plot.cropId] || 0) + 1;\n" +
          "        }\n" +
          '        if (grade === "prize" && Math.random() < 0.18) {\n' +
          "          st.rareSeeds = (st.rareSeeds || 0) + 1;\n" +
          "        }\n" +
          "        plot.threat = null;"
      },
      {
        desc: "Add orchard planting/harvesting, protections, seed saving, and storage upgrade methods",
        search:
          "      return false;\n" +
          "    }\n\n" +
          "    // ANCHOR: crops_methods",
        replace:
          "      return false;\n" +
          "    },\n\n" +
          "    // PHASE9B_ORCHARDS_THREATS\n" +
          "    plantOrchardTree: function (cropId) {\n" +
          "      var spec = DF.Data.CROPS[cropId];\n" +
          '      if (!spec || !spec.isOrchard) return { ok: false, reason: "Invalid orchard tree." };\n' +
          "      var trees = DF.State.get().orchard.trees;\n" +
          "      var empty = null;\n" +
          "      for (var i = 0; i < trees.length; i++) {\n" +
          "        if (!trees[i].cropId) { empty = trees[i]; break; }\n" +
          "      }\n" +
          '      if (!empty) return { ok: false, reason: "All 12 orchard spots are planted!" };\n' +
          '      if (!DF.Economy.spendMoney(spec.seedCost)) return { ok: false, reason: "Need " + spec.seedCost + " Coins." };\n' +
          "      empty.cropId = cropId;\n" +
          "      empty.stage = 0;\n" +
          "      empty.progress = 0;\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true, name: spec.name };\n" +
          "    },\n\n" +
          "    getRipeOrchardCount: function () {\n" +
          "      var trees = DF.State.get().orchard.trees;\n" +
          "      var n = 0;\n" +
          "      for (var i = 0; i < trees.length; i++) {\n" +
          "        if (trees[i].cropId && trees[i].stage >= 3) n++;\n" +
          "      }\n" +
          "      return n;\n" +
          "    },\n\n" +
          "    harvestAllOrchard: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      var trees = st.orchard.trees;\n" +
          "      var total = 0;\n" +
          "      for (var i = 0; i < trees.length; i++) {\n" +
          "        var tr = trees[i];\n" +
          "        if (tr.cropId && tr.stage >= 3) {\n" +
          "          var beeM = DF.Animals && DF.Animals.getPollinationBonusAt ? DF.Animals.getPollinationBonusAt(tr.x, tr.y) : 1.0;\n" +
          "          var qty = beeM > 1.05 ? 2 : 1;\n" +
          '          var grade = beeM > 1.25 ? "prize" : "choice";\n' +
          '          var hKey = tr.cropId + "_" + grade;\n' +
          "          st.inventory.harvest[hKey] = (st.inventory.harvest[hKey] || 0) + qty;\n" +
          "          tr.stage = 2;\n" +
          "          tr.progress = 0;\n" +
          "          total += qty;\n" +
          "        }\n" +
          "      }\n" +
          "      if (total > 0) DF.State.markDirty();\n" +
          "      return total;\n" +
          "    },\n\n" +
          "    buildScarecrow: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      var cost = DF.Data.FIELD_PROTECTIONS.scarecrowCost;\n" +
          '      if (st.fieldProtections.scarecrow) return { ok: false, reason: "Scarecrow already built." };\n' +
          '      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };\n' +
          "      st.fieldProtections.scarecrow = true;\n" +
          "      for (var i = 0; i < st.plots.length; i++) {\n" +
          '        if (st.plots[i].threat === "birds") st.plots[i].threat = null;\n' +
          "      }\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true };\n" +
          "    },\n\n" +
          "    buyFrostCloth: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      var cost = DF.Data.FIELD_PROTECTIONS.frostClothCost;\n" +
          '      if (st.fieldProtections.frostCloth) return { ok: false, reason: "Frost Cloths already owned." };\n' +
          '      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };\n' +
          "      st.fieldProtections.frostCloth = true;\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true };\n" +
          "    },\n\n" +
          "    saveSeedsFromHarvest: function () {\n" +
          "      var inv = DF.State.get().inventory;\n" +
          "      var keys = Object.keys(inv.harvest || {});\n" +
          "      for (var i = 0; i < keys.length; i++) {\n" +
          "        if ((inv.harvest[keys[i]] || 0) <= 0) continue;\n" +
          '        var parts = keys[i].split("_");\n' +
          "        parts.pop();\n" +
          '        var cropId = parts.join("_");\n' +
          "        var spec = DF.Data.CROPS[cropId];\n" +
          "        if (spec && !spec.isOrchard) {\n" +
          "          inv.harvest[keys[i]] -= 1;\n" +
          "          inv.seeds[cropId] = (inv.seeds[cropId] || 0) + 3;\n" +
          "          DF.State.markDirty();\n" +
          "          return { ok: true, name: spec.name };\n" +
          "        }\n" +
          "      }\n" +
          '      return { ok: false, reason: "Harvest a field crop first to save seeds." };\n' +
          "    },\n\n" +
          "    getStorageCapacity: function (kind) {\n" +
          "      var st = DF.State.get().storage;\n" +
          "      var cfg = DF.Data.STORAGE_UPGRADES;\n" +
          '      var lvl = kind === "silo" ? st.siloLevel : kind === "barn" ? st.barnLevel : st.cellarLevel;\n' +
          "      return cfg.baseCapacity + (lvl - 1) * cfg.perLevelBonus;\n" +
          "    },\n\n" +
          "    upgradeStorage: function (kind) {\n" +
          "      var st = DF.State.get().storage;\n" +
          "      var cfg = DF.Data.STORAGE_UPGRADES;\n" +
          '      var prop = kind === "silo" ? "siloLevel" : kind === "barn" ? "barnLevel" : "cellarLevel";\n' +
          "      var cur = st[prop] || 1;\n" +
          '      if (cur >= cfg.maxLevel) return { ok: false, reason: "Already at max level." };\n' +
          "      var cost = cfg.levelCosts[cur];\n" +
          '      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };\n' +
          "      st[prop] = cur + 1;\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true, level: st[prop], cap: this.getStorageCapacity(kind) };\n" +
          "    }\n\n" +
          "    // ANCHOR: crops_methods"
      }
    ]
  },
  {
    file: "js/renderer.js",
    edits: [
      {
        desc: "Draw pest and bird threat indicators on plots",
        search: "      // Weeds overlay",
        replace:
          "      // PHASE9B_ORCHARDS_THREATS: Pest & Bird threat indicators\n" +
          '      if (p.threat === "pests") {\n' +
          '        ctx.fillStyle = "#5c2618";\n' +
          "        ctx.beginPath(); ctx.arc(p.x + 22, p.y + 24, 3.2, 0, Math.PI * 2); ctx.fill();\n" +
          "        ctx.beginPath(); ctx.arc(p.x + 48, p.y + 42, 3.2, 0, Math.PI * 2); ctx.fill();\n" +
          '        ctx.fillStyle = "#d94a38";\n' +
          "        ctx.beginPath(); ctx.arc(p.x + 12, p.y + 12, 5, 0, Math.PI * 2); ctx.fill();\n" +
          '      } else if (p.threat === "birds") {\n' +
          '        ctx.strokeStyle = "#2b2826";\n' +
          "        ctx.lineWidth = 2;\n" +
          "        ctx.beginPath();\n" +
          "        ctx.moveTo(p.x + 26, p.y + 24); ctx.quadraticCurveTo(p.x + 34, p.y + 16, p.x + 40, p.y + 24);\n" +
          "        ctx.quadraticCurveTo(p.x + 46, p.y + 16, p.x + 54, p.y + 24);\n" +
          "        ctx.stroke();\n" +
          "      }\n\n" +
          "      // Weeds overlay"
      },
      {
        desc: "Draw Scarecrow and 4-stage live Apple & Pear Orchard trees",
        search: "    // Simple Sell Stall awning at Village Market Road",
        replace:
          "    // PHASE9B_ORCHARDS_THREATS: Field Scarecrow\n" +
          "    if (st.fieldProtections && st.fieldProtections.scarecrow) {\n" +
          "      var scx = 834, scy = 740;\n" +
          '      ctx.strokeStyle = "#6e4b2c";\n' +
          "      ctx.lineWidth = 4;\n" +
          "      ctx.beginPath();\n" +
          "      ctx.moveTo(scx, scy + 22); ctx.lineTo(scx, scy - 16);\n" +
          "      ctx.moveTo(scx - 16, scy - 4); ctx.lineTo(scx + 16, scy - 4);\n" +
          "      ctx.stroke();\n" +
          '      ctx.fillStyle = "#d4a84f";\n' +
          "      ctx.beginPath(); ctx.arc(scx, scy - 16, 7, 0, Math.PI * 2); ctx.fill();\n" +
          '      ctx.fillStyle = "#7a5330";\n' +
          "      ctx.beginPath(); ctx.ellipse(scx, scy - 21, 12, 3.5, 0, 0, Math.PI * 2); ctx.fill();\n" +
          "    }\n\n" +
          "    // Live Orchard Trees (Sapling -> Fruiting)\n" +
          "    var oTrees = st.orchard ? st.orchard.trees : [];\n" +
          "    for (var oi = 0; oi < oTrees.length; oi++) {\n" +
          "      var tr = oTrees[oi];\n" +
          "      if (!tr.cropId) continue;\n" +
          "      var tSpec = DF.Data.CROPS[tr.cropId];\n" +
          "      var r = tr.stage === 0 ? 11 : tr.stage === 1 ? 18 : 26;\n" +
          '      ctx.fillStyle = "#5c3f24";\n' +
          "      ctx.fillRect(tr.x - 3, tr.y - 6, 6, 14);\n" +
          '      ctx.fillStyle = tr.stage === 0 ? "#7bb34d" : "#4a7832";\n' +
          "      ctx.beginPath(); ctx.arc(tr.x, tr.y - 10, r, 0, Math.PI * 2); ctx.fill();\n" +
          "      if (tr.stage >= 3 && tSpec) {\n" +
          "        ctx.fillStyle = tSpec.ripeColor;\n" +
          "        var fPts = [[-10, -14], [9, -16], [0, -4], [-8, -2], [11, -5]];\n" +
          "        for (var fi = 0; fi < fPts.length; fi++) {\n" +
          "          ctx.beginPath(); ctx.arc(tr.x + fPts[fi][0], tr.y + fPts[fi][1], 4, 0, Math.PI * 2); ctx.fill();\n" +
          "        }\n" +
          "      }\n" +
          "    }\n\n" +
          "    // Simple Sell Stall awning at Village Market Road"
      }
    ]
  },
  {
    file: "js/ui.js",
    edits: [
      {
        desc: "Add Orchard, Root Cellar, Silo Storage Upgrade, Scarecrow, and Rare Seed actions",
        search: "      // ANCHOR: ui_inspector_render",
        replace:
          "      // PHASE9B_ORCHARDS_THREATS\n" +
          '      if (selection.type === "plot" && selection.data.threat) {\n' +
          '        els.inspectorBody.textContent += " Active threat: " + selection.data.threat.toUpperCase() + " — use the Protect tool to clear!";\n' +
          '      } else if (selection.type === "zone" && selection.id === "orchard") {\n' +
          "        var trees = DF.State.get().orchard.trees;\n" +
          "        var plantedN = 0;\n" +
          "        for (var ot = 0; ot < trees.length; ot++) if (trees[ot].cropId) plantedN++;\n" +
          "        var ripeN = DF.Crops.getRipeOrchardCount();\n" +
          '        els.inspectorBody.textContent = "Trees planted: " + plantedN + "/12 · Ripe fruiting trees: " + ripeN + ". Bees from the Apiary boost orchard yields!";\n' +
          '        addBtn("Harvest Ripe Fruit (" + ripeN + ")", "btn-gold", function () {\n' +
          "          var got = DF.Crops.harvestAllOrchard();\n" +
          "          if (got > 0) {\n" +
          "            DF.Audio.playClick(640);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Harvested " + got + " baskets of orchard fruit!");\n' +
          "          }\n" +
          "        }, ripeN === 0);\n" +
          '        addBtn("Plant Apple Sapling (28c)", "btn-primary", function () {\n' +
          '          var res = DF.Crops.plantOrchardTree("apple");\n' +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(540);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Planted an Apple sapling!");\n' +
          "          } else { DF.UI.showToast(res.reason); }\n" +
          "        }, DF.Economy.getMoney() < 28);\n" +
          '        addBtn("Plant Pear Sapling (30c)", "btn-primary", function () {\n' +
          '          var res = DF.Crops.plantOrchardTree("pear");\n' +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(540);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Planted a Pear sapling!");\n' +
          "          } else { DF.UI.showToast(res.reason); }\n" +
          "        }, DF.Economy.getMoney() < 30);\n" +
          '      } else if (selection.type === "zone" && selection.id === "cellar") {\n' +
          "        var cLvl = DF.State.get().storage.cellarLevel;\n" +
          "        var cCap = DF.Crops.getStorageCapacity(\"cellar\");\n" +
          "        var uCfg = DF.Data.STORAGE_UPGRADES;\n" +
          '        els.inspectorBody.textContent = "Root Cellar Level " + cLvl + "/" + uCfg.maxLevel + " (Capacity: " + cCap + "). Save seeds from your best harvests or expand cool storage.";\n' +
          '        addBtn("Save 3 Seeds from 1 Crop", "btn-primary", function () {\n' +
          "          var res = DF.Crops.saveSeedsFromHarvest();\n" +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(580);\n" +
          "            DF.UI.refreshHUD();\n" +
          '            DF.UI.showToast("Saved 3 " + res.name + " seeds!");\n' +
          "          } else { DF.UI.showToast(res.reason); }\n" +
          "        }, false);\n" +
          "        if (cLvl < uCfg.maxLevel) {\n" +
          "          var cCost = uCfg.levelCosts[cLvl];\n" +
          '          addBtn("Upgrade Cellar (" + cCost + "c)", "btn-gold", function () {\n' +
          '            var res = DF.Crops.upgradeStorage("cellar");\n' +
          "            if (res.ok) {\n" +
          "              DF.Audio.playClick(620);\n" +
          "              DF.UI.refreshHUD();\n" +
          "              DF.UI.showInspector(DF.State.get().selection);\n" +
          '              DF.UI.showToast("Root Cellar upgraded to Level " + res.level + "!");\n' +
          "            } else { DF.UI.showToast(res.reason); }\n" +
          "          }, DF.Economy.getMoney() < cCost);\n" +
          "        }\n" +
          '      } else if (selection.type === "zone" && selection.id === "silo") {\n' +
          "        var sLvl = DF.State.get().storage.siloLevel;\n" +
          "        var sCfg = DF.Data.STORAGE_UPGRADES;\n" +
          "        if (sLvl < sCfg.maxLevel) {\n" +
          "          var sCost = sCfg.levelCosts[sLvl];\n" +
          '          addBtn("Upgrade Silo Lv." + (sLvl + 1) + " (" + sCost + "c)", "btn-gold", function () {\n' +
          '            var res = DF.Crops.upgradeStorage("silo");\n' +
          "            if (res.ok) {\n" +
          "              DF.Audio.playClick(620);\n" +
          "              DF.UI.refreshHUD();\n" +
          "              DF.UI.showInspector(DF.State.get().selection);\n" +
          '              DF.UI.showToast("Grain Silo upgraded to Level " + res.level + "!");\n' +
          "            } else { DF.UI.showToast(res.reason); }\n" +
          "          }, DF.Economy.getMoney() < sCost);\n" +
          "        }\n" +
          '      } else if (selection.type === "zone" && selection.id === "crops") {\n' +
          "        var fp = DF.State.get().fieldProtections;\n" +
          "        var fCfg = DF.Data.FIELD_PROTECTIONS;\n" +
          "        if (!fp.scarecrow) {\n" +
          '          addBtn("Build Scarecrow (" + fCfg.scarecrowCost + "c)", "btn-gold", function () {\n' +
          "            var res = DF.Crops.buildScarecrow();\n" +
          "            if (res.ok) {\n" +
          "              DF.Audio.playClick(600);\n" +
          "              DF.UI.refreshHUD();\n" +
          "              DF.UI.showInspector(DF.State.get().selection);\n" +
          '              DF.UI.showToast("Built Scarecrow! Birds will stay away from crops.");\n' +
          "            } else { DF.UI.showToast(res.reason); }\n" +
          "          }, DF.Economy.getMoney() < fCfg.scarecrowCost);\n" +
          "        }\n" +
          "        if (!fp.frostCloth) {\n" +
          '          addBtn("Buy Frost Cloths (" + fCfg.frostClothCost + "c)", "btn-primary", function () {\n' +
          "            var res = DF.Crops.buyFrostCloth();\n" +
          "            if (res.ok) {\n" +
          "              DF.Audio.playClick(560);\n" +
          "              DF.UI.refreshHUD();\n" +
          "              DF.UI.showInspector(DF.State.get().selection);\n" +
          '              DF.UI.showToast("Frost Cloths ready to protect crops from cold snaps!");\n' +
          "            } else { DF.UI.showToast(res.reason); }\n" +
          "          }, DF.Economy.getMoney() < fCfg.frostClothCost);\n" +
          "        }\n" +
          '      } else if (selection.type === "zone" && selection.id === "market_gate") {\n' +
          "        var rSeeds = DF.State.get().rareSeeds || 0;\n" +
          "        if (rSeeds > 0) {\n" +
          "          var rVal = rSeeds * DF.Data.FIELD_PROTECTIONS.rareSeedSellPrice;\n" +
          '          addBtn("Sell Rare Seeds (" + rSeeds + " · +" + rVal + "c)", "btn-gold", function () {\n' +
          "            DF.State.get().rareSeeds = 0;\n" +
          "            DF.Economy.addMoney(rVal);\n" +
          "            DF.Audio.playClick(680);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Sold " + rSeeds + " Rare Heirloom Seeds for " + rVal + " Coins!");\n' +
          "          }, false);\n" +
          "        }\n" +
          "      }\n\n" +
          "      // ANCHOR: ui_inspector_render"
      }
    ]
  }
];

function run() {
  const root = process.cwd();
  const loaded = new Map();
  let alreadyAppliedCount = 0;

  for (const patch of PATCHES) {
    const fullPath = path.join(root, patch.file);
    if (!fs.existsSync(fullPath)) {
      console.error("[ERROR] Missing file:", patch.file);
      process.exit(1);
    }
    const data = readNormalized(fullPath);
    loaded.set(patch.file, data);
    if (data.text.includes(MARKER)) {
      alreadyAppliedCount++;
    }
  }

  if (alreadyAppliedCount === PATCHES.length) {
    console.log("Phase 9B patch is already applied. Nothing to do.");
    process.exit(0);
  }
  if (alreadyAppliedCount > 0) {
    console.error("[ERROR] Partial Phase 9B state detected. Aborting without changes.");
    process.exit(1);
  }

  const planned = [];
  for (const patch of PATCHES) {
    let text = loaded.get(patch.file).text;
    for (const edit of patch.edits) {
      const count = countOccurrences(text, edit.search);
      if (count !== 1) {
        console.error(
          `[ERROR] ${patch.file}: "${edit.desc}" expected 1 match, found ${count}. Aborting.`
        );
        process.exit(1);
      }
      text = text.replace(edit.search, edit.replace);
      planned.push(`  - ${patch.file}: ${edit.desc}`);
    }
    loaded.get(patch.file).nextText = text;
  }

  console.log(
    APPLY ? "Applying Phase 9B (Orchards, Threats & Storage):" : "Dry run — planned Phase 9B changes:"
  );
  planned.forEach((line) => console.log(line));

  if (!APPLY) {
    console.log("\nNo files were modified. Run with --apply to write changes.");
    return;
  }

  for (const patch of PATCHES) {
    const entry = loaded.get(patch.file);
    writeWithEol(path.join(root, patch.file), entry.nextText, entry.eol);
  }
  console.log("\nPhase 9B applied successfully.");
}

run();