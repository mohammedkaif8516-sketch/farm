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