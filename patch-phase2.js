#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "FIX_TUTORIAL_FOCUS";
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

const SEARCH =
  "    showTutorial: function (stepIdx) {\n" +
  "      if (!els.tutBanner) return;\n" +
  "      var steps = this._tutorialSteps;\n" +
  "      var idx = Math.max(0, Math.min(steps.length - 1, stepIdx || 0));\n" +
  "      var st = DF.State.get();\n" +
  "      st.tutorial.step = idx;\n" +
  "      st.tutorial.dismissed = false;\n" +
  "      var s = steps[idx];\n" +
  "      els.tutTitle.textContent = s.title;\n" +
  '      els.tutStepLabel.textContent = "Step " + (idx + 1) + " of " + steps.length;\n' +
  "      els.tutBody.textContent = s.body;\n" +
  "      if (els.btnTutPrev) els.btnTutPrev.disabled = idx === 0;\n" +
  '      if (els.btnTutNext) els.btnTutNext.textContent = idx === steps.length - 1 ? "Done" : "Next";\n' +
  '      els.tutBanner.classList.remove("hidden");\n' +
  "    },\n\n" +
  "    hideTutorial: function (dismiss) {\n" +
  '      if (els.tutBanner) els.tutBanner.classList.add("hidden");\n' +
  "      if (dismiss) {\n" +
  "        DF.State.get().tutorial.dismissed = true;\n" +
  "        DF.State.saveToStorage();\n" +
  "      }\n" +
  "    },\n\n" +
  "    focusTutorialTarget: function () {\n" +
  "      var idx = DF.State.get().tutorial.step || 0;\n" +
  "      var s = this._tutorialSteps[idx];\n" +
  "      if (!s) return;\n" +
  "      var cam = DF.State.get().camera;\n" +
  "      cam.targetX = s.x;\n" +
  "      cam.targetY = s.y;\n" +
  "      if (!DF.State.getGraphicsConfig().smoothCamera) {\n" +
  "        cam.x = cam.targetX;\n" +
  "        cam.y = cam.targetY;\n" +
  "      }\n" +
  "      DF.State.markDirty();\n" +
  "    }";

const REPLACE =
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
  "    },\n\n" +
  "    focusTutorialTarget: function (stepIdx) {\n" +
  "      var st = DF.State.get();\n" +
  '      var idx = typeof stepIdx === "number"\n' +
  "        ? stepIdx\n" +
  '        : (typeof this._currentTutStep === "number" ? this._currentTutStep : ((st.tutorial && st.tutorial.step) || 0));\n' +
  "      var s = this._tutorialSteps[idx];\n" +
  "      if (!s) return;\n" +
  "      if (st.stable && st.stable.riding) {\n" +
  "        st.stable.riding = false;\n" +
  "      }\n" +
  "      var cam = st.camera;\n" +
  "      cam.targetX = s.x;\n" +
  "      cam.targetY = s.y;\n" +
  "      if (!DF.State.getGraphicsConfig().smoothCamera) {\n" +
  "        cam.x = s.x;\n" +
  "        cam.y = s.y;\n" +
  "      }\n" +
  "      DF.State.markDirty();\n" +
  "    }";

function run() {
  const fullPath = path.join(process.cwd(), TARGET_FILE);
  if (!fs.existsSync(fullPath)) {
    console.error("[ERROR] Missing file:", TARGET_FILE);
    process.exit(1);
  }

  const data = readNormalized(fullPath);

  if (data.text.includes(MARKER)) {
    console.log("Tutorial focus fix is already applied. Nothing to do.");
    process.exit(0);
  }

  const count = countOccurrences(data.text, SEARCH);
  if (count !== 1) {
    console.error(`[ERROR] ${TARGET_FILE}: expected 1 match, found ${count}. Aborting.`);
    process.exit(1);
  }

  console.log(
    APPLY
      ? "Applying Tutorial Focus Fix:"
      : "Dry run — planned Tutorial Focus Fix:"
  );
  console.log(`  - ${TARGET_FILE}: Auto-focus camera on Next/Back and harden focusTutorialTarget`);

  if (!APPLY) {
    console.log("\nNo files were modified. Run with --apply to write changes.");
    return;
  }

  const nextText = data.text.replace(SEARCH, REPLACE);
  writeWithEol(fullPath, nextText, data.eol);
  console.log("\nTutorial focus fix applied successfully.");
}

run();