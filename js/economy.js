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
    }

    // ANCHOR: economy_methods
  };
})();