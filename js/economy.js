(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  DF.Economy = {
    init: function () {
      // PHASE12_FULL_MARKET_LEDGER
      this.refreshOrders();
    },

    formatMoney: function (amount) {
      return Math.floor(amount).toLocaleString("en-IN") + " Coins";
    },

    getMoney: function () {
      return DF.State.get().economy.money;
    },

    addMoney: function (amount) {
      if (amount <= 0) {
        return;
      }
      var stE = DF.State.get();
      stE.economy.money += amount;
      if (stE.finance) stE.finance.todayIncome += amount;
      // PHASE17_AUDIO
      if (DF.Audio && DF.Audio.playCoin) DF.Audio.playCoin();
      DF.State.markDirty();
      if (DF.UI) {
        DF.UI.refreshHUD();
      }
    },

    spendMoney: function (amount) {
      var eco = DF.State.get().economy;
      if (amount <= 0 || eco.money < amount) {
        return false;
      }
      eco.money -= amount;
      var stS = DF.State.get();
      if (stS.finance) stS.finance.todayExpense += amount;
      DF.State.markDirty();
      if (DF.UI) {
        DF.UI.refreshHUD();
      }
      return true;
    },

    // PHASE4_HEN_CARE_STALL
    getTotalCarriedEggs: function () {
      var eggs = DF.State.get().inventory.eggs;
      return (eggs.brown || 0) + (eggs.white || 0) + (eggs.cream || 0) + (eggs.blue || 0);
    },

    getCarriedEggsValue: function () {
      var eggs = DF.State.get().inventory.eggs;
      var types = DF.Data.EGG_TYPES;
      return (
        (eggs.brown || 0) * types.brown.price +
        (eggs.white || 0) * types.white.price +
        (eggs.cream || 0) * types.cream.price +
        (eggs.blue || 0) * types.blue.price
      );
    },

    sellAllEggs: function () {
      var count = this.getTotalCarriedEggs();
      if (count <= 0) {
        return { count: 0, earned: 0 };
      }
      var earned = this.getCarriedEggsValue();
      var eggs = DF.State.get().inventory.eggs;
      eggs.brown = 0;
      eggs.white = 0;
      eggs.cream = 0;
      eggs.blue = 0;
      this.addMoney(earned);
      return { count: count, earned: earned };
    },

    buyPoultryFeed: function () {
      var cfg = DF.Data.STALL_PRICES;
      if (!this.spendMoney(cfg.poultryFeedBundleCost)) {
        return false;
      }
      DF.State.get().inventory.poultryFeed += cfg.poultryFeedBundleQty;
      DF.State.markDirty();
      if (DF.UI) {
        DF.UI.refreshHUD();
      }
      return true;
    },

    doOddJob: function () {
      var reward = DF.Data.STALL_PRICES.oddJobReward;
      this.addMoney(reward);
      return reward;
    },

    // PHASE7_COW_CARE
    getTotalCarriedMilk: function () {
      var m = DF.State.get().inventory.milk;
      return (m.standard || 0) + (m.rich || 0) + (m.artisan || 0);
    },

    getCarriedMilkValue: function () {
      var m = DF.State.get().inventory.milk;
      var q = DF.Data.MILK_QUALITIES;
      return (
        (m.standard || 0) * q.standard.price +
        (m.rich || 0) * q.rich.price +
        (m.artisan || 0) * q.artisan.price
      );
    },

    sellAllMilk: function () {
      var count = this.getTotalCarriedMilk();
      if (count <= 0) {
        return { count: 0, earned: 0 };
      }
      var earned = this.getCarriedMilkValue();
      var m = DF.State.get().inventory.milk;
      m.standard = 0;
      m.rich = 0;
      m.artisan = 0;
      this.addMoney(earned);
      return { count: count, earned: earned };
    },

    buyCattleFeed: function () {
      var cfg = DF.Data.COW_CONFIG;
      if (!this.spendMoney(cfg.cattleFeedBundleCost)) {
        return false;
      }
      DF.State.get().inventory.cattleFeed += cfg.cattleFeedBundleQty;
      DF.State.markDirty();
      if (DF.UI) {
        DF.UI.refreshHUD();
      }
      return true;
    },

    // PHASE7A_DUCKS_POND
    getCarriedDuckEggs: function () {
      return DF.State.get().inventory.duckEggs || 0;
    },

    sellAllDuckEggs: function () {
      var inv = DF.State.get().inventory;
      var count = inv.duckEggs || 0;
      if (count <= 0) {
        return { count: 0, earned: 0 };
      }
      var earned = count * DF.Data.DUCK_CONFIG.duckEggPrice;
      inv.duckEggs = 0;
      this.addMoney(earned);
      return { count: count, earned: earned };
    },

    // PHASE7B_SHEEP_GOATS
    getCarriedWool: function () {
      return DF.State.get().inventory.wool || 0;
    },

    getCarriedGoatMilk: function () {
      return DF.State.get().inventory.goatMilk || 0;
    },

    sellAllWool: function () {
      var inv = DF.State.get().inventory;
      var count = inv.wool || 0;
      if (count <= 0) return { count: 0, earned: 0 };
      var earned = count * DF.Data.PEN_CONFIG.woolPrice;
      inv.wool = 0;
      this.addMoney(earned);
      return { count: count, earned: earned };
    },

    sellAllGoatMilk: function () {
      var inv = DF.State.get().inventory;
      var count = inv.goatMilk || 0;
      if (count <= 0) return { count: 0, earned: 0 };
      var earned = count * DF.Data.PEN_CONFIG.goatMilkPrice;
      inv.goatMilk = 0;
      this.addMoney(earned);
      return { count: count, earned: earned };
    },

    // PHASE7D_BEES_HIVES
    getCarriedHoney: function () {
      return DF.State.get().inventory.honey || 0;
    },

    sellAllHoney: function () {
      var inv = DF.State.get().inventory;
      var count = inv.honey || 0;
      if (count <= 0) return { count: 0, earned: 0 };
      var earned = count * DF.Data.BEE_CONFIG.honeyPrice;
      inv.honey = 0;
      this.addMoney(earned);
      return { count: count, earned: earned };
    },

    // PHASE8_HAY_CYCLE
    getCarriedHayBales: function () {
      return DF.State.get().inventory.hayBales || 0;
    },

    sellAllHayBales: function () {
      var inv = DF.State.get().inventory;
      var count = inv.hayBales || 0;
      if (count <= 0) return { count: 0, earned: 0 };
      var earned = count * DF.Data.HAY_CONFIG.hayBalePrice;
      inv.hayBales = 0;
      this.addMoney(earned);
      return { count: count, earned: earned };
    },

    // PHASE9A_FIELD_CROPS
    getHarvestSummary: function () {
      var harvest = DF.State.get().inventory.harvest || {};
      var count = 0;
      var value = 0;
      var keys = Object.keys(harvest);
      for (var i = 0; i < keys.length; i++) {
        var qty = harvest[keys[i]] || 0;
        if (qty <= 0) continue;
        var parts = keys[i].split("_");
        var grade = parts.pop();
        var cropId = parts.join("_");
        var spec = DF.Data.CROPS[cropId];
        if (!spec) continue;
        var mult = grade === "prize" ? 1.55 : grade === "choice" ? 1.25 : 1.0;
        count += qty;
        var sMult = this.getSeasonalMultiplier("crops");
        value += Math.round(spec.sellPrice * mult * sMult) * qty;
      }
      return { count: count, value: value };
    },

    sellAllHarvest: function () {
      var sum = this.getHarvestSummary();
      if (sum.count <= 0) return { count: 0, earned: 0 };
      DF.State.get().inventory.harvest = {};
      this.addMoney(sum.value);
      return { count: sum.count, earned: sum.value };
    },

    // PHASE10_DAY_WEATHER_FINANCE
    closeDaySummary: function (dayNum, seasonName) {
      var st = DF.State.get();
      var fin = st.finance;
      var income = Math.round(fin.todayIncome || 0);
      var expense = Math.round(fin.todayExpense || 0);
      var profit = income - expense;
      var entry = {
        day: dayNum,
        season: seasonName,
        income: income,
        expense: expense,
        profit: profit,
        balance: Math.round(st.economy.money)
      };
      fin.history.unshift(entry);
      if (fin.history.length > 14) fin.history.pop();
      fin.todayIncome = 0;
      fin.todayExpense = 0;
      return entry;
    },

    // PHASE11_SEASONS
    getSeasonalMultiplier: function (category) {
      var s = DF.Weather ? DF.Weather.getSeasonName() : "Spring";
      var map = DF.Data.SEASON_CONFIG && DF.Data.SEASON_CONFIG.priceMultipliers[s];
      return (map && map[category]) || 1.0;
    },

    // PHASE12_FULL_MARKET_LEDGER
    getCartMultiplier: function () {
      var st = DF.State.get();
      return st.stable && st.stable.built && st.stable.cartHitched ? 1.15 : 1.0;
    },

    getAllSellableSummary: function () {
      var cartM = this.getCartMultiplier();
      var eggV = Math.round(this.getCarriedEggsValue() * this.getSeasonalMultiplier("dairy") * cartM);
      var dEggV = Math.round(this.getCarriedDuckEggs() * DF.Data.DUCK_CONFIG.duckEggPrice * this.getSeasonalMultiplier("dairy") * cartM);
      var milkV = Math.round(this.getCarriedMilkValue() * this.getSeasonalMultiplier("dairy") * cartM);
      var gMilkV = Math.round(this.getCarriedGoatMilk() * DF.Data.PEN_CONFIG.goatMilkPrice * this.getSeasonalMultiplier("dairy") * cartM);
      var woolV = Math.round(this.getCarriedWool() * DF.Data.PEN_CONFIG.woolPrice * this.getSeasonalMultiplier("wool") * cartM);
      var honeyV = Math.round(this.getCarriedHoney() * DF.Data.BEE_CONFIG.honeyPrice * this.getSeasonalMultiplier("honey") * cartM);
      var hayV = Math.round(this.getCarriedHayBales() * DF.Data.HAY_CONFIG.hayBalePrice * cartM);
      var hSum = this.getHarvestSummary();
      var cropV = Math.round(hSum.value * cartM);
      var cSum = this.getCraftedSummary();
      var craftV = Math.round(cSum.value * this.getSeasonalMultiplier("dairy") * cartM);
      var totalCount =
        this.getTotalCarriedEggs() + this.getCarriedDuckEggs() + this.getTotalCarriedMilk() +
        this.getCarriedGoatMilk() + this.getCarriedWool() + this.getCarriedHoney() +
        this.getCarriedHayBales() + hSum.count + cSum.count;
      return {
        totalCount: totalCount,
        totalValue: eggV + dEggV + milkV + gMilkV + woolV + honeyV + hayV + cropV + craftV,
        cartBonus: cartM > 1
      };
    },

    sellAllFarmGoods: function () {
      var sum = this.getAllSellableSummary();
      if (sum.totalCount <= 0) return { count: 0, earned: 0, cartBonus: false };
      var inv = DF.State.get().inventory;
      inv.eggs = { brown: 0, white: 0, cream: 0, blue: 0 };
      inv.duckEggs = 0;
      inv.milk = { standard: 0, rich: 0, artisan: 0 };
      inv.goatMilk = 0;
      inv.wool = 0;
      inv.honey = 0;
      inv.hayBales = 0;
      inv.harvest = {};
      inv.crafted = {};
      this.addMoney(sum.totalValue);
      return { count: sum.totalCount, earned: sum.totalValue, cartBonus: sum.cartBonus };
    },

    _createRandomOrder: function () {
      var pool = [
        { title: "Village Bakery", item: "eggs", label: "Eggs", qty: 4, reward: 34 },
        { title: "Dawnfield Creamery", item: "milk", label: "Milk", qty: 2, reward: 36 },
        { title: "Milliner's Loom", item: "wool", label: "Wool", qty: 2, reward: 38 },
        { title: "Apothecary Tea", item: "honey", label: "Honey", qty: 2, reward: 44 },
        { title: "Village Grocer", item: "crops", label: "Any Crops", qty: 3, reward: 52 },
        { title: "Cheese Maker", item: "goatMilk", label: "Goat Milk", qty: 2, reward: 34 }
      ];
      var pick = pool[Math.floor(Math.random() * pool.length)];
      return {
        id: "ord_" + Date.now() + "_" + Math.floor(Math.random() * 9999),
        title: pick.title,
        item: pick.item,
        label: pick.label,
        qty: pick.qty,
        reward: pick.reward
      };
    },

    refreshOrders: function () {
      var st = DF.State.get();
      if (!st.market) st.market = { orders: [] };
      st.market.orders = [
        this._createRandomOrder(),
        this._createRandomOrder(),
        this._createRandomOrder()
      ];
    },

    canFulfillOrder: function (ord) {
      if (!ord) return false;
      if (ord.item === "eggs") return this.getTotalCarriedEggs() >= ord.qty;
      if (ord.item === "milk") return this.getTotalCarriedMilk() >= ord.qty;
      if (ord.item === "wool") return this.getCarriedWool() >= ord.qty;
      if (ord.item === "honey") return this.getCarriedHoney() >= ord.qty;
      if (ord.item === "goatMilk") return this.getCarriedGoatMilk() >= ord.qty;
      if (ord.item === "crops") return this.getHarvestSummary().count >= ord.qty;
      return false;
    },

    fulfillOrder: function (orderId) {
      var st = DF.State.get();
      var orders = st.market.orders;
      var idx = -1;
      for (var i = 0; i < orders.length; i++) {
        if (orders[i].id === orderId) { idx = i; break; }
      }
      if (idx === -1) return { ok: false };
      var ord = orders[idx];
      if (!this.canFulfillOrder(ord)) return { ok: false };

      var inv = st.inventory;
      var rem = ord.qty;
      if (ord.item === "eggs") {
        var ek = ["white", "brown", "cream", "blue"];
        for (var e = 0; e < ek.length && rem > 0; e++) {
          var takeE = Math.min(rem, inv.eggs[ek[e]] || 0);
          inv.eggs[ek[e]] -= takeE; rem -= takeE;
        }
      } else if (ord.item === "milk") {
        var mk = ["standard", "rich", "artisan"];
        for (var m = 0; m < mk.length && rem > 0; m++) {
          var takeM = Math.min(rem, inv.milk[mk[m]] || 0);
          inv.milk[mk[m]] -= takeM; rem -= takeM;
        }
      } else if (ord.item === "wool") {
        inv.wool -= ord.qty;
      } else if (ord.item === "honey") {
        inv.honey -= ord.qty;
      } else if (ord.item === "goatMilk") {
        inv.goatMilk -= ord.qty;
      } else if (ord.item === "crops") {
        var ck = Object.keys(inv.harvest || {});
        for (var c = 0; c < ck.length && rem > 0; c++) {
          var takeC = Math.min(rem, inv.harvest[ck[c]] || 0);
          inv.harvest[ck[c]] -= takeC; rem -= takeC;
        }
      }

      var earned = Math.round(ord.reward * this.getCartMultiplier());
      this.addMoney(earned);
      orders[idx] = this._createRandomOrder();
      DF.State.markDirty();
      return { ok: true, title: ord.title, earned: earned };
    },

    doNamedOddJob: function (reward) {
      this.addMoney(reward);
      return reward;
    },

    // PHASE13_DAIRY_KITCHEN
    getHarvestCropCount: function (cropId) {
      var h = DF.State.get().inventory.harvest || {};
      return (h[cropId + "_standard"] || 0) + (h[cropId + "_choice"] || 0) + (h[cropId + "_prize"] || 0);
    },

    consumeHarvestCrop: function (cropId, qty) {
      var h = DF.State.get().inventory.harvest || {};
      var grades = ["standard", "choice", "prize"];
      var rem = qty;
      for (var i = 0; i < grades.length && rem > 0; i++) {
        var k = cropId + "_" + grades[i];
        var take = Math.min(rem, h[k] || 0);
        if (take > 0) { h[k] -= take; rem -= take; }
      }
      return rem === 0;
    },

    canCraftRecipe: function (recipe) {
      if (!recipe || !recipe.needs) return false;
      var n = recipe.needs;
      if (n.milk && this.getTotalCarriedMilk() < n.milk) return false;
      if (n.goatMilk && this.getCarriedGoatMilk() < n.goatMilk) return false;
      if (n.eggs && this.getTotalCarriedEggs() < n.eggs) return false;
      if (n.honey && this.getCarriedHoney() < n.honey) return false;
      if (n.wheat && this.getHarvestCropCount("wheat") < n.wheat) return false;
      if (n.apple && this.getHarvestCropCount("apple") < n.apple) return false;
      return true;
    },

    craftRecipe: function (recipeId) {
      var list = DF.Data.RECIPES || [];
      var rec = null;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === recipeId) { rec = list[i]; break; }
      }
      if (!rec || !this.canCraftRecipe(rec)) return { ok: false };

      var inv = DF.State.get().inventory;
      var n = rec.needs;
      if (n.milk) {
        var remM = n.milk;
        var mk = ["standard", "rich", "artisan"];
        for (var m = 0; m < mk.length && remM > 0; m++) {
          var tM = Math.min(remM, inv.milk[mk[m]] || 0);
          inv.milk[mk[m]] -= tM; remM -= tM;
        }
      }
      if (n.goatMilk) inv.goatMilk -= n.goatMilk;
      if (n.eggs) {
        var remE = n.eggs;
        var ek = ["white", "brown", "cream", "blue"];
        for (var e = 0; e < ek.length && remE > 0; e++) {
          var tE = Math.min(remE, inv.eggs[ek[e]] || 0);
          inv.eggs[ek[e]] -= tE; remE -= tE;
        }
      }
      if (n.honey) inv.honey -= n.honey;
      if (n.wheat) this.consumeHarvestCrop("wheat", n.wheat);
      if (n.apple) this.consumeHarvestCrop("apple", n.apple);

      if (!inv.crafted) inv.crafted = {};
      inv.crafted[rec.id] = (inv.crafted[rec.id] || 0) + 1;
      DF.State.markDirty();
      return { ok: true, name: rec.name, sellPrice: rec.sellPrice };
    },

    getCraftedSummary: function () {
      var crafted = DF.State.get().inventory.crafted || {};
      var list = DF.Data.RECIPES || [];
      var count = 0;
      var value = 0;
      for (var i = 0; i < list.length; i++) {
        var qty = crafted[list[i].id] || 0;
        if (qty > 0) {
          count += qty;
          value += qty * list[i].sellPrice;
        }
      }
      return { count: count, value: value };
    },

    // PHASE14_BUILDINGS_UPGRADES
    buyUpgrade: function (upgradeId) {
      var st = DF.State.get();
      var list = DF.Data.UPGRADES || [];
      var item = null;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === upgradeId) { item = list[i]; break; }
      }
      if (!item) return { ok: false, reason: "Unknown upgrade." };
      if (st.upgrades[upgradeId]) return { ok: false, reason: "Already owned." };
      if (!this.spendMoney(item.cost)) return { ok: false, reason: "Need " + item.cost + " Coins." };

      st.upgrades[upgradeId] = true;
      if (upgradeId === "coopExpanded") {
        DF.Data.POULTRY_CONFIG.coopCapacity = 16;
      } else if (upgradeId === "barnExpanded") {
        DF.Data.COW_CONFIG.barnCapacity = 10;
      } else if (upgradeId === "landExpanded" && DF.Crops && DF.Crops.expandLand) {
        DF.Crops.expandLand();
      } else if (upgradeId === "farmhouseRepaired") {
        for (var a = 0; a < st.animals.length; a++) {
          st.animals[a].mood = Math.min(100, st.animals[a].mood + 15);
        }
      }
      DF.State.markDirty();
      return { ok: true, name: item.name };
    },

    // PHASE15_VILLAGERS_STORY
    canFulfillVillagerRequest: function (v) {
      var st = DF.State.get();
      if (!v || (st.story && st.story.completedRequests[v.id])) return false;
      var inv = st.inventory;
      if (v.reqType === "crafted") {
        return ((inv.crafted && inv.crafted[v.reqKey]) || 0) >= v.reqQty;
      }
      if (v.reqType === "wool") {
        return (inv.wool || 0) >= v.reqQty;
      }
      if (v.reqType === "rabbit") {
        for (var i = 0; i < st.animals.length; i++) {
          if (st.animals[i].species === "rabbit" && st.animals[i].role === "rabbit") return true;
        }
        return false;
      }
      return false;
    },

    fulfillVillagerRequest: function (villagerId) {
      var list = DF.Data.VILLAGERS || [];
      var v = null;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === villagerId) { v = list[i]; break; }
      }
      if (!v || !this.canFulfillVillagerRequest(v)) return { ok: false };

      var st = DF.State.get();
      var inv = st.inventory;
      if (v.reqType === "crafted") {
        inv.crafted[v.reqKey] -= v.reqQty;
      } else if (v.reqType === "wool") {
        inv.wool -= v.reqQty;
      } else if (v.reqType === "rabbit") {
        for (var r = 0; r < st.animals.length; r++) {
          if (st.animals[r].species === "rabbit" && st.animals[r].role === "rabbit") {
            st.animals.splice(r, 1);
            break;
          }
        }
      }

      st.story.completedRequests[v.id] = true;
      st.story.friendship[v.id] = Math.min(5, (st.story.friendship[v.id] || 1) + 2);
      this.addMoney(v.reward);
      DF.State.markDirty();
      return { ok: true, name: v.name, reward: v.reward };
    },

    isStoryChapterReady: function (chapterId) {
      var st = DF.State.get();
      if (chapterId === "ch1") {
        return DF.Animals.getPoultryCount() >= 4;
      }
      if (chapterId === "ch2") {
        var built = 0;
        if (st.pond && st.pond.shelterBuilt) built++;
        if (st.sheepPen && st.sheepPen.built) built++;
        if (st.stable && st.stable.built) built++;
        if (st.hutch && st.hutch.built) built++;
        if (st.apiary && st.apiary.built) built++;
        return built >= 2;
      }
      if (chapterId === "ch3") {
        return this.getCraftedSummary().count > 0;
      }
      if (chapterId === "ch4") {
        var u = st.upgrades || {};
        var uCount = 0;
        var uk = Object.keys(u);
        for (var i = 0; i < uk.length; i++) if (u[uk[i]]) uCount++;
        return !!u.farmhouseRepaired && uCount >= 3;
      }
      return false;
    },

    claimStoryChapter: function (chapterId) {
      var st = DF.State.get();
      if (st.story.claimedChapters[chapterId]) return { ok: false };
      if (!this.isStoryChapterReady(chapterId)) return { ok: false };
      var chs = DF.Data.STORY_CHAPTERS || [];
      for (var i = 0; i < chs.length; i++) {
        if (chs[i].id === chapterId) {
          st.story.claimedChapters[chapterId] = true;
          this.addMoney(chs[i].reward);
          DF.State.markDirty();
          return { ok: true, title: chs[i].title, reward: chs[i].reward };
        }
      }
      return { ok: false };
    },

    // PHASE16_DOG_EVENTS_FAIRS
    getFairScore: function () {
      var st = DF.State.get();
      var score = 0;
      // Livestock & care (up to 40 pts)
      score += Math.min(40, st.animals.length * 4);
      // Crops & orchard (up to 30 pts)
      var plantedOrch = 0;
      var trees = (st.orchard && st.orchard.trees) || [];
      for (var t = 0; t < trees.length; t++) if (trees[t].cropId) plantedOrch++;
      score += Math.min(30, plantedOrch * 4 + this.getHarvestSummary().count * 2);
      // Artisan goods & upgrades (up to 30 pts)
      var u = st.upgrades || {};
      var uN = 0;
      var uk = Object.keys(u);
      for (var i = 0; i < uk.length; i++) if (u[uk[i]]) uN++;
      score += Math.min(30, this.getCraftedSummary().count * 6 + uN * 6 + (st.apiary && st.apiary.built ? 8 : 0));
      return Math.min(100, score);
    },

    enterSeasonalFair: function () {
      var st = DF.State.get();
      var cfg = DF.Data.FAIR_CONFIG;
      var season = DF.Weather.getSeasonName();
      var key = st.time.year + "_" + season;
      if (st.time.day !== cfg.fairDay) {
        return { ok: false, reason: "The fair is held on Day " + cfg.fairDay + " of each season." };
      }
      if (st.fairs.entered[key]) {
        return { ok: false, reason: "You already entered this season's fair!" };
      }
      var score = this.getFairScore();
      var tier = score >= cfg.prizes.first.minScore ? cfg.prizes.first : score >= cfg.prizes.second.minScore ? cfg.prizes.second : cfg.prizes.third;
      st.fairs.entered[key] = tier.label;
      if (tier === cfg.prizes.first) st.fairs.ribbons = (st.fairs.ribbons || 0) + 1;
      this.addMoney(tier.reward);
      DF.State.markDirty();
      return { ok: true, score: score, label: tier.label, reward: tier.reward, fairName: cfg.names[season] || "Seasonal Fair" };
    },

    // PHASE19_JOURNAL_ACHIEVEMENTS
    isAchievementReady: function (achId) {
      var st = DF.State.get();
      if (achId === "first_harvest") {
        return this.getHarvestSummary().count > 0 || (st.finance && st.finance.todayIncome > 0);
      }
      if (achId === "flock_keeper") {
        return DF.Animals.getPoultryCount() >= 6;
      }
      if (achId === "winter_ready") {
        return (st.inventory.hayBales || 0) >= 4;
      }
      if (achId === "artisan_dairy") {
        return this.getCraftedSummary().count > 0;
      }
      if (achId === "keeper_of_bees") {
        return !!(st.apiary && st.apiary.built && st.apiary.hives >= 2);
      }
      if (achId === "road_to_market") {
        return !!(st.stable && st.stable.built && st.stable.cartHitched);
      }
      if (achId === "living_valley") {
        var b = 0;
        if (st.pond && st.pond.shelterBuilt) b++;
        if (st.sheepPen && st.sheepPen.built) b++;
        if (st.stable && st.stable.built) b++;
        if (st.hutch && st.hutch.built) b++;
        if (st.apiary && st.apiary.built) b++;
        return b >= 3;
      }
      if (achId === "prosperous") {
        return st.economy.money >= 800;
      }
      if (achId === "fair_winner") {
        return !!(st.fairs && st.fairs.ribbons > 0);
      }
      if (achId === "restored_farm") {
        var u = st.upgrades || {};
        var uN = 0;
        var uk = Object.keys(u);
        for (var i = 0; i < uk.length; i++) if (u[uk[i]]) uN++;
        return !!u.farmhouseRepaired && uN >= 4;
      }
      return false;
    },

    claimAchievement: function (achId) {
      var st = DF.State.get();
      if (!st.achievements) st.achievements = { claimed: {} };
      if (st.achievements.claimed[achId]) return { ok: false };
      if (!this.isAchievementReady(achId)) return { ok: false };
      var list = DF.Data.ACHIEVEMENTS || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === achId) {
          st.achievements.claimed[achId] = true;
          this.addMoney(list[i].reward);
          DF.State.markDirty();
          return { ok: true, title: list[i].title, reward: list[i].reward };
        }
      }
      return { ok: false };
    }

    // ANCHOR: economy_methods
  };
})();