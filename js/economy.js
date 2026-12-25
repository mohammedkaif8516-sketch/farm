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
    }

    // ANCHOR: economy_methods
  };
})();