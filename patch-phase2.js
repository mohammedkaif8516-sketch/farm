#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "PHASE7_COW_CARE";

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
    file: "js/data.js",
    edits: [
      {
        desc: "Add cow care, milk quality prices, cattle feed, and calf config",
        search:
          "        milkYield: 0.92\n" +
          "      }\n" +
          "    }\n\n" +
          "    // ANCHOR: data_extra",
        replace:
          "        milkYield: 0.92\n" +
          "      }\n" +
          "    },\n\n" +
          "    // PHASE7_COW_CARE\n" +
          "    MILK_QUALITIES: {\n" +
          '      standard: { id: "standard", name: "Standard Milk", price: 9 },\n' +
          '      rich: { id: "rich", name: "Rich Milk", price: 13 },\n' +
          '      artisan: { id: "artisan", name: "Artisan Milk", price: 18 }\n' +
          "    },\n\n" +
          "    COW_CONFIG: {\n" +
          "      barnCapacity: 6,\n" +
          "      milkIntervalSeconds: 22,\n" +
          "      calfGrowSeconds: 45,\n" +
          "      cattleFeedBundleCost: 22,\n" +
          "      cattleFeedBundleQty: 5,\n" +
          "      buyCowPrice: 120,\n" +
          "      sellCowPrice: 80,\n" +
          "      sellCalfPrice: 45,\n" +
          '      calfNames: ["Cloverbell", "Mochi", "Bramble", "Honey", "Juniper", "Truffle", "Meadow", "Cinnamon"]\n' +
          "    }\n\n" +
          "    // ANCHOR: data_extra"
      }
    ]
  },
  {
    file: "js/state.js",
    edits: [
      {
        desc: "Add barn care state, cattleFeed, and milk inventory",
        search:
          "      inventory: {\n" +
          "        poultryFeed: 6,\n" +
          "        eggs: { brown: 0, white: 0, cream: 0, blue: 0 }\n" +
          "      }\n" +
          "      // ANCHOR: state_fields",
        replace:
          "      // PHASE7_COW_CARE\n" +
          "      barn: {\n" +
          "        hay: 72,\n" +
          "        bedding: 80\n" +
          "      },\n" +
          "      inventory: {\n" +
          "        poultryFeed: 6,\n" +
          "        cattleFeed: 5,\n" +
          "        eggs: { brown: 0, white: 0, cream: 0, blue: 0 },\n" +
          "        milk: { standard: 0, rich: 0, artisan: 0 }\n" +
          "      }\n" +
          "      // ANCHOR: state_fields"
      }
    ]
  },
  {
    file: "js/economy.js",
    edits: [
      {
        desc: "Add milk selling and cattle feed purchasing methods",
        search:
          "    doOddJob: function () {\n" +
          "      var reward = DF.Data.STALL_PRICES.oddJobReward;\n" +
          "      this.addMoney(reward);\n" +
          "      return reward;\n" +
          "    }\n\n" +
          "    // ANCHOR: economy_methods",
        replace:
          "    doOddJob: function () {\n" +
          "      var reward = DF.Data.STALL_PRICES.oddJobReward;\n" +
          "      this.addMoney(reward);\n" +
          "      return reward;\n" +
          "    },\n\n" +
          "    // PHASE7_COW_CARE\n" +
          "    getTotalCarriedMilk: function () {\n" +
          "      var m = DF.State.get().inventory.milk;\n" +
          "      return (m.standard || 0) + (m.rich || 0) + (m.artisan || 0);\n" +
          "    },\n\n" +
          "    getCarriedMilkValue: function () {\n" +
          "      var m = DF.State.get().inventory.milk;\n" +
          "      var q = DF.Data.MILK_QUALITIES;\n" +
          "      return (\n" +
          "        (m.standard || 0) * q.standard.price +\n" +
          "        (m.rich || 0) * q.rich.price +\n" +
          "        (m.artisan || 0) * q.artisan.price\n" +
          "      );\n" +
          "    },\n\n" +
          "    sellAllMilk: function () {\n" +
          "      var count = this.getTotalCarriedMilk();\n" +
          "      if (count <= 0) {\n" +
          "        return { count: 0, earned: 0 };\n" +
          "      }\n" +
          "      var earned = this.getCarriedMilkValue();\n" +
          "      var m = DF.State.get().inventory.milk;\n" +
          "      m.standard = 0;\n" +
          "      m.rich = 0;\n" +
          "      m.artisan = 0;\n" +
          "      this.addMoney(earned);\n" +
          "      return { count: count, earned: earned };\n" +
          "    },\n\n" +
          "    buyCattleFeed: function () {\n" +
          "      var cfg = DF.Data.COW_CONFIG;\n" +
          "      if (!this.spendMoney(cfg.cattleFeedBundleCost)) {\n" +
          "        return false;\n" +
          "      }\n" +
          "      DF.State.get().inventory.cattleFeed += cfg.cattleFeedBundleQty;\n" +
          "      DF.State.markDirty();\n" +
          "      if (DF.UI) {\n" +
          "        DF.UI.refreshHUD();\n" +
          "      }\n" +
          "      return true;\n" +
          "    }\n\n" +
          "    // ANCHOR: economy_methods"
      }
    ]
  },
  {
    file: "js/animals.js",
    edits: [
      {
        desc: "Add milk readiness, cooldown, and calf growth fields to createCow",
        search:
          "      trust: 65,\n" +
          "      sick: false,\n" +
          "      x: x,",
        replace:
          "      trust: 65,\n" +
          "      sick: false,\n" +
          "      // PHASE7_COW_CARE\n" +
          '      milkReady: role === "cow",\n' +
          "      milkCooldown: 0,\n" +
          "      growTimer: 0,\n" +
          "      x: x,"
      },
      {
        desc: "Update barn hay/bedding decay, cow health, milk readiness, and calf growth",
        search: "      // ANCHOR: animals_update",
        replace:
          "      // PHASE7_COW_CARE: Barn care, milking timers & calf growth\n" +
          "      var barn = DF.State.get().barn;\n" +
          "      if (barn) {\n" +
          "        var cowCfg = DF.Data.COW_CONFIG;\n" +
          "        var herdCount = this.getCowCount();\n" +
          "        barn.hay = Math.max(0, barn.hay - dt * (0.16 + herdCount * 0.08));\n" +
          "        barn.bedding = Math.max(0, barn.bedding - dt * (0.12 + herdCount * 0.05));\n\n" +
          "        var barnAvg = (barn.hay + barn.bedding) * 0.5;\n" +
          "        var barnPoor = barn.hay <= 1 || barn.bedding < 20;\n\n" +
          "        for (var ci = 0; ci < animals.length; ci++) {\n" +
          "          var cow = animals[ci];\n" +
          '          if (cow.species !== "cow") continue;\n' +
          "          var targetCowMood = Math.max(30, Math.min(100, barnAvg + 14));\n" +
          "          cow.mood += (targetCowMood - cow.mood) * Math.min(1, dt * 0.06);\n\n" +
          "          if (barnPoor) {\n" +
          "            cow.health = Math.max(20, cow.health - dt * 0.55);\n" +
          "            if (cow.health < 55) cow.sick = true;\n" +
          "          } else if (!cow.sick && cow.health < 100) {\n" +
          "            cow.health = Math.min(100, cow.health + dt * 0.4);\n" +
          "          }\n\n" +
          '          if (cow.role === "cow" && !cow.milkReady && barn.hay > 5 && !cow.sick) {\n' +
          "            cow.milkCooldown = (cow.milkCooldown || 0) + dt;\n" +
          "            if (cow.milkCooldown >= cowCfg.milkIntervalSeconds) {\n" +
          "              cow.milkCooldown = 0;\n" +
          "              cow.milkReady = true;\n" +
          "              DF.State.markDirty();\n" +
          "            }\n" +
          '          } else if (cow.role === "calf") {\n' +
          "            cow.growTimer = (cow.growTimer || 0) + dt;\n" +
          "            if (cow.growTimer >= cowCfg.calfGrowSeconds) {\n" +
          '              cow.role = "cow";\n' +
          "              cow.ageDays = Math.max(cow.ageDays, 180);\n" +
          "              cow.speed = 18;\n" +
          "              cow.milkReady = true;\n" +
          "              DF.State.markDirty();\n" +
          "              if (DF.UI) {\n" +
          '                DF.UI.showToast(cow.name + " grew into a healthy dairy cow!");\n' +
          "              }\n" +
          "            }\n" +
          "          }\n" +
          "        }\n" +
          "      }\n" +
          "      // ANCHOR: animals_update"
      },
      {
        desc: "Add cow care, milking, brushing, calf breeding, and buy/sell methods",
        search:
          "      return { ok: false };\n" +
          "    }\n\n" +
          "    // ANCHOR: animals_methods",
        replace:
          "      return { ok: false };\n" +
          "    },\n\n" +
          "    // PHASE7_COW_CARE\n" +
          "    getCowCount: function () {\n" +
          "      var animals = DF.State.get().animals;\n" +
          "      var n = 0;\n" +
          "      for (var i = 0; i < animals.length; i++) {\n" +
          '        if (animals[i].species === "cow") n++;\n' +
          "      }\n" +
          "      return n;\n" +
          "    },\n\n" +
          "    getAdultCowCount: function () {\n" +
          "      var animals = DF.State.get().animals;\n" +
          "      var n = 0;\n" +
          "      for (var i = 0; i < animals.length; i++) {\n" +
          '        if (animals[i].species === "cow" && animals[i].role === "cow") n++;\n' +
          "      }\n" +
          "      return n;\n" +
          "    },\n\n" +
          "    getReadyMilkCount: function () {\n" +
          "      var animals = DF.State.get().animals;\n" +
          "      var n = 0;\n" +
          "      for (var i = 0; i < animals.length; i++) {\n" +
          '        if (animals[i].species === "cow" && animals[i].role === "cow" && animals[i].milkReady && !animals[i].sick) n++;\n' +
          "      }\n" +
          "      return n;\n" +
          "    },\n\n" +
          "    getMilkQualityForCow: function (cow) {\n" +
          "      var score = (cow.health || 50) * 0.5 + (cow.trust || 50) * 0.5;\n" +
          '      if (score >= 85) return "artisan";\n' +
          '      if (score >= 65) return "rich";\n' +
          '      return "standard";\n' +
          "    },\n\n" +
          "    feedBarn: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      if (st.inventory.cattleFeed <= 0) return false;\n" +
          "      st.inventory.cattleFeed -= 1;\n" +
          "      st.barn.hay = 100;\n" +
          "      for (var i = 0; i < st.animals.length; i++) {\n" +
          '        if (st.animals[i].species === "cow") {\n' +
          "          st.animals[i].mood = Math.min(100, st.animals[i].mood + 8);\n" +
          "        }\n" +
          "      }\n" +
          "      DF.State.markDirty();\n" +
          "      return true;\n" +
          "    },\n\n" +
          "    refreshBedding: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      st.barn.bedding = 100;\n" +
          "      for (var i = 0; i < st.animals.length; i++) {\n" +
          '        if (st.animals[i].species === "cow") {\n' +
          "          st.animals[i].mood = Math.min(100, st.animals[i].mood + 7);\n" +
          "        }\n" +
          "      }\n" +
          "      DF.State.markDirty();\n" +
          "      return true;\n" +
          "    },\n\n" +
          "    brushCow: function (cow) {\n" +
          '      if (!cow || cow.species !== "cow") return;\n' +
          "      cow.trust = Math.min(100, Math.round((cow.trust || 50) + 9));\n" +
          "      cow.mood = Math.min(100, Math.round(cow.mood + 10));\n" +
          "      DF.State.markDirty();\n" +
          "    },\n\n" +
          "    milkCow: function (cow) {\n" +
          '      if (!cow || cow.species !== "cow" || cow.role !== "cow" || !cow.milkReady || cow.sick) {\n' +
          "        return null;\n" +
          "      }\n" +
          "      var quality = this.getMilkQualityForCow(cow);\n" +
          "      var milkInv = DF.State.get().inventory.milk;\n" +
          "      milkInv[quality] = (milkInv[quality] || 0) + 1;\n" +
          "      cow.milkReady = false;\n" +
          "      cow.milkCooldown = 0;\n" +
          "      cow.trust = Math.min(100, Math.round((cow.trust || 50) + 3));\n" +
          "      DF.State.markDirty();\n" +
          "      return quality;\n" +
          "    },\n\n" +
          "    milkAllReadyCows: function () {\n" +
          "      var animals = DF.State.get().animals;\n" +
          "      var count = 0;\n" +
          "      for (var i = 0; i < animals.length; i++) {\n" +
          "        var a = animals[i];\n" +
          '        if (a.species === "cow" && a.role === "cow" && a.milkReady && !a.sick) {\n' +
          "          if (this.milkCow(a)) count++;\n" +
          "        }\n" +
          "      }\n" +
          "      return count;\n" +
          "    },\n\n" +
          "    breedCalf: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      var cfg = DF.Data.COW_CONFIG;\n" +
          "      if (this.getCowCount() >= cfg.barnCapacity) {\n" +
          '        return { ok: false, reason: "Barn is at full capacity (" + cfg.barnCapacity + " cattle)." };\n' +
          "      }\n" +
          "      if (this.getAdultCowCount() < 2) {\n" +
          '        return { ok: false, reason: "Need at least 2 adult cows to raise a calf." };\n' +
          "      }\n" +
          "      if (st.barn.hay < 30) {\n" +
          '        return { ok: false, reason: "Stock the barn hay rack first." };\n' +
          "      }\n" +
          '      var breeds = ["holstein", "jersey", "brown_swiss"];\n' +
          "      var breedId = breeds[Math.floor(Math.random() * breeds.length)];\n" +
          "      var name = cfg.calfNames[Math.floor(Math.random() * cfg.calfNames.length)];\n" +
          "      var pt = randomPasturePoint();\n" +
          '      var id = "calf_" + Date.now() + "_" + Math.floor(Math.random() * 999);\n' +
          '      var calf = createCow(id, name, breedId, "calf", 1, pt.x, pt.y);\n' +
          "      st.animals.push(calf);\n" +
          "      st.barn.hay = Math.max(0, st.barn.hay - 20);\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true, calf: calf };\n" +
          "    },\n\n" +
          "    buyCow: function (breedId) {\n" +
          "      var st = DF.State.get();\n" +
          "      var cfg = DF.Data.COW_CONFIG;\n" +
          "      if (this.getCowCount() >= cfg.barnCapacity) {\n" +
          '        return { ok: false, reason: "Barn is full (" + cfg.barnCapacity + " cattle max)." };\n' +
          "      }\n" +
          "      if (!DF.Economy.spendMoney(cfg.buyCowPrice)) {\n" +
          '        return { ok: false, reason: "Need " + cfg.buyCowPrice + " Coins." };\n' +
          "      }\n" +
          "      var name = cfg.calfNames[Math.floor(Math.random() * cfg.calfNames.length)];\n" +
          "      var pt = randomPasturePoint();\n" +
          '      var id = "cow_" + Date.now() + "_" + Math.floor(Math.random() * 999);\n' +
          '      var cow = createCow(id, name, breedId || "brown_swiss", "cow", 240, pt.x, pt.y);\n' +
          "      st.animals.push(cow);\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true, cow: cow };\n" +
          "    },\n\n" +
          "    sellCow: function (animalId) {\n" +
          "      var st = DF.State.get();\n" +
          "      var cfg = DF.Data.COW_CONFIG;\n" +
          "      for (var i = 0; i < st.animals.length; i++) {\n" +
          "        var a = st.animals[i];\n" +
          "        if (a.id === animalId) {\n" +
          '          var price = a.role === "calf" ? cfg.sellCalfPrice : cfg.sellCowPrice;\n' +
          "          st.animals.splice(i, 1);\n" +
          "          DF.Economy.addMoney(price);\n" +
          "          DF.State.setSelection(null);\n" +
          "          return { ok: true, name: a.name, price: price };\n" +
          "        }\n" +
          "      }\n" +
          "      return { ok: false };\n" +
          "    }\n\n" +
          "    // ANCHOR: animals_methods"
      }
    ]
  },
  {
    file: "js/renderer.js",
    edits: [
      {
        desc: "Show milk-ready droplet badge above ready cows",
        search:
          "        ctx.drawImage(cowSprite, -56, -52);\n" +
          "        ctx.restore();",
        replace:
          "        ctx.drawImage(cowSprite, -56, -52);\n" +
          "        ctx.restore();\n" +
          "        // PHASE7_COW_CARE: Milk-ready badge\n" +
          '        if (a.role === "cow" && a.milkReady && !a.sick) {\n' +
          '          ctx.fillStyle = "#f7f3e6";\n' +
          '          ctx.strokeStyle = "#6d7f59";\n' +
          "          ctx.lineWidth = 1.5;\n" +
          "          ctx.beginPath();\n" +
          "          ctx.arc(a.x + 18, a.y - 34, 7.5, 0, Math.PI * 2);\n" +
          "          ctx.fill();\n" +
          "          ctx.stroke();\n" +
          '          ctx.fillStyle = "#4fa3c7";\n' +
          "          ctx.beginPath();\n" +
          "          ctx.moveTo(a.x + 18, a.y - 39);\n" +
          "          ctx.quadraticCurveTo(a.x + 22, a.y - 33, a.x + 18, a.y - 30);\n" +
          "          ctx.quadraticCurveTo(a.x + 14, a.y - 33, a.x + 18, a.y - 39);\n" +
          "          ctx.fill();\n" +
          "        }"
      },
      {
        desc: "Draw barn hay rack and bedding freshness indicator",
        search: "    // Simple Sell Stall awning at Village Market Road",
        replace:
          "    // PHASE7_COW_CARE: Barn hay rack & bedding indicator\n" +
          "    var barn = st.barn;\n" +
          "    if (barn) {\n" +
          "      // Hay rack beside barn door\n" +
          '      ctx.fillStyle = "#5c3f24";\n' +
          "      ctx.fillRect(584, 342, 46, 22);\n" +
          "      var hayW = Math.round(40 * (barn.hay / 100));\n" +
          "      if (hayW > 0) {\n" +
          '        ctx.fillStyle = "#d9b452";\n' +
          "        ctx.fillRect(587, 345, hayW, 16);\n" +
          "      }\n" +
          "      // Straw bedding patch near barn entrance\n" +
          '      ctx.fillStyle = barn.bedding > 55 ? "rgba(218, 190, 108, 0.55)" : "rgba(110, 84, 52, 0.55)";\n' +
          "      ctx.fillRect(420, 496, 118, 22);\n" +
          "    }\n\n" +
          "    // Simple Sell Stall awning at Village Market Road"
      }
    ]
  },
  {
    file: "js/ui.js",
    edits: [
      {
        desc: "Show Eggs, Milk, and Feed in top HUD pantry pill",
        search:
          '        els.pantry.textContent = "Eggs: " + eggTotal + " · Feed: " + st.inventory.poultryFeed;',
        replace:
          "        // PHASE7_COW_CARE\n" +
          "        var milkTotal = DF.Economy.getTotalCarriedMilk();\n" +
          '        els.pantry.textContent = "Eggs: " + eggTotal + " · Milk: " + milkTotal + " · Feed: " + st.inventory.poultryFeed + "/" + st.inventory.cattleFeed;'
      },
      {
        desc: "Show milk readiness and calf growth in Cow Inspector body",
        search:
          "          els.inspectorBody.textContent =\n" +
          '            "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) +\n' +
          '            "% · Trust: " + Math.round(a.trust || 0) + "% · Activity: " + a.aiState + ".";',
        replace:
          "          var cowExtra = a.role === \"calf\"\n" +
          '            ? " Growing (" + Math.min(100, Math.round(((a.growTimer || 0) / DF.Data.COW_CONFIG.calfGrowSeconds) * 100)) + "%)."\n' +
          "            : a.milkReady\n" +
          '              ? " Ready to milk (" + DF.Data.MILK_QUALITIES[DF.Animals.getMilkQualityForCow(a)].name + ")."\n' +
          '              : " Grazing to produce milk.";\n' +
          "          els.inspectorBody.textContent =\n" +
          '            "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) +\n' +
          '            "% · Trust: " + Math.round(a.trust || 0) + "%." + cowExtra;'
      },
      {
        desc: "Add Barn care, Cow milking/brushing, and Market milk/cattle actions",
        search: "      // ANCHOR: ui_inspector_render",
        replace:
          "      // PHASE7_COW_CARE\n" +
          '      if (selection.type === "zone" && selection.id === "barn") {\n' +
          "        var stB = DF.State.get();\n" +
          "        var readyMilk = DF.Animals.getReadyMilkCount();\n" +
          "        var herdN = DF.Animals.getCowCount();\n" +
          "        els.inspectorBody.textContent =\n" +
          '          "Hay: " + Math.round(stB.barn.hay) + "% · Bedding: " + Math.round(stB.barn.bedding) +\n' +
          '          "% · Herd: " + herdN + "/" + DF.Data.COW_CONFIG.barnCapacity + " · Ready to milk: " + readyMilk + ".";\n\n' +
          '        addBtn("Milk Ready (" + readyMilk + ")", "btn-gold", function () {\n' +
          "          var got = DF.Animals.milkAllReadyCows();\n" +
          "          DF.Audio.playClick(620);\n" +
          "          DF.UI.refreshHUD();\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast("Milked " + got + " cow" + (got === 1 ? "" : "s") + "!");\n' +
          "        }, readyMilk === 0);\n\n" +
          '        addBtn("Feed Herd (1 bale)", "btn-primary", function () {\n' +
          "          if (DF.Animals.feedBarn()) {\n" +
          "            DF.Audio.playClick(490);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Filled the barn hay rack!");\n' +
          "          } else {\n" +
          '            DF.UI.showToast("Out of cattle feed! Buy bales at the Village Market Road.");\n' +
          "          }\n" +
          "        }, stB.inventory.cattleFeed <= 0);\n\n" +
          '        addBtn("Fresh Bedding", "", function () {\n' +
          "          DF.Animals.refreshBedding();\n" +
          "          DF.Audio.playClick(430);\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast("Laid fresh golden straw bedding.");\n' +
          "        }, false);\n\n" +
          '        addBtn("Breed Calf", "", function () {\n' +
          "          var res = DF.Animals.breedCalf();\n" +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(590);\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("A calf named " + res.calf.name + " was born!");\n' +
          "          } else {\n" +
          "            DF.UI.showToast(res.reason);\n" +
          "          }\n" +
          "        }, false);\n" +
          '      } else if (selection.type === "animal" && selection.data.species === "cow") {\n' +
          "        var cowTarget = selection.data;\n" +
          '        if (cowTarget.role === "cow") {\n' +
          '          addBtn(cowTarget.milkReady ? "Milk " + cowTarget.name : "Milked", "btn-gold", function () {\n' +
          "            var q = DF.Animals.milkCow(cowTarget);\n" +
          "            if (q) {\n" +
          "              DF.Audio.playClick(640);\n" +
          "              DF.UI.refreshHUD();\n" +
          "              DF.UI.showInspector(DF.State.get().selection);\n" +
          '              DF.UI.showToast("Collected " + DF.Data.MILK_QUALITIES[q].name + " from " + cowTarget.name + "!");\n' +
          "            }\n" +
          "          }, !cowTarget.milkReady || cowTarget.sick);\n" +
          "        }\n\n" +
          '        addBtn("Brush (+Trust)", "btn-primary", function () {\n' +
          "          DF.Animals.brushCow(cowTarget);\n" +
          "          DF.Audio.playClick(540);\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast("Brushed " + cowTarget.name + "\'s coat! (+Trust & Mood)");\n' +
          "        }, false);\n\n" +
          '        var cSell = cowTarget.role === "calf" ? DF.Data.COW_CONFIG.sellCalfPrice : DF.Data.COW_CONFIG.sellCowPrice;\n' +
          '        addBtn("Sell (+" + cSell + "c)", "", function () {\n' +
          "          var res = DF.Animals.sellCow(cowTarget.id);\n" +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(510);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.hideInspector();\n" +
          '            DF.UI.showToast("Sold " + res.name + " for " + res.price + " Coins.");\n' +
          "          }\n" +
          "        }, false);\n" +
          '      } else if (selection.type === "zone" && selection.id === "market_gate") {\n' +
          "        var milkCount = DF.Economy.getTotalCarriedMilk();\n" +
          "        var milkVal = DF.Economy.getCarriedMilkValue();\n" +
          "        var cowCfg = DF.Data.COW_CONFIG;\n" +
          '        addBtn("Sell All Milk (" + milkCount + " · +" + milkVal + "c)", "btn-gold", function () {\n' +
          "          var res = DF.Economy.sellAllMilk();\n" +
          "          if (res.count > 0) {\n" +
          "            DF.Audio.playClick(660);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Sold " + res.count + " milk for " + res.earned + " Coins!");\n' +
          "          }\n" +
          "        }, milkCount === 0);\n\n" +
          '        addBtn("Buy Cattle Feed (" + cowCfg.cattleFeedBundleQty + " · " + cowCfg.cattleFeedBundleCost + "c)", "btn-primary", function () {\n' +
          "          if (DF.Economy.buyCattleFeed()) {\n" +
          "            DF.Audio.playClick(510);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Bought " + cowCfg.cattleFeedBundleQty + " bales of cattle feed.");\n' +
          "          }\n" +
          "        }, DF.Economy.getMoney() < cowCfg.cattleFeedBundleCost);\n\n" +
          '        addBtn("Buy Brown Swiss Cow (" + cowCfg.buyCowPrice + "c)", "", function () {\n' +
          '          var res = DF.Animals.buyCow("brown_swiss");\n' +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(610);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Welcomed " + res.cow.name + " (Brown Swiss) to the pasture!");\n' +
          "          } else {\n" +
          "            DF.UI.showToast(res.reason);\n" +
          "          }\n" +
          "        }, DF.Economy.getMoney() < cowCfg.buyCowPrice);\n" +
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
    console.log("Phase 7 patch is already applied. Nothing to do.");
    process.exit(0);
  }
  if (alreadyAppliedCount > 0) {
    console.error("[ERROR] Partial Phase 7 state detected. Aborting without changes.");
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
    APPLY ? "Applying Phase 7 (Cow Care, Milking & Calves):" : "Dry run — planned Phase 7 changes:"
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
  console.log("\nPhase 7 applied successfully.");
}

run();