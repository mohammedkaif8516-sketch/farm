(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  DF.Data = {
    VERSION: 1,
    STORAGE_KEYS: {
      GRAPHICS: "dawnfield_graphics_v1",
      AUDIO_MUTED: "dawnfield_audio_muted_v1",
      SAVE: "dawnfield_save_v1"
    },

    WORLD: {
      WIDTH: 2400,
      HEIGHT: 1600,
      DEFAULT_CAM_X: 1180,
      DEFAULT_CAM_Y: 820,
      MIN_ZOOM: 0.45,
      MAX_ZOOM: 2.2,
      DEFAULT_ZOOM: 0.9
    },

    GRAPHICS: {
      HIGH: {
        id: "high",
        label: "GFX: High",
        maxFps: 60,
        maxDpr: 2,
        shadows: true,
        ambientMotion: true,
        smoothCamera: true,
        redrawOnlyOnChange: false
      },
      LOW: {
        id: "low",
        label: "GFX: Low",
        maxFps: 30,
        maxDpr: 1,
        shadows: false,
        ambientMotion: false,
        smoothCamera: false,
        redrawOnlyOnChange: true
      }
    },

    SEASONS: ["Spring", "Summer", "Autumn", "Winter"],

    // Core farm layout zones (world coordinates)
    ZONES: [
      {
        id: "farmhouse",
        name: "Grandparents' Farmhouse",
        category: "Homestead",
        x: 980,
        y: 260,
        w: 360,
        h: 230,
        fill: "#8b6344",
        accent: "#5e3d28",
        description: "The old timber farmhouse you inherited. Weathered shingles, warm hearth, and a porch overlooking the valley."
      },
      {
        id: "coop",
        name: "Hen Coop & Yard",
        category: "Poultry",
        x: 1440,
        y: 290,
        w: 340,
        h: 240,
        fill: "#9c7c4e",
        accent: "#6e5432",
        description: "A fenced coop with nesting boxes and a scratch yard ready for hens, roosters, and chicks."
      },
      {
        id: "barn",
        name: "Dairy Barn & Pasture",
        category: "Livestock",
        x: 340,
        y: 300,
        w: 480,
        h: 310,
        fill: "#8f3f36",
        accent: "#5f2620",
        description: "Timber barn with stalls, milking corner, and a fenced clover pasture for dairy cows and calves."
      },
      {
        id: "silo",
        name: "Grain Silo",
        category: "Storage",
        x: 200,
        y: 330,
        w: 110,
        h: 170,
        fill: "#8e9499",
        accent: "#5b6166",
        description: "Stores harvested wheat, corn, oats, and barley dry and safe from rain."
      },
      {
        id: "cellar",
        name: "Root Cellar",
        category: "Storage",
        x: 1365,
        y: 560,
        w: 170,
        h: 115,
        fill: "#6c675b",
        accent: "#47433b",
        description: "Cool stone cellar for keeping root crops, preserves, butter, and aged cheese fresh."
      },
      {
        id: "crops",
        name: "Main Crop Fields",
        category: "Arable Land",
        x: 820,
        y: 720,
        w: 720,
        h: 450,
        fill: "#7c5838",
        accent: "#573b22",
        description: "Rich valley loam divided into workable plots. Tap any plot to inspect soil condition."
      },
      {
        id: "orchard",
        name: "Apple & Pear Orchard",
        category: "Orchard",
        x: 1620,
        y: 720,
        w: 460,
        h: 430,
        fill: "#5b7d42",
        accent: "#3d5a29",
        description: "Sheltered east slope ideal for apple and pear trees."
      },
      {
        id: "meadow",
        name: "Hay Meadow",
        category: "Forage",
        x: 220,
        y: 740,
        w: 500,
        h: 450,
        fill: "#8aa34a",
        accent: "#657d31",
        description: "Open meadow grass to mow, turn, dry, and bale into winter hay."
      },
      {
        id: "pond",
        name: "Spring Pond",
        category: "Water Source",
        x: 1860,
        y: 260,
        w: 300,
        h: 220,
        fill: "#3e7894",
        accent: "#28556b",
        description: "Clear spring-fed pond for watering crops and livestock."
      },
      {
        id: "market_gate",
        name: "Village Market Road",
        category: "Trade",
        x: 1060,
        y: 1340,
        w: 280,
        h: 140,
        fill: "#a8916b",
        accent: "#7a6646",
        description: "The gravel lane leading south to Dawnfield Village market, orders, and seasonal fairs."
      }
    ],

    CROP_GRID: {
      cols: 8,
      rows: 5,
      originX: 852,
      originY: 752,
      tileSize: 78,
      gap: 6
    },

    // PHASE3_HEN_ART
    COOP_YARD: {
      xMin: 1462,
      xMax: 1756,
      yMin: 416,
      yMax: 508,
      eastXMin: 1624,
      eastYMin: 318
    },

    HEN_BREEDS: {
      rhode_island: {
        id: "rhode_island",
        name: "Rhode Island Red",
        body: "#8f3b26",
        wing: "#6e2919",
        highlight: "#b3553a",
        tail: "#2d2829",
        comb: "#c92e2e",
        beak: "#d9a23b",
        eggColor: "Brown",
        layingRate: 0.9
      },
      leghorn: {
        id: "leghorn",
        name: "White Leghorn",
        body: "#ece8dd",
        wing: "#d5cfc0",
        highlight: "#ffffff",
        tail: "#ddd6c7",
        comb: "#d63636",
        beak: "#e0ad43",
        eggColor: "White",
        layingRate: 1.0
      },
      orpington: {
        id: "orpington",
        name: "Buff Orpington",
        body: "#d49a4c",
        wing: "#b37b34",
        highlight: "#e8b972",
        tail: "#9e6927",
        comb: "#c93232",
        beak: "#cfa04e",
        eggColor: "Cream",
        layingRate: 0.8
      },
      ameraucana: {
        id: "ameraucana",
        name: "Ameraucana",
        body: "#6d7882",
        wing: "#505a63",
        highlight: "#94a1ad",
        tail: "#3c444d",
        comb: "#b83535",
        beak: "#c79a44",
        eggColor: "Pale Blue",
        layingRate: 0.75
      }
    },

    // PHASE4_HEN_CARE_STALL
    EGG_TYPES: {
      brown: { id: "brown", name: "Brown Egg", price: 6, color: "#c98b5b" },
      white: { id: "white", name: "White Egg", price: 5, color: "#f5f1e6" },
      cream: { id: "cream", name: "Cream Egg", price: 7, color: "#f0dfb6" },
      blue: { id: "blue", name: "Pale Blue Egg", price: 9, color: "#b0d9e0" }
    },

    STALL_PRICES: {
      poultryFeedBundleCost: 18,
      poultryFeedBundleQty: 5,
      oddJobReward: 12
    },

    // PHASE5_CHICKS_BREEDING
    POULTRY_CONFIG: {
      coopCapacity: 10,
      chickHatchSeconds: 20,
      chickGrowSeconds: 35,
      buyHenPrice: 65,
      buyRoosterPrice: 55,
      sellHenPrice: 40,
      sellRoosterPrice: 35,
      sellChickPrice: 22,
      vetTonicCost: 15,
      chickNames: ["Pip", "Sunny", "Maple", "Hazel", "Pippin", "Ginger", "Willow", "Daisy", "Rusty", "Pebble", "Nutmeg", "Fern"]
    },

    // PHASE6_COW_ART
    COW_PASTURE: {
      eastXMin: 598,
      eastXMax: 786,
      eastYMin: 394,
      eastYMax: 572,
      southXMin: 376,
      southXMax: 786,
      southYMin: 514,
      southYMax: 572
    },

    COW_BREEDS: {
      holstein: {
        id: "holstein",
        name: "Holstein Friesian",
        hide: "#f0ede4",
        patch: "#262524",
        shade: "#d6d1c4",
        muzzle: "#d99b9b",
        hoof: "#2b2826",
        milkYield: 1.0
      },
      jersey: {
        id: "jersey",
        name: "Jersey",
        hide: "#c9965b",
        patch: "#a6753f",
        shade: "#a87842",
        muzzle: "#4f3d33",
        hoof: "#362b23",
        milkYield: 0.85
      },
      brown_swiss: {
        id: "brown_swiss",
        name: "Brown Swiss",
        hide: "#8f7d6e",
        patch: "#736356",
        shade: "#706052",
        muzzle: "#c7bbb0",
        hoof: "#332c27",
        milkYield: 0.92
      }
    },

    // PHASE7_COW_CARE
    MILK_QUALITIES: {
      standard: { id: "standard", name: "Standard Milk", price: 9 },
      rich: { id: "rich", name: "Rich Milk", price: 13 },
      artisan: { id: "artisan", name: "Artisan Milk", price: 18 }
    },

    COW_CONFIG: {
      barnCapacity: 6,
      milkIntervalSeconds: 22,
      calfGrowSeconds: 45,
      cattleFeedBundleCost: 22,
      cattleFeedBundleQty: 5,
      buyCowPrice: 120,
      sellCowPrice: 80,
      sellCalfPrice: 45,
      calfNames: ["Cloverbell", "Mochi", "Bramble", "Honey", "Juniper", "Truffle", "Meadow", "Cinnamon"]
    }

    // ANCHOR: data_extra
  };
})();