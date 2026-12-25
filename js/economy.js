(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  DF.Economy = {
    init: function () {
      // Economy starts with initial funds in DF.State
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
      DF.State.get().economy.money += amount;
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
        value += Math.round(spec.sellPrice * mult) * qty;
      }
      return { count: count, value: value };
    },

    sellAllHarvest: function () {
      var sum = this.getHarvestSummary();
      if (sum.count <= 0) return { count: 0, earned: 0 };
      DF.State.get().inventory.harvest = {};
      this.addMoney(sum.value);
      return { count: sum.count, earned: sum.value };
    }

    // ANCHOR: economy_methods
  };
})();