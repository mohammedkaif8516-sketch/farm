#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "PHASE5_CHICKS_BREEDING";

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
        desc: "Add poultry breeding, growth, pricing, and vet care config",
        search:
          "    STALL_PRICES: {\n" +
          "      poultryFeedBundleCost: 18,\n" +
          "      poultryFeedBundleQty: 5,\n" +
          "      oddJobReward: 12\n" +
          "    }\n\n" +
          "    // ANCHOR: data_extra",
        replace:
          "    STALL_PRICES: {\n" +
          "      poultryFeedBundleCost: 18,\n" +
          "      poultryFeedBundleQty: 5,\n" +
          "      oddJobReward: 12\n" +
          "    },\n\n" +
          "    // PHASE5_CHICKS_BREEDING\n" +
          "    POULTRY_CONFIG: {\n" +
          "      coopCapacity: 10,\n" +
          "      chickHatchSeconds: 20,\n" +
          "      chickGrowSeconds: 35,\n" +
          "      buyHenPrice: 65,\n" +
          "      buyRoosterPrice: 55,\n" +
          "      sellHenPrice: 40,\n" +
          "      sellRoosterPrice: 35,\n" +
          "      sellChickPrice: 22,\n" +
          "      vetTonicCost: 15,\n" +
          '      chickNames: ["Pip", "Sunny", "Maple", "Hazel", "Pippin", "Ginger", "Willow", "Daisy", "Rusty", "Pebble", "Nutmeg", "Fern"]\n' +
          "    }\n\n" +
          "    // ANCHOR: data_extra"
      }
    ]
  },
  {
    file: "js/state.js",
    edits: [
      {
        desc: "Add hatching incubator queue to coop state",
        search:
          "        eggs: { brown: 1, white: 1, cream: 0, blue: 0 },\n" +
          "        eggTimer: 0\n" +
          "      },",
        replace:
          "        eggs: { brown: 1, white: 1, cream: 0, blue: 0 },\n" +
          "        eggTimer: 0,\n" +
          "        // PHASE5_CHICKS_BREEDING\n" +
          "        hatching: []\n" +
          "      },"
      }
    ]
  },
  {
    file: "js/animals.js",
    edits: [
      {
        desc: "Extend createPoultry for chicks, growth timer, and sickness tracking",
        search:
          '      layingRate: role === "rooster" ? 0 : breed.layingRate,\n' +
          "      x: x,",
        replace:
          '      layingRate: role === "hen" ? breed.layingRate : 0,\n' +
          "      // PHASE5_CHICKS_BREEDING\n" +
          "      sick: false,\n" +
          "      growTimer: 0,\n" +
          "      x: x,"
      },
      {
        desc: "Update poultry health/sickness, chick hatching, and chick growth",
        search: "      // ANCHOR: animals_update",
        replace:
          "      // PHASE5_CHICKS_BREEDING: Health, hatching & chick growth\n" +
          "      if (coop) {\n" +
          "        var cfg = DF.Data.POULTRY_CONFIG;\n" +
          "        var poorCare = coop.cleanliness < 25 || coop.feed <= 1 || coop.water <= 1;\n" +
          "        for (var p = 0; p < animals.length; p++) {\n" +
          '          var bird = animals[p];\n' +
          '          if (bird.species !== "poultry") continue;\n' +
          "          if (poorCare) {\n" +
          "            bird.health = Math.max(15, bird.health - dt * 0.7);\n" +
          "            if (bird.health < 55) bird.sick = true;\n" +
          "          } else if (!bird.sick && bird.health < 100) {\n" +
          "            bird.health = Math.min(100, bird.health + dt * 0.45);\n" +
          "          }\n" +
          '          if (bird.role === "chick") {\n' +
          "            bird.growTimer = (bird.growTimer || 0) + dt;\n" +
          "            if (bird.growTimer >= cfg.chickGrowSeconds) {\n" +
          "              var breedObj = DF.Data.HEN_BREEDS[bird.breed] || DF.Data.HEN_BREEDS.rhode_island;\n" +
          "              var becomesRooster = !this.hasRooster() && Math.random() < 0.45;\n" +
          '              bird.role = becomesRooster ? "rooster" : "hen";\n' +
          "              bird.layingRate = becomesRooster ? 0 : breedObj.layingRate;\n" +
          "              bird.ageDays = Math.max(bird.ageDays, 21);\n" +
          "              bird.speed = becomesRooster ? 34 : 28;\n" +
          "              DF.State.markDirty();\n" +
          "              if (DF.UI) {\n" +
          '                DF.UI.showToast(bird.name + " grew into a healthy " + (becomesRooster ? "rooster" : "hen") + "!");\n' +
          "              }\n" +
          "            }\n" +
          "          }\n" +
          "        }\n\n" +
          "        if (coop.hatching && coop.hatching.length > 0) {\n" +
          "          for (var hi = coop.hatching.length - 1; hi >= 0; hi--) {\n" +
          "            var egg = coop.hatching[hi];\n" +
          "            egg.timer -= dt;\n" +
          "            if (egg.timer <= 0) {\n" +
          "              coop.hatching.splice(hi, 1);\n" +
          "              this.hatchChick(egg.breed);\n" +
          "            }\n" +
          "          }\n" +
          "        }\n" +
          "      }\n" +
          "      // ANCHOR: animals_update"
      },
      {
        desc: "Add hatching, nursing, buying, and selling poultry methods",
        search:
          "      DF.State.markDirty();\n" +
          "    }\n\n" +
          "    // ANCHOR: animals_methods",
        replace:
          "      DF.State.markDirty();\n" +
          "    },\n\n" +
          "    // PHASE5_CHICKS_BREEDING\n" +
          "    getPoultryCount: function () {\n" +
          "      var animals = DF.State.get().animals;\n" +
          "      var count = 0;\n" +
          "      for (var i = 0; i < animals.length; i++) {\n" +
          '        if (animals[i].species === "poultry") count++;\n' +
          "      }\n" +
          "      return count;\n" +
          "    },\n\n" +
          "    hasRooster: function () {\n" +
          "      var animals = DF.State.get().animals;\n" +
          "      for (var i = 0; i < animals.length; i++) {\n" +
          '        if (animals[i].species === "poultry" && animals[i].role === "rooster") return true;\n' +
          "      }\n" +
          "      return false;\n" +
          "    },\n\n" +
          "    getBreedForEggKey: function (eggKey) {\n" +
          '      if (eggKey === "white") return "leghorn";\n' +
          '      if (eggKey === "cream") return "orpington";\n' +
          '      if (eggKey === "blue") return "ameraucana";\n' +
          '      return "rhode_island";\n' +
          "    },\n\n" +
          "    startHatchEgg: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      var cfg = DF.Data.POULTRY_CONFIG;\n" +
          "      var hatchingLen = st.coop.hatching ? st.coop.hatching.length : 0;\n" +
          "      if (!this.hasRooster()) {\n" +
          '        return { ok: false, reason: "You need a rooster in the coop for fertile eggs." };\n' +
          "      }\n" +
          "      if (this.getPoultryCount() + hatchingLen >= cfg.coopCapacity) {\n" +
          '        return { ok: false, reason: "Coop is at full capacity (" + cfg.coopCapacity + " birds)." };\n' +
          "      }\n" +
          "      // Pick an egg from the nest first, otherwise from carried basket\n" +
          '      var keys = ["blue", "cream", "brown", "white"];\n' +
          "      var chosenKey = null;\n" +
          "      for (var i = 0; i < keys.length; i++) {\n" +
          "        if ((st.coop.eggs[keys[i]] || 0) > 0) {\n" +
          "          st.coop.eggs[keys[i]] -= 1;\n" +
          "          chosenKey = keys[i];\n" +
          "          break;\n" +
          "        }\n" +
          "      }\n" +
          "      if (!chosenKey) {\n" +
          "        for (var j = 0; j < keys.length; j++) {\n" +
          "          if ((st.inventory.eggs[keys[j]] || 0) > 0) {\n" +
          "            st.inventory.eggs[keys[j]] -= 1;\n" +
          "            chosenKey = keys[j];\n" +
          "            break;\n" +
          "          }\n" +
          "        }\n" +
          "      }\n" +
          "      if (!chosenKey) {\n" +
          '        return { ok: false, reason: "No eggs available to hatch yet." };\n' +
          "      }\n" +
          "      st.coop.hatching.push({\n" +
          "        eggKey: chosenKey,\n" +
          "        breed: this.getBreedForEggKey(chosenKey),\n" +
          "        timer: cfg.chickHatchSeconds,\n" +
          "        duration: cfg.chickHatchSeconds\n" +
          "      });\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true, eggKey: chosenKey };\n" +
          "    },\n\n" +
          "    hatchChick: function (breedId) {\n" +
          "      var st = DF.State.get();\n" +
          "      var names = DF.Data.POULTRY_CONFIG.chickNames;\n" +
          "      var name = names[Math.floor(Math.random() * names.length)];\n" +
          "      var pt = randomYardPoint();\n" +
          '      var id = "chick_" + Date.now() + "_" + Math.floor(Math.random() * 999);\n' +
          '      var chick = createPoultry(id, name, breedId, "chick", 1, pt.x, pt.y);\n' +
          "      chick.speed = 32;\n" +
          "      st.animals.push(chick);\n" +
          "      DF.State.markDirty();\n" +
          "      if (DF.UI) {\n" +
          '        DF.UI.showToast("A fluffy chick named " + name + " hatched!");\n' +
          "      }\n" +
          "      return chick;\n" +
          "    },\n\n" +
          "    nurseAnimal: function (animal) {\n" +
          "      if (!animal) return false;\n" +
          "      var cost = DF.Data.POULTRY_CONFIG.vetTonicCost;\n" +
          "      if (!DF.Economy.spendMoney(cost)) {\n" +
          "        return false;\n" +
          "      }\n" +
          "      animal.health = 100;\n" +
          "      animal.sick = false;\n" +
          "      animal.mood = Math.min(100, Math.round(animal.mood + 15));\n" +
          "      DF.State.markDirty();\n" +
          "      return true;\n" +
          "    },\n\n" +
          "    buyPoultry: function (breedId, role) {\n" +
          "      var st = DF.State.get();\n" +
          "      var cfg = DF.Data.POULTRY_CONFIG;\n" +
          "      var hatchingLen = st.coop.hatching ? st.coop.hatching.length : 0;\n" +
          "      if (this.getPoultryCount() + hatchingLen >= cfg.coopCapacity) {\n" +
          '        return { ok: false, reason: "Coop is full (" + cfg.coopCapacity + " birds max)." };\n' +
          "      }\n" +
          '      var cost = role === "rooster" ? cfg.buyRoosterPrice : cfg.buyHenPrice;\n' +
          "      if (!DF.Economy.spendMoney(cost)) {\n" +
          '        return { ok: false, reason: "Need " + cost + " Coins." };\n' +
          "      }\n" +
          "      var names = cfg.chickNames;\n" +
          "      var name = names[Math.floor(Math.random() * names.length)];\n" +
          "      var pt = randomYardPoint();\n" +
          '      var id = role + "_" + Date.now() + "_" + Math.floor(Math.random() * 999);\n' +
          "      var bird = createPoultry(id, name, breedId, role, 28, pt.x, pt.y);\n" +
          "      st.animals.push(bird);\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true, bird: bird };\n" +
          "    },\n\n" +
          "    sellPoultry: function (animalId) {\n" +
          "      var st = DF.State.get();\n" +
          "      var cfg = DF.Data.POULTRY_CONFIG;\n" +
          "      for (var i = 0; i < st.animals.length; i++) {\n" +
          "        var a = st.animals[i];\n" +
          "        if (a.id === animalId) {\n" +
          '          var price = a.role === "chick" ? cfg.sellChickPrice : a.role === "rooster" ? cfg.sellRoosterPrice : cfg.sellHenPrice;\n' +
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
        desc: "Add fluffy cached chick sprite rendering",
        search:
          '    var isRooster = role === "rooster";\n' +
          '    var c = document.createElement("canvas");\n' +
          "    c.width = 64;\n" +
          "    c.height = 64;\n" +
          '    var sctx = c.getContext("2d");\n' +
          "    sctx.translate(32, 38);",
        replace:
          '    var isRooster = role === "rooster";\n' +
          '    var isChick = role === "chick";\n' +
          '    var c = document.createElement("canvas");\n' +
          "    c.width = 64;\n" +
          "    c.height = 64;\n" +
          '    var sctx = c.getContext("2d");\n' +
          "    sctx.translate(32, 38);\n\n" +
          "    // PHASE5_CHICKS_BREEDING: Downy chick sprite\n" +
          "    if (isChick) {\n" +
          '      var downCol = breedId === "ameraucana" ? "#b8c0c4" : breedId === "rhode_island" ? "#e3b768" : "#f2d66d";\n' +
          "      var leg1 = pose === \"walk1\" ? -2.5 : pose === \"walk2\" ? 2.5 : -1.5;\n" +
          "      var leg2 = pose === \"walk1\" ? 2.5 : pose === \"walk2\" ? -2.5 : 2;\n" +
          '      sctx.strokeStyle = "#d49b3b";\n' +
          "      sctx.lineWidth = 1.6;\n" +
          "      sctx.beginPath();\n" +
          "      sctx.moveTo(-1, 5); sctx.lineTo(leg1, 11);\n" +
          "      sctx.moveTo(1.5, 5); sctx.lineTo(leg2, 11);\n" +
          "      sctx.stroke();\n" +
          "      // Round fluffy body\n" +
          "      sctx.fillStyle = downCol;\n" +
          "      sctx.beginPath();\n" +
          "      sctx.ellipse(0, 2, 6.8, 5.6, 0, 0, Math.PI * 2);\n" +
          "      sctx.fill();\n" +
          "      // Head\n" +
          "      var chx = pose === \"peck\" ? 6.5 : 4.5;\n" +
          "      var chy = pose === \"peck\" ? 4.5 : -3.5;\n" +
          "      sctx.beginPath();\n" +
          "      sctx.arc(chx, chy, 4.2, 0, Math.PI * 2);\n" +
          "      sctx.fill();\n" +
          "      // Tiny beak & eye\n" +
          '      sctx.fillStyle = "#e09c34";\n' +
          "      sctx.beginPath();\n" +
          "      sctx.moveTo(chx + 3.5, chy - 0.8);\n" +
          "      sctx.lineTo(chx + 6.5, chy + 0.5);\n" +
          "      sctx.lineTo(chx + 3.5, chy + 1.5);\n" +
          "      sctx.closePath();\n" +
          "      sctx.fill();\n" +
          '      sctx.fillStyle = "#181512";\n' +
          "      sctx.beginPath();\n" +
          "      sctx.arc(chx + 1.5, chy - 0.6, 0.9, 0, Math.PI * 2);\n" +
          "      sctx.fill();\n" +
          "      poultrySpriteCache[key] = c;\n" +
          "      return c;\n" +
          "    }"
      },
      {
        desc: "Scale chick shadow and show gentle care badge if sick",
        search:
          '        ctx.ellipse(a.x, a.y + 4, a.role === "rooster" ? 14 : 11, 5, 0, 0, Math.PI * 2);',
        replace:
          '        ctx.ellipse(a.x, a.y + 4, a.role === "rooster" ? 14 : a.role === "chick" ? 6.5 : 11, a.role === "chick" ? 3 : 5, 0, 0, Math.PI * 2);'
      },
      {
        desc: "Draw sick care badge above sick birds",
        search:
          '      if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {',
        replace:
          "      if (a.sick) {\n" +
          '        ctx.fillStyle = "#5ba4d6";\n' +
          "        ctx.beginPath();\n" +
          "        ctx.arc(a.x, a.y - 26, 6, 0, Math.PI * 2);\n" +
          "        ctx.fill();\n" +
          '        ctx.fillStyle = "#ffffff";\n' +
          "        ctx.fillRect(a.x - 1, a.y - 29, 2, 6);\n" +
          "        ctx.fillRect(a.x - 3, a.y - 27, 6, 2);\n" +
          "      }\n\n" +
          '      if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {'
      },
      {
        desc: "Draw broody incubator nest and hatching progress bar in coop",
        search: "    // Simple Sell Stall awning at Village Market Road",
        replace:
          "      // PHASE5_CHICKS_BREEDING: Incubating eggs beside nesting box\n" +
          "      if (coop.hatching && coop.hatching.length > 0) {\n" +
          '        ctx.fillStyle = "#a67843";\n' +
          "        ctx.beginPath();\n" +
          "        ctx.ellipse(1716, 323, 18, 12, 0, 0, Math.PI * 2);\n" +
          "        ctx.fill();\n" +
          "        var topEgg = coop.hatching[0];\n" +
          "        var eggCol = (DF.Data.EGG_TYPES[topEgg.eggKey] || DF.Data.EGG_TYPES.brown).color;\n" +
          "        ctx.fillStyle = eggCol;\n" +
          "        ctx.beginPath();\n" +
          "        ctx.ellipse(1716, 322, 4.5, 6, 0, 0, Math.PI * 2);\n" +
          "        ctx.fill();\n" +
          "        // Progress bar\n" +
          "        var pct = Math.max(0, Math.min(1, 1 - topEgg.timer / topEgg.duration));\n" +
          '        ctx.fillStyle = "rgba(20,26,18,0.75)";\n' +
          "        ctx.fillRect(1698, 338, 36, 5);\n" +
          '        ctx.fillStyle = "#e7c05b";\n' +
          "        ctx.fillRect(1699, 339, Math.round(34 * pct), 3);\n" +
          "      }\n\n" +
          "    // Simple Sell Stall awning at Village Market Road"
      }
    ]
  },
  {
    file: "js/ui.js",
    edits: [
      {
        desc: "Show Chick role, growth status, and Sick status in bird Inspector",
        search:
          '        var roleLabel = a.role === "rooster" ? "Rooster" : "Hen";\n' +
          '        els.inspectorTitle.textContent = a.name + " (" + roleLabel + ")";\n' +
          '        els.inspectorSub.textContent = b.name + " · Age: " + a.ageDays + " days";\n' +
          '        var extra = a.role === "rooster"\n' +
          '          ? "Watches over the flock and enables fertile eggs."\n' +
          '          : "Eggs: " + b.eggColor + " · Laying rate: " + Math.round(a.layingRate * 100) + "%.";\n' +
          "        els.inspectorBody.textContent =\n" +
          '          "Mood: " + a.mood + "% · Health: " + a.health + "% · Activity: " + a.aiState + ". " + extra;',
        replace:
          "        // PHASE5_CHICKS_BREEDING\n" +
          '        var roleLabel = a.role === "rooster" ? "Rooster" : a.role === "chick" ? "Chick" : "Hen";\n' +
          '        els.inspectorTitle.textContent = a.name + " (" + roleLabel + ")";\n' +
          '        els.inspectorSub.textContent = b.name + " · Age: " + a.ageDays + " days" + (a.sick ? " · Needs Care" : "");\n' +
          '        var extra = a.role === "rooster"\n' +
          '          ? "Watches over the flock and enables fertile eggs."\n' +
          '          : a.role === "chick"\n' +
          '            ? "Growing up (" + Math.min(100, Math.round(((a.growTimer || 0) / DF.Data.POULTRY_CONFIG.chickGrowSeconds) * 100)) + "%)."\n' +
          '            : "Eggs: " + b.eggColor + " · Laying rate: " + Math.round(a.layingRate * 100) + "%.";\n' +
          "        els.inspectorBody.textContent =\n" +
          '          "Mood: " + Math.round(a.mood) + "% · Health: " + Math.round(a.health) + "% · Activity: " + a.aiState + ". " + extra;'
      },
      {
        desc: "Add Hatch Egg button to Coop Inspector",
        search:
          '        addBtn("Clean Coop", "", function () {\n' +
          "          DF.Animals.cleanCoop();\n" +
          "          DF.Audio.playClick(430);\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast("Swept the coop and laid fresh straw.");\n' +
          "        }, false);",
        replace:
          '        addBtn("Clean Coop", "", function () {\n' +
          "          DF.Animals.cleanCoop();\n" +
          "          DF.Audio.playClick(430);\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast("Swept the coop and laid fresh straw.");\n' +
          "        }, false);\n\n" +
          "        var hatchCount = c.hatching ? c.hatching.length : 0;\n" +
          "        var flockCount = DF.Animals.getPoultryCount();\n" +
          '        addBtn("Hatch Egg (" + flockCount + "/" + DF.Data.POULTRY_CONFIG.coopCapacity + (hatchCount ? " · " + hatchCount + " warming" : "") + ")", "btn-gold", function () {\n' +
          "          var res = DF.Animals.startHatchEgg();\n" +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(560);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Set a fertile egg in the warm nest!");\n' +
          "          } else {\n" +
          "            DF.UI.showToast(res.reason);\n" +
          "          }\n" +
          "        }, false);"
      },
      {
        desc: "Add Buy Ameraucana Hen & Buy Rooster buttons to Market Stall",
        search:
          '        addBtn("Odd Job: Mend Lane (+" + cfg.oddJobReward + "c)", "", function () {\n' +
          "          var earned = DF.Economy.doOddJob();\n" +
          "          DF.Audio.playClick(580);\n" +
          "          DF.UI.refreshHUD();\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast("Mended the market lane for +" + earned + " Coins!");\n' +
          "        }, false);",
        replace:
          '        addBtn("Odd Job: Mend Lane (+" + cfg.oddJobReward + "c)", "", function () {\n' +
          "          var earned = DF.Economy.doOddJob();\n" +
          "          DF.Audio.playClick(580);\n" +
          "          DF.UI.refreshHUD();\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast("Mended the market lane for +" + earned + " Coins!");\n' +
          "        }, false);\n\n" +
          "        var pCfg = DF.Data.POULTRY_CONFIG;\n" +
          '        addBtn("Buy Ameraucana Hen (" + pCfg.buyHenPrice + "c)", "btn-primary", function () {\n' +
          '          var res = DF.Animals.buyPoultry("ameraucana", "hen");\n' +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(600);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.showInspector(DF.State.get().selection);\n" +
          '            DF.UI.showToast("Welcomed " + res.bird.name + " (Ameraucana Hen) to the coop!");\n' +
          "          } else {\n" +
          "            DF.UI.showToast(res.reason);\n" +
          "          }\n" +
          "        }, DF.Economy.getMoney() < pCfg.buyHenPrice);\n\n" +
          "        if (!DF.Animals.hasRooster()) {\n" +
          '          addBtn("Buy Rooster (" + pCfg.buyRoosterPrice + "c)", "", function () {\n' +
          '            var res = DF.Animals.buyPoultry("rhode_island", "rooster");\n' +
          "            if (res.ok) {\n" +
          "              DF.Audio.playClick(540);\n" +
          "              DF.UI.refreshHUD();\n" +
          "              DF.UI.showInspector(DF.State.get().selection);\n" +
          '              DF.UI.showToast("Welcomed " + res.bird.name + " the Rooster!");\n' +
          "            } else {\n" +
          "              DF.UI.showToast(res.reason);\n" +
          "            }\n" +
          "          }, DF.Economy.getMoney() < pCfg.buyRoosterPrice);\n" +
          "        }"
      },
      {
        desc: "Add Vet Tonic and Sell Bird buttons to individual Bird Inspector",
        search:
          '        addBtn("Pet " + petTarget.name, "btn-primary", function () {\n' +
          "          DF.Animals.petAnimal(petTarget);\n" +
          "          DF.Audio.playClick(600);\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast(petTarget.name + " clucks happily! (+Mood)");\n' +
          "        }, false);",
        replace:
          '        addBtn("Pet " + petTarget.name, "btn-primary", function () {\n' +
          "          DF.Animals.petAnimal(petTarget);\n" +
          "          DF.Audio.playClick(600);\n" +
          "          DF.UI.showInspector(DF.State.get().selection);\n" +
          '          DF.UI.showToast(petTarget.name + " clucks happily! (+Mood)");\n' +
          "        }, false);\n\n" +
          "        var vetCost = DF.Data.POULTRY_CONFIG.vetTonicCost;\n" +
          "        if (petTarget.sick || petTarget.health < 90) {\n" +
          '          addBtn("Vet Tonic (" + vetCost + "c)", "btn-gold", function () {\n' +
          "            if (DF.Animals.nurseAnimal(petTarget)) {\n" +
          "              DF.Audio.playClick(640);\n" +
          "              DF.UI.refreshHUD();\n" +
          "              DF.UI.showInspector(DF.State.get().selection);\n" +
          '              DF.UI.showToast(petTarget.name + " is feeling much better!");\n' +
          "            } else {\n" +
          '              DF.UI.showToast("Need " + vetCost + " Coins for Vet Tonic.");\n' +
          "            }\n" +
          "          }, DF.Economy.getMoney() < vetCost);\n" +
          "        }\n\n" +
          "        var sellVal = petTarget.role === \"chick\" ? DF.Data.POULTRY_CONFIG.sellChickPrice : petTarget.role === \"rooster\" ? DF.Data.POULTRY_CONFIG.sellRoosterPrice : DF.Data.POULTRY_CONFIG.sellHenPrice;\n" +
          '        addBtn("Sell (+" + sellVal + "c)", "", function () {\n' +
          "          var res = DF.Animals.sellPoultry(petTarget.id);\n" +
          "          if (res.ok) {\n" +
          "            DF.Audio.playClick(520);\n" +
          "            DF.UI.refreshHUD();\n" +
          "            DF.UI.hideInspector();\n" +
          '            DF.UI.showToast("Sold " + res.name + " for " + res.price + " Coins.");\n' +
          "          }\n" +
          "        }, false);"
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
    console.log("Phase 5 patch is already applied. Nothing to do.");
    process.exit(0);
  }
  if (alreadyAppliedCount > 0) {
    console.error("[ERROR] Partial Phase 5 state detected. Aborting without changes.");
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
    APPLY ? "Applying Phase 5 (Chicks, Breeding & Poultry Health):" : "Dry run — planned Phase 5 changes:"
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
  console.log("\nPhase 5 applied successfully.");
}

run();