/* MARKET_INTERACTIVE_OVERHAUL_V1 — Dawnfield Farm Interactive Animated Market */
(function (DF) {
  "use strict";

  var HOT_SPOTS = [
    {
      id: "pie_day",
      title: "Clara's Pie Day",
      rumor: "Orchard fruit, Butter & Baked Goods +25%",
      matchCats: ["orchard", "artisan"],
      matchKeys: ["apple", "pear", "butter", "honey_cake", "bread"]
    },
    {
      id: "tea_fest",
      title: "Meera's Tea Festival",
      rumor: "Wildflower Honey & Dairy +25%",
      matchCats: ["honey", "dairy"],
      matchKeys: ["honey", "milk", "goatMilk", "goat_cheese"]
    },
    {
      id: "barn_day",
      title: "Arthur's Barn Raising",
      rumor: "Fresh Eggs & Field Crops +25%",
      matchCats: ["eggs", "crops"],
      matchKeys: ["eggs", "duckEggs", "wheat", "corn"]
    },
    {
      id: "loom_day",
      title: "Cozy Loom Morning",
      rumor: "Wool, Hay & Artisan Cheeses +25%",
      matchCats: ["fiber", "forage", "artisan"],
      matchKeys: ["wool", "hayBales", "cheese", "goat_cheese"]
    },
    {
      id: "feast_eve",
      title: "Valley Supper Night",
      rumor: "Crops, Eggs & Artisan Goods +25%",
      matchCats: ["crops", "eggs", "artisan"],
      matchKeys: ["carrot", "potato", "tomato", "pumpkin"]
    }
  ];

  var SEASON_TRENDS = {
    Spring: {
      mods: { crops: 1.1, eggs: 1.1, fiber: 0.95 },
      up: "Crops & Eggs",
      down: "Wool",
      nextHint: "Summer boosts Honey & Dairy"
    },
    Summer: {
      mods: { honey: 1.15, dairy: 1.1, orchard: 1.1, forage: 0.95 },
      up: "Honey, Orchard & Dairy",
      down: "Hay",
      nextHint: "Autumn boosts Crops & Artisan Goods"
    },
    Autumn: {
      mods: { crops: 1.15, artisan: 1.15, orchard: 1.1, eggs: 0.95 },
      up: "Crops & Artisan",
      down: "Eggs",
      nextHint: "Winter boosts Dairy, Wool & Hay"
    },
    Winter: {
      mods: { dairy: 1.2, fiber: 1.2, forage: 1.25, artisan: 1.15 },
      up: "Dairy, Wool & Hay",
      down: "None",
      nextHint: "Spring boosts Fresh Crops & Eggs"
    }
  };

  var BUYER_CAST = [
    { id: "clara", name: "Clara", coat: "#d67a5c", hat: "#f5e6c8", hair: "#5a3520" },
    { id: "arthur", name: "Arthur", coat: "#5a728c", hat: "#8a623c", hair: "#c7c4bc" },
    { id: "meera", name: "Meera", coat: "#6f8c54", hat: "#e5c15d", hair: "#2b2320" },
    { id: "sam", name: "Sam", coat: "#4d6fa3", hat: "#3b4f73", hair: "#4a3321" }
  ];

  var SEED_COLORS = [
    "#d8a43e", "#d66838", "#6d9c47", "#c94c4c",
    "#8f5ea8", "#4d8fa8", "#c98b44", "#558c64"
  ];

  var mkt = {
    activeTab: "stall",
    scaleSelection: {},
    seedBasket: {},
    receipt: null,
    receiptTimer: null,
    rafId: null,
    lastFrameMs: 0,
    buyers: [],
    particles: [],
    crates: [],
    buyerSpawnTimer: 1.2,
    scaleTilt: 0,
    jobsState: {
      sweepPiles: [true, true, true],
      woodLogs: [false, false, false, false],
      bellPulls: 0,
      bellSwing: 0
    },
    modalEl: null,
    canvasEl: null,
    ctx: null,
    bodyEl: null,
    buyerBarEl: null,
    receiptEl: null,
    initialized: false
  };

  function getSeason() {
    if (DF.Weather && DF.Weather.getSeasonName) return DF.Weather.getSeasonName();
    return "Spring";
  }

  function isLowGfx() {
    if (DF.State && DF.State.getGraphicsConfig) {
      var cfg = DF.State.getGraphicsConfig();
      if (cfg && cfg.ambientMotion === false) return true;
    }
    return document.body.classList.contains("gfx-low");
  }

  function playTone(type, f1, f2, dur, vol, delay) {
    if (DF.Audio && DF.Audio._tone) {
      DF.Audio._tone(type, f1, f2, dur, vol, delay || 0);
    } else if (DF.Audio && DF.Audio.playClick) {
      DF.Audio.playClick(f1 || 520);
    }
  }

  function playStampSound() {
    playTone("triangle", 150, 56, 0.11, 0.09, 0);
    playTone("sine", 420, 260, 0.05, 0.04, 0.03);
  }

  function playBellSound() {
    playTone("sine", 880, 875, 0.35, 0.06, 0);
    playTone("sine", 1320, 1315, 0.28, 0.04, 0.01);
    playTone("triangle", 1760, 1750, 0.18, 0.025, 0.02);
  }

  function playWoodSound() {
    playTone("triangle", 250, 135, 0.07, 0.075, 0);
  }

  function playSweepSound() {
    playTone("triangle", 520, 250, 0.08, 0.045, 0);
  }

  function spendCoins(amount) {
    var st = DF.State.get();
    if (!st || !st.economy || st.economy.money < amount) return false;
    if (DF.Economy && DF.Economy.spendMoney) {
      return !!DF.Economy.spendMoney(amount);
    }
    st.economy.money -= amount;
    if (st.finance) st.finance.todayExpense = (st.finance.todayExpense || 0) + amount;
    DF.State.markDirty();
    return true;
  }

  function earnCoins(amount) {
    if (amount <= 0) return;
    if (DF.Economy && DF.Economy.addMoney) {
      DF.Economy.addMoney(amount);
    } else {
      var st = DF.State.get();
      st.economy.money += amount;
      if (st.finance) st.finance.todayIncome = (st.finance.todayIncome || 0) + amount;
      DF.State.markDirty();
    }
  }

  function getDayKey(st) {
    var t = (st && st.time) || { year: 1, day: 1 };
    return t.year + "_" + getSeason() + "_" + t.day;
  }

  function ensureMarketState(st) {
    if (!st.market || typeof st.market !== "object") st.market = {};
    var dayKey = getDayKey(st);
    if (st.market.oddJobsDay !== dayKey) {
      st.market.oddJobsDay = dayKey;
      st.market.oddJobsDone = { sweep: false, wood: false, bell: false };
    }
    if (!st.market.oddJobsDone) {
      st.market.oddJobsDone = { sweep: false, wood: false, bell: false };
    }
    if (!st.market.corkOrdersDay || st.market.corkOrdersDay !== dayKey || !Array.isArray(st.market.corkOrders)) {
      st.market.corkOrdersDay = dayKey;
      st.market.corkOrders = generateCorkOrders(st);
    }
    return st.market;
  }

  function getDailyHotSpot(st) {
    var t = (st && st.time) || { year: 1, day: 1 };
    var sNames = ["Spring", "Summer", "Autumn", "Winter"];
    var sIdx = Math.max(0, sNames.indexOf(getSeason()));
    var hash = (t.year * 31 + sIdx * 11 + t.day * 7) % HOT_SPOTS.length;
    return HOT_SPOTS[hash];
  }

  function isHotItem(item, hot) {
    if (!hot || !item) return false;
    if (hot.matchCats.indexOf(item.cat) !== -1) return true;
    if (hot.matchKeys.indexOf(item.rawKey) !== -1) return true;
    return false;
  }

  function getItemUnitPrice(item, st) {
    var season = getSeason();
    var trend = SEASON_TRENDS[season] || SEASON_TRENDS.Spring;
    var sMod = (trend.mods && trend.mods[item.cat]) || 1.0;
    var hot = getDailyHotSpot(st);
    var hotMod = isHotItem(item, hot) ? 1.25 : 1.0;
    return Math.max(1, Math.round(item.basePrice * sMod * hotMod));
  }

  function collectSellables(st) {
    var inv = (st && st.inventory) || {};
    var items = [];

    function pushItem(uid, name, qty, basePrice, cat, icon, color, rawKey, deductFn) {
      if (!qty || qty <= 0) return;
      items.push({
        uid: uid,
        name: name,
        qty: Math.floor(qty),
        basePrice: basePrice,
        cat: cat,
        icon: icon,
        color: color,
        rawKey: rawKey,
        deduct: deductFn
      });
    }

    pushItem("eggs", "Fresh Eggs", inv.eggs || 0, 6, "eggs", "🥚", "#f4ead5", "eggs", function (n) {
      inv.eggs = Math.max(0, (inv.eggs || 0) - n);
    });
    pushItem("duckEggs", "Duck Eggs", inv.duckEggs || 0, 10, "eggs", "🪺", "#d6ebe4", "duckEggs", function (n) {
      inv.duckEggs = Math.max(0, (inv.duckEggs || 0) - n);
    });

    if (typeof inv.milk === "number") {
      pushItem("milk", "Farm Milk", inv.milk, 10, "dairy", "🥛", "#f7f7f2", "milk", function (n) {
        inv.milk = Math.max(0, (inv.milk || 0) - n);
      });
    } else if (inv.milk && typeof inv.milk === "object") {
      pushItem("milk_std", "Standard Milk", inv.milk.standard || 0, 10, "dairy", "🥛", "#f5f5ef", "milk", function (n) {
        inv.milk.standard = Math.max(0, (inv.milk.standard || 0) - n);
      });
      pushItem("milk_rich", "Rich Milk", inv.milk.rich || 0, 15, "dairy", "🥛", "#fff6d9", "milk", function (n) {
        inv.milk.rich = Math.max(0, (inv.milk.rich || 0) - n);
      });
      pushItem("milk_art", "Artisan Milk", inv.milk.artisan || 0, 22, "dairy", "🏺", "#fce8b2", "milk", function (n) {
        inv.milk.artisan = Math.max(0, (inv.milk.artisan || 0) - n);
      });
    }

    pushItem("richMilk", "Rich Milk", inv.richMilk || 0, 15, "dairy", "🥛", "#fff6d9", "milk", function (n) {
      inv.richMilk = Math.max(0, (inv.richMilk || 0) - n);
    });
    pushItem("artisanMilk", "Artisan Milk", inv.artisanMilk || 0, 22, "dairy", "🏺", "#fce8b2", "milk", function (n) {
      inv.artisanMilk = Math.max(0, (inv.artisanMilk || 0) - n);
    });
    pushItem("goatMilk", "Goat Milk", inv.goatMilk || 0, 12, "dairy", "🍼", "#eef5f0", "goatMilk", function (n) {
      inv.goatMilk = Math.max(0, (inv.goatMilk || 0) - n);
    });
    pushItem("wool", "Wool Fleece", inv.wool || 0, 14, "fiber", "🧶", "#ede6d6", "wool", function (n) {
      inv.wool = Math.max(0, (inv.wool || 0) - n);
    });
    pushItem("honey", "Wildflower Honey", inv.honey || 0, 16, "honey", "🍯", "#e8a838", "honey", function (n) {
      inv.honey = Math.max(0, (inv.honey || 0) - n);
    });
    pushItem("hayBales", "Hay Bale", inv.hayBales || 0, 9, "forage", "🌾", "#d4b459", "hayBales", function (n) {
      inv.hayBales = Math.max(0, (inv.hayBales || 0) - n);
    });

    // Harvested crops (supports inv.crops or inv.harvest)
    var cropPools = [];
    if (inv.crops && typeof inv.crops === "object") cropPools.push({ obj: inv.crops, prefix: "crop_" });
    if (inv.harvest && typeof inv.harvest === "object" && inv.harvest !== inv.crops) {
      cropPools.push({ obj: inv.harvest, prefix: "harv_" });
    }
    var cropData = (DF.Data && DF.Data.CROPS) || {};
    for (var p = 0; p < cropPools.length; p++) {
      var pool = cropPools[p];
      var keys = Object.keys(pool.obj);
      for (var k = 0; k < keys.length; k++) {
        (function (objRef, cKey, pref) {
          var q = objRef[cKey] || 0;
          if (q <= 0) return;
          var def = cropData[cKey] || {};
          var isOrch = !!(def.isTree || cKey === "apple" || cKey === "pear");
          pushItem(
            pref + cKey,
            def.name || (cKey.charAt(0).toUpperCase() + cKey.slice(1)),
            q,
            def.sellPrice || 10,
            isOrch ? "orchard" : "crops",
            isOrch ? "🍎" : "🥬",
            isOrch ? "#d95b43" : "#7ca84c",
            cKey,
            function (n) {
              objRef[cKey] = Math.max(0, (objRef[cKey] || 0) - n);
            }
          );
        })(pool.obj, keys[k], pool.prefix);
      }
    }

    // Crafted / Artisan goods
    if (inv.crafted && typeof inv.crafted === "object") {
      var recipes = (DF.Data && DF.Data.RECIPES) || [];
      var recMap = {};
      for (var r = 0; r < recipes.length; r++) recMap[recipes[r].id] = recipes[r];
      var crKeys = Object.keys(inv.crafted);
      for (var ck = 0; ck < crKeys.length; ck++) {
        (function (rKey) {
          var q = inv.crafted[rKey] || 0;
          if (q <= 0) return;
          var rDef = recMap[rKey] || {};
          pushItem(
            "craft_" + rKey,
            rDef.name || rKey.replace(/_/g, " "),
            q,
            rDef.sellPrice || 24,
            "artisan",
            "🧀",
            "#e8c15a",
            rKey,
            function (n) {
              inv.crafted[rKey] = Math.max(0, (inv.crafted[rKey] || 0) - n);
            }
          );
        })(crKeys[ck]);
      }
    }

    return items;
  }

  function generateCorkOrders(st) {
    var season = getSeason();
    var cropData = (DF.Data && DF.Data.CROPS) || {};
    var seasonCrops = [];
    var cKeys = Object.keys(cropData);
    for (var i = 0; i < cKeys.length; i++) {
      var c = cropData[cKeys[i]];
      if (!c.isTree && (!c.seasons || c.seasons.indexOf(season) !== -1)) {
        seasonCrops.push({ key: cKeys[i], name: c.name, price: c.sellPrice || 10 });
      }
    }
    var pickCrop = seasonCrops.length > 0
      ? seasonCrops[(st.time.day + st.time.year) % seasonCrops.length]
      : { key: "wheat", name: "Wheat", price: 9 };

    var orders = [
      {
        id: "ord_1",
        villager: "Clara",
        role: "Village Baker",
        avatarColor: "#d67a5c",
        note: "Fresh eggs for the morning brioche batch!",
        reqUid: "eggs",
        reqRawKey: "eggs",
        reqLabel: "Fresh Eggs",
        qty: 3,
        reward: Math.round(3 * 6 * 1.35),
        delivered: false
      },
      {
        id: "ord_2",
        villager: "Arthur",
        role: "Old Carpenter",
        avatarColor: "#5a728c",
        note: "Need seasonal harvest crates for the sawmill crew.",
        reqUid: "crop_" + pickCrop.key,
        reqRawKey: pickCrop.key,
        reqLabel: pickCrop.name,
        qty: 3,
        reward: Math.round(3 * pickCrop.price * 1.35),
        delivered: false
      },
      {
        id: "ord_3",
        villager: "Meera",
        role: "Herbalist",
        avatarColor: "#6f8c54",
        note: "Looking for pure dairy or honey for valley tonics.",
        reqUid: (st.apiary && st.apiary.built) ? "honey" : "milk",
        reqRawKey: (st.apiary && st.apiary.built) ? "honey" : "milk",
        reqLabel: (st.apiary && st.apiary.built) ? "Wildflower Honey" : "Farm Milk",
        qty: 2,
        reward: Math.round(2 * ((st.apiary && st.apiary.built) ? 16 : 10) * 1.35),
        delivered: false
      }
    ];
    return orders;
  }

  function findMatchingSellable(items, rawKey) {
    for (var i = 0; i < items.length; i++) {
      if (items[i].rawKey === rawKey || items[i].uid === rawKey) return items[i];
    }
    return null;
  }

  // ---------- STALL CANVAS ANIMATION ----------

  function spawnCoinBurst(cx, cy, count) {
    if (isLowGfx()) return;
    var n = Math.min(14, count || 6);
    for (var i = 0; i < n; i++) {
      mkt.particles.push({
        kind: "coin",
        x: cx + (Math.random() - 0.5) * 34,
        y: cy,
        vx: (Math.random() - 0.5) * 90,
        vy: -75 - Math.random() * 80,
        life: 0.9 + Math.random() * 0.4,
        age: 0
      });
    }
  }

  function spawnHeartBurst(cx, cy) {
    if (isLowGfx()) return;
    for (var i = 0; i < 4; i++) {
      mkt.particles.push({
        kind: "heart",
        x: cx + (Math.random() - 0.5) * 20,
        y: cy - 10,
        vx: (Math.random() - 0.5) * 28,
        vy: -36 - Math.random() * 25,
        life: 1.0,
        age: 0
      });
    }
  }

  function spawnCartCrates() {
    if (isLowGfx()) return;
    for (var i = 0; i < 3; i++) {
      mkt.crates.push({
        t: -i * 0.14,
        dur: 0.55
      });
    }
  }

  function spawnWalkUpBuyer(force) {
    var st = DF.State.get();
    var items = collectSellables(st);
    var activeCount = 0;
    for (var i = 0; i < mkt.buyers.length; i++) {
      if (mkt.buyers[i].state !== "done") activeCount++;
    }
    if (!force && activeCount >= 2) return;

    var template = BUYER_CAST[Math.floor(Math.random() * BUYER_CAST.length)];
    var reqItem = items.length > 0 ? items[Math.floor(Math.random() * items.length)] : null;
    var reqQty = reqItem ? Math.min(reqItem.qty, 1 + Math.floor(Math.random() * 2)) : 0;
    var fromLeft = Math.random() < 0.5;
    var stopX = activeCount === 0 ? 0.36 : 0.62;

    mkt.buyers.push({
      id: "b_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      name: template.name,
      coat: template.coat,
      hat: template.hat,
      hair: template.hair,
      nx: fromLeft ? -0.06 : 1.06,
      targetNx: stopX,
      facing: fromLeft ? 1 : -1,
      state: isLowGfx() ? "wait" : "enter",
      waitTimer: 16,
      bob: Math.random() * 6,
      reqUid: reqItem ? reqItem.uid : null,
      reqRawKey: reqItem ? reqItem.rawKey : null,
      reqName: reqItem ? reqItem.name : null,
      reqIcon: reqItem ? reqItem.icon : "💬",
      reqQty: reqQty,
      tipBonus: 1.2
    });
    if (isLowGfx()) {
      mkt.buyers[mkt.buyers.length - 1].nx = stopX;
    }
    renderBuyerBar();
  }

  function fulfillWalkUpBuyer(buyerId) {
    var st = DF.State.get();
    var items = collectSellables(st);
    var buyer = null;
    for (var i = 0; i < mkt.buyers.length; i++) {
      if (mkt.buyers[i].id === buyerId) {
        buyer = mkt.buyers[i];
        break;
      }
    }
    if (!buyer || !buyer.reqUid || buyer.state === "leave" || buyer.state === "done") return;

    var item = findMatchingSellable(items, buyer.reqUid) || findMatchingSellable(items, buyer.reqRawKey);
    if (!item || item.qty < buyer.reqQty) {
      if (DF.UI && DF.UI.showToast) DF.UI.showToast("Not enough " + buyer.reqName + " left for " + buyer.name + ".");
      buyer.state = "leave";
      renderBuyerBar();
      return;
    }

    var unit = getItemUnitPrice(item, st);
    var payout = Math.max(1, Math.round(unit * buyer.reqQty * buyer.tipBonus));
    item.deduct(buyer.reqQty);
    earnCoins(payout);

    var w = mkt.canvasEl ? mkt.canvasEl.clientWidth || 420 : 420;
    var h = mkt.canvasEl ? mkt.canvasEl.clientHeight || 132 : 132;
    spawnHeartBurst(buyer.nx * w, h * 0.62);
    spawnCoinBurst(buyer.nx * w, h * 0.52, 8);
    if (st.stable && st.stable.cartHitched) spawnCartCrates();

    buyer.state = "leave";
    buyer.reqUid = null;
    if (DF.UI && DF.UI.refreshHUD) DF.UI.refreshHUD();
    if (DF.UI && DF.UI.showToast) {
      DF.UI.showToast(buyer.name + " bought " + buyer.reqQty + "× " + item.name + " (+20% tip → +" + payout + "c)!");
    }
    renderBuyerBar();
    if (mkt.activeTab === "stall") renderActiveTab();
    if (isLowGfx()) drawStallScene(0);
  }

  function renderBuyerBar() {
    if (!mkt.buyerBarEl) return;
    var st = DF.State.get();
    var items = collectSellables(st);
    var html = "";
    var shown = 0;
    for (var i = 0; i < mkt.buyers.length; i++) {
      var b = mkt.buyers[i];
      if ((b.state === "wait" || b.state === "enter") && b.reqUid) {
        var match = findMatchingSellable(items, b.reqUid) || findMatchingSellable(items, b.reqRawKey);
        if (match && match.qty >= b.reqQty) {
          var payout = Math.max(1, Math.round(getItemUnitPrice(match, st) * b.reqQty * b.tipBonus));
          html +=
            '<button type="button" class="mkt-buyer-chip" data-buyer="' + b.id + '">' +
              '<span class="mkt-buyer-dot" style="background:' + b.coat + '"></span>' +
              '<span><strong>' + b.name + '</strong> wants ' + b.reqQty + '× ' + b.reqIcon + ' ' + b.reqName + '</span>' +
              '<span class="mkt-buyer-pay">+' + payout + 'c (+20%)</span>' +
            '</button>';
          shown++;
        }
      }
    }
    if (!shown) {
      html = '<div class="mkt-buyer-idle">Stall open · Walk-up neighbors pay a +20% freshness tip when you hold goods!</div>';
    }
    mkt.buyerBarEl.innerHTML = html;
    var btns = mkt.buyerBarEl.querySelectorAll(".mkt-buyer-chip");
    for (var j = 0; j < btns.length; j++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          fulfillWalkUpBuyer(btn.getAttribute("data-buyer"));
        });
      })(btns[j]);
    }
  }

  function drawStallScene(dt) {
    if (!mkt.canvasEl || !mkt.ctx) return;
    var canvas = mkt.canvasEl;
    var dpr = Math.min(window.devicePixelRatio || 1, isLowGfx() ? 1 : 2);
    var w = Math.max(260, canvas.clientWidth || 480);
    var h = Math.max(100, canvas.clientHeight || 136);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    var ctx = mkt.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    var st = DF.State.get();
    var season = getSeason();
    var mins = (st.time && st.time.minutes) || 540;
    var isDusk = mins >= 1060 || mins < 360;
    var weatherStr = String((st.weather && (st.weather.current || st.weather.type || st.weather.condition)) || "Sunny").toLowerCase();
    var isRain = weatherStr.indexOf("rain") !== -1 || weatherStr.indexOf("storm") !== -1;
    var isSnow = season === "Winter" && (isRain || weatherStr.indexOf("snow") !== -1);
    var low = isLowGfx();
    var nowS = performance.now() * 0.001;

    // 1. Sky backdrop
    var skyTop = isDusk ? "#232a44" : season === "Autumn" ? "#c98b5b" : season === "Winter" ? "#9ab3c4" : "#77b5d9";
    var skyBot = isDusk ? "#4c3b5c" : season === "Autumn" ? "#ecd09e" : season === "Winter" ? "#dce8ef" : "#dcefd6";
    var grad = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    grad.addColorStop(0, skyTop);
    grad.addColorStop(1, skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Distant hills
    ctx.fillStyle = season === "Winter" ? "#c4d4db" : season === "Autumn" ? "#947846" : "#5e8544";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.quadraticCurveTo(w * 0.25, h * 0.42, w * 0.55, h * 0.58);
    ctx.quadraticCurveTo(w * 0.82, h * 0.44, w, h * 0.58);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Cobblestone Market Road
    ctx.fillStyle = "#6c6558";
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = "#7d7668";
    for (var cx = 6; cx < w; cx += 24) {
      ctx.fillRect(cx, h * 0.78, 16, 6);
      ctx.fillRect(cx + 10, h * 0.88, 16, 6);
    }

    // 2. Chestnut & Market Cart on the right (if hitched)
    var cartHitched = !!(st.stable && st.stable.cartHitched);
    var stallX = cartHitched ? w * 0.1 : w * 0.16;
    var stallW = cartHitched ? w * 0.52 : w * 0.68;
    var counterY = h * 0.62;
    var roofY = h * 0.22;

    if (cartHitched) {
      var cartX = stallX + stallW + 18;
      var cartY = counterY - 4;
      // Cart bed
      ctx.fillStyle = "#7a4e2b";
      ctx.fillRect(cartX, cartY, 54, 18);
      ctx.strokeStyle = "#4d2f17";
      ctx.lineWidth = 2;
      ctx.strokeRect(cartX, cartY, 54, 18);
      // Wheels
      ctx.fillStyle = "#3c2718";
      ctx.beginPath(); ctx.arc(cartX + 12, cartY + 21, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cartX + 42, cartY + 21, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#c9a459";
      ctx.beginPath(); ctx.arc(cartX + 12, cartY + 21, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cartX + 42, cartY + 21, 3, 0, Math.PI * 2); ctx.fill();
      // Chestnut horse
      var hx = cartX + 74;
      var hy = cartY + 4;
      var hBob = low ? 0 : Math.sin(nowS * 2.4) * 1.2;
      ctx.fillStyle = "#8a4827";
      ctx.beginPath(); ctx.ellipse(hx, hy + 4, 15, 8.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(hx - 10, hy + 10, 3.5, 13);
      ctx.fillRect(hx + 7, hy + 10, 3.5, 13);
      // Neck & head
      ctx.beginPath();
      ctx.moveTo(hx + 9, hy + 1);
      ctx.lineTo(hx + 18, hy - 10 + hBob);
      ctx.lineTo(hx + 25, hy - 6 + hBob);
      ctx.lineTo(hx + 14, hy + 6);
      ctx.closePath();
      ctx.fill();
      // Hitch shaft
      ctx.strokeStyle = "#5a3a1e";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cartX + 54, cartY + 10); ctx.lineTo(hx - 6, hy + 5); ctx.stroke();
    }

    // 3. Wooden Market Stall Posts & Counter
    ctx.fillStyle = "#5c3b20";
    ctx.fillRect(stallX + 6, roofY + 12, 8, counterY - roofY + 16);
    ctx.fillRect(stallX + stallW - 14, roofY + 12, 8, counterY - roofY + 16);

    // Back shade & counter planks
    ctx.fillStyle = "rgba(28, 22, 16, 0.35)";
    ctx.fillRect(stallX + 14, roofY + 16, stallW - 28, counterY - roofY - 12);
    ctx.fillStyle = "#8c5b32";
    ctx.fillRect(stallX, counterY, stallW, 26);
    ctx.fillStyle = "#a8703f";
    ctx.fillRect(stallX - 4, counterY - 4, stallW + 8, 7);
    ctx.strokeStyle = "#4d2f18";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(stallX, counterY, stallW, 26);

    // 4. Visible Inventory Baskets on Counter
    var sellables = collectSellables(st);
    var slotCount = Math.min(5, Math.max(3, Math.floor((stallW - 24) / 42)));
    var slotStep = (stallW - 24) / slotCount;
    for (var s = 0; s < slotCount; s++) {
      var bx = stallX + 12 + s * slotStep + slotStep * 0.5;
      var by = counterY - 4;
      // Woven basket
      ctx.fillStyle = "#c99a56";
      ctx.beginPath();
      ctx.moveTo(bx - 13, by - 9);
      ctx.lineTo(bx + 13, by - 9);
      ctx.lineTo(bx + 9, by);
      ctx.lineTo(bx - 9, by);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#7d5827";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      var it = sellables[s];
      if (it) {
        ctx.fillStyle = it.color || "#e8c15a";
        ctx.beginPath(); ctx.arc(bx - 5, by - 11, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(bx + 5, by - 11, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(bx, by - 14, 4.6, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 5. Striped Awning (gently swaying in High mode)
    var stripes = 8;
    var sw = (stallW + 16) / stripes;
    var sway = low ? 0 : Math.sin(nowS * 2.1) * 2.2;
    for (var stIdx = 0; stIdx < stripes; stIdx++) {
      var sx = stallX - 8 + stIdx * sw;
      ctx.fillStyle = stIdx % 2 === 0 ? "#b83b2f" : "#f4ecdc";
      ctx.beginPath();
      ctx.moveTo(sx, roofY - 10);
      ctx.lineTo(sx + sw, roofY - 10);
      ctx.lineTo(sx + sw + sway * 0.4, roofY + 14);
      ctx.arc(sx + sw * 0.5 + sway * 0.4, roofY + 14, sw * 0.5, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
    }

    // Hanging Brass Lanterns (glow warmly at dusk/night)
    var lxs = [stallX + 22, stallX + stallW - 22];
    for (var li = 0; li < lxs.length; li++) {
      var lx = lxs[li];
      var ly = roofY + 26;
      if (isDusk) {
        var glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28);
        glow.addColorStop(0, "rgba(255, 224, 128, 0.85)");
        glow.addColorStop(1, "rgba(255, 196, 80, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(lx, ly, 28, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = isDusk ? "#ffe28a" : "#c79e48";
      ctx.fillRect(lx - 3, ly - 5, 6, 9);
    }

    // 6. Hopping crates toward cart
    for (var ci = mkt.crates.length - 1; ci >= 0; ci--) {
      var cr = mkt.crates[ci];
      cr.t += dt;
      if (cr.t > cr.dur) {
        mkt.crates.splice(ci, 1);
        continue;
      }
      if (cr.t < 0) continue;
      var u = cr.t / cr.dur;
      var x0 = stallX + stallW * 0.7;
      var x1 = stallX + stallW + 44;
      var cxp = x0 + (x1 - x0) * u;
      var cyp = counterY - 10 - Math.sin(u * Math.PI) * 32;
      ctx.fillStyle = "#b57b3d";
      ctx.fillRect(cxp - 6, cyp - 6, 12, 12);
      ctx.strokeStyle = "#5e3b17";
      ctx.strokeRect(cxp - 6, cyp - 6, 12, 12);
    }

    // 7. Strolling Walk-Up Buyers
    if (!low && dt > 0) {
      mkt.buyerSpawnTimer -= dt;
      if (mkt.buyerSpawnTimer <= 0) {
        mkt.buyerSpawnTimer = 5.5 + Math.random() * 4;
        spawnWalkUpBuyer(false);
      }
    }
    var buyerStateChanged = false;
    for (var bi = mkt.buyers.length - 1; bi >= 0; bi--) {
      var b = mkt.buyers[bi];
      if (!low && dt > 0) {
        if (b.state === "enter") {
          var dx = b.targetNx - b.nx;
          if (Math.abs(dx) < 0.015) {
            b.nx = b.targetNx;
            b.state = "wait";
            buyerStateChanged = true;
          } else {
            b.nx += (dx > 0 ? 1 : -1) * 0.14 * dt;
            b.bob += dt * 10;
          }
        } else if (b.state === "wait") {
          b.waitTimer -= dt;
          if (b.waitTimer <= 0) {
            b.state = "leave";
            buyerStateChanged = true;
          }
        } else if (b.state === "leave") {
          b.nx += 0.22 * dt;
          b.bob += dt * 11;
          if (b.nx > 1.12) {
            b.state = "done";
            mkt.buyers.splice(bi, 1);
            buyerStateChanged = true;
            continue;
          }
        }
      }

      var bx2 = b.nx * w;
      var by2 = h * 0.84 + (b.state === "wait" || low ? 0 : Math.abs(Math.sin(b.bob)) * -3);
      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath(); ctx.ellipse(bx2, h * 0.89, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      // Body coat
      ctx.fillStyle = b.coat;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx2 - 8, by2 - 18, 16, 20, 4) : ctx.rect(bx2 - 8, by2 - 18, 16, 20); ctx.fill();
      // Head
      ctx.fillStyle = "#f2cfb0";
      ctx.beginPath(); ctx.arc(bx2, by2 - 24, 7, 0, Math.PI * 2); ctx.fill();
      // Hat
      ctx.fillStyle = b.hat;
      ctx.beginPath(); ctx.arc(bx2, by2 - 27, 7.5, Math.PI, 0); ctx.fill();
      ctx.fillRect(bx2 - 9, by2 - 28, 18, 2.5);

      // Thought bubble if requesting item
      if (b.reqUid && b.state !== "leave") {
        var bubbleY = by2 - 48;
        ctx.fillStyle = "rgba(255, 250, 238, 0.96)";
        ctx.strokeStyle = "#d9a944";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx2, bubbleY, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.reqIcon || "🧺", bx2, bubbleY + 1);
      }
    }
    if (buyerStateChanged) renderBuyerBar();

    // 8. Weather overlay particles (High mode only)
    if (!low && (isRain || isSnow || season === "Autumn")) {
      ctx.save();
      for (var wi = 0; wi < 14; wi++) {
        var wx = ((wi * 73 + nowS * (isRain ? 120 : 28)) % (w + 20)) - 10;
        var wy = ((wi * 41 + nowS * (isRain ? 240 : 42)) % h);
        if (isSnow) {
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.beginPath(); ctx.arc(wx, wy, 2, 0, Math.PI * 2); ctx.fill();
        } else if (isRain) {
          ctx.strokeStyle = "rgba(180, 220, 255, 0.55)";
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - 3, wy + 9); ctx.stroke();
        } else {
          ctx.fillStyle = wi % 2 === 0 ? "#d97a36" : "#e3b344";
          ctx.beginPath(); ctx.ellipse(wx, wy, 3.2, 1.8, nowS + wi, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    // 9. Coins & Heart particles
    for (var pi = mkt.particles.length - 1; pi >= 0; pi--) {
      var pt = mkt.particles[pi];
      pt.age += dt;
      if (pt.age >= pt.life) {
        mkt.particles.splice(pi, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === "coin") pt.vy += 210 * dt;
      var alpha = Math.max(0, 1 - pt.age / pt.life);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.kind === "coin") {
        ctx.fillStyle = "#f7d459";
        ctx.strokeStyle = "#9c6d17";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = "#e85d75";
        ctx.font = "bold 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("♥", pt.x, pt.y);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function startAnim() {
    if (isLowGfx()) {
      drawStallScene(0);
      return;
    }
    if (mkt.rafId) return;
    mkt.lastFrameMs = performance.now();
    function loop(now) {
      if (!mkt.modalEl || mkt.modalEl.classList.contains("hidden")) {
        mkt.rafId = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.001, (now - mkt.lastFrameMs) / 1000));
      mkt.lastFrameMs = now;
      drawStallScene(dt);
      mkt.rafId = window.requestAnimationFrame(loop);
    }
    mkt.rafId = window.requestAnimationFrame(loop);
  }

  function stopAnim() {
    if (mkt.rafId) {
      window.cancelAnimationFrame(mkt.rafId);
      mkt.rafId = null;
    }
  }

  // ---------- MODAL SHELL BUILD ----------

  function ensureModalStructure() {
    var modal = document.getElementById("market-modal");
    if (!modal) return null;
    if (modal.getAttribute("data-mkt-upgraded") === "1") return modal;

    modal.setAttribute("data-mkt-upgraded", "1");
    modal.innerHTML =
      '<div class="modal-card modal-wide mkt-card">' +
        '<div class="mkt-header">' +
          '<div>' +
            '<h2 id="market-modal-title">Dawnfield Village Market</h2>' +
            '<p id="mkt-subtitle" class="inspector-sub">Live stall, seasonal chalkboard &amp; village trade</p>' +
          '</div>' +
          '<button id="btn-close-market" class="hud-btn icon-btn" type="button" aria-label="Close Market">×</button>' +
        '</div>' +
        '<div class="mkt-stall-stage">' +
          '<canvas id="market-stall-canvas" aria-label="Animated Dawnfield Market Stall"></canvas>' +
          '<div id="mkt-buyer-bar" class="mkt-buyer-bar"></div>' +
        '</div>' +
        '<div class="mkt-tabs" role="tablist">' +
          '<button class="hud-btn mkt-tab active" data-tab="stall" type="button">⚖ Stall</button>' +
          '<button class="hud-btn mkt-tab" data-tab="orders" type="button">📌 Orders</button>' +
          '<button class="hud-btn mkt-tab" data-tab="seeds" type="button">🌱 Seeds</button>' +
          '<button class="hud-btn mkt-tab" data-tab="jobs" type="button">🔔 Jobs</button>' +
          '<button class="hud-btn mkt-tab" data-tab="ledger" type="button">📒 Ledger</button>' +
        '</div>' +
        '<div id="mkt-tab-body" class="mkt-tab-body"></div>' +
        '<div id="mkt-receipt-overlay" class="mkt-receipt-overlay hidden"></div>' +
      '</div>';

    mkt.modalEl = modal;
    mkt.canvasEl = modal.querySelector("#market-stall-canvas");
    mkt.ctx = mkt.canvasEl ? mkt.canvasEl.getContext("2d") : null;
    mkt.bodyEl = modal.querySelector("#mkt-tab-body");
    mkt.buyerBarEl = modal.querySelector("#mkt-buyer-bar");
    mkt.receiptEl = modal.querySelector("#mkt-receipt-overlay");

    var closeBtn = modal.querySelector("#btn-close-market");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        if (DF.Audio && DF.Audio.playClick) DF.Audio.playClick(420);
        DF.Market.close();
      });
    }

    var tabs = modal.querySelectorAll(".mkt-tab");
    for (var i = 0; i < tabs.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          mkt.activeTab = btn.getAttribute("data-tab") || "stall";
          if (DF.Audio && DF.Audio.playClick) DF.Audio.playClick(520);
          renderActiveTab();
        });
      })(tabs[i]);
    }

    // Tap directly on walk-up buyer on canvas
    if (mkt.canvasEl) {
      mkt.canvasEl.addEventListener("click", function (e) {
        var rect = mkt.canvasEl.getBoundingClientRect();
        var nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        for (var bi = 0; bi < mkt.buyers.length; bi++) {
          var b = mkt.buyers[bi];
          if (b.reqUid && b.state !== "leave" && Math.abs(b.nx - nx) < 0.09) {
            fulfillWalkUpBuyer(b.id);
            break;
          }
        }
      });
    }

    return modal;
  }

  // ---------- TAB 1: STALL (SCALE + CHALKBOARD + RECEIPT) ----------

  function computeScaleTotals(st, items) {
    var subtotal = 0;
    var count = 0;
    var lines = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var q = Math.min(it.qty, mkt.scaleSelection[it.uid] || 0);
      if (q > 0) {
        var unit = getItemUnitPrice(it, st);
        var lineTotal = unit * q;
        subtotal += lineTotal;
        count += q;
        lines.push({ item: it, qty: q, unit: unit, total: lineTotal });
      }
    }
    var cartBonus = (st.stable && st.stable.cartHitched && subtotal > 0) ? Math.round(subtotal * 0.15) : 0;
    return { subtotal: subtotal, cartBonus: cartBonus, grandTotal: subtotal + cartBonus, count: count, lines: lines };
  }

  function showReceipt(summary) {
    if (!mkt.receiptEl) return;
    var rows = "";
    for (var i = 0; i < summary.lines.length && i < 5; i++) {
      var ln = summary.lines[i];
      rows += '<div class="mkt-rec-row"><span>' + ln.qty + '× ' + ln.item.name + '</span><span>' + ln.total + 'c</span></div>';
    }
    if (summary.lines.length > 5) {
      rows += '<div class="mkt-rec-row"><span>+ ' + (summary.lines.length - 5) + ' more items</span><span>…</span></div>';
    }
    if (summary.cartBonus > 0) {
      rows += '<div class="mkt-rec-row mkt-rec-bonus"><span>Chestnut Cart Bonus (+15%)</span><span>+' + summary.cartBonus + 'c</span></div>';
    }
    mkt.receiptEl.innerHTML =
      '<div class="mkt-receipt-slip">' +
        '<div class="mkt-rec-head">Dawnfield Market Slip</div>' +
        rows +
        '<div class="mkt-rec-total"><span>Total Paid</span><span>+' + summary.grandTotal + ' Coins</span></div>' +
        '<div class="mkt-stamp-paid">PAID</div>' +
        '<button type="button" class="hud-btn mkt-rec-ok">Nice!</button>' +
      '</div>';
    mkt.receiptEl.classList.remove("hidden");
    var okBtn = mkt.receiptEl.querySelector(".mkt-rec-ok");
    if (okBtn) {
      okBtn.addEventListener("click", function () {
        mkt.receiptEl.classList.add("hidden");
      });
    }
    if (mkt.receiptTimer) window.clearTimeout(mkt.receiptTimer);
    mkt.receiptTimer = window.setTimeout(function () {
      if (mkt.receiptEl) mkt.receiptEl.classList.add("hidden");
    }, 3200);
  }

  function executeScaleSale(sellAllNow) {
    var st = DF.State.get();
    var items = collectSellables(st);
    if (sellAllNow) {
      mkt.scaleSelection = {};
      for (var i = 0; i < items.length; i++) mkt.scaleSelection[items[i].uid] = items[i].qty;
    }
    var summary = computeScaleTotals(st, items);
    if (summary.count <= 0) {
      if (DF.UI && DF.UI.showToast) DF.UI.showToast("Tap an item below to place it on the brass scale first!");
      return;
    }
    for (var j = 0; j < summary.lines.length; j++) {
      summary.lines[j].item.deduct(summary.lines[j].qty);
    }
    mkt.scaleSelection = {};
    earnCoins(summary.grandTotal);
    playStampSound();

    var w = mkt.canvasEl ? mkt.canvasEl.clientWidth || 420 : 420;
    var h = mkt.canvasEl ? mkt.canvasEl.clientHeight || 132 : 132;
    spawnCoinBurst(w * 0.45, h * 0.56, 12);
    if (st.stable && st.stable.cartHitched) spawnCartCrates();
    showReceipt(summary);

    if (DF.UI && DF.UI.refreshHUD) DF.UI.refreshHUD();
    renderBuyerBar();
    renderActiveTab();
    if (isLowGfx()) drawStallScene(0);
  }

  function renderStallTab(st) {
    var season = getSeason();
    var trend = SEASON_TRENDS[season] || SEASON_TRENDS.Spring;
    var hot = getDailyHotSpot(st);
    var items = collectSellables(st);
    var totals = computeScaleTotals(st, items);
    var tiltDeg = Math.max(-14, Math.min(14, -totals.count * 2.4));

    var html =
      '<div class="mkt-chalk-row">' +
        '<div class="mkt-chalkboard">' +
          '<div class="mkt-chalk-title">★ ' + hot.title + '</div>' +
          '<div class="mkt-chalk-hot">' + hot.rumor + '</div>' +
          '<div class="mkt-chalk-trends">' +
            '<span class="mkt-up">▲ ' + trend.up + '</span>' +
            (trend.down !== "None" ? ' <span class="mkt-down">▼ ' + trend.down + '</span>' : '') +
            ' · <span class="mkt-next">' + trend.nextHint + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="mkt-scale-box">' +
          '<div class="mkt-scale-visual">' +
            '<div class="mkt-scale-pillar"></div>' +
            '<div class="mkt-scale-beam" style="transform: rotate(' + tiltDeg + 'deg)">' +
              '<div class="mkt-scale-pan left">' + (totals.count > 0 ? totals.count : '—') + '</div>' +
              '<div class="mkt-scale-pan right">' + totals.grandTotal + 'c</div>' +
            '</div>' +
          '</div>' +
          '<div class="mkt-scale-actions">' +
            '<button type="button" id="mkt-btn-sell-weighed" class="hud-btn btn-gold"' + (totals.count === 0 ? ' disabled' : '') + '>' +
              'Sell Scale (+' + totals.grandTotal + 'c)' +
            '</button>' +
            '<button type="button" id="mkt-btn-sell-all" class="hud-btn btn-primary"' + (items.length === 0 ? ' disabled' : '') + '>' +
              'Sell All' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (items.length === 0) {
      html += '<div class="mkt-empty">Your baskets are empty! Harvest crops, collect eggs/milk, or earn quick coins in the <strong>Jobs</strong> tab.</div>';
    } else {
      html += '<div class="mkt-goods-grid">';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var unit = getItemUnitPrice(it, st);
        var weighed = Math.min(it.qty, mkt.scaleSelection[it.uid] || 0);
        var hotFlag = isHotItem(it, hot);
        var sMod = (trend.mods && trend.mods[it.cat]) || 1.0;
        var trendBadge = sMod > 1 ? '<span class="mkt-up">▲</span>' : sMod < 1 ? '<span class="mkt-down">▼</span>' : '';
        html +=
          '<div class="mkt-good-card' + (weighed > 0 ? ' weighed' : '') + (hotFlag ? ' hot' : '') + '">' +
            '<div class="mkt-good-top">' +
              '<span class="mkt-good-ico">' + it.icon + '</span>' +
              '<div class="mkt-good-meta">' +
                '<strong>' + it.name + '</strong> ' + (hotFlag ? '<span class="mkt-hot-pill">★ +25%</span>' : '') +
                '<div class="mkt-good-sub">Have: ' + it.qty + ' · ' + unit + 'c ea ' + trendBadge + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="mkt-good-btns">' +
              '<button type="button" class="hud-btn mkt-qty-btn" data-act="sub" data-uid="' + it.uid + '"' + (weighed <= 0 ? ' disabled' : '') + '>−</button>' +
              '<span class="mkt-qty-val">' + weighed + '</span>' +
              '<button type="button" class="hud-btn mkt-qty-btn" data-act="add" data-uid="' + it.uid + '"' + (weighed >= it.qty ? ' disabled' : '') + '>+1</button>' +
              '<button type="button" class="hud-btn mkt-qty-btn" data-act="max" data-uid="' + it.uid + '">Max</button>' +
            '</div>' +
          '</div>';
      }
      html += '</div>';
    }

    mkt.bodyEl.innerHTML = html;

    var btnSellWeighed = mkt.bodyEl.querySelector("#mkt-btn-sell-weighed");
    if (btnSellWeighed) btnSellWeighed.addEventListener("click", function () { executeScaleSale(false); });
    var btnSellAll = mkt.bodyEl.querySelector("#mkt-btn-sell-all");
    if (btnSellAll) btnSellAll.addEventListener("click", function () { executeScaleSale(true); });

    var qtyBtns = mkt.bodyEl.querySelectorAll(".mkt-qty-btn");
    for (var q = 0; q < qtyBtns.length; q++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var uid = btn.getAttribute("data-uid");
          var act = btn.getAttribute("data-act");
          var target = null;
          for (var x = 0; x < items.length; x++) if (items[x].uid === uid) target = items[x];
          if (!target) return;
          var cur = mkt.scaleSelection[uid] || 0;
          if (act === "add") cur = Math.min(target.qty, cur + 1);
          else if (act === "sub") cur = Math.max(0, cur - 1);
          else if (act === "max") cur = cur === target.qty ? 0 : target.qty;
          mkt.scaleSelection[uid] = cur;
          playTone("triangle", 720, 560, 0.045, 0.045, 0);
          renderActiveTab();
        });
      })(qtyBtns[q]);
    }
  }

  // ---------- TAB 2: CORKBOARD ORDERS ----------

  function renderOrdersTab(st) {
    var ms = ensureMarketState(st);
    var orders = ms.corkOrders || [];
    var items = collectSellables(st);

    var html = '<div class="mkt-corkboard">';
    for (var i = 0; i < orders.length; i++) {
      var ord = orders[i];
      var match = findMatchingSellable(items, ord.reqUid) || findMatchingSellable(items, ord.reqRawKey);
      var have = match ? match.qty : 0;
      var pct = Math.min(100, Math.round((have / Math.max(1, ord.qty)) * 100));
      var canDeliver = !ord.delivered && have >= ord.qty;
      var tilt = i === 0 ? "-1deg" : i === 1 ? "0.8deg" : "-0.6deg";

      html +=
        '<div class="mkt-parchment' + (ord.delivered ? ' delivered' : '') + '" style="--note-tilt:' + tilt + '">' +
          '<div class="mkt-pushpin"></div>' +
          '<div class="mkt-ord-head">' +
            '<span class="mkt-ord-avatar" style="background:' + ord.avatarColor + '">' + ord.villager.charAt(0) + '</span>' +
            '<div><strong>' + ord.villager + '</strong> · <span class="mkt-ord-role">' + ord.role + '</span></div>' +
            '<span class="mkt-ord-reward">+' + ord.reward + 'c</span>' +
          '</div>' +
          '<p class="mkt-ord-note">"' + ord.note + '"</p>' +
          '<div class="mkt-ord-req">' +
            '<span>Need: ' + ord.qty + '× ' + ord.reqLabel + ' (' + Math.min(have, ord.qty) + '/' + ord.qty + ')</span>' +
            '<div class="mkt-progress"><div class="mkt-progress-fill" style="width:' + (ord.delivered ? 100 : pct) + '%"></div></div>' +
          '</div>' +
          (ord.delivered
            ? '<div class="mkt-stamp-delivered">DELIVERED</div>'
            : '<button type="button" class="hud-btn btn-gold mkt-deliver-btn" data-ord="' + ord.id + '"' + (canDeliver ? '' : ' disabled') + '>' +
                (canDeliver ? 'Stamp &amp; Deliver (+' + ord.reward + 'c)' : 'Gather ' + (ord.qty - have) + ' More') +
              '</button>') +
        '</div>';
    }
    html += '</div>';
    mkt.bodyEl.innerHTML = html;

    var dBtns = mkt.bodyEl.querySelectorAll(".mkt-deliver-btn");
    for (var j = 0; j < dBtns.length; j++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var oid = btn.getAttribute("data-ord");
          var ord = null;
          for (var k = 0; k < orders.length; k++) if (orders[k].id === oid) ord = orders[k];
          if (!ord || ord.delivered) return;
          var curItems = collectSellables(st);
          var mItem = findMatchingSellable(curItems, ord.reqUid) || findMatchingSellable(curItems, ord.reqRawKey);
          if (!mItem || mItem.qty < ord.qty) return;
          mItem.deduct(ord.qty);
          ord.delivered = true;
          earnCoins(ord.reward);
          playStampSound();
          var w = mkt.canvasEl ? mkt.canvasEl.clientWidth || 420 : 420;
          var h = mkt.canvasEl ? mkt.canvasEl.clientHeight || 132 : 132;
          spawnCoinBurst(w * 0.5, h * 0.55, 10);
          if (DF.UI && DF.UI.refreshHUD) DF.UI.refreshHUD();
          if (DF.UI && DF.UI.showToast) DF.UI.showToast("Delivered to " + ord.villager + "! +" + ord.reward + " Coins (+35% bonus)");
          renderActiveTab();
          if (isLowGfx()) drawStallScene(0);
        });
      })(dBtns[j]);
    }
  }

  // ---------- TAB 3: ILLUSTRATED HANGING SEED RACK ----------

  function getSeedPrice(crop) {
    if (typeof crop.seedPrice === "number") return crop.seedPrice;
    if (typeof crop.cost === "number") return crop.cost;
    return Math.max(4, Math.round((crop.sellPrice || 10) * 0.45));
  }

  function renderSeedsTab(st) {
    var season = getSeason();
    var crops = (DF.Data && DF.Data.CROPS) || {};
    var inv = st.inventory || {};
    var seedsInv = inv.seeds || {};
    var keys = Object.keys(crops);

    var basketQty = 0;
    var basketCost = 0;
    for (var bk = 0; bk < keys.length; bk++) {
      var q0 = mkt.seedBasket[keys[bk]] || 0;
      if (q0 > 0) {
        basketQty += q0;
        basketCost += q0 * getSeedPrice(crops[keys[bk]]);
      }
    }

    var html = '<div class="mkt-seed-shelf">';
    for (var i = 0; i < keys.length; i++) {
      var ck = keys[i];
      var cr = crops[ck];
      if (!cr || cr.isTree) continue;
      var inSeason = !cr.seasons || cr.seasons.indexOf(season) !== -1;
      var price = getSeedPrice(cr);
      var owned = seedsInv[ck] || 0;
      var inCart = mkt.seedBasket[ck] || 0;
      var bg = SEED_COLORS[i % SEED_COLORS.length];

      html +=
        '<div class="mkt-packet' + (inSeason ? ' in-season' : ' off-season') + (inCart > 0 ? ' tilted' : '') + '" data-seed="' + ck + '">' +
          '<div class="mkt-packet-hole"></div>' +
          (inSeason ? '<div class="mkt-ribbon">★ ' + season + '</div>' : '<div class="mkt-off-tag">' + (cr.seasons ? cr.seasons.join("/") : "") + '</div>') +
          '<div class="mkt-packet-art" style="background:' + bg + '">' +
            '<svg viewBox="0 0 36 36" width="28" height="28"><path d="M18 28 V14 M18 20 C12 20 10 14 14 10 C17 12 18 16 18 20 Z M18 17 C24 17 26 11 22 7 C19 9 18 13 18 17 Z" fill="#f7f2dc" stroke="#2d3b1e" stroke-width="1.6"/></svg>' +
          '</div>' +
          '<div class="mkt-packet-name">' + cr.name + '</div>' +
          '<div class="mkt-packet-price">' + price + 'c · Bag: ' + owned + '</div>' +
          '<div class="mkt-packet-pick">' + (inCart > 0 ? 'In Basket: ' + inCart : 'Tap +1') + '</div>' +
        '</div>';
    }
    html += '</div>';

    // Farm Supplies quick row
    html +=
      '<div class="mkt-supplies-row">' +
        '<span><strong>Quick Supplies:</strong></span>' +
        '<button type="button" class="hud-btn mkt-sup-btn" data-sup="poultryFeed" data-cost="12">Poultry Feed +5 (12c)</button>' +
        '<button type="button" class="hud-btn mkt-sup-btn" data-sup="cattleFeed" data-cost="15">Cattle Feed +5 (15c)</button>' +
        '<button type="button" class="hud-btn mkt-sup-btn" data-sup="compost" data-cost="10">Compost +4 (10c)</button>' +
      '</div>';

    // Sticky Checkout Basket
    html +=
      '<div class="mkt-checkout-bar">' +
        '<div><strong>Seed Basket:</strong> ' + basketQty + ' pkts · ' + basketCost + 'c (You have ' + Math.floor(st.economy.money) + 'c)</div>' +
        '<div class="mkt-checkout-btns">' +
          '<button type="button" id="mkt-basket-clear" class="hud-btn"' + (basketQty === 0 ? ' disabled' : '') + '>Clear</button>' +
          '<button type="button" id="mkt-basket-buy" class="hud-btn btn-gold"' + (basketQty === 0 || basketCost > st.economy.money ? ' disabled' : '') + '>Buy Basket (-' + basketCost + 'c)</button>' +
        '</div>' +
      '</div>';

    mkt.bodyEl.innerHTML = html;

    var pkts = mkt.bodyEl.querySelectorAll(".mkt-packet");
    for (var p = 0; p < pkts.length; p++) {
      (function (el) {
        el.addEventListener("click", function () {
          var key = el.getAttribute("data-seed");
          mkt.seedBasket[key] = (mkt.seedBasket[key] || 0) + 1;
          playTone("triangle", 620, 760, 0.04, 0.04, 0);
          renderActiveTab();
        });
      })(pkts[p]);
    }

    var btnClear = mkt.bodyEl.querySelector("#mkt-basket-clear");
    if (btnClear) {
      btnClear.addEventListener("click", function () {
        mkt.seedBasket = {};
        if (DF.Audio && DF.Audio.playClick) DF.Audio.playClick(420);
        renderActiveTab();
      });
    }

    var btnBuy = mkt.bodyEl.querySelector("#mkt-basket-buy");
    if (btnBuy) {
      btnBuy.addEventListener("click", function () {
        if (basketCost <= 0 || !spendCoins(basketCost)) return;
        if (!st.inventory.seeds) st.inventory.seeds = {};
        var bKeys = Object.keys(mkt.seedBasket);
        for (var i = 0; i < bKeys.length; i++) {
          var k = bKeys[i];
          if (mkt.seedBasket[k] > 0) {
            st.inventory.seeds[k] = (st.inventory.seeds[k] || 0) + mkt.seedBasket[k];
          }
        }
        mkt.seedBasket = {};
        playStampSound();
        if (DF.UI && DF.UI.refreshHUD) DF.UI.refreshHUD();
        if (DF.UI && DF.UI.showToast) DF.UI.showToast("Bought " + basketQty + " seed packets for " + basketCost + "c!");
        renderActiveTab();
      });
    }

    var supBtns = mkt.bodyEl.querySelectorAll(".mkt-sup-btn");
    for (var sb = 0; sb < supBtns.length; sb++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var sup = btn.getAttribute("data-sup");
          var cost = parseInt(btn.getAttribute("data-cost"), 10) || 10;
          if (!spendCoins(cost)) {
            if (DF.UI && DF.UI.showToast) DF.UI.showToast("Not enough coins (" + cost + "c needed).");
            return;
          }
          var amt = sup === "compost" ? 4 : 5;
          st.inventory[sup] = (st.inventory[sup] || 0) + amt;
          if (DF.Audio && DF.Audio.playClick) DF.Audio.playClick(580);
          if (DF.UI && DF.UI.refreshHUD) DF.UI.refreshHUD();
          if (DF.UI && DF.UI.showToast) DF.UI.showToast("Stocked +" + amt + " " + sup.replace(/([A-Z])/g, " $1") + "!");
          renderActiveTab();
        });
      })(supBtns[sb]);
    }
  }

  // ---------- TAB 4: 3-SECOND INTERACTIVE ODD JOBS ----------

  function completeOddJob(st, jobKey, reward, msg) {
    var ms = ensureMarketState(st);
    if (ms.oddJobsDone[jobKey]) return;
    ms.oddJobsDone[jobKey] = true;
    earnCoins(reward);
    var w = mkt.canvasEl ? mkt.canvasEl.clientWidth || 420 : 420;
    var h = mkt.canvasEl ? mkt.canvasEl.clientHeight || 132 : 132;
    spawnCoinBurst(w * 0.5, h * 0.55, 8);
    if (DF.UI && DF.UI.refreshHUD) DF.UI.refreshHUD();
    if (DF.UI && DF.UI.showToast) DF.UI.showToast(msg + " (+" + reward + "c)");
    renderActiveTab();
  }

  function renderJobsTab(st) {
    var ms = ensureMarketState(st);
    var done = ms.oddJobsDone;

    var sweepLeft = 0;
    for (var si = 0; si < 3; si++) if (mkt.jobsState.sweepPiles[si]) sweepLeft++;
    var woodStacked = 0;
    for (var wi = 0; wi < 4; wi++) if (mkt.jobsState.woodLogs[wi]) woodStacked++;

    var html =
      '<div class="mkt-jobs-grid">' +
        // Job 1: Sweep Market Cobbles
        '<div class="mkt-job-card' + (done.sweep ? ' done' : '') + '">' +
          '<div class="mkt-job-head"><strong>🧹 Sweep Market Cobbles</strong><span class="mkt-ord-reward">+10c</span></div>' +
          '<p class="mkt-job-sub">' + (done.sweep ? 'Cobblestones sparkling clean until tomorrow!' : 'Swipe or tap all 3 leaf piles (' + (3 - sweepLeft) + '/3)') + '</p>' +
          '<div class="mkt-sweep-lane" id="mkt-sweep-lane">' +
            [0, 1, 2].map(function (idx) {
              var vis = !done.sweep && mkt.jobsState.sweepPiles[idx];
              return '<button type="button" class="mkt-leaf-pile' + (vis ? '' : ' swept') + '" data-pile="' + idx + '" aria-label="Sweep leaf pile">' + (vis ? '🍂' : '✨') + '</button>';
            }).join("") +
          '</div>' +
        '</div>' +

        // Job 2: Stack Arthur's Firewood
        '<div class="mkt-job-card' + (done.wood ? ' done' : '') + '">' +
          '<div class="mkt-job-head"><strong>🪵 Stack Arthur's Firewood</strong><span class="mkt-ord-reward">+12c</span></div>' +
          '<p class="mkt-job-sub">' + (done.wood ? 'Firewood neatly stacked by the shed!' : 'Tap all 4 scattered logs (' + woodStacked + '/4)') + '</p>' +
          '<div class="mkt-wood-stage">' +
            '<div class="mkt-wood-pile">' +
              [0, 1, 2, 3].map(function (idx) {
                var stacked = done.wood || mkt.jobsState.woodLogs[idx];
                return '<span class="mkt-stacked-log' + (stacked ? ' on' : '') + '">🪵</span>';
              }).join("") +
            '</div>' +
            '<div class="mkt-wood-scatter">' +
              [0, 1, 2, 3].map(function (idx) {
                var stacked = done.wood || mkt.jobsState.woodLogs[idx];
                return '<button type="button" class="mkt-log-btn' + (stacked ? ' picked' : '') + '" data-log="' + idx + '"' + (stacked ? ' disabled' : '') + '>🪵</button>';
              }).join("") +
            '</div>' +
          '</div>' +
        '</div>' +

        // Job 3: Ring the Market Bell
        '<div class="mkt-job-card' + (done.bell ? ' done' : '') + '">' +
          '<div class="mkt-job-head"><strong>🔔 Ring the Market Bell</strong><span class="mkt-ord-reward">+9c</span></div>' +
          '<p class="mkt-job-sub">' + (done.bell ? 'Neighbors heard the bell &amp; headed to your stall!' : 'Pull the bell 3 times to summon a buyer (' + mkt.jobsState.bellPulls + '/3)') + '</p>' +
          '<div class="mkt-bell-stage">' +
            '<button type="button" id="mkt-bell-btn" class="mkt-bell-btn' + (mkt.jobsState.bellSwing ? ' swing' : '') + '"' + (done.bell ? ' disabled' : '') + '>' +
              '<span class="mkt-bell-icon">🔔</span>' +
              '<span>' + (done.bell ? 'Rung Today ✓' : 'Pull Rope!') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    mkt.bodyEl.innerHTML = html;

    // Bind Sweep (tap OR drag/swipe across piles)
    var sweepPileFn = function (idx) {
      if (done.sweep || !mkt.jobsState.sweepPiles[idx]) return;
      mkt.jobsState.sweepPiles[idx] = false;
      playSweepSound();
      var rem = 0;
      for (var i = 0; i < 3; i++) if (mkt.jobsState.sweepPiles[i]) rem++;
      if (rem === 0) {
        mkt.jobsState.sweepPiles = [true, true, true];
        completeOddJob(st, "sweep", 10, "Market cobbles swept spotless!");
      } else {
        renderActiveTab();
      }
    };
    var lane = mkt.bodyEl.querySelector("#mkt-sweep-lane");
    if (lane) {
      var sweeping = false;
      lane.addEventListener("pointerdown", function (e) {
        sweeping = true;
        var el = e.target.closest ? e.target.closest(".mkt-leaf-pile") : null;
        if (el) sweepPileFn(parseInt(el.getAttribute("data-pile"), 10));
      });
      lane.addEventListener("pointermove", function (e) {
        if (!sweeping) return;
        var hit = document.elementFromPoint(e.clientX, e.clientY);
        var el = hit && hit.closest ? hit.closest(".mkt-leaf-pile") : null;
        if (el) sweepPileFn(parseInt(el.getAttribute("data-pile"), 10));
      });
      window.addEventListener("pointerup", function () { sweeping = false; }, { once: true });
    }

    // Bind Firewood logs
    var logBtns = mkt.bodyEl.querySelectorAll(".mkt-log-btn");
    for (var l = 0; l < logBtns.length; l++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          if (done.wood) return;
          var idx = parseInt(btn.getAttribute("data-log"), 10);
          if (mkt.jobsState.woodLogs[idx]) return;
          mkt.jobsState.woodLogs[idx] = true;
          playWoodSound();
          var cnt = 0;
          for (var i = 0; i < 4; i++) if (mkt.jobsState.woodLogs[i]) cnt++;
          if (cnt >= 4) {
            mkt.jobsState.woodLogs = [false, false, false, false];
            completeOddJob(st, "wood", 12, "Stacked Arthur's firewood!");
          } else {
            renderActiveTab();
          }
        });
      })(logBtns[l]);
    }

    // Bind Market Bell
    var bellBtn = mkt.bodyEl.querySelector("#mkt-bell-btn");
    if (bellBtn) {
      bellBtn.addEventListener("click", function () {
        if (done.bell) return;
        mkt.jobsState.bellPulls++;
        mkt.jobsState.bellSwing = 1;
        playBellSound();
        if (mkt.jobsState.bellPulls >= 3) {
          mkt.jobsState.bellPulls = 0;
          spawnWalkUpBuyer(true);
          completeOddJob(st, "bell", 9, "Rang the Market Bell — a customer arrived!");
        } else {
          renderActiveTab();
          window.setTimeout(function () { mkt.jobsState.bellSwing = 0; }, 350);
        }
      });
    }
  }

  // ---------- TAB 5: OPEN-BOOK PARCHMENT LEDGER ----------

  function renderLedgerTab(st) {
    var fin = st.finance || { todayIncome: 0, todayExpense: 0 };
    var inc = Math.round(fin.todayIncome || 0);
    var exp = Math.round(fin.todayExpense || 0);
    var net = inc - exp;
    var maxVal = Math.max(20, inc, exp);
    var incPct = Math.round((inc / maxVal) * 100);
    var expPct = Math.round((exp / maxVal) * 100);
    var ms = ensureMarketState(st);
    var ordDone = 0;
    for (var i = 0; i < (ms.corkOrders || []).length; i++) if (ms.corkOrders[i].delivered) ordDone++;
    var jobsDone = 0;
    if (ms.oddJobsDone.sweep) jobsDone++;
    if (ms.oddJobsDone.wood) jobsDone++;
    if (ms.oddJobsDone.bell) jobsDone++;

    var html =
      '<div class="mkt-ledger-book">' +
        '<div class="mkt-ledger-page left">' +
          '<h4>Today's Accounts</h4>' +
          '<div class="mkt-bar-group">' +
            '<div class="mkt-bar-label"><span>Income</span><strong>+' + inc + 'c</strong></div>' +
            '<div class="mkt-ink-track"><div class="mkt-ink-bar inc" style="width:' + incPct + '%"></div></div>' +
          '</div>' +
          '<div class="mkt-bar-group">' +
            '<div class="mkt-bar-label"><span>Expenses</span><strong>−' + exp + 'c</strong></div>' +
            '<div class="mkt-ink-track"><div class="mkt-ink-bar exp" style="width:' + expPct + '%"></div></div>' +
          '</div>' +
          '<div class="mkt-ledger-note">Season: <strong>' + getSeason() + ' Day ' + st.time.day + '</strong> · Year ' + st.time.year + '</div>' +
          '<div class="mkt-ledger-note">Market Cart Bonus: <strong>' + (st.stable && st.stable.cartHitched ? 'Active (+15%)' : 'Not Hitched') + '</strong></div>' +
        '</div>' +
        '<div class="mkt-ledger-page right">' +
          '<h4>Daily Summary</h4>' +
          '<div class="mkt-wax-seal' + (net < 0 ? ' neg' : '') + '">' +
            '<div class="mkt-wax-sub">NET PROFIT</div>' +
            '<div class="mkt-wax-val">' + (net >= 0 ? '+' : '') + net + 'c</div>' +
          '</div>' +
          '<div class="mkt-ledger-note">Treasury: <strong>' + Math.floor(st.economy.money) + ' Coins</strong></div>' +
          '<div class="mkt-ledger-note">Orders Delivered: <strong>' + ordDone + '/3</strong> · Odd Jobs: <strong>' + jobsDone + '/3</strong></div>' +
        '</div>' +
      '</div>';

    mkt.bodyEl.innerHTML = html;
  }

  function renderActiveTab() {
    if (!mkt.modalEl || !mkt.bodyEl) return;
    var st = DF.State.get();
    var tabs = mkt.modalEl.querySelectorAll(".mkt-tab");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle("active", tabs[i].getAttribute("data-tab") === mkt.activeTab);
    }
    var sub = mkt.modalEl.querySelector("#mkt-subtitle");
    if (sub) {
      sub.textContent = getSeason() + " Day " + st.time.day + " · Balance: " + Math.floor(st.economy.money) + " Coins" + (st.stable && st.stable.cartHitched ? " · Cart +15%" : "");
    }
    if (mkt.activeTab === "stall") renderStallTab(st);
    else if (mkt.activeTab === "orders") renderOrdersTab(st);
    else if (mkt.activeTab === "seeds") renderSeedsTab(st);
    else if (mkt.activeTab === "jobs") renderJobsTab(st);
    else renderLedgerTab(st);
  }

  DF.Market = {
    init: function () {
      if (mkt.initialized) return;
      mkt.initialized = true;
      ensureModalStructure();
      if (DF.UI) {
        DF.UI.openMarketModal = function (tab) { DF.Market.open(tab); };
        DF.UI.closeMarketModal = function () { DF.Market.close(); };
        DF.UI.renderMarketModal = function () { DF.Market.render(); };
      }
    },

    open: function (tab) {
      var modal = ensureModalStructure();
      if (!modal) return;
      if (tab === "sell" || tab === "stall") mkt.activeTab = "stall";
      else if (tab === "buy" || tab === "seeds") mkt.activeTab = "seeds";
      else if (tab === "orders" || tab === "jobs" || tab === "ledger") mkt.activeTab = tab;
      else if (!mkt.activeTab) mkt.activeTab = "stall";

      if (mkt.receiptEl) mkt.receiptEl.classList.add("hidden");
      modal.classList.remove("hidden");

      if (mkt.buyers.length === 0) spawnWalkUpBuyer(true);
      renderBuyerBar();
      renderActiveTab();
      startAnim();

      if (DF.UI && DF.UI.checkTutorialInteraction) {
        DF.UI.checkTutorialInteraction("modal", "market");
      }
    },

    close: function () {
      stopAnim();
      if (mkt.modalEl) mkt.modalEl.classList.add("hidden");
      if (mkt.receiptEl) mkt.receiptEl.classList.add("hidden");
    },

    render: function () {
      renderBuyerBar();
      renderActiveTab();
      if (isLowGfx()) drawStallScene(0);
    }
  };
})(window.DF = window.DF || {});
