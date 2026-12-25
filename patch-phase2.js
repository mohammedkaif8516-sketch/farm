#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "PHASE15_VILLAGERS_STORY";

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
        desc: "Add Village & Story button to top HUD",
        search: "        <!-- ANCHOR: hud_top_actions -->",
        replace:
          '        <button id="btn-open-village" class="hud-btn" type="button" aria-label="Open Village and Story">\n' +
          "          Village\n" +
          "        </button>\n" +
          "        <!-- PHASE15_VILLAGERS_STORY -->\n" +
          "        <!-- ANCHOR: hud_top_actions -->"
      },
      {
        desc: "Add Village & Story modal to modals_container",
        search: "    <!-- ANCHOR: modals_container -->",
        replace:
          "    <!-- PHASE15_VILLAGERS_STORY: Villagers & Story Modal -->\n" +
          '    <div id="village-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="village-modal-title">\n' +
          '      <div class="modal-card modal-wide">\n' +
          '        <div class="inspector-header">\n' +
          "          <div>\n" +
          '            <h2 id="village-modal-title">Dawnfield Village &amp; Story</h2>\n' +
          '            <p class="inspector-sub">Neighbors who knew your grandparents &amp; restoration milestones</p>\n' +
          "          </div>\n" +
          '          <button id="btn-close-village" class="hud-btn icon-btn" type="button" aria-label="Close Village">×</button>\n' +
          "        </div>\n" +
          '        <div id="village-body" class="market-tab-body"></div>\n' +
          "      </div>\n" +
          "    </div>\n\n" +
          "    <!-- ANCHOR: modals_container -->"
      }
    ]
  },
  {
    file: "js/data.js",
    edits: [
      {
        desc: "Add VILLAGERS and STORY_CHAPTERS to DF.Data",
        search:
          '        desc: "Unlocks one-tap Plough All and Harvest All in the Main Crop Fields."\n' +
          "      }\n" +
          "    ]\n\n" +
          "    // ANCHOR: data_extra",
        replace:
          '        desc: "Unlocks one-tap Plough All and Harvest All in the Main Crop Fields."\n' +
          "      }\n" +
          "    ],\n\n" +
          "    // PHASE15_VILLAGERS_STORY\n" +
          "    VILLAGERS: [\n" +
          "      {\n" +
          '        id: "clara",\n' +
          '        name: "Clara",\n' +
          '        role: "Village Baker",\n' +
          '        story: "Your grandmother taught me how to glaze honey cake when I was ten. Seeing smoke from your chimney again warms the whole valley.",\n' +
          '        reqLabel: "1 Golden Honey Cake",\n' +
          '        reqType: "crafted",\n' +
          '        reqKey: "honey_cake",\n' +
          "        reqQty: 1,\n" +
          "        reward: 75\n" +
          "      },\n" +
          "      {\n" +
          '        id: "arthur",\n' +
          '        name: "Arthur",\n' +
          '        role: "Old Carpenter",\n' +
          '        story: "Your grandfather and I raised those red barn rafters together. Good timber lasts when someone cares for it.",\n' +
          '        reqLabel: "2 Wool Fleeces",\n' +
          '        reqType: "wool",\n' +
          '        reqKey: "wool",\n' +
          "        reqQty: 2,\n" +
          "        reward: 48\n" +
          "      },\n" +
          "      {\n" +
          '        id: "meera",\n' +
          '        name: "Meera",\n' +
          '        role: "Herbalist & Apiarist",\n' +
          '        story: "The clover and wildflowers on Dawnfield Farm always brought the sweetest honey. Keep the bees happy and your orchard will thrive.",\n' +
          '        reqLabel: "1 Artisan Goat Cheese",\n' +
          '        reqType: "crafted",\n' +
          '        reqKey: "goat_cheese",\n' +
          "        reqQty: 1,\n" +
          "        reward: 68\n" +
          "      },\n" +
          "      {\n" +
          '        id: "sam",\n' +
          '        name: "Sam",\n' +
          '        role: "Post Carrier",\n' +
          '        story: "My little sister has been dreaming of a gentle pet rabbit from your hutch! I\'ll bring extra coins for a good home.",\n' +
          '        reqLabel: "1 Pet Rabbit (from Hutch)",\n' +
          '        reqType: "rabbit",\n' +
          '        reqKey: "rabbit",\n' +
          "        reqQty: 1,\n" +
          "        reward: 58\n" +
          "      }\n" +
          "    ],\n\n" +
          "    STORY_CHAPTERS: [\n" +
          "      {\n" +
          '        id: "ch1",\n' +
          '        title: "Chapter 1: A New Morning",\n' +
          '        goal: "Keep 4+ poultry and collect eggs or harvest crops.",\n' +
          '        note: "Grandpa\'s journal says: \'Start small — a warm coop and turned loam will carry you through any season.\'",\n' +
          "        reward: 45\n" +
          "      },\n" +
          "      {\n" +
          '        id: "ch2",\n' +
          '        title: "Chapter 2: Living Pastures",\n' +
          '        goal: "Build at least 2 new animal habitats (Duck Shelter, Sheep Pen, Stable, Hutch, or Apiary).",\n' +
          '        note: "The valley is alive again with quacking ducks, bleating sheep, and buzzing bees.",\n' +
          "        reward: 75\n" +
          "      },\n" +
          "      {\n" +
          '        id: "ch3",\n' +
          '        title: "Chapter 3: Hearth & Kitchen",\n' +
          '        goal: "Craft any Butter, Cheese, or Baked Good in the Dairy & Kitchen.",\n' +
          '        note: "The scent of fresh bread and churned butter drifts down the market lane.",\n' +
          "        reward: 85\n" +
          "      },\n" +
          "      {\n" +
          '        id: "ch4",\n' +
          '        title: "Chapter 4: Dawnfield Restored",\n' +
          '        goal: "Restore the Farmhouse and complete at least 3 Farm Upgrades.",\n' +
          '        note: "Your grandparents\' farm stands prouder than ever — a thriving home for generations to come.",\n' +
          "        reward: 150\n" +
          "      }\n" +
          "    ]\n\n" +
          "    // ANCHOR: data_extra"
      }
    ]
  },
  {
    file: "js/state.js",
    edits: [
      {
        desc: "Add story chapters and villager friendship state to initial state",
        search:
          "        tractor: false\n" +
          "      }\n" +
          "      // ANCHOR: state_fields",
        replace:
          "        tractor: false\n" +
          "      },\n" +
          "      // PHASE15_VILLAGERS_STORY\n" +
          "      story: {\n" +
          "        claimedChapters: {},\n" +
          "        friendship: { clara: 1, arthur: 1, meera: 1, sam: 1 },\n" +
          "        completedRequests: {}\n" +
          "      }\n" +
          "      // ANCHOR: state_fields"
      }
    ]
  },
  {
    file: "js/economy.js",
    edits: [
      {
        desc: "Add villager request fulfillment and story chapter milestone methods",
        search:
          "      return { ok: true, name: item.name };\n" +
          "    }\n\n" +
          "    // ANCHOR: economy_methods",
        replace:
          "      return { ok: true, name: item.name };\n" +
          "    },\n\n" +
          "    // PHASE15_VILLAGERS_STORY\n" +
          "    canFulfillVillagerRequest: function (v) {\n" +
          "      var st = DF.State.get();\n" +
          "      if (!v || (st.story && st.story.completedRequests[v.id])) return false;\n" +
          "      var inv = st.inventory;\n" +
          '      if (v.reqType === "crafted") {\n' +
          "        return ((inv.crafted && inv.crafted[v.reqKey]) || 0) >= v.reqQty;\n" +
          "      }\n" +
          '      if (v.reqType === "wool") {\n' +
          "        return (inv.wool || 0) >= v.reqQty;\n" +
          "      }\n" +
          '      if (v.reqType === "rabbit") {\n' +
          "        for (var i = 0; i < st.animals.length; i++) {\n" +
          '          if (st.animals[i].species === "rabbit" && st.animals[i].role === "rabbit") return true;\n' +
          "        }\n" +
          "        return false;\n" +
          "      }\n" +
          "      return false;\n" +
          "    },\n\n" +
          "    fulfillVillagerRequest: function (villagerId) {\n" +
          "      var list = DF.Data.VILLAGERS || [];\n" +
          "      var v = null;\n" +
          "      for (var i = 0; i < list.length; i++) {\n" +
          "        if (list[i].id === villagerId) { v = list[i]; break; }\n" +
          "      }\n" +
          "      if (!v || !this.canFulfillVillagerRequest(v)) return { ok: false };\n\n" +
          "      var st = DF.State.get();\n" +
          "      var inv = st.inventory;\n" +
          '      if (v.reqType === "crafted") {\n' +
          "        inv.crafted[v.reqKey] -= v.reqQty;\n" +
          '      } else if (v.reqType === "wool") {\n' +
          "        inv.wool -= v.reqQty;\n" +
          '      } else if (v.reqType === "rabbit") {\n' +
          "        for (var r = 0; r < st.animals.length; r++) {\n" +
          '          if (st.animals[r].species === "rabbit" && st.animals[r].role === "rabbit") {\n' +
          "            st.animals.splice(r, 1);\n" +
          "            break;\n" +
          "          }\n" +
          "        }\n" +
          "      }\n\n" +
          "      st.story.completedRequests[v.id] = true;\n" +
          "      st.story.friendship[v.id] = Math.min(5, (st.story.friendship[v.id] || 1) + 2);\n" +
          "      this.addMoney(v.reward);\n" +
          "      DF.State.markDirty();\n" +
          "      return { ok: true, name: v.name, reward: v.reward };\n" +
          "    },\n\n" +
          "    isStoryChapterReady: function (chapterId) {\n" +
          "      var st = DF.State.get();\n" +
          '      if (chapterId === "ch1") {\n' +
          "        return DF.Animals.getPoultryCount() >= 4;\n" +
          "      }\n" +
          '      if (chapterId === "ch2") {\n' +
          "        var built = 0;\n" +
          "        if (st.pond && st.pond.shelterBuilt) built++;\n" +
          "        if (st.sheepPen && st.sheepPen.built) built++;\n" +
          "        if (st.stable && st.stable.built) built++;\n" +
          "        if (st.hutch && st.hutch.built) built++;\n" +
          "        if (st.apiary && st.apiary.built) built++;\n" +
          "        return built >= 2;\n" +
          "      }\n" +
          '      if (chapterId === "ch3") {\n' +
          "        return this.getCraftedSummary().count > 0;\n" +
          "      }\n" +
          '      if (chapterId === "ch4") {\n' +
          "        var u = st.upgrades || {};\n" +
          "        var uCount = 0;\n" +
          "        var uk = Object.keys(u);\n" +
          "        for (var i = 0; i < uk.length; i++) if (u[uk[i]]) uCount++;\n" +
          "        return !!u.farmhouseRepaired && uCount >= 3;\n" +
          "      }\n" +
          "      return false;\n" +
          "    },\n\n" +
          "    claimStoryChapter: function (chapterId) {\n" +
          "      var st = DF.State.get();\n" +
          "      if (st.story.claimedChapters[chapterId]) return { ok: false };\n" +
          "      if (!this.isStoryChapterReady(chapterId)) return { ok: false };\n" +
          "      var chs = DF.Data.STORY_CHAPTERS || [];\n" +
          "      for (var i = 0; i < chs.length; i++) {\n" +
          "        if (chs[i].id === chapterId) {\n" +
          "          st.story.claimedChapters[chapterId] = true;\n" +
          "          this.addMoney(chs[i].reward);\n" +
          "          DF.State.markDirty();\n" +
          "          return { ok: true, title: chs[i].title, reward: chs[i].reward };\n" +
          "        }\n" +
          "      }\n" +
          "      return { ok: false };\n" +
          "    }\n\n" +
          "    // ANCHOR: economy_methods"
      }
    ]
  },
  {
    file: "js/ui.js",
    edits: [
      {
        desc: "Bind Village & Story modal elements in ui.init",
        search: "      // ANCHOR: ui_init_bindings",
        replace:
          "      // PHASE15_VILLAGERS_STORY\n" +
          '      els.btnOpenVillage = document.getElementById("btn-open-village");\n' +
          '      els.villageModal = document.getElementById("village-modal");\n' +
          '      els.villageBody = document.getElementById("village-body");\n' +
          '      els.btnCloseVillage = document.getElementById("btn-close-village");\n' +
          "      if (els.btnOpenVillage) {\n" +
          '        els.btnOpenVillage.addEventListener("click", function () {\n' +
          "          DF.Audio.playClick(540);\n" +
          "          DF.UI.openVillageModal();\n" +
          "        });\n" +
          "      }\n" +
          "      if (els.btnCloseVillage) {\n" +
          '        els.btnCloseVillage.addEventListener("click", function () {\n' +
          "          DF.Audio.playClick(420);\n" +
          "          DF.UI.closeVillageModal();\n" +
          "        });\n" +
          "      }\n\n" +
          "      // ANCHOR: ui_init_bindings"
      },
      {
        desc: "Add Village & Story button to Farmhouse Inspector",
        search: "      // ANCHOR: ui_inspector_render",
        replace:
          "      // PHASE15_VILLAGERS_STORY\n" +
          '      if (selection.type === "zone" && selection.id === "farmhouse") {\n' +
          '        addBtn("Village & Story", "", function () {\n' +
          "          DF.Audio.playClick(540);\n" +
          "          DF.UI.openVillageModal();\n" +
          "        }, false);\n" +
          "      }\n\n" +
          "      // ANCHOR: ui_inspector_render"
      },
      {
        desc: "Add openVillageModal, closeVillageModal, and renderVillageModal to DF.UI",
        search: "    // ANCHOR: ui_methods",
        replace:
          "    // PHASE15_VILLAGERS_STORY\n" +
          "    openVillageModal: function () {\n" +
          "      if (!els.villageModal) return;\n" +
          "      this.renderVillageModal();\n" +
          '      els.villageModal.classList.remove("hidden");\n' +
          "    },\n\n" +
          "    closeVillageModal: function () {\n" +
          "      if (els.villageModal) {\n" +
          '        els.villageModal.classList.add("hidden");\n' +
          "      }\n" +
          "    },\n\n" +
          "    renderVillageModal: function () {\n" +
          "      if (!els.villageBody) return;\n" +
          '      els.villageBody.innerHTML = "";\n' +
          "      var st = DF.State.get();\n" +
          "      var story = st.story || { claimedChapters: {}, friendship: {}, completedRequests: {} };\n\n" +
          "      // 1. Restoration Story Chapters\n" +
          "      var chs = DF.Data.STORY_CHAPTERS || [];\n" +
          "      for (var c = 0; c < chs.length; c++) {\n" +
          "        (function (ch) {\n" +
          "          var claimed = !!story.claimedChapters[ch.id];\n" +
          "          var ready = !claimed && DF.Economy.isStoryChapterReady(ch.id);\n" +
          '          var card = document.createElement("div");\n' +
          '          card.className = "market-card";\n' +
          '          var info = document.createElement("div");\n' +
          '          info.className = "market-card-info";\n' +
          "          info.innerHTML =\n" +
          '            "<strong>" + ch.title + "</strong>" + (claimed ? " <span class=\\"market-badge\\">Complete</span>" : "") + "<br>" +\n' +
          '            (claimed ? ch.note : ch.goal + " (Reward: +" + ch.reward + "c)");\n' +
          "          card.appendChild(info);\n" +
          "          if (!claimed) {\n" +
          '            var btn = document.createElement("button");\n' +
          '            btn.type = "button";\n' +
          '            btn.className = "hud-btn btn-gold";\n' +
          '            btn.textContent = ready ? "Claim +" + ch.reward + "c" : "In Progress";\n' +
          "            if (!ready) btn.disabled = true;\n" +
          '            btn.addEventListener("click", function () {\n' +
          "              var res = DF.Economy.claimStoryChapter(ch.id);\n" +
          "              if (res.ok) {\n" +
          "                DF.Audio.playClick(680);\n" +
          "                DF.UI.refreshHUD();\n" +
          "                DF.UI.renderVillageModal();\n" +
          '                DF.UI.showToast(res.title + " complete! +" + res.reward + " Coins!");\n' +
          "              }\n" +
          "            });\n" +
          "            card.appendChild(btn);\n" +
          "          }\n" +
          "          els.villageBody.appendChild(card);\n" +
          "        })(chs[c]);\n" +
          "      }\n\n" +
          "      // 2. Dawnfield Villagers & Requests\n" +
          "      var vils = DF.Data.VILLAGERS || [];\n" +
          "      for (var i = 0; i < vils.length; i++) {\n" +
          "        (function (v) {\n" +
          "          var hearts = story.friendship[v.id] || 1;\n" +
          "          var done = !!story.completedRequests[v.id];\n" +
          "          var canDo = !done && DF.Economy.canFulfillVillagerRequest(v);\n" +
          '          var heartStr = "";\n' +
          '          for (var h = 0; h < 5; h++) heartStr += h < hearts ? "♥" : "♡";\n' +
          '          var card = document.createElement("div");\n' +
          '          card.className = "market-card";\n' +
          '          var info = document.createElement("div");\n' +
          '          info.className = "market-card-info";\n' +
          "          info.innerHTML =\n" +
          '            "<strong>" + v.name + "</strong> · " + v.role + " <span class=\\"market-badge\\">" + heartStr + "</span><br>" +\n' +
          '            "\\"" + v.story + "\\"<br>" +\n' +
          '            (done ? "Request fulfilled — thank you!" : "Request: " + v.reqLabel + " (+" + v.reward + "c)");\n' +
          "          card.appendChild(info);\n" +
          "          if (!done) {\n" +
          '            var rBtn = document.createElement("button");\n' +
          '            rBtn.type = "button";\n' +
          '            rBtn.className = "hud-btn btn-gold";\n' +
          '            rBtn.textContent = "Give (+" + v.reward + "c)";\n' +
          "            if (!canDo) rBtn.disabled = true;\n" +
          '            rBtn.addEventListener("click", function () {\n' +
          "              var res = DF.Economy.fulfillVillagerRequest(v.id);\n" +
          "              if (res.ok) {\n" +
          "                DF.Audio.playClick(680);\n" +
          "                DF.UI.refreshHUD();\n" +
          "                DF.UI.renderVillageModal();\n" +
          '                DF.UI.showToast(res.name + " is thrilled! +" + res.reward + " Coins & +2 Friendship!");\n' +
          "              }\n" +
          "            });\n" +
          "            card.appendChild(rBtn);\n" +
          "          }\n" +
          "          els.villageBody.appendChild(card);\n" +
          "        })(vils[i]);\n" +
          "      }\n" +
          "    }\n\n" +
          "    // ANCHOR: ui_methods"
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
    console.log("Phase 15 patch is already applied. Nothing to do.");
    process.exit(0);
  }
  if (alreadyAppliedCount > 0) {
    console.error("[ERROR] Partial Phase 15 state detected. Aborting without changes.");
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
    APPLY ? "Applying Phase 15 (Villagers & Story):" : "Dry run — planned Phase 15 changes:"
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
  console.log("\nPhase 15 applied successfully.");
}

run();