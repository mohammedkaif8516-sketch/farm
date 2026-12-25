#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "TUTORIAL_PAUSE_DAY_TIMERS";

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
    file: "js/weather.js",
    edits: [
      {
        desc: "Block day clock and rollover while tutorial is active",
        search:
          "      var st = DF.State.get();\n" +
          "      if (st.paused) return;",
        replace:
          "      var st = DF.State.get();\n" +
          "      if (st.paused) return;\n" +
          "      // TUTORIAL_PAUSE_DAY_TIMERS\n" +
          "      if (DF.UI && DF.UI.isTutorialActive && DF.UI.isTutorialActive()) return;"
      }
    ]
  },
  {
    file: "js/ui.js",
    edits: [
      {
        desc: "Pause day timers on tutorial open and restore on completion/close",
        search:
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
          "    },",
        replace:
          "    // TUTORIAL_PAUSE_DAY_TIMERS\n" +
          "    isTutorialActive: function () {\n" +
          '      return !!(els.tutBanner && !els.tutBanner.classList.contains("hidden"));\n' +
          "    },\n\n" +
          "    showTutorial: function (stepIdx) {\n" +
          "      if (!els.tutBanner) return;\n" +
          "      this._clearTutHighlights();\n" +
          "      var steps = this._tutorialSteps;\n" +
          "      var idx = Math.max(0, Math.min(steps.length - 1, stepIdx || 0));\n" +
          "      var st = DF.State.get();\n" +
          '      if (typeof this._tutPrevPaused !== "boolean") {\n' +
          "        this._tutPrevPaused = !!st.paused;\n" +
          "      }\n" +
          "      st.paused = true;\n" +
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
          "      var st = DF.State.get();\n" +
          '      if (typeof this._tutPrevPaused === "boolean") {\n' +
          "        st.paused = this._tutPrevPaused;\n" +
          "        this._tutPrevPaused = null;\n" +
          "      } else {\n" +
          "        st.paused = false;\n" +
          "      }\n" +
          "      if (dismiss) {\n" +
          "        if (!st.tutorial) st.tutorial = { step: 0, dismissed: true };\n" +
          "        st.tutorial.dismissed = true;\n" +
          "        DF.State.saveToStorage();\n" +
          "      }\n" +
          "    },"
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
    console.log("Tutorial day-timer pause patch is already applied. Nothing to do.");
    process.exit(0);
  }
  if (alreadyAppliedCount > 0) {
    console.error("[ERROR] Partial tutorial day-timer pause state detected. Aborting.");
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
      ? "Applying Tutorial Day-Timer Pause Patch:"
      : "Dry run — planned Tutorial Day-Timer Pause changes:"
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
  console.log("\nTutorial day-timer pause patch applied successfully.");
}

run();