#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "FIX_MOBILE_TUTORIAL_FOCUS_V4";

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
        desc: "Compact mobile HUD, dock tutorial banner cleanly, and keep bottom toolbar clear",
        search: "/* ANCHOR: css_extra */",
        replace:
          "/* FIX_MOBILE_TUTORIAL_FOCUS_V4 */\n" +
          "@media (max-width: 680px) {\n" +
          "  #hud-top {\n" +
          "    padding: 6px 8px;\n" +
          "    gap: 4px;\n" +
          "  }\n" +
          "  #hud-top .hud-group {\n" +
          "    display: flex;\n" +
          "    flex-wrap: nowrap;\n" +
          "    overflow-x: auto;\n" +
          "    max-width: 100%;\n" +
          "    gap: 4px;\n" +
          "  }\n" +
          "  #hud-top .hud-pill,\n" +
          "  #hud-top .hud-btn {\n" +
          "    font-size: 0.74rem;\n" +
          "    padding: 5px 8px;\n" +
          "    min-height: 34px;\n" +
          "  }\n" +
          "  #tutorial-banner {\n" +
          "    position: fixed;\n" +
          "    top: auto;\n" +
          "    left: 8px;\n" +
          "    right: 8px;\n" +
          "    bottom: calc(68px + env(safe-area-inset-bottom, 0px));\n" +
          "    width: auto;\n" +
          "    max-height: 28vh;\n" +
          "    overflow-y: auto;\n" +
          "    padding: 8px 10px;\n" +
          "    z-index: 35;\n" +
          "  }\n" +
          "  #tutorial-banner #tut-body {\n" +
          "    font-size: 0.8rem;\n" +
          "    line-height: 1.3;\n" +
          "    margin: 4px 0;\n" +
          "  }\n" +
          "  #field-toolbar {\n" +
          "    left: 8px;\n" +
          "    right: 62px;\n" +
          "    width: auto;\n" +
          "    max-width: none;\n" +
          "    transform: none;\n" +
          "  }\n" +
          "}\n" +
          "/* ANCHOR: css_extra */"
      }
    ]
  },
  {
    file: "js/ui.js",
    edits: [
      {
        desc: "Snap and center camera on tutorial target across mobile and desktop",
        search:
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
          "    }",
        replace:
          "    // FIX_MOBILE_TUTORIAL_FOCUS_V4\n" +
          "    focusTutorialTarget: function (stepIdx) {\n" +
          "      var st = DF.State.get();\n" +
          '      var idx = typeof stepIdx === "number"\n' +
          "        ? stepIdx\n" +
          '        : (typeof this._currentTutStep === "number" ? this._currentTutStep : ((st.tutorial && st.tutorial.step) || 0));\n' +
          "      var s = this._tutorialSteps[idx];\n" +
          "      if (!s || !st.camera) return;\n" +
          "      if (st.stable && st.stable.riding) {\n" +
          "        st.stable.riding = false;\n" +
          "      }\n" +
          "      var isMobile = window.innerWidth <= 680;\n" +
          "      var yOffset = isMobile ? -70 : 0;\n" +
          "      var cam = st.camera;\n" +
          "      cam.targetX = s.x;\n" +
          "      cam.targetY = s.y + yOffset;\n" +
          "      cam.x = cam.targetX;\n" +
          "      cam.y = cam.targetY;\n" +
          "      cam.vx = 0;\n" +
          "      cam.vy = 0;\n" +
          "      if (DF.Main) {\n" +
          "        DF.Main._toolDragging = false;\n" +
          "      }\n" +
          "      if (DF.Renderer && DF.Renderer.setCamera) {\n" +
          "        DF.Renderer.setCamera(cam.x, cam.y, cam.zoom);\n" +
          "      }\n" +
          "      DF.State.markDirty();\n" +
          "    }"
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
    if (data.text.includes(MARKER)) alreadyAppliedCount++;
  }

  if (alreadyAppliedCount === PATCHES.length) {
    console.log("Mobile tutorial focus fix is already applied.");
    process.exit(0);
  }
  if (alreadyAppliedCount > 0) {
    console.error("[ERROR] Partial fix state detected. Aborting.");
    process.exit(1);
  }

  for (const patch of PATCHES) {
    let text = loaded.get(patch.file).text;
    for (const edit of patch.edits) {
      const count = countOccurrences(text, edit.search);
      if (count !== 1) {
        console.error(`[ERROR] ${patch.file}: "${edit.desc}" found ${count} matches.`);
        process.exit(1);
      }
      text = text.replace(edit.search, edit.replace);
    }
    loaded.get(patch.file).nextText = text;
  }

  if (!APPLY) {
    console.log("Dry run OK. Run with --apply to write changes.");
    return;
  }

  for (const patch of PATCHES) {
    const entry = loaded.get(patch.file);
    writeWithEol(path.join(root, patch.file), entry.nextText, entry.eol);
  }
  console.log("Applied mobile tutorial & focus fix.");
}

run();