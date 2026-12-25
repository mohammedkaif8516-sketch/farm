(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  var state = null;
  var dirtyListeners = [];

  function loadSavedGraphicsMode() {
    try {
      var saved = window.localStorage.getItem(DF.Data.STORAGE_KEYS.GRAPHICS);
      if (saved === "low" || saved === "high") {
        return saved;
      }
    } catch (e) {
      // Ignore storage errors in restricted environments
    }
    return "high";
  }

  function saveGraphicsMode(mode) {
    try {
      window.localStorage.setItem(DF.Data.STORAGE_KEYS.GRAPHICS, mode);
    } catch (e) {
      // Ignore storage errors
    }
  }

  function createInitialState() {
    var world = DF.Data.WORLD;
    return {
      version: DF.Data.VERSION,
      paused: false,
      graphicsMode: loadSavedGraphicsMode(),
      renderDirty: true,

      time: {
        seasonIndex: 0,
        day: 1,
        year: 1,
        minutes: 360 // 06:00
      },

      economy: {
        money: 500
      },

      camera: {
        x: world.DEFAULT_CAM_X,
        y: world.DEFAULT_CAM_Y,
        targetX: world.DEFAULT_CAM_X,
        targetY: world.DEFAULT_CAM_Y,
        zoom: world.DEFAULT_ZOOM,
        targetZoom: world.DEFAULT_ZOOM
      },

      selection: null,
      plots: [],
      animals: [],
      // PHASE4_HEN_CARE_STALL
      coop: {
        feed: 65,
        water: 70,
        cleanliness: 82,
        eggs: { brown: 1, white: 1, cream: 0, blue: 0 },
        eggTimer: 0,
        // PHASE5_CHICKS_BREEDING
        hatching: []
      },
      // PHASE7_COW_CARE
      barn: {
        hay: 72,
        bedding: 80
      },
      inventory: {
        poultryFeed: 6,
        cattleFeed: 5,
        eggs: { brown: 0, white: 0, cream: 0, blue: 0 },
        milk: { standard: 0, rich: 0, artisan: 0 }
      }
      // ANCHOR: state_fields
    };
  }

  DF.State = {
    init: function () {
      state = createInitialState();
      document.body.classList.toggle("gfx-low", state.graphicsMode === "low");
      return state;
    },

    get: function () {
      return state;
    },

    getGraphicsConfig: function () {
      return state.graphicsMode === "low" ? DF.Data.GRAPHICS.LOW : DF.Data.GRAPHICS.HIGH;
    },

    setGraphicsMode: function (mode) {
      var normalized = mode === "low" ? "low" : "high";
      if (state.graphicsMode === normalized) {
        return;
      }
      state.graphicsMode = normalized;
      saveGraphicsMode(normalized);
      document.body.classList.toggle("gfx-low", normalized === "low");
      this.markDirty();
    },

    toggleGraphicsMode: function () {
      var next = state.graphicsMode === "high" ? "low" : "high";
      this.setGraphicsMode(next);
      return next;
    },

    setSelection: function (selection) {
      state.selection = selection;
      this.markDirty();
    },

    markDirty: function () {
      if (!state) {
        return;
      }
      state.renderDirty = true;
      for (var i = 0; i < dirtyListeners.length; i++) {
        dirtyListeners[i]();
      }
    },

    consumeDirty: function () {
      var wasDirty = state.renderDirty;
      state.renderDirty = false;
      return wasDirty;
    },

    onDirty: function (callback) {
      dirtyListeners.push(callback);
    }

    // ANCHOR: state_methods
  };
})();