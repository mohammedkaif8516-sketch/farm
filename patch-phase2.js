#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "PHASE3_HEN_ART";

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
        desc: "Add hen breeds and coop yard walkable bounds",
        search:
          "      tileSize: 78,\n" +
          "      gap: 6\n" +
          "    }\n\n" +
          "    // ANCHOR: data_extra",
        replace:
          "      tileSize: 78,\n" +
          "      gap: 6\n" +
          "    },\n\n" +
          "    // PHASE3_HEN_ART\n" +
          "    COOP_YARD: {\n" +
          "      xMin: 1462,\n" +
          "      xMax: 1756,\n" +
          "      yMin: 416,\n" +
          "      yMax: 508,\n" +
          "      eastXMin: 1624,\n" +
          "      eastYMin: 318\n" +
          "    },\n\n" +
          "    HEN_BREEDS: {\n" +
          "      rhode_island: {\n" +
          '        id: "rhode_island",\n' +
          '        name: "Rhode Island Red",\n' +
          '        body: "#8f3b26",\n' +
          '        wing: "#6e2919",\n' +
          '        highlight: "#b3553a",\n' +
          '        tail: "#2d2829",\n' +
          '        comb: "#c92e2e",\n' +
          '        beak: "#d9a23b",\n' +
          '        eggColor: "Brown",\n' +
          "        layingRate: 0.9\n" +
          "      },\n" +
          "      leghorn: {\n" +
          '        id: "leghorn",\n' +
          '        name: "White Leghorn",\n' +
          '        body: "#ece8dd",\n' +
          '        wing: "#d5cfc0",\n' +
          '        highlight: "#ffffff",\n' +
          '        tail: "#ddd6c7",\n' +
          '        comb: "#d63636",\n' +
          '        beak: "#e0ad43",\n' +
          '        eggColor: "White",\n' +
          "        layingRate: 1.0\n" +
          "      },\n" +
          "      orpington: {\n" +
          '        id: "orpington",\n' +
          '        name: "Buff Orpington",\n' +
          '        body: "#d49a4c",\n' +
          '        wing: "#b37b34",\n' +
          '        highlight: "#e8b972",\n' +
          '        tail: "#9e6927",\n' +
          '        comb: "#c93232",\n' +
          '        beak: "#cfa04e",\n' +
          '        eggColor: "Cream",\n' +
          "        layingRate: 0.8\n" +
          "      },\n" +
          "      ameraucana: {\n" +
          '        id: "ameraucana",\n' +
          '        name: "Ameraucana",\n' +
          '        body: "#6d7882",\n' +
          '        wing: "#505a63",\n' +
          '        highlight: "#94a1ad",\n' +
          '        tail: "#3c444d",\n' +
          '        comb: "#b83535",\n' +
          '        beak: "#c79a44",\n' +
          '        eggColor: "Pale Blue",\n' +
          "        layingRate: 0.75\n" +
          "      }\n" +
          "    }\n\n" +
          "    // ANCHOR: data_extra"
      }
    ]
  },
  {
    file: "js/animals.js",
    edits: [
      {
        desc: "Add starting flock (hens + rooster), walking/pecking AI, and hit testing",
        search:
          "  DF.Animals = {\n" +
          "    init: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      st.animals = [];\n" +
          "      // ANCHOR: animals_init\n" +
          "    },\n\n" +
          "    update: function (dt) {\n" +
          "      // ANCHOR: animals_update\n" +
          "      void dt;\n" +
          "    }\n\n" +
          "    // ANCHOR: animals_methods\n" +
          "  };",
        replace:
          "  // PHASE3_HEN_ART\n" +
          "  function randomYardPoint() {\n" +
          "    var y = DF.Data.COOP_YARD;\n" +
          "    if (Math.random() < 0.35) {\n" +
          "      return {\n" +
          "        x: y.eastXMin + Math.random() * (y.xMax - y.eastXMin),\n" +
          "        y: y.eastYMin + Math.random() * (y.yMax - y.eastYMin)\n" +
          "      };\n" +
          "    }\n" +
          "    return {\n" +
          "      x: y.xMin + Math.random() * (y.xMax - y.xMin),\n" +
          "      y: y.yMin + Math.random() * (y.yMax - y.yMin)\n" +
          "    };\n" +
          "  }\n\n" +
          "  function createPoultry(id, name, breedId, role, ageDays, x, y) {\n" +
          "    var breed = DF.Data.HEN_BREEDS[breedId] || DF.Data.HEN_BREEDS.rhode_island;\n" +
          "    return {\n" +
          "      id: id,\n" +
          '      species: "poultry",\n' +
          "      role: role,\n" +
          "      name: name,\n" +
          "      breed: breed.id,\n" +
          "      ageDays: ageDays,\n" +
          "      mood: 82,\n" +
          "      health: 100,\n" +
          "      hunger: 20,\n" +
          "      thirst: 18,\n" +
          "      layingRate: role === \"rooster\" ? 0 : breed.layingRate,\n" +
          "      x: x,\n" +
          "      y: y,\n" +
          "      targetX: x,\n" +
          "      targetY: y,\n" +
          "      facing: Math.random() < 0.5 ? -1 : 1,\n" +
          '      aiState: "idle",\n' +
          "      stateTimer: 1 + Math.random() * 2.5,\n" +
          "      animPhase: Math.random() * Math.PI * 2,\n" +
          "      speed: role === \"rooster\" ? 34 : 28\n" +
          "    };\n" +
          "  }\n\n" +
          "  function updatePoultry(bird, dt) {\n" +
          "    bird.stateTimer -= dt;\n" +
          '    if (bird.aiState === "walk") {\n' +
          "      var dx = bird.targetX - bird.x;\n" +
          "      var dy = bird.targetY - bird.y;\n" +
          "      var dist = Math.hypot(dx, dy);\n" +
          "      if (dist < 4 || bird.stateTimer <= 0) {\n" +
          '        bird.aiState = Math.random() < 0.65 ? "peck" : "idle";\n' +
          "        bird.stateTimer = 1.4 + Math.random() * 2.2;\n" +
          "      } else {\n" +
          "        var step = Math.min(dist, bird.speed * dt);\n" +
          "        bird.x += (dx / dist) * step;\n" +
          "        bird.y += (dy / dist) * step;\n" +
          "        if (Math.abs(dx) > 1) {\n" +
          "          bird.facing = dx >= 0 ? 1 : -1;\n" +
          "        }\n" +
          "        bird.animPhase += dt * 9.5;\n" +
          "      }\n" +
          '    } else if (bird.aiState === "peck") {\n' +
          "      bird.animPhase += dt * 5.2;\n" +
          "      if (bird.stateTimer <= 0) {\n" +
          '        bird.aiState = Math.random() < 0.7 ? "walk" : "idle";\n' +
          "        if (bird.aiState === \"walk\") {\n" +
          "          var pt = randomYardPoint();\n" +
          "          bird.targetX = pt.x;\n" +
          "          bird.targetY = pt.y;\n" +
          "          bird.stateTimer = 3.5 + Math.random() * 3.0;\n" +
          "        } else {\n" +
          "          bird.stateTimer = 1.5 + Math.random() * 2.0;\n" +
          "        }\n" +
          "      }\n" +
          "    } else {\n" +
          "      bird.animPhase += dt * 1.6;\n" +
          "      if (bird.stateTimer <= 0) {\n" +
          "        var roll = Math.random();\n" +
          "        if (roll < 0.58) {\n" +
          "          var nextPt = randomYardPoint();\n" +
          "          bird.targetX = nextPt.x;\n" +
          "          bird.targetY = nextPt.y;\n" +
          '          bird.aiState = "walk";\n' +
          "          bird.stateTimer = 3.5 + Math.random() * 3.0;\n" +
          "        } else {\n" +
          '          bird.aiState = "peck";\n' +
          "          bird.stateTimer = 1.6 + Math.random() * 2.0;\n" +
          "        }\n" +
          "      }\n" +
          "    }\n" +
          "  }\n\n" +
          "  DF.Animals = {\n" +
          "    init: function () {\n" +
          "      var st = DF.State.get();\n" +
          "      st.animals = [\n" +
          '        createPoultry("hen_1", "Clover", "rhode_island", "hen", 42, 1510, 452),\n' +
          '        createPoultry("hen_2", "Pearl", "leghorn", "hen", 38, 1615, 476),\n' +
          '        createPoultry("hen_3", "Marigold", "orpington", "hen", 50, 1695, 424),\n' +
          '        createPoultry("rooster_1", "Barnaby", "rhode_island", "rooster", 65, 1665, 368)\n' +
          "      ];\n" +
          "      // ANCHOR: animals_init\n" +
          "    },\n\n" +
          "    update: function (dt) {\n" +
          "      var animals = DF.State.get().animals;\n" +
          "      for (var i = 0; i < animals.length; i++) {\n" +
          "        var a = animals[i];\n" +
          '        if (a.species === "poultry") {\n' +
          "          updatePoultry(a, dt);\n" +
          "        }\n" +
          "      }\n" +
          "      // ANCHOR: animals_update\n" +
          "    },\n\n" +
          "    getAnimalAt: function (worldX, worldY) {\n" +
          "      var animals = DF.State.get().animals;\n" +
          "      var best = null;\n" +
          "      var bestDist = 24;\n" +
          "      for (var i = 0; i < animals.length; i++) {\n" +
          "        var a = animals[i];\n" +
          "        var d = Math.hypot(worldX - a.x, worldY - (a.y - 6));\n" +
          "        if (d < bestDist) {\n" +
          "          bestDist = d;\n" +
          "          best = a;\n" +
          "        }\n" +
          "      }\n" +
          "      return best;\n" +
          "    }\n\n" +
          "    // ANCHOR: animals_methods\n" +
          "  };"
      }
    ]
  },
  {
    file: "js/renderer.js",
    edits: [
      {
        desc: "Add cached semi-realistic hen & rooster sprite generator and renderer",
        search: "  function drawZoneSelection(st) {",
        replace:
          "  // PHASE3_HEN_ART\n" +
          "  var poultrySpriteCache = {};\n\n" +
          "  function getPoultrySprite(breedId, role, pose) {\n" +
          '    var key = breedId + "_" + role + "_" + pose;\n' +
          "    if (poultrySpriteCache[key]) {\n" +
          "      return poultrySpriteCache[key];\n" +
          "    }\n" +
          "    var b = DF.Data.HEN_BREEDS[breedId] || DF.Data.HEN_BREEDS.rhode_island;\n" +
          "    var isRooster = role === \"rooster\";\n" +
          '    var c = document.createElement("canvas");\n' +
          "    c.width = 64;\n" +
          "    c.height = 64;\n" +
          '    var sctx = c.getContext("2d");\n' +
          "    sctx.translate(32, 38);\n" +
          "    if (isRooster) {\n" +
          "      sctx.scale(1.16, 1.16);\n" +
          "    }\n\n" +
          "    // Legs & feet\n" +
          "    var legA = pose === \"walk1\" ? -4 : pose === \"walk2\" ? 4 : -2;\n" +
          "    var legB = pose === \"walk1\" ? 4 : pose === \"walk2\" ? -4 : 3;\n" +
          '    sctx.strokeStyle = "#c99238";\n' +
          "    sctx.lineWidth = 2;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.moveTo(-2, 4); sctx.lineTo(legA, 14); sctx.lineTo(legA + 4, 15);\n" +
          "    sctx.moveTo(2, 4); sctx.lineTo(legB, 14); sctx.lineTo(legB + 4, 15);\n" +
          "    sctx.stroke();\n\n" +
          "    // Tail feathers\n" +
          "    sctx.fillStyle = b.tail;\n" +
          "    if (isRooster) {\n" +
          "      // Sweeping iridescent rooster plumes\n" +
          "      sctx.beginPath();\n" +
          "      sctx.moveTo(-10, -2);\n" +
          "      sctx.quadraticCurveTo(-24, -18, -16, -24);\n" +
          "      sctx.quadraticCurveTo(-10, -14, -6, -4);\n" +
          "      sctx.fill();\n" +
          '      sctx.fillStyle = "#2b4a42";\n' +
          "      sctx.beginPath();\n" +
          "      sctx.moveTo(-11, 0);\n" +
          "      sctx.quadraticCurveTo(-26, -12, -21, -20);\n" +
          "      sctx.quadraticCurveTo(-14, -10, -8, 1);\n" +
          "      sctx.fill();\n" +
          "    } else {\n" +
          "      sctx.beginPath();\n" +
          "      sctx.moveTo(-9, -1);\n" +
          "      sctx.lineTo(-18, -10);\n" +
          "      sctx.lineTo(-14, 2);\n" +
          "      sctx.closePath();\n" +
          "      sctx.fill();\n" +
          "    }\n\n" +
          "    // Plump teardrop body\n" +
          "    sctx.fillStyle = b.body;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.ellipse(-1, 0, 12, 8.5, -0.1, 0, Math.PI * 2);\n" +
          "    sctx.fill();\n\n" +
          "    // Soft highlight on upper back\n" +
          "    sctx.fillStyle = b.highlight;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.ellipse(-1, -3.2, 8, 3.6, -0.1, 0, Math.PI * 2);\n" +
          "    sctx.fill();\n\n" +
          "    // Layered wing with subtle feather lines\n" +
          "    sctx.fillStyle = b.wing;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.ellipse(-2.5, 0.8, 8.2, 4.8, 0.12, 0, Math.PI * 2);\n" +
          "    sctx.fill();\n" +
          '    sctx.strokeStyle = "rgba(0,0,0,0.22)";\n' +
          "    sctx.lineWidth = 1;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.moveTo(-8, 0); sctx.lineTo(2, 2);\n" +
          "    sctx.moveTo(-7, 2.5); sctx.lineTo(1, 3.8);\n" +
          "    sctx.stroke();\n\n" +
          "    // Neck & head position (dips down when pecking)\n" +
          "    var hx = pose === \"peck\" ? 14 : 10;\n" +
          "    var hy = pose === \"peck\" ? 6 : -8;\n" +
          "    sctx.fillStyle = b.body;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.moveTo(6, -3);\n" +
          "    sctx.lineTo(hx, hy);\n" +
          "    sctx.lineTo(hx - 4, hy + 5);\n" +
          "    sctx.lineTo(5, 3);\n" +
          "    sctx.closePath();\n" +
          "    sctx.fill();\n\n" +
          "    // Head\n" +
          "    sctx.fillStyle = b.body;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.arc(hx, hy, 4.6, 0, Math.PI * 2);\n" +
          "    sctx.fill();\n\n" +
          "    // Comb & wattle\n" +
          "    sctx.fillStyle = b.comb;\n" +
          "    var combScale = isRooster ? 1.45 : 1.0;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.arc(hx - 1.2, hy - 4.4 * combScale, 2.0 * combScale, 0, Math.PI * 2);\n" +
          "    sctx.arc(hx + 1.1, hy - 4.8 * combScale, 2.2 * combScale, 0, Math.PI * 2);\n" +
          "    sctx.fill();\n" +
          "    sctx.beginPath();\n" +
          "    sctx.arc(hx + 2.2, hy + 3.2, isRooster ? 2.2 : 1.4, 0, Math.PI * 2);\n" +
          "    sctx.fill();\n\n" +
          "    // Beak\n" +
          "    sctx.fillStyle = b.beak;\n" +
          "    sctx.beginPath();\n" +
          "    sctx.moveTo(hx + 4, hy - 1.2);\n" +
          "    sctx.lineTo(hx + 8.5, hy + 0.6);\n" +
          "    sctx.lineTo(hx + 3.8, hy + 2.2);\n" +
          "    sctx.closePath();\n" +
          "    sctx.fill();\n\n" +
          "    // Eye\n" +
          '    sctx.fillStyle = "#181512";\n' +
          "    sctx.beginPath();\n" +
          "    sctx.arc(hx + 1.6, hy - 0.8, 1.1, 0, Math.PI * 2);\n" +
          "    sctx.fill();\n\n" +
          "    poultrySpriteCache[key] = c;\n" +
          "    return c;\n" +
          "  }\n\n" +
          "  function drawAnimals(st, gfx) {\n" +
          "    var animals = st.animals;\n" +
          "    if (!animals || animals.length === 0) return;\n\n" +
          "    // Depth-sort by y so closer birds overlap naturally\n" +
          "    var sorted = animals.slice().sort(function (a, b) {\n" +
          "      return a.y - b.y;\n" +
          "    });\n\n" +
          "    for (var i = 0; i < sorted.length; i++) {\n" +
          "      var a = sorted[i];\n" +
          '      if (a.species !== "poultry") continue;\n\n' +
          "      var pose = \"stand\";\n" +
          "      var bob = 0;\n" +
          '      if (a.aiState === "walk") {\n' +
          "        pose = Math.sin(a.animPhase) >= 0 ? \"walk1\" : \"walk2\";\n" +
          "        bob = Math.abs(Math.sin(a.animPhase)) * -1.8;\n" +
          '      } else if (a.aiState === "peck") {\n' +
          "        pose = Math.sin(a.animPhase) > 0.15 ? \"peck\" : \"stand\";\n" +
          "      }\n\n" +
          "      if (gfx.shadows) {\n" +
          '        ctx.fillStyle = "rgba(0, 0, 0, 0.22)";\n' +
          "        ctx.beginPath();\n" +
          "        ctx.ellipse(a.x, a.y + 4, a.role === \"rooster\" ? 14 : 11, 5, 0, 0, Math.PI * 2);\n" +
          "        ctx.fill();\n" +
          "      }\n\n" +
          "      var sprite = getPoultrySprite(a.breed, a.role, pose);\n" +
          "      ctx.save();\n" +
          "      ctx.translate(a.x, a.y - 10 + bob);\n" +
          "      ctx.scale(a.facing, 1);\n" +
          "      ctx.drawImage(sprite, -32, -38);\n" +
          "      ctx.restore();\n\n" +
          '      if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {\n' +
          '        ctx.strokeStyle = "#f2d16b";\n' +
          "        ctx.lineWidth = 2.5;\n" +
          "        ctx.beginPath();\n" +
          "        ctx.ellipse(a.x, a.y + 2, 18, 9, 0, 0, Math.PI * 2);\n" +
          "        ctx.stroke();\n" +
          "      }\n" +
          "    }\n" +
          "  }\n\n" +
          "  function drawZoneSelection(st) {"
      },
      {
        desc: "Render animals in world layer",
        search: "      // ANCHOR: renderer_world_layers",
        replace:
          "      // 3b. Farm animals\n" +
          "      drawAnimals(st, gfx);\n\n" +
          "      // ANCHOR: renderer_world_layers"
      }
    ]
  },
  {
    file: "js/main.js",
    edits: [
      {
        desc: "Support tapping animals to select and inspect them",
        search:
          "  function handleTap(screenX, screenY) {\n" +
          "    var worldPos = DF.Renderer.screenToWorld(screenX, screenY);\n\n" +
          "    // Check individual crop plots first",
        replace:
          "  function handleTap(screenX, screenY) {\n" +
          "    var worldPos = DF.Renderer.screenToWorld(screenX, screenY);\n\n" +
          "    // PHASE3_HEN_ART: Check animals first\n" +
          "    var animal = DF.Animals.getAnimalAt(worldPos.x, worldPos.y);\n" +
          "    if (animal) {\n" +
          '      var animalSel = { type: "animal", id: animal.id, data: animal };\n' +
          "      DF.State.setSelection(animalSel);\n" +
          "      DF.UI.showInspector(animalSel);\n" +
          "      DF.Audio.playClick(580);\n" +
          "      return;\n" +
          "    }\n\n" +
          "    // Check individual crop plots first"
      }
    ]
  },
  {
    file: "js/ui.js",
    edits: [
      {
        desc: "Display hen/rooster details in Inspector card",
        search: "      // ANCHOR: ui_inspector_render",
        replace:
          "      // PHASE3_HEN_ART\n" +
          '      if (selection.type === "animal") {\n' +
          "        var a = selection.data;\n" +
          "        var b = DF.Data.HEN_BREEDS[a.breed] || DF.Data.HEN_BREEDS.rhode_island;\n" +
          '        var roleLabel = a.role === "rooster" ? "Rooster" : "Hen";\n' +
          "        els.inspectorTitle.textContent = a.name + \" (\" + roleLabel + \")\";\n" +
          "        els.inspectorSub.textContent = b.name + \" · Age: \" + a.ageDays + \" days\";\n" +
          "        var extra = a.role === \"rooster\"\n" +
          '          ? "Watches over the flock and enables fertile eggs."\n' +
          '          : "Eggs: " + b.eggColor + " · Laying rate: " + Math.round(a.layingRate * 100) + "%.";\n' +
          "        els.inspectorBody.textContent =\n" +
          '          "Mood: " + a.mood + "% · Health: " + a.health + "% · Activity: " + a.aiState + ". " + extra;\n' +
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
    console.log("Phase 3 patch is already applied. Nothing to do.");
    process.exit(0);
  }
  if (alreadyAppliedCount > 0) {
    console.error("[ERROR] Partial Phase 3 state detected. Aborting without changes.");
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

  console.log(APPLY ? "Applying Phase 3 (Hen Art & Animation):" : "Dry run — planned Phase 3 changes:");
  planned.forEach((line) => console.log(line));

  if (!APPLY) {
    console.log("\nNo files were modified. Run with --apply to write changes.");
    return;
  }

  for (const patch of PATCHES) {
    const entry = loaded.get(patch.file);
    writeWithEol(path.join(root, patch.file), entry.nextText, entry.eol);
  }
  console.log("\nPhase 3 applied successfully.");
}

run();