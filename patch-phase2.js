#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "INTERACTIVE_TUTORIAL_V3";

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
    file: "styles.css",
    edits: [
      {
        desc: "Add interactive tutorial task badge, pulsing UI highlight, and mobile compact layout",
        search: "/* ANCHOR: css_extra */",
        replace:
          "/* INTERACTIVE_TUTORIAL_V3 */\n" +
          ".tut-task-pill {\n" +
          "  margin-top: 8px;\n" +
          "  padding: 6px 10px;\n" +
          "  border-radius: 8px;\n" +
          "  font-size: 0.82rem;\n" +
          "  line-height: 1.35;\n" +
          "  background: rgba(231, 192, 91, 0.14);\n" +
          "  border: 1px solid rgba(231, 192, 91, 0.55);\n" +
          "  color: var(--text-main);\n" +
          "}\n\n" +
          ".tut-task-pill.done {\n" +
          "  background: rgba(110, 163, 78, 0.28);\n" +
          "  border-color: var(--accent-green);\n" +
          "  color: #e9ffd8;\n" +
          "}\n\n" +
          "@keyframes tutPulse {\n" +
          "  0%, 100% { box-shadow: 0 0 0 2px #f2d16b, 0 0 12px rgba(242, 209, 107, 0.65); }\n" +
          "  50% { box-shadow: 0 0 0 4px #f2d16b, 0 0 18px rgba(242, 209, 107, 0.9); }\n" +
          "}\n\n" +
          ".tut-highlight {\n" +
          "  outline: 2px solid #f2d16b !important;\n" +
          "  animation: tutPulse 1.3s ease-in-out infinite;\n" +
          "  position: relative;\n" +
          "  z-index: 28;\n" +
          "}\n\n" +
          "body.gfx-low .tut-highlight {\n" +
          "  animation: none;\n" +
          "  box-shadow: 0 0 0 3px #f2d16b;\n" +
          "}\n\n" +
          "@media (max-width: 680px) {\n" +
          "  #tutorial-banner {\n" +
          "    max-height: 34vh;\n" +
          "    overflow-y: auto;\n" +
          "    -webkit-overflow-scrolling: touch;\n" +
          "    padding: 10px 12px;\n" +
          "  }\n" +
          "}\n\n" +
          "/* ANCHOR: css_extra */"
      }
    ]
  },
  {
    file: "js/renderer.js",
    edits: [
      {
        desc: "Draw pulsing on-canvas tutorial beacon and arrow over active target zone",
        search: "    // Simple Sell Stall awning at Village Market Road",
        replace:
          "    // INTERACTIVE_TUTORIAL_V3: On-canvas pulsing target beacon\n" +
          "    if (DF.UI && DF.UI.getActiveTutorialTarget) {\n" +
          "      var tutTarget = DF.UI.getActiveTutorialTarget();\n" +
          "      if (tutTarget) {\n" +
          "        var tPulse = gfx.ambientMotion ? (0.5 + 0.5 * Math.sin(performance.now() * 0.006)) : 0.5;\n" +
          "        var ringR = 34 + tPulse * 14;\n" +
          "        ctx.save();\n" +
          '        ctx.strokeStyle = "rgba(242, 209, 107, " + (0.65 + tPulse * 0.35).toFixed(2) + ")";\n' +
          '        ctx.fillStyle = "rgba(242, 209, 107, 0.14)";\n' +
          "        ctx.lineWidth = 3.5;\n" +
          "        ctx.beginPath();\n" +
          "        ctx.arc(tutTarget.x, tutTarget.y, ringR, 0, Math.PI * 2);\n" +
          "        ctx.fill();\n" +
          "        ctx.stroke();\n" +
          "        // Bouncing pointer chevron above target\n" +
          "        var arrowY = tutTarget.y - ringR - 14 - (gfx.ambientMotion ? tPulse * 8 : 0);\n" +
          '        ctx.fillStyle = "#f2d16b";\n' +
          "        ctx.beginPath();\n" +
          "        ctx.moveTo(tutTarget.x, arrowY + 14);\n" +
          "        ctx.lineTo(tutTarget.x - 11, arrowY);\n" +
          "        ctx.lineTo(tutTarget.x + 11, arrowY);\n" +
          "        ctx.closePath();\n" +
          "        ctx.fill();\n" +
          "        ctx.restore();\n" +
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
        desc: "Upgrade _tutorialSteps with exact what-to-click / where-to-click steps and interactive tasks",
        search:
          "    // IN_DEPTH_TUTORIAL_V2\n" +
          "    _tutorialSteps: [\n" +
          "      {\n" +
          '        title: "1. Welcome & Controls",\n' +
          '        body: "Drag to pan, scroll or pinch to zoom, and tap any building, animal, or plot to inspect it. Press F (or Fullscreen) for distraction-free play, and toggle GFX: High/Low anytime.",\n' +
          "        x: 1160, y: 380\n" +
          "      },\n" +
          "      {\n" +
          '        title: "2. Grandparents\' Farmhouse",\n' +
          '        body: "Your homestead hub. Tap it to Sleep to Next Morning (advancing days, seasons & weather), open the Dairy & Kitchen to craft Butter/Cheese/Baked Goods, or buy Farm Repairs & Upgrades.",\n' +
          "        x: 1160, y: 380\n" +
          "      },\n" +
          "      {\n" +
          '        title: "3. Hen Coop & Poultry",\n' +
          '        body: "Tap the Coop to collect Eggs, refill feed & water, clean straw, and hatch chicks (needs Barnaby the rooster). Keep coop care high so hens stay healthy and lay steadily.",\n' +
          "        x: 1600, y: 420\n" +
          "      },\n" +
          "      {\n" +
          '        title: "4. Dairy Barn & Cattle",\n' +
          '        body: "Tap the Barn to milk cows, stock hay, lay fresh bedding, and breed calves. Tap individual cows to Brush them—higher Trust upgrades milk from Standard to Rich and Artisan!",\n' +
          "        x: 580, y: 455\n" +
          "      },\n" +
          "      {\n" +
          '        title: "5. Main Crop Fields",\n' +
          '        body: "Use the bottom toolbar (Plough → Compost → Sow → Water → Weed → Protect → Harvest) and drag across plots. Watch for ★ in-season seeds, rotate crop families for +20% yield, and build a Scarecrow, Frost Cloths, Sprinklers & Tractor!",\n' +
          "        x: 1180, y: 940\n" +
          "      },\n" +
          "      {\n" +
          '        title: "6. Hay Meadow (Free Forage)",\n' +
          '        body: "5-step cycle: Mow → Turn (dries faster) → wait until golden Dry (avoid Rain!) → Bale (4 bales) → Stack to Barn. Convert stacked Hay to free Cattle Feed, save it for Winter auto-forage, or sell surplus (+9c).",\n' +
          "        x: 470, y: 960\n" +
          "      },\n" +
          "      {\n" +
          '        title: "7. Grain Silo & Root Cellar",\n' +
          '        body: "Tap the Silo to mill Grain into Poultry Feed, pack Alfalfa into Cattle Feed, or collect free Compost. Tap the Root Cellar to turn 1 harvested crop into 3 fresh seeds and upgrade storage.",\n' +
          "        x: 940, y: 560\n" +
          "      },\n" +
          "      {\n" +
          '        title: "8. Apple & Pear Orchard",\n' +
          '        body: "Holds 12 fruit trees (2 starter trees already growing). Plant Apple or Pear saplings, wait for them to fruit, and harvest in one tap. Nearby beehives boost orchard yields!",\n' +
          "        x: 1840, y: 915\n" +
          "      },\n" +
          "      {\n" +
          '        title: "9. Spring Pond & Ducks",\n' +
          '        body: "Build the Duck Shelter at the pond to raise swimming ducks. Feed them poultry feed, collect high-value Duck Eggs, and hatch ducklings.",\n' +
          "        x: 1960, y: 400\n" +
          "      },\n" +
          "      {\n" +
          '        title: "10. Rabbit Hutch (Pets)",\n' +
          '        body: "Build the cedar Hutch (75c) to raise gentle Dutch, Holland Lop, and Angora rabbits. Feed, clean, breed baby kits, and Adopt Out grown rabbits to village families (+35c).",\n' +
          "        x: 1970, y: 600\n" +
          "      },\n" +
          "      {\n" +
          '        title: "11. Sheep & Goat Pen",\n' +
          '        body: "Build the Pen (110c) for Woolly the sheep and Nanny the goat. Shear thick Wool (+14c), milk Goats for Goat Milk (+12c or Artisan Goat Cheese), and breed lambs & kids.",\n' +
          "        x: 490, y: 1350\n" +
          "      },\n" +
          "      {\n" +
          '        title: "12. Beehives & Apiary",\n' +
          '        body: "Build the Apiary (90c) and expand up to 4 hives. Harvest golden Honey (+16c) and enjoy a +25% to +40% pollination bonus on nearby crops & orchard trees (bees rest in Winter).",\n' +
          "        x: 1455, y: 1285\n" +
          "      },\n" +
          "      {\n" +
          '        title: "13. Horse Stable & Market Cart",\n' +
          '        body: "Build the Stable (160c) to welcome Chestnut. Ride around the farm by tapping anywhere, or Hitch the Market Cart to earn a +15% bonus on all bulk market sales!",\n' +
          "        x: 1750, y: 1330\n" +
          "      },\n" +
          "      {\n" +
          '        title: "14. Scout the Farm Dog",\n' +
          '        body: "Scout patrols your farmyard. Tap him to pet (+Mood) or click Patrol Fields to immediately chase away any birds pecking at your ripening crops.",\n' +
          "        x: 1085, y: 535\n" +
          "      },\n" +
          "      {\n" +
          '        title: "15. Market, Village & Fairs",\n' +
          '        body: "Open Market to Sell All, complete +35% Village Orders, do free Odd Jobs, and check your Ledger. Open Village for neighbor requests, story chapters & Day 7 Seasonal Fairs!",\n' +
          "        x: 1200, y: 1380\n" +
          "      }\n" +
          "    ],",
        replace:
          "    // INTERACTIVE_TUTORIAL_V3\n" +
          "    _tutorialSteps: [\n" +
          "      {\n" +
          '        title: "1. Welcome & Controls",\n' +
          '        body: "Drag to pan, scroll or pinch to zoom, and tap/click any building, animal, or plot to inspect it. Press F (or Fullscreen at top-right) for distraction-free play.",\n' +
          "        x: 1160, y: 380,\n" +
          '        task: "Tip: Use Focus Here anytime to re-center on the glowing ring."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "2. Grandparents\' Farmhouse",\n' +
          '        body: "Click/tap the Farmhouse under the glowing ring. Inside its bottom card, click Sleep to Next Morning, Dairy & Kitchen (butter/cheese/baking), or Repairs & Upgrades.",\n' +
          "        x: 1160, y: 380,\n" +
          '        expectZone: "farmhouse",\n' +
          '        task: "Try it: Click/tap the Farmhouse on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "3. Hen Coop & Poultry",\n' +
          '        body: "Click/tap the Hen Coop to open its card. Click Collect Eggs, Feed Hens, Refill Water, Clean Straw, or Hatch Chick (needs Barnaby the rooster).",\n' +
          "        x: 1600, y: 420,\n" +
          '        expectZone: "coop",\n' +
          '        task: "Try it: Click/tap the Hen Coop on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "4. Dairy Barn & Cattle",\n' +
          '        body: "Click/tap the red Dairy Barn to Milk Cows, Stock Hay, Lay Bedding, or Breed Calf. Click any cow directly and press Brush (+Trust) to upgrade milk to Rich & Artisan!",\n' +
          "        x: 580, y: 455,\n" +
          '        expectZone: "barn",\n' +
          '        task: "Try it: Click/tap the Dairy Barn on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "5. Main Crop Fields (Drag-to-Work)",\n' +
          '        body: "Look at the highlighted Field Toolbar at the bottom. 1) Click Plough, then press & drag across brown plots. 2) Pick a ★ in-season seed in the dropdown, click Sow, and drag. 3) Click Water and drag! Switch back to Pan to move the map. Tap the field border to buy a Scarecrow or Frost Cloths.",\n' +
          "        x: 1180, y: 940,\n" +
          '        highlight: "#field-toolbar",\n' +
          '        expectTool: "plough",\n' +
          '        task: "Try it: Click Plough in the bottom toolbar, then drag across a plot!"\n' +
          "      },\n" +
          "      {\n" +
          '        title: "6. Hay Meadow (Free Forage)",\n' +
          '        body: "Click/tap the green Hay Meadow under the glowing ring. Follow the 5 buttons in its card: 1) Mow Meadow → 2) Turn Hay (dries faster) → wait until golden Dry (avoid Rain!) → 3) Bale Dry Hay → 4) Stack Bales to Barn (+4). Then click Use 1 Hay → Cattle Feed for free feed!",\n' +
          "        x: 470, y: 960,\n" +
          '        expectZone: "meadow",\n' +
          '        task: "Try it: Click/tap the Hay Meadow on the map and press Mow Meadow."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "7. Grain Silo & Root Cellar",\n' +
          '        body: "Click/tap the tall Grain Silo (glowing ring) to click Mill Grain → +2 Poultry Feed, Pack Alfalfa → +2 Cattle Feed, or Collect Farm Compost (+3). Right beside it, tap the Root Cellar to click Save 3 Seeds from 1 Crop or Upgrade Cellar.",\n' +
          "        x: 940, y: 560,\n" +
          '        expectZone: "silo",\n' +
          '        task: "Try it: Click/tap the Grain Silo on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "8. Apple & Pear Orchard",\n' +
          '        body: "Click/tap the Orchard under the glowing ring (2 starter trees are already growing). In its card, click Plant Apple Sapling (28c) or Plant Pear Sapling (30c). When red apples or golden pears appear, click Harvest Ripe Fruit!",\n' +
          "        x: 1840, y: 915,\n" +
          '        expectZone: "orchard",\n' +
          '        task: "Try it: Click/tap the Apple & Pear Orchard on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "9. Spring Pond & Ducks",\n' +
          '        body: "Click/tap the blue Spring Pond under the glowing ring. Click Build Duck Shelter (70c) to welcome swimming ducks. Afterwards, tap the pond anytime to Collect Duck Eggs, Feed Ducks, or Hatch Duckling.",\n' +
          "        x: 1960, y: 400,\n" +
          '        expectZone: "pond",\n' +
          '        task: "Try it: Click/tap the Spring Pond on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "10. Rabbit Hutch (Pet Adoption)",\n' +
          '        body: "Click/tap the fenced Rabbit Hutch south of the pond. Click Build Hutch (75c) for Clover & Mochi. Click Feed Rabbits, Clean Hutch, and Breed Baby Kit. Tap any rabbit directly and click Adopt Out as Pet (+35c)!",\n' +
          "        x: 1970, y: 600,\n" +
          '        expectZone: "rabbit_hutch",\n' +
          '        task: "Try it: Click/tap the Rabbit Hutch on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "11. Sheep & Goat Pen",\n' +
          '        body: "Click/tap the Sheep & Goat Pen south of the Hay Meadow. Click Build Pen (110c) for Woolly & Nanny. Later, click Shear All for Wool (+14c), Milk Goats for Goat Milk (+12c), Feed Pen, or Breed Lamb/Kid.",\n' +
          "        x: 490, y: 1350,\n" +
          '        expectZone: "sheep_pen",\n' +
          '        task: "Try it: Click/tap the Sheep & Goat Pen on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "12. Beehives & Apiary",\n' +
          '        body: "Click/tap the wildflower Apiary south of the crop fields. Click Build Apiary (90c) to place your first hive and see its golden Pollination Ring (+25% to +40% crop & orchard yields). Click Harvest Honey & Add Beehive (up to 4 hives).",\n' +
          "        x: 1455, y: 1285,\n" +
          '        expectZone: "apiary",\n' +
          '        task: "Try it: Click/tap the Beehives & Apiary on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "13. Horse Stable & Market Cart",\n' +
          '        body: "Click/tap the Horse Stable south of the Orchard and click Build Stable (160c) for Chestnut. Click Ride Chestnut (then tap anywhere to gallop!) or click Hitch Market Cart for a +15% bonus on all bulk market sales.",\n' +
          "        x: 1750, y: 1330,\n" +
          '        expectZone: "horse_stable",\n' +
          '        task: "Try it: Click/tap the Horse Stable on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "14. Scout the Farm Dog",\n' +
          '        body: "Look for Scout (the Border Collie with a red bandana) patrolling below the Farmhouse. Click/tap Scout directly to Pet him (+Mood) or click Patrol Fields (Shoo Birds) to clear birds off your crops instantly.",\n' +
          "        x: 1085, y: 535,\n" +
          '        expectSpecies: "dog",\n' +
          '        task: "Try it: Click/tap Scout the Farm Dog on the map."\n' +
          "      },\n" +
          "      {\n" +
          '        title: "15. Market, Village & Fairs",\n' +
          '        body: "Click the highlighted Market button at the top-right to Sell All, deliver +35% Village Orders, or do free Odd Jobs. Click Village next to it for neighbor requests, story chapters & Day 7 Seasonal Fairs!",\n' +
          "        x: 1200, y: 1380,\n" +
          '        highlight: "#btn-open-market",\n' +
          '        expectModal: "market",\n' +
          '        task: "Try it: Click the highlighted Market button in the top-right bar."\n' +
          "      }\n" +
          "    ],"
      },
      {
        desc: "Add UI highlight cleanup, task status pill, and interactive completion hooks",
        search:
          "    // FIX_TUTORIAL_FOCUS\n" +
          "    showTutorial: function (stepIdx) {\n" +
          "      if (!els.tutBanner) return;\n" +
          "      var steps = this._tutorialSteps;\n" +
          "      var idx = Math.max(0, Math.min(steps.length - 1, stepIdx || 0));\n" +
          "      var st = DF.State.get();\n" +
          "      if (!st.tutorial) st.tutorial = { step: 0, dismissed: false };\n" +
          "      st.tutorial.step = idx;\n" +
          "      st.tutorial.dismissed = false;\n" +
          "      this._currentTutStep = idx;\n" +
          "      var s = steps[idx];\n" +
          "      els.tutTitle.textContent = s.title;\n" +
          '      els.tutStepLabel.textContent = "Step " + (idx + 1) + " of " + steps.length;\n' +
          "      els.tutBody.textContent = s.body;\n" +
          "      if (els.btnTutPrev) els.btnTutPrev.disabled = idx === 0;\n" +
          '      if (els.btnTutNext) els.btnTutNext.textContent = idx === steps.length - 1 ? "Done" : "Next";\n' +
          '      els.tutBanner.classList.remove("hidden");\n' +
          "      this.focusTutorialTarget(idx);\n" +
          "    },\n\n" +
          "    hideTutorial: function (dismiss) {\n" +
          '      if (els.tutBanner) els.tutBanner.classList.add("hidden");\n' +
          "      if (dismiss) {\n" +
          "        var st = DF.State.get();\n" +
          "        if (!st.tutorial) st.tutorial = { step: 0, dismissed: true };\n" +
          "        st.tutorial.dismissed = true;\n" +
          "        DF.State.saveToStorage();\n" +
          "      }\n" +
          "    },",
        replace:
          "    // INTERACTIVE_TUTORIAL_V3\n" +
          "    _clearTutHighlights: function () {\n" +
          '      var old = document.querySelectorAll(".tut-highlight");\n' +
          "      for (var i = 0; i < old.length; i++) old[i].classList.remove(\"tut-highlight\");\n" +
          "    },\n\n" +
          "    getActiveTutorialTarget: function () {\n" +
          '      if (!els.tutBanner || els.tutBanner.classList.contains("hidden")) return null;\n' +
          '      var idx = typeof this._currentTutStep === "number" ? this._currentTutStep : 0;\n' +
          "      return this._tutorialSteps[idx] || null;\n" +
          "    },\n\n" +
          "    _ensureTutTaskEl: function () {\n" +
          "      if (els.tutTask) return els.tutTask;\n" +
          "      if (!els.tutBody || !els.tutBody.parentNode) return null;\n" +
          '      var div = document.createElement("div");\n' +
          '      div.id = "tut-task-pill";\n' +
          '      div.className = "tut-task-pill";\n' +
          "      els.tutBody.parentNode.insertBefore(div, els.tutBody.nextSibling);\n" +
          "      els.tutTask = div;\n" +
          "      return div;\n" +
          "    },\n\n" +
          "    _completeCurrentTutTask: function () {\n" +
          "      var taskEl = this._ensureTutTaskEl();\n" +
          '      if (!taskEl || taskEl.classList.contains("done")) return;\n' +
          '      taskEl.classList.add("done");\n' +
          '      taskEl.textContent = "✓ Done! Tap Next to continue.";\n' +
          "      DF.Audio.playClick(680);\n" +
          "    },\n\n" +
          "    checkTutorialInteraction: function (kind, value) {\n" +
          "      var s = this.getActiveTutorialTarget();\n" +
          "      if (!s) return;\n" +
          '      if (kind === "zone" && s.expectZone && s.expectZone === value) this._completeCurrentTutTask();\n' +
          '      if (kind === "species" && s.expectSpecies && s.expectSpecies === value) this._completeCurrentTutTask();\n' +
          '      if (kind === "tool" && s.expectTool && s.expectTool === value) this._completeCurrentTutTask();\n' +
          '      if (kind === "modal" && s.expectModal && s.expectModal === value) this._completeCurrentTutTask();\n' +
          "    },\n\n" +
          "    showTutorial: function (stepIdx) {\n" +
          "      if (!els.tutBanner) return;\n" +
          "      this._clearTutHighlights();\n" +
          "      var steps = this._tutorialSteps;\n" +
          "      var idx = Math.max(0, Math.min(steps.length - 1, stepIdx || 0));\n" +
          "      var st = DF.State.get();\n" +
          "      if (!st.tutorial) st.tutorial = { step: 0, dismissed: false };\n" +
          "      st.tutorial.step = idx;\n" +
          "      st.tutorial.dismissed = false;\n" +
          "      this._currentTutStep = idx;\n" +
          "      var s = steps[idx];\n" +
          "      els.tutTitle.textContent = s.title;\n" +
          '      els.tutStepLabel.textContent = "Step " + (idx + 1) + " of " + steps.length;\n' +
          "      els.tutBody.textContent = s.body;\n" +
          "      var taskEl = this._ensureTutTaskEl();\n" +
          "      if (taskEl) {\n" +
          '        taskEl.classList.remove("done");\n' +
          '        taskEl.textContent = s.task || "";\n' +
          '        taskEl.style.display = s.task ? "block" : "none";\n' +
          "      }\n" +
          "      if (s.highlight) {\n" +
          "        var hEl = document.querySelector(s.highlight);\n" +
          '        if (hEl) hEl.classList.add("tut-highlight");\n' +
          "      }\n" +
          "      if (els.btnTutPrev) els.btnTutPrev.disabled = idx === 0;\n" +
          '      if (els.btnTutNext) els.btnTutNext.textContent = idx === steps.length - 1 ? "Done" : "Next";\n' +
          '      els.tutBanner.classList.remove("hidden");\n' +
          "      this.focusTutorialTarget(idx);\n" +
          "    },\n\n" +
          "    hideTutorial: function (dismiss) {\n" +
          "      this._clearTutHighlights();\n" +
          '      if (els.tutBanner) els.tutBanner.classList.add("hidden");\n' +
          "      if (dismiss) {\n" +
          "        var st = DF.State.get();\n" +
          "        if (!st.tutorial) st.tutorial = { step: 0, dismissed: true };\n" +
          "        st.tutorial.dismissed = true;\n" +
          "        DF.State.saveToStorage();\n" +
          "      }\n" +
          "    },"
      },
      {
        desc: "Notify interactive tutorial when selecting a tool in Field Toolbar",
        search:
          '              if (tool !== "pan") DF.UI.showToast("Tool: " + btn.textContent + " — drag across plots!");',
        replace:
          '              if (tool !== "pan") DF.UI.showToast("Tool: " + btn.textContent + " — drag across plots!");\n' +
          '              if (DF.UI.checkTutorialInteraction) DF.UI.checkTutorialInteraction("tool", tool);'
      },
      {
        desc: "Notify interactive tutorial when opening Market modal",
        search:
          "      if (els.btnOpenMarket) {\n" +
          '        els.btnOpenMarket.addEventListener("click", function () {\n' +
          "          DF.Audio.playClick(540);\n" +
          '          DF.UI.openMarketModal("sell");\n' +
          "        });\n" +
          "      }",
        replace:
          "      if (els.btnOpenMarket) {\n" +
          '        els.btnOpenMarket.addEventListener("click", function () {\n' +
          "          DF.Audio.playClick(540);\n" +
          '          DF.UI.openMarketModal("sell");\n' +
          '          if (DF.UI.checkTutorialInteraction) DF.UI.checkTutorialInteraction("modal", "market");\n' +
          "        });\n" +
          "      }"
      },
      {
        desc: "Notify interactive tutorial when tapping a zone or animal on the map",
        search: "      // ANCHOR: ui_inspector_render",
        replace:
          "      // INTERACTIVE_TUTORIAL_V3\n" +
          "      if (DF.UI.checkTutorialInteraction) {\n" +
          '        if (selection.type === "zone") DF.UI.checkTutorialInteraction("zone", selection.id);\n' +
          '        else if (selection.type === "animal" && selection.data) DF.UI.checkTutorialInteraction("species", selection.data.species);\n' +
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
    console.log("Interactive tutorial patch is already applied. Nothing to do.");
    process.exit(0);
  }
  if (alreadyAppliedCount > 0) {
    console.error("[ERROR] Partial interactive tutorial state detected. Aborting without changes.");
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
    APPLY
      ? "Applying Interactive Tutorial Patch:"
      : "Dry run — planned Interactive Tutorial changes:"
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
  console.log("\nInteractive tutorial applied successfully.");
}

run();