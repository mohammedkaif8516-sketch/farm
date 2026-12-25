(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  // PHASE3_HEN_ART
  function randomYardPoint() {
    var y = DF.Data.COOP_YARD;
    if (Math.random() < 0.35) {
      return {
        x: y.eastXMin + Math.random() * (y.xMax - y.eastXMin),
        y: y.eastYMin + Math.random() * (y.yMax - y.eastYMin)
      };
    }
    return {
      x: y.xMin + Math.random() * (y.xMax - y.xMin),
      y: y.yMin + Math.random() * (y.yMax - y.yMin)
    };
  }

  function createPoultry(id, name, breedId, role, ageDays, x, y) {
    var breed = DF.Data.HEN_BREEDS[breedId] || DF.Data.HEN_BREEDS.rhode_island;
    return {
      id: id,
      species: "poultry",
      role: role,
      name: name,
      breed: breed.id,
      ageDays: ageDays,
      mood: 82,
      health: 100,
      hunger: 20,
      thirst: 18,
      layingRate: role === "hen" ? breed.layingRate : 0,
      // PHASE5_CHICKS_BREEDING
      sick: false,
      growTimer: 0,
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      facing: Math.random() < 0.5 ? -1 : 1,
      aiState: "idle",
      stateTimer: 1 + Math.random() * 2.5,
      animPhase: Math.random() * Math.PI * 2,
      speed: role === "rooster" ? 34 : 28
    };
  }

  function updatePoultry(bird, dt) {
    bird.stateTimer -= dt;
    if (bird.aiState === "walk") {
      var dx = bird.targetX - bird.x;
      var dy = bird.targetY - bird.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 4 || bird.stateTimer <= 0) {
        bird.aiState = Math.random() < 0.65 ? "peck" : "idle";
        bird.stateTimer = 1.4 + Math.random() * 2.2;
      } else {
        var step = Math.min(dist, bird.speed * dt);
        bird.x += (dx / dist) * step;
        bird.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) {
          bird.facing = dx >= 0 ? 1 : -1;
        }
        bird.animPhase += dt * 9.5;
      }
    } else if (bird.aiState === "peck") {
      bird.animPhase += dt * 5.2;
      if (bird.stateTimer <= 0) {
        bird.aiState = Math.random() < 0.7 ? "walk" : "idle";
        if (bird.aiState === "walk") {
          var pt = randomYardPoint();
          bird.targetX = pt.x;
          bird.targetY = pt.y;
          bird.stateTimer = 3.5 + Math.random() * 3.0;
        } else {
          bird.stateTimer = 1.5 + Math.random() * 2.0;
        }
      }
    } else {
      bird.animPhase += dt * 1.6;
      if (bird.stateTimer <= 0) {
        var roll = Math.random();
        if (roll < 0.58) {
          var nextPt = randomYardPoint();
          bird.targetX = nextPt.x;
          bird.targetY = nextPt.y;
          bird.aiState = "walk";
          bird.stateTimer = 3.5 + Math.random() * 3.0;
        } else {
          bird.aiState = "peck";
          bird.stateTimer = 1.6 + Math.random() * 2.0;
        }
      }
    }
  }

  // PHASE6_COW_ART
  function randomPasturePoint() {
    var p = DF.Data.COW_PASTURE;
    if (Math.random() < 0.65) {
      return {
        x: p.eastXMin + Math.random() * (p.eastXMax - p.eastXMin),
        y: p.eastYMin + Math.random() * (p.eastYMax - p.eastYMin)
      };
    }
    return {
      x: p.southXMin + Math.random() * (p.southXMax - p.southXMin),
      y: p.southYMin + Math.random() * (p.southYMax - p.southYMin)
    };
  }

  function createCow(id, name, breedId, role, ageDays, x, y) {
    var breed = DF.Data.COW_BREEDS[breedId] || DF.Data.COW_BREEDS.holstein;
    return {
      id: id,
      species: "cow",
      role: role,
      name: name,
      breed: breed.id,
      ageDays: ageDays,
      mood: 84,
      health: 100,
      trust: 65,
      sick: false,
      // PHASE7_COW_CARE
      milkReady: role === "cow",
      milkCooldown: 0,
      growTimer: 0,
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      facing: Math.random() < 0.5 ? -1 : 1,
      aiState: "graze",
      stateTimer: 2 + Math.random() * 3,
      animPhase: Math.random() * Math.PI * 2,
      speed: role === "calf" ? 24 : 18
    };
  }

  function updateCow(cow, dt) {
    cow.stateTimer -= dt;
    if (cow.aiState === "walk") {
      var dx = cow.targetX - cow.x;
      var dy = cow.targetY - cow.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 6 || cow.stateTimer <= 0) {
        var nextRoll = Math.random();
        cow.aiState = nextRoll < 0.55 ? "graze" : nextRoll < 0.8 ? "lie" : "idle";
        cow.stateTimer = cow.aiState === "lie" ? 5 + Math.random() * 4 : 2.5 + Math.random() * 3;
      } else {
        var step = Math.min(dist, cow.speed * dt);
        cow.x += (dx / dist) * step;
        cow.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) {
          cow.facing = dx >= 0 ? 1 : -1;
        }
        cow.animPhase += dt * 4.8;
      }
    } else if (cow.aiState === "graze") {
      cow.animPhase += dt * 2.4;
      if (cow.stateTimer <= 0) {
        var r1 = Math.random();
        if (r1 < 0.55) {
          var pt = randomPasturePoint();
          cow.targetX = pt.x;
          cow.targetY = pt.y;
          cow.aiState = "walk";
          cow.stateTimer = 5 + Math.random() * 4;
        } else if (r1 < 0.8) {
          cow.aiState = "lie";
          cow.stateTimer = 5.5 + Math.random() * 4;
        } else {
          cow.aiState = "idle";
          cow.stateTimer = 2 + Math.random() * 2.5;
        }
      }
    } else if (cow.aiState === "lie") {
      cow.animPhase += dt * 1.1;
      if (cow.stateTimer <= 0) {
        cow.aiState = Math.random() < 0.6 ? "graze" : "idle";
        cow.stateTimer = 2.5 + Math.random() * 2.5;
      }
    } else {
      cow.animPhase += dt * 1.4;
      if (cow.stateTimer <= 0) {
        if (Math.random() < 0.65) {
          var nextPt = randomPasturePoint();
          cow.targetX = nextPt.x;
          cow.targetY = nextPt.y;
          cow.aiState = "walk";
          cow.stateTimer = 5 + Math.random() * 4;
        } else {
          cow.aiState = "graze";
          cow.stateTimer = 3 + Math.random() * 3;
        }
      }
    }
  }

  DF.Animals = {
    init: function () {
      var st = DF.State.get();
      st.animals = [
        createPoultry("hen_1", "Clover", "rhode_island", "hen", 42, 1510, 452),
        createPoultry("hen_2", "Pearl", "leghorn", "hen", 38, 1615, 476),
        createPoultry("hen_3", "Marigold", "orpington", "hen", 50, 1695, 424),
        createPoultry("rooster_1", "Barnaby", "rhode_island", "rooster", 65, 1665, 368)
      ];
      // PHASE6_COW_ART
      st.animals.push(createCow("cow_1", "Bessie", "holstein", "cow", 420, 648, 452));
      st.animals.push(createCow("cow_2", "Buttercup", "jersey", "cow", 380, 728, 526));
      // ANCHOR: animals_init
    },

    update: function (dt) {
      var animals = DF.State.get().animals;
      for (var i = 0; i < animals.length; i++) {
        var a = animals[i];
        if (a.species === "poultry") {
          updatePoultry(a, dt);
        } else if (a.species === "cow") {
          updateCow(a, dt);
        }
      }
      // PHASE4_HEN_CARE_STALL: Coop needs & egg laying
      var coop = DF.State.get().coop;
      if (coop) {
        var henCount = 0;
        for (var h = 0; h < animals.length; h++) {
          if (animals[h].species === "poultry" && animals[h].role === "hen") {
            henCount++;
          }
        }
        coop.feed = Math.max(0, coop.feed - dt * (0.22 + henCount * 0.06));
        coop.water = Math.max(0, coop.water - dt * (0.28 + henCount * 0.06));
        coop.cleanliness = Math.max(0, coop.cleanliness - dt * (0.14 + henCount * 0.04));

        var careAvg = (coop.feed + coop.water + coop.cleanliness) / 3;
        for (var m = 0; m < animals.length; m++) {
          if (animals[m].species === "poultry") {
            var targetMood = Math.max(25, Math.min(100, careAvg + 12));
            animals[m].mood += (targetMood - animals[m].mood) * Math.min(1, dt * 0.08);
          }
        }

        // Lay an egg every ~14s when feed and water are available
        if (coop.feed > 5 && coop.water > 5 && henCount > 0) {
          coop.eggTimer += dt;
          if (coop.eggTimer >= 14) {
            coop.eggTimer = 0;
            this.tryLayEgg();
          }
        }
      }
      // PHASE5_CHICKS_BREEDING: Health, hatching & chick growth
      if (coop) {
        var cfg = DF.Data.POULTRY_CONFIG;
        var poorCare = coop.cleanliness < 25 || coop.feed <= 1 || coop.water <= 1;
        for (var p = 0; p < animals.length; p++) {
          var bird = animals[p];
          if (bird.species !== "poultry") continue;
          if (poorCare) {
            bird.health = Math.max(15, bird.health - dt * 0.7);
            if (bird.health < 55) bird.sick = true;
          } else if (!bird.sick && bird.health < 100) {
            bird.health = Math.min(100, bird.health + dt * 0.45);
          }
          if (bird.role === "chick") {
            bird.growTimer = (bird.growTimer || 0) + dt;
            if (bird.growTimer >= cfg.chickGrowSeconds) {
              var breedObj = DF.Data.HEN_BREEDS[bird.breed] || DF.Data.HEN_BREEDS.rhode_island;
              var becomesRooster = !this.hasRooster() && Math.random() < 0.45;
              bird.role = becomesRooster ? "rooster" : "hen";
              bird.layingRate = becomesRooster ? 0 : breedObj.layingRate;
              bird.ageDays = Math.max(bird.ageDays, 21);
              bird.speed = becomesRooster ? 34 : 28;
              DF.State.markDirty();
              if (DF.UI) {
                DF.UI.showToast(bird.name + " grew into a healthy " + (becomesRooster ? "rooster" : "hen") + "!");
              }
            }
          }
        }

        if (coop.hatching && coop.hatching.length > 0) {
          for (var hi = coop.hatching.length - 1; hi >= 0; hi--) {
            var egg = coop.hatching[hi];
            egg.timer -= dt;
            if (egg.timer <= 0) {
              coop.hatching.splice(hi, 1);
              this.hatchChick(egg.breed);
            }
          }
        }
      }
      // PHASE7_COW_CARE: Barn care, milking timers & calf growth
      var barn = DF.State.get().barn;
      if (barn) {
        var cowCfg = DF.Data.COW_CONFIG;
        var herdCount = this.getCowCount();
        barn.hay = Math.max(0, barn.hay - dt * (0.16 + herdCount * 0.08));
        barn.bedding = Math.max(0, barn.bedding - dt * (0.12 + herdCount * 0.05));

        var barnAvg = (barn.hay + barn.bedding) * 0.5;
        var barnPoor = barn.hay <= 1 || barn.bedding < 20;

        for (var ci = 0; ci < animals.length; ci++) {
          var cow = animals[ci];
          if (cow.species !== "cow") continue;
          var targetCowMood = Math.max(30, Math.min(100, barnAvg + 14));
          cow.mood += (targetCowMood - cow.mood) * Math.min(1, dt * 0.06);

          if (barnPoor) {
            cow.health = Math.max(20, cow.health - dt * 0.55);
            if (cow.health < 55) cow.sick = true;
          } else if (!cow.sick && cow.health < 100) {
            cow.health = Math.min(100, cow.health + dt * 0.4);
          }

          if (cow.role === "cow" && !cow.milkReady && barn.hay > 5 && !cow.sick) {
            cow.milkCooldown = (cow.milkCooldown || 0) + dt;
            if (cow.milkCooldown >= cowCfg.milkIntervalSeconds) {
              cow.milkCooldown = 0;
              cow.milkReady = true;
              DF.State.markDirty();
            }
          } else if (cow.role === "calf") {
            cow.growTimer = (cow.growTimer || 0) + dt;
            if (cow.growTimer >= cowCfg.calfGrowSeconds) {
              cow.role = "cow";
              cow.ageDays = Math.max(cow.ageDays, 180);
              cow.speed = 18;
              cow.milkReady = true;
              DF.State.markDirty();
              if (DF.UI) {
                DF.UI.showToast(cow.name + " grew into a healthy dairy cow!");
              }
            }
          }
        }
      }
      // ANCHOR: animals_update
    },

    getAnimalAt: function (worldX, worldY) {
      var animals = DF.State.get().animals;
      var best = null;
      var bestScore = Infinity;
      for (var i = 0; i < animals.length; i++) {
        var a = animals[i];
        var radius = a.species === "cow" ? 36 : 24;
        var yOff = a.species === "cow" ? 12 : 6;
        var d = Math.hypot(worldX - a.x, worldY - (a.y - yOff));
        if (d < radius && d < bestScore) {
          bestScore = d;
          best = a;
        }
      }
      return best;
    },

    // PHASE4_HEN_CARE_STALL
    getEggKeyForBreed: function (breedId) {
      if (breedId === "leghorn") return "white";
      if (breedId === "orpington") return "cream";
      if (breedId === "ameraucana") return "blue";
      return "brown";
    },

    getCoopEggCount: function () {
      var e = DF.State.get().coop.eggs;
      return (e.brown || 0) + (e.white || 0) + (e.cream || 0) + (e.blue || 0);
    },

    tryLayEgg: function () {
      var st = DF.State.get();
      var coop = st.coop;
      if (this.getCoopEggCount() >= 12) {
        return false;
      }
      var hens = [];
      for (var i = 0; i < st.animals.length; i++) {
        if (st.animals[i].species === "poultry" && st.animals[i].role === "hen") {
          hens.push(st.animals[i]);
        }
      }
      if (hens.length === 0) return false;
      var hen = hens[Math.floor(Math.random() * hens.length)];
      var chance = hen.layingRate * (0.45 + (hen.mood / 100) * 0.55);
      if (Math.random() <= chance) {
        var key = this.getEggKeyForBreed(hen.breed);
        coop.eggs[key] = (coop.eggs[key] || 0) + 1;
        DF.State.markDirty();
        return true;
      }
      return false;
    },

    feedCoop: function () {
      var st = DF.State.get();
      if (st.inventory.poultryFeed <= 0) {
        return false;
      }
      st.inventory.poultryFeed -= 1;
      st.coop.feed = 100;
      for (var i = 0; i < st.animals.length; i++) {
        if (st.animals[i].species === "poultry") {
          st.animals[i].mood = Math.min(100, st.animals[i].mood + 8);
        }
      }
      DF.State.markDirty();
      return true;
    },

    waterCoop: function () {
      var st = DF.State.get();
      st.coop.water = 100;
      for (var i = 0; i < st.animals.length; i++) {
        if (st.animals[i].species === "poultry") {
          st.animals[i].mood = Math.min(100, st.animals[i].mood + 5);
        }
      }
      DF.State.markDirty();
      return true;
    },

    cleanCoop: function () {
      var st = DF.State.get();
      st.coop.cleanliness = 100;
      for (var i = 0; i < st.animals.length; i++) {
        if (st.animals[i].species === "poultry") {
          st.animals[i].mood = Math.min(100, st.animals[i].mood + 6);
        }
      }
      DF.State.markDirty();
      return true;
    },

    collectEggs: function () {
      var st = DF.State.get();
      var src = st.coop.eggs;
      var dst = st.inventory.eggs;
      var total = 0;
      var keys = ["brown", "white", "cream", "blue"];
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var n = src[k] || 0;
        if (n > 0) {
          dst[k] = (dst[k] || 0) + n;
          src[k] = 0;
          total += n;
        }
      }
      if (total > 0) {
        DF.State.markDirty();
      }
      return total;
    },

    petAnimal: function (animal) {
      if (!animal) return;
      animal.mood = Math.min(100, Math.round(animal.mood + 10));
      DF.State.markDirty();
    },

    // PHASE5_CHICKS_BREEDING
    getPoultryCount: function () {
      var animals = DF.State.get().animals;
      var count = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "poultry") count++;
      }
      return count;
    },

    hasRooster: function () {
      var animals = DF.State.get().animals;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "poultry" && animals[i].role === "rooster") return true;
      }
      return false;
    },

    getBreedForEggKey: function (eggKey) {
      if (eggKey === "white") return "leghorn";
      if (eggKey === "cream") return "orpington";
      if (eggKey === "blue") return "ameraucana";
      return "rhode_island";
    },

    startHatchEgg: function () {
      var st = DF.State.get();
      var cfg = DF.Data.POULTRY_CONFIG;
      var hatchingLen = st.coop.hatching ? st.coop.hatching.length : 0;
      if (!this.hasRooster()) {
        return { ok: false, reason: "You need a rooster in the coop for fertile eggs." };
      }
      if (this.getPoultryCount() + hatchingLen >= cfg.coopCapacity) {
        return { ok: false, reason: "Coop is at full capacity (" + cfg.coopCapacity + " birds)." };
      }
      // Pick an egg from the nest first, otherwise from carried basket
      var keys = ["blue", "cream", "brown", "white"];
      var chosenKey = null;
      for (var i = 0; i < keys.length; i++) {
        if ((st.coop.eggs[keys[i]] || 0) > 0) {
          st.coop.eggs[keys[i]] -= 1;
          chosenKey = keys[i];
          break;
        }
      }
      if (!chosenKey) {
        for (var j = 0; j < keys.length; j++) {
          if ((st.inventory.eggs[keys[j]] || 0) > 0) {
            st.inventory.eggs[keys[j]] -= 1;
            chosenKey = keys[j];
            break;
          }
        }
      }
      if (!chosenKey) {
        return { ok: false, reason: "No eggs available to hatch yet." };
      }
      st.coop.hatching.push({
        eggKey: chosenKey,
        breed: this.getBreedForEggKey(chosenKey),
        timer: cfg.chickHatchSeconds,
        duration: cfg.chickHatchSeconds
      });
      DF.State.markDirty();
      return { ok: true, eggKey: chosenKey };
    },

    hatchChick: function (breedId) {
      var st = DF.State.get();
      var names = DF.Data.POULTRY_CONFIG.chickNames;
      var name = names[Math.floor(Math.random() * names.length)];
      var pt = randomYardPoint();
      var id = "chick_" + Date.now() + "_" + Math.floor(Math.random() * 999);
      var chick = createPoultry(id, name, breedId, "chick", 1, pt.x, pt.y);
      chick.speed = 32;
      st.animals.push(chick);
      DF.State.markDirty();
      if (DF.UI) {
        DF.UI.showToast("A fluffy chick named " + name + " hatched!");
      }
      return chick;
    },

    nurseAnimal: function (animal) {
      if (!animal) return false;
      var cost = DF.Data.POULTRY_CONFIG.vetTonicCost;
      if (!DF.Economy.spendMoney(cost)) {
        return false;
      }
      animal.health = 100;
      animal.sick = false;
      animal.mood = Math.min(100, Math.round(animal.mood + 15));
      DF.State.markDirty();
      return true;
    },

    buyPoultry: function (breedId, role) {
      var st = DF.State.get();
      var cfg = DF.Data.POULTRY_CONFIG;
      var hatchingLen = st.coop.hatching ? st.coop.hatching.length : 0;
      if (this.getPoultryCount() + hatchingLen >= cfg.coopCapacity) {
        return { ok: false, reason: "Coop is full (" + cfg.coopCapacity + " birds max)." };
      }
      var cost = role === "rooster" ? cfg.buyRoosterPrice : cfg.buyHenPrice;
      if (!DF.Economy.spendMoney(cost)) {
        return { ok: false, reason: "Need " + cost + " Coins." };
      }
      var names = cfg.chickNames;
      var name = names[Math.floor(Math.random() * names.length)];
      var pt = randomYardPoint();
      var id = role + "_" + Date.now() + "_" + Math.floor(Math.random() * 999);
      var bird = createPoultry(id, name, breedId, role, 28, pt.x, pt.y);
      st.animals.push(bird);
      DF.State.markDirty();
      return { ok: true, bird: bird };
    },

    sellPoultry: function (animalId) {
      var st = DF.State.get();
      var cfg = DF.Data.POULTRY_CONFIG;
      for (var i = 0; i < st.animals.length; i++) {
        var a = st.animals[i];
        if (a.id === animalId) {
          var price = a.role === "chick" ? cfg.sellChickPrice : a.role === "rooster" ? cfg.sellRoosterPrice : cfg.sellHenPrice;
          st.animals.splice(i, 1);
          DF.Economy.addMoney(price);
          DF.State.setSelection(null);
          return { ok: true, name: a.name, price: price };
        }
      }
      return { ok: false };
    },

    // PHASE7_COW_CARE
    getCowCount: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "cow") n++;
      }
      return n;
    },

    getAdultCowCount: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "cow" && animals[i].role === "cow") n++;
      }
      return n;
    },

    getReadyMilkCount: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "cow" && animals[i].role === "cow" && animals[i].milkReady && !animals[i].sick) n++;
      }
      return n;
    },

    getMilkQualityForCow: function (cow) {
      var score = (cow.health || 50) * 0.5 + (cow.trust || 50) * 0.5;
      if (score >= 85) return "artisan";
      if (score >= 65) return "rich";
      return "standard";
    },

    feedBarn: function () {
      var st = DF.State.get();
      if (st.inventory.cattleFeed <= 0) return false;
      st.inventory.cattleFeed -= 1;
      st.barn.hay = 100;
      for (var i = 0; i < st.animals.length; i++) {
        if (st.animals[i].species === "cow") {
          st.animals[i].mood = Math.min(100, st.animals[i].mood + 8);
        }
      }
      DF.State.markDirty();
      return true;
    },

    refreshBedding: function () {
      var st = DF.State.get();
      st.barn.bedding = 100;
      for (var i = 0; i < st.animals.length; i++) {
        if (st.animals[i].species === "cow") {
          st.animals[i].mood = Math.min(100, st.animals[i].mood + 7);
        }
      }
      DF.State.markDirty();
      return true;
    },

    brushCow: function (cow) {
      if (!cow || cow.species !== "cow") return;
      cow.trust = Math.min(100, Math.round((cow.trust || 50) + 9));
      cow.mood = Math.min(100, Math.round(cow.mood + 10));
      DF.State.markDirty();
    },

    milkCow: function (cow) {
      if (!cow || cow.species !== "cow" || cow.role !== "cow" || !cow.milkReady || cow.sick) {
        return null;
      }
      var quality = this.getMilkQualityForCow(cow);
      var milkInv = DF.State.get().inventory.milk;
      milkInv[quality] = (milkInv[quality] || 0) + 1;
      cow.milkReady = false;
      cow.milkCooldown = 0;
      cow.trust = Math.min(100, Math.round((cow.trust || 50) + 3));
      DF.State.markDirty();
      return quality;
    },

    milkAllReadyCows: function () {
      var animals = DF.State.get().animals;
      var count = 0;
      for (var i = 0; i < animals.length; i++) {
        var a = animals[i];
        if (a.species === "cow" && a.role === "cow" && a.milkReady && !a.sick) {
          if (this.milkCow(a)) count++;
        }
      }
      return count;
    },

    breedCalf: function () {
      var st = DF.State.get();
      var cfg = DF.Data.COW_CONFIG;
      if (this.getCowCount() >= cfg.barnCapacity) {
        return { ok: false, reason: "Barn is at full capacity (" + cfg.barnCapacity + " cattle)." };
      }
      if (this.getAdultCowCount() < 2) {
        return { ok: false, reason: "Need at least 2 adult cows to raise a calf." };
      }
      if (st.barn.hay < 30) {
        return { ok: false, reason: "Stock the barn hay rack first." };
      }
      var breeds = ["holstein", "jersey", "brown_swiss"];
      var breedId = breeds[Math.floor(Math.random() * breeds.length)];
      var name = cfg.calfNames[Math.floor(Math.random() * cfg.calfNames.length)];
      var pt = randomPasturePoint();
      var id = "calf_" + Date.now() + "_" + Math.floor(Math.random() * 999);
      var calf = createCow(id, name, breedId, "calf", 1, pt.x, pt.y);
      st.animals.push(calf);
      st.barn.hay = Math.max(0, st.barn.hay - 20);
      DF.State.markDirty();
      return { ok: true, calf: calf };
    },

    buyCow: function (breedId) {
      var st = DF.State.get();
      var cfg = DF.Data.COW_CONFIG;
      if (this.getCowCount() >= cfg.barnCapacity) {
        return { ok: false, reason: "Barn is full (" + cfg.barnCapacity + " cattle max)." };
      }
      if (!DF.Economy.spendMoney(cfg.buyCowPrice)) {
        return { ok: false, reason: "Need " + cfg.buyCowPrice + " Coins." };
      }
      var name = cfg.calfNames[Math.floor(Math.random() * cfg.calfNames.length)];
      var pt = randomPasturePoint();
      var id = "cow_" + Date.now() + "_" + Math.floor(Math.random() * 999);
      var cow = createCow(id, name, breedId || "brown_swiss", "cow", 240, pt.x, pt.y);
      st.animals.push(cow);
      DF.State.markDirty();
      return { ok: true, cow: cow };
    },

    sellCow: function (animalId) {
      var st = DF.State.get();
      var cfg = DF.Data.COW_CONFIG;
      for (var i = 0; i < st.animals.length; i++) {
        var a = st.animals[i];
        if (a.id === animalId) {
          var price = a.role === "calf" ? cfg.sellCalfPrice : cfg.sellCowPrice;
          st.animals.splice(i, 1);
          DF.Economy.addMoney(price);
          DF.State.setSelection(null);
          return { ok: true, name: a.name, price: price };
        }
      }
      return { ok: false };
    }

    // ANCHOR: animals_methods
  };
})();