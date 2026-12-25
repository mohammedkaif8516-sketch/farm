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
      },
      // PHASE7B_SHEEP_GOATS
      {
        id: "sheep_pen",
        name: "Sheep & Goat Pen",
        category: "Livestock",
        x: 260,
        y: 1230,
        w: 460,
        h: 240,
        fill: "#6c8c46",
        accent: "#4a632f",
        description: "A breezy clover paddock for wool sheep and dairy goats."
      },
      // PHASE7C_HORSE_RABBITS
      {
        id: "horse_stable",
        name: "Horse Stable & Paddock",
        category: "Livestock",
        x: 1580,
        y: 1210,
        w: 340,
        h: 240,
        fill: "#7c6544",
        accent: "#544128",
        description: "Timber stable and riding paddock for your farm horse and market cart."
      },
      {
        id: "rabbit_hutch",
        name: "Rabbit Hutch",
        category: "Pets",
        x: 1860,
        y: 530,
        w: 220,
        h: 140,
        fill: "#6a8a46",
        accent: "#48612e",
        description: "A cozy shaded hutch for raising gentle pet rabbits for village families."
      },
      // PHASE7D_BEES_HIVES
      {
        id: "apiary",
        name: "Beehives & Apiary",
        category: "Apiary",
        x: 1360,
        y: 1210,
        w: 190,
        h: 150,
        fill: "#789645",
        accent: "#51692c",
        description: "Wildflower meadow for wooden beehives. Produces golden honey and boosts nearby crop and orchard yields."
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
    },

    // PHASE7A_DUCKS_POND
    POND_HABITAT: {
      centerX: 2010,
      centerY: 370,
      waterRx: 108,
      waterRy: 74,
      shoreXMin: 1872,
      shoreXMax: 2138,
      shoreYMin: 274,
      shoreYMax: 462
    },

    DUCK_BREEDS: {
      pekin: {
        id: "pekin",
        name: "Pekin Duck",
        body: "#f5f2e8",
        wing: "#ded9cb",
        head: "#faf8f2",
        bill: "#e88a2a",
        layingRate: 0.95
      },
      mallard: {
        id: "mallard",
        name: "Mallard",
        body: "#8a6f52",
        wing: "#5c4a38",
        head: "#235c40",
        bill: "#d9b43b",
        layingRate: 0.8
      },
      runner: {
        id: "runner",
        name: "Indian Runner",
        body: "#d4b07c",
        wing: "#b08b58",
        head: "#f2eadc",
        bill: "#c98b34",
        layingRate: 1.0
      }
    },

    DUCK_CONFIG: {
      shelterCost: 85,
      pondCapacity: 8,
      duckEggPrice: 11,
      eggIntervalSeconds: 18,
      ducklingGrowSeconds: 35,
      buyDuckPrice: 55,
      sellDuckPrice: 36,
      sellDucklingPrice: 20,
      duckNames: ["Puddles", "Quackers", "Waddles", "Ripple", "Reed", "Daffy", "Pebble", "Breezy", "Splash", "Dewdrop"]
    },

    // PHASE7B_SHEEP_GOATS
    SHEEP_PEN_BOUNDS: {
      xMin: 288,
      xMax: 692,
      yMin: 1326,
      yMax: 1438
    },

    SHEEP_BREEDS: {
      merino: {
        id: "merino",
        name: "Merino Sheep",
        wool: "#f2ede1",
        shade: "#d6cfc0",
        face: "#d9c4a9",
        hoof: "#38322c"
      },
      suffolk: {
        id: "suffolk",
        name: "Suffolk Sheep",
        wool: "#ebe6da",
        shade: "#cfc8b8",
        face: "#2e2b29",
        hoof: "#211f1d"
      }
    },

    GOAT_BREEDS: {
      alpine: {
        id: "alpine",
        name: "Alpine Goat",
        coat: "#9e7552",
        shade: "#735236",
        belly: "#dfd5c3",
        horn: "#c9bea6"
      },
      saanen: {
        id: "saanen",
        name: "Saanen Goat",
        coat: "#f2efe6",
        shade: "#d6d1c3",
        belly: "#ffffff",
        horn: "#cfc4ac"
      }
    },

    PEN_CONFIG: {
      buildCost: 110,
      capacity: 8,
      woolIntervalSeconds: 25,
      goatMilkIntervalSeconds: 20,
      youngGrowSeconds: 40,
      woolPrice: 14,
      goatMilkPrice: 12,
      buySheepPrice: 85,
      buyGoatPrice: 90,
      sellSheepPrice: 55,
      sellGoatPrice: 58,
      sellYoungPrice: 30,
      sheepNames: ["Woolly", "Cloud", "Fleece", "Cotton", "Bramble", "Misty", "Clover", "Puff"],
      goatNames: ["Nanny", "Billy", "Pepper", "Hazel", "Chai", "Ziggy", "Sage", "Mochi"]
    },

    // PHASE7C_HORSE_RABBITS
    HORSE_PADDOCK: {
      xMin: 1620,
      xMax: 1890,
      yMin: 1315,
      yMax: 1425
    },

    HORSE_CONFIG: {
      buildCost: 160,
      rideSpeed: 165,
      wanderSpeed: 28
    },

    RABBIT_PEN: {
      xMin: 1882,
      xMax: 2056,
      yMin: 592,
      yMax: 650
    },

    RABBIT_BREEDS: {
      dutch: { id: "dutch", name: "Dutch Rabbit", coat: "#f2eee6", patch: "#4a443f", ear: "#3d3834" },
      lop: { id: "lop", name: "Holland Lop", coat: "#c99b6b", patch: "#a6794b", ear: "#94683d" },
      angora: { id: "angora", name: "Angora Rabbit", coat: "#e8e4dc", patch: "#d1cbc0", ear: "#c7beb2" }
    },

    RABBIT_CONFIG: {
      buildCost: 75,
      capacity: 6,
      kitGrowSeconds: 30,
      adoptAdultPrice: 35,
      adoptKitPrice: 20,
      rabbitNames: ["Clover", "Mochi", "Thumper", "Cinnamon", "Pebble", "Cotton", "Biscuit", "Hazel"]
    },

    // PHASE7D_BEES_HIVES
    BEE_CONFIG: {
      buildCost: 90,
      extraHiveCost: 65,
      maxHives: 4,
      honeyIntervalSeconds: 22,
      honeyPrice: 16,
      centerX: 1455,
      centerY: 1285,
      pollinationRadius: 460,
      basePollinationBonus: 0.25,
      perExtraHiveBonus: 0.05
    },

    // PHASE8_HAY_CYCLE
    HAY_CONFIG: {
      regrowSeconds: 24,
      drySeconds: 18,
      rainSpoilSeconds: 12,
      balesPerHarvest: 4,
      hayBalePrice: 9,
      maxHayStack: 40
    },

    // PHASE9A_FIELD_CROPS
    CROPS: {
      wheat:      { id: "wheat",      name: "Wheat",      family: "grain",  seasons: ["Spring", "Summer", "Autumn"], seedCost: 4,  sellPrice: 11, growSeconds: 26, color: "#6fa345", ripeColor: "#e3c059", storage: "silo" },
      corn:       { id: "corn",       name: "Corn",       family: "grain",  seasons: ["Summer", "Autumn"],           seedCost: 6,  sellPrice: 16, growSeconds: 32, color: "#588f39", ripeColor: "#f0cc46", storage: "silo" },
      oats:       { id: "oats",       name: "Oats",       family: "grain",  seasons: ["Spring", "Autumn"],           seedCost: 4,  sellPrice: 10, growSeconds: 24, color: "#7ca854", ripeColor: "#d9c27c", storage: "silo" },
      barley:     { id: "barley",     name: "Barley",     family: "grain",  seasons: ["Spring", "Autumn"],           seedCost: 5,  sellPrice: 12, growSeconds: 25, color: "#74a14d", ripeColor: "#cfb065", storage: "silo" },
      alfalfa:    { id: "alfalfa",    name: "Alfalfa",    family: "legume", seasons: ["Spring", "Summer", "Autumn"], seedCost: 4,  sellPrice: 10, growSeconds: 22, color: "#5c9c49", ripeColor: "#9c74c9", storage: "barn" },
      carrot:     { id: "carrot",     name: "Carrot",     family: "root",   seasons: ["Spring", "Autumn"],           seedCost: 5,  sellPrice: 14, growSeconds: 24, color: "#5c9942", ripeColor: "#e87a2e", storage: "cellar" },
      potato:     { id: "potato",     name: "Potato",     family: "root",   seasons: ["Spring", "Summer", "Autumn"], seedCost: 6,  sellPrice: 15, growSeconds: 28, color: "#5b8f40", ripeColor: "#c49a6c", storage: "cellar" },
      tomato:     { id: "tomato",     name: "Tomato",     family: "veg",    seasons: ["Summer"],                     seedCost: 7,  sellPrice: 19, growSeconds: 30, color: "#4e8a3a", ripeColor: "#d93b32", storage: "cellar" },
      cabbage:    { id: "cabbage",    name: "Cabbage",    family: "veg",    seasons: ["Spring", "Autumn"],           seedCost: 6,  sellPrice: 16, growSeconds: 28, color: "#68a35d", ripeColor: "#8ec47a", storage: "cellar" },
      pumpkin:    { id: "pumpkin",    name: "Pumpkin",    family: "veg",    seasons: ["Autumn"],                     seedCost: 9,  sellPrice: 26, growSeconds: 38, color: "#4d8238", ripeColor: "#e67e22", storage: "cellar" },
      strawberry: { id: "strawberry", name: "Strawberry", family: "fruit",  seasons: ["Spring", "Summer"],           seedCost: 8,  sellPrice: 22, growSeconds: 30, color: "#4e8c3c", ripeColor: "#d93848", storage: "cellar" },
      sunflower:  { id: "sunflower",  name: "Sunflower",  family: "flower", seasons: ["Summer", "Autumn"],           seedCost: 7,  sellPrice: 20, growSeconds: 30, color: "#5a913b", ripeColor: "#f2c938", storage: "silo" },
      sugarcane:  { id: "sugarcane",  name: "Sugarcane",  family: "grain",  seasons: ["Summer"],                     seedCost: 8,  sellPrice: 23, growSeconds: 34, color: "#6ba649", ripeColor: "#9cc965", storage: "barn" },
      apple:      { id: "apple",      name: "Apple",      family: "orchard",seasons: ["Autumn"],                     seedCost: 28, sellPrice: 18, growSeconds: 45, color: "#4d7d36", ripeColor: "#cf3832", storage: "cellar", isOrchard: true },
      pear:       { id: "pear",       name: "Pear",       family: "orchard",seasons: ["Autumn"],                     seedCost: 30, sellPrice: 20, growSeconds: 45, color: "#4d7d36", ripeColor: "#c9c44b", storage: "cellar", isOrchard: true }
    },

    // PHASE9B_ORCHARDS_THREATS
    ORCHARD_CONFIG: {
      cols: 4,
      rows: 3,
      originX: 1688,
      originY: 798,
      stepX: 106,
      stepY: 118,
      fruitRegrowSeconds: 26
    },

    FIELD_PROTECTIONS: {
      scarecrowCost: 45,
      frostClothCost: 55,
      rareSeedSellPrice: 35
    },

    STORAGE_UPGRADES: {
      baseCapacity: 40,
      perLevelBonus: 35,
      maxLevel: 3,
      levelCosts: [0, 80, 150]
    },

    // PHASE11_SEASONS
    SEASON_CONFIG: {
      daysPerSeason: 7,
      palettes: {
        Spring: { grass: "#5c7c3e", tint: null },
        Summer: { grass: "#527535", tint: "rgba(255, 232, 160, 0.05)" },
        Autumn: { grass: "#7a743b", tint: "rgba(214, 134, 52, 0.10)" },
        Winter: { grass: "#cfd8dc", tint: "rgba(200, 224, 245, 0.14)" }
      },
      priceMultipliers: {
        Spring: { crops: 1.0, dairy: 1.0, wool: 0.95, honey: 1.0 },
        Summer: { crops: 1.05, dairy: 1.0, wool: 0.9, honey: 1.05 },
        Autumn: { crops: 1.15, dairy: 1.05, wool: 1.1, honey: 1.2 },
        Winter: { crops: 1.2, dairy: 1.15, wool: 1.3, honey: 1.2 }
      }
    },

    // PHASE13_DAIRY_KITCHEN
    RECIPES: [
      {
        id: "butter",
        name: "Farmhouse Butter",
        category: "Dairy",
        desc: "1 Cow Milk",
        needs: { milk: 1 },
        sellPrice: 22
      },
      {
        id: "cow_cheese",
        name: "Aged Cow Cheese",
        category: "Dairy",
        desc: "2 Cow Milk",
        needs: { milk: 2 },
        sellPrice: 42
      },
      {
        id: "goat_cheese",
        name: "Artisan Goat Cheese",
        category: "Dairy",
        desc: "2 Goat Milk",
        needs: { goatMilk: 2 },
        sellPrice: 44
      },
      {
        id: "bread",
        name: "Country Loaf Bread",
        category: "Bakery",
        desc: "1 Wheat + 1 Egg",
        needs: { wheat: 1, eggs: 1 },
        sellPrice: 30
      },
      {
        id: "honey_cake",
        name: "Golden Honey Cake",
        category: "Bakery",
        desc: "1 Wheat + 1 Egg + 1 Honey",
        needs: { wheat: 1, eggs: 1, honey: 1 },
        sellPrice: 54
      },
      {
        id: "apple_pie",
        name: "Orchard Apple Pie",
        category: "Bakery",
        desc: "1 Wheat + 1 Apple + 1 Egg",
        needs: { wheat: 1, apple: 1, eggs: 1 },
        sellPrice: 56
      }
    ],

    // PHASE14_BUILDINGS_UPGRADES
    UPGRADES: [
      {
        id: "steelTools",
        name: "Steel Farm Tools",
        category: "Tools",
        cost: 110,
        desc: "Ploughing enriches soil fertility (+8) and speeds up hay work."
      },
      {
        id: "coopExpanded",
        name: "Expand Hen Coop",
        category: "Housing",
        cost: 120,
        desc: "Adds nesting boxes and raises coop capacity from 10 to 16 birds."
      },
      {
        id: "farmhouseRepaired",
        name: "Restore Farmhouse",
        category: "Homestead",
        cost: 150,
        desc: "Repairs the roof & porch with flower boxes. Boosts daily animal mood."
      },
      {
        id: "barnExpanded",
        name: "Expand Dairy Barn",
        category: "Housing",
        cost: 160,
        desc: "Adds fresh stalls and raises barn capacity from 6 to 10 cattle."
      },
      {
        id: "sprinklers",
        name: "Automatic Sprinklers",
        category: "Irrigation",
        cost: 180,
        desc: "Keeps all field crop plots automatically watered at 100% moisture."
      },
      {
        id: "landExpanded",
        name: "Expand Crop Fields",
        category: "Land",
        cost: 220,
        desc: "Clears 2 new rows (+16 plots) for 56 total arable crop plots."
      },
      {
        id: "tractor",
        name: "Vintage Farm Tractor",
        category: "Machinery",
        cost: 260,
        desc: "Unlocks one-tap Plough All and Harvest All in the Main Crop Fields."
      }
    ],

    // PHASE15_VILLAGERS_STORY
    VILLAGERS: [
      {
        id: "clara",
        name: "Clara",
        role: "Village Baker",
        story: "Your grandmother taught me how to glaze honey cake when I was ten. Seeing smoke from your chimney again warms the whole valley.",
        reqLabel: "1 Golden Honey Cake",
        reqType: "crafted",
        reqKey: "honey_cake",
        reqQty: 1,
        reward: 75
      },
      {
        id: "arthur",
        name: "Arthur",
        role: "Old Carpenter",
        story: "Your grandfather and I raised those red barn rafters together. Good timber lasts when someone cares for it.",
        reqLabel: "2 Wool Fleeces",
        reqType: "wool",
        reqKey: "wool",
        reqQty: 2,
        reward: 48
      },
      {
        id: "meera",
        name: "Meera",
        role: "Herbalist & Apiarist",
        story: "The clover and wildflowers on Dawnfield Farm always brought the sweetest honey. Keep the bees happy and your orchard will thrive.",
        reqLabel: "1 Artisan Goat Cheese",
        reqType: "crafted",
        reqKey: "goat_cheese",
        reqQty: 1,
        reward: 68
      },
      {
        id: "sam",
        name: "Sam",
        role: "Post Carrier",
        story: "My little sister has been dreaming of a gentle pet rabbit from your hutch! I'll bring extra coins for a good home.",
        reqLabel: "1 Pet Rabbit (from Hutch)",
        reqType: "rabbit",
        reqKey: "rabbit",
        reqQty: 1,
        reward: 58
      }
    ],

    STORY_CHAPTERS: [
      {
        id: "ch1",
        title: "Chapter 1: A New Morning",
        goal: "Keep 4+ poultry and collect eggs or harvest crops.",
        note: "Grandpa's journal says: 'Start small — a warm coop and turned loam will carry you through any season.'",
        reward: 45
      },
      {
        id: "ch2",
        title: "Chapter 2: Living Pastures",
        goal: "Build at least 2 new animal habitats (Duck Shelter, Sheep Pen, Stable, Hutch, or Apiary).",
        note: "The valley is alive again with quacking ducks, bleating sheep, and buzzing bees.",
        reward: 75
      },
      {
        id: "ch3",
        title: "Chapter 3: Hearth & Kitchen",
        goal: "Craft any Butter, Cheese, or Baked Good in the Dairy & Kitchen.",
        note: "The scent of fresh bread and churned butter drifts down the market lane.",
        reward: 85
      },
      {
        id: "ch4",
        title: "Chapter 4: Dawnfield Restored",
        goal: "Restore the Farmhouse and complete at least 3 Farm Upgrades.",
        note: "Your grandparents' farm stands prouder than ever — a thriving home for generations to come.",
        reward: 150
      }
    ],

    // PHASE16_DOG_EVENTS_FAIRS
    DOG_PATROL: {
      xMin: 860,
      xMax: 1420,
      yMin: 505,
      yMax: 710
    },

    FAIR_CONFIG: {
      fairDay: 7,
      names: {
        Spring: "Spring Blossom Fair",
        Summer: "Summer Harvest Fair",
        Autumn: "Autumn Grand Fair",
        Winter: "Winter Hearth Fair"
      },
      prizes: {
        first: { minScore: 75, reward: 120, label: "1st Place — Blue Ribbon!" },
        second: { minScore: 45, reward: 65, label: "2nd Place — Red Ribbon!" },
        third: { minScore: 0, reward: 25, label: "Participation Ribbon" }
      }
    },

    // PHASE19_JOURNAL_ACHIEVEMENTS
    ACHIEVEMENTS: [
      { id: "first_harvest", title: "First Harvest", desc: "Harvest any field crop or orchard fruit.", reward: 25 },
      { id: "flock_keeper", title: "Flock Keeper", desc: "Keep 6 or more poultry in the Hen Coop.", reward: 35 },
      { id: "winter_ready", title: "Winter Ready", desc: "Stack at least 4 Hay Bales by the Dairy Barn.", reward: 35 },
      { id: "artisan_dairy", title: "Artisan Dairy", desc: "Craft Butter, Cow Cheese, Goat Cheese, or Baked Goods.", reward: 40 },
      { id: "keeper_of_bees", title: "Keeper of Bees", desc: "Build the Apiary and expand to 2+ beehives.", reward: 45 },
      { id: "road_to_market", title: "Road to Market", desc: "Build the Horse Stable and hitch Chestnut's market cart.", reward: 50 },
      { id: "living_valley", title: "Living Valley", desc: "Build at least 3 new animal habitats on the farm.", reward: 65 },
      { id: "prosperous", title: "Prosperous Homestead", desc: "Hold 800 or more Coins in your farm balance.", reward: 60 },
      { id: "fair_winner", title: "Blue Ribbon Farm", desc: "Win a 1st Place Blue Ribbon at any Seasonal Fair.", reward: 80 },
      { id: "restored_farm", title: "Dawnfield Restored", desc: "Restore the Farmhouse and own 4+ Farm Upgrades.", reward: 100 }
    ]

    // ANCHOR: data_extra
  };
})();