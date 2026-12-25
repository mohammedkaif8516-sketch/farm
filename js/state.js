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
        milk: { standard: 0, rich: 0, artisan: 0 },
        // PHASE7A_DUCKS_POND
        duckEggs: 0,
        // PHASE7B_SHEEP_GOATS
        wool: 0,
        goatMilk: 0,
        // PHASE7D_BEES_HIVES
        honey: 0,
        // PHASE8_HAY_CYCLE
        hayBales: 0,
        // PHASE9A_FIELD_CROPS
        compost: 5,
        seeds: { wheat: 8, carrot: 6, alfalfa: 6, strawberry: 4 },
        harvest: {},
        // PHASE13_DAIRY_KITCHEN
        crafted: {}
      },
      pond: {
        shelterBuilt: false,
        feed: 75,
        eggs: 0,
        eggTimer: 0
      },
      sheepPen: {
        built: false,
        hay: 75
      },
      // PHASE7C_HORSE_RABBITS
      stable: {
        built: false,
        hay: 80,
        cartHitched: false,
        riding: false
      },
      hutch: {
        built: false,
        feed: 80,
        clean: 85
      },
      // PHASE7D_BEES_HIVES
      apiary: {
        built: false,
        hives: 0,
        care: 85,
        honey: 0,
        honeyTimer: 0
      },
      // PHASE8_HAY_CYCLE
      meadow: {
        stage: "ready",
        progress: 100,
        spoilTimer: 0,
        balesOnField: 0
      },
      // PHASE9A_FIELD_CROPS
      activeTool: "pan",
      selectedSeed: "wheat",
      // PHASE9B_ORCHARDS_THREATS
      orchard: {
        trees: []
      },
      fieldProtections: {
        scarecrow: false,
        frostCloth: false
      },
      storage: {
        siloLevel: 1,
        barnLevel: 1,
        cellarLevel: 1
      },
      rareSeeds: 0,
      // PHASE10_DAY_WEATHER_FINANCE
      weather: {
        condition: "sunny",
        raining: false,
        windy: false,
        frost: false,
        forecast: "sunny"
      },
      finance: {
        todayIncome: 0,
        todayExpense: 0,
        history: []
      },
      // PHASE12_FULL_MARKET_LEDGER
      market: {
        orders: []
      },
      // PHASE14_BUILDINGS_UPGRADES
      upgrades: {
        steelTools: false,
        coopExpanded: false,
        farmhouseRepaired: false,
        barnExpanded: false,
        sprinklers: false,
        landExpanded: false,
        tractor: false
      },
      // PHASE15_VILLAGERS_STORY
      story: {
        claimedChapters: {},
        friendship: { clara: 1, arthur: 1, meera: 1, sam: 1 },
        completedRequests: {}
      },
      // PHASE16_DOG_EVENTS_FAIRS
      fairs: {
        entered: {},
        ribbons: 0
      },
      // PHASE18_SAVE_TUTORIAL
      tutorial: {
        step: 0,
        dismissed: false
      },
      // PHASE19_JOURNAL_ACHIEVEMENTS
      achievements: {
        claimed: {}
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
    },

    // PHASE18_SAVE_TUTORIAL
    _applyLoadedPayload: function (parsed) {
      if (!parsed || typeof parsed !== "object" || !parsed.time || !parsed.economy) {
        return false;
      }
      var fresh = createInitialState();
      var keys = [
        "time", "economy", "coop", "barn", "pond", "sheepPen", "stable",
        "hutch", "apiary", "meadow", "orchard", "fieldProtections", "storage",
        "weather", "finance", "market", "upgrades", "story", "fairs", "tutorial", "achievements"
      ];
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (parsed[k] && typeof parsed[k] === "object") {
          state[k] = Object.assign({}, fresh[k], parsed[k]);
        }
      }
      if (parsed.inventory && typeof parsed.inventory === "object") {
        state.inventory = Object.assign({}, fresh.inventory, parsed.inventory);
      }
      if (typeof parsed.rareSeeds === "number") state.rareSeeds = parsed.rareSeeds;
      if (Array.isArray(parsed.plots) && parsed.plots.length > 0) state.plots = parsed.plots;
      if (Array.isArray(parsed.animals) && parsed.animals.length > 0) state.animals = parsed.animals;

      // Re-apply capacity upgrades
      if (state.upgrades && state.upgrades.coopExpanded) DF.Data.POULTRY_CONFIG.coopCapacity = 16;
      if (state.upgrades && state.upgrades.barnExpanded) DF.Data.COW_CONFIG.barnCapacity = 10;
      if (state.stable) state.stable.riding = false;
      state.selection = null;
      this.markDirty();
      return true;
    },

    exportSaveJSON: function () {
      var payload = {
        version: DF.Data.VERSION,
        savedAt: new Date().toISOString(),
        time: state.time,
        economy: state.economy,
        inventory: state.inventory,
        coop: state.coop,
        barn: state.barn,
        pond: state.pond,
        sheepPen: state.sheepPen,
        stable: state.stable,
        hutch: state.hutch,
        apiary: state.apiary,
        meadow: state.meadow,
        orchard: state.orchard,
        fieldProtections: state.fieldProtections,
        storage: state.storage,
        rareSeeds: state.rareSeeds,
        weather: state.weather,
        finance: state.finance,
        market: state.market,
        upgrades: state.upgrades,
        story: state.story,
        fairs: state.fairs,
        tutorial: state.tutorial,
        achievements: state.achievements,
        plots: state.plots,
        animals: state.animals
      };
      return JSON.stringify(payload);
    },

    saveToStorage: function () {
      try {
        window.localStorage.setItem(DF.Data.STORAGE_KEYS.SAVE, this.exportSaveJSON());
        return true;
      } catch (e) {
        return false;
      }
    },

    loadFromStorage: function () {
      try {
        var raw = window.localStorage.getItem(DF.Data.STORAGE_KEYS.SAVE);
        if (!raw) return false;
        var parsed = JSON.parse(raw);
        return this._applyLoadedPayload(parsed);
      } catch (e) {
        return false;
      }
    },

    importSaveJSON: function (jsonStr) {
      try {
        var parsed = JSON.parse(jsonStr);
        var ok = this._applyLoadedPayload(parsed);
        if (ok) this.saveToStorage();
        return ok;
      } catch (e) {
        return false;
      }
    },

    resetSave: function () {
      try {
        window.localStorage.removeItem(DF.Data.STORAGE_KEYS.SAVE);
      } catch (e) {
        // Ignore
      }
      window.location.reload();
    }

    // ANCHOR: state_methods
  };
})();