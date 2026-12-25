#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "IN_DEPTH_TUTORIAL_V2";
const TARGET_FILE = "js/ui.js";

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

const EDITS = [
  {
    desc: "Fix Next button to use dynamic _tutorialSteps.length",
    search:
      "      if (els.btnTutNext) {\n" +
      '        els.btnTutNext.addEventListener("click", function () {\n' +
      "          DF.Audio.playClick(560);\n" +
      "          var cur = DF.State.get().tutorial.step || 0;\n" +
      "          if (cur >= 5) DF.UI.hideTutorial(true);\n" +
      "          else DF.UI.showTutorial(cur + 1);\n" +
      "        });\n" +
      "      }",
    replace:
      "      // IN_DEPTH_TUTORIAL_V2\n" +
      "      if (els.btnTutNext) {\n" +
      '        els.btnTutNext.addEventListener("click", function () {\n' +
      "          DF.Audio.playClick(560);\n" +
      "          var cur = DF.State.get().tutorial.step || 0;\n" +
      "          var last = DF.UI._tutorialSteps.length - 1;\n" +
      "          if (cur >= last) DF.UI.hideTutorial(true);\n" +
      "          else DF.UI.showTutorial(cur + 1);\n" +
      "        });\n" +
      "      }"
  },
  {
    desc: "Replace 6-step tutorial with 15-step in-depth field-by-field guide",
    search:
      "    _tutorialSteps: [\n" +
      "      {\n" +
      '        title: "1. Welcome to Dawnfield Farm",\n' +
      '        body: "Drag to pan, scroll or pinch to zoom, and tap any building, animal, or plot to inspect it. Toggle GFX: High/Low anytime for smooth performance.",\n' +
      "        x: 1160, y: 380\n" +
      "      },\n" +
      "      {\n" +
      '        title: "2. Hen Coop & Fresh Eggs",\n' +
      '        body: "Tap the Hen Coop to collect eggs, feed hens, refill water, clean straw, and hatch fluffy chicks (with Barnaby the rooster!).",\n' +
      "        x: 1600, y: 420\n" +
      "      },\n" +
      "      {\n" +
      '        title: "3. Dairy Barn & Livestock",\n' +
      '        body: "Tap the Dairy Barn to milk cows, lay bedding, and breed calves. Brush cows to raise Trust for high-value Artisan Milk! Later, build the Duck Shelter, Sheep & Goat Pen, Stable, and Rabbit Hutch.",\n' +
      "        x: 580, y: 455\n" +
      "      },\n" +
      "      {\n" +
      '        title: "4. Drag-to-Work Crop Fields",\n' +
      '        body: "Pick Plough, Sow, Water, Weed, Protect, or Harvest in the bottom toolbar and drag across multiple plots in one swipe. Watch for ★ in-season seeds!",\n' +
      "        x: 1180, y: 940\n" +
      "      },\n" +
      "      {\n" +
      '        title: "5. Hay Meadow & Beehives",\n' +
      '        body: "Mow, turn, dry, bale, and stack meadow grass for free winter livestock feed. Build the Apiary south of the fields for golden Honey and +25% crop pollination!",\n' +
      "        x: 470, y: 960\n" +
      "      },\n" +
      "      {\n" +
      '        title: "6. Market, Kitchen & Restoration",\n' +
      '        body: "Open Market to sell goods, fulfill bonus Village Orders, or do free Odd Jobs. Tap the Farmhouse to churn Butter/Cheese, bake, buy Upgrades, or Sleep to the next day.",\n' +
      "        x: 1200, y: 1380\n" +
      "      }\n" +
      "    ],",
    replace:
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
      "    ],"
  }
];

function run() {
  const fullPath = path.join(process.cwd(), TARGET_FILE);
  if (!fs.existsSync(fullPath)) {
    console.error("[ERROR] Missing file:", TARGET_FILE);
    process.exit(1);
  }

  const data = readNormalized(fullPath);

  if (data.text.includes(MARKER)) {
    console.log("In-depth tutorial patch is already applied. Nothing to do.");
    process.exit(0);
  }

  let nextText = data.text;
  const planned = [];

  for (const edit of EDITS) {
    const count = countOccurrences(nextText, edit.search);
    if (count !== 1) {
      console.error(
        `[ERROR] ${TARGET_FILE}: "${edit.desc}" expected 1 match, found ${count}. Aborting.`
      );
      process.exit(1);
    }
    nextText = nextText.replace(edit.search, edit.replace);
    planned.push(`  - ${TARGET_FILE}: ${edit.desc}`);
  }

  console.log(
    APPLY
      ? "Applying In-Depth 15-Step Tutorial:"
      : "Dry run — planned In-Depth Tutorial changes:"
  );
  planned.forEach((line) => console.log(line));

  if (!APPLY) {
    console.log("\nNo files were modified. Run with --apply to write changes.");
    return;
  }

  writeWithEol(fullPath, nextText, data.eol);
  console.log("\nIn-depth 15-step tutorial applied successfully.");
}

run();