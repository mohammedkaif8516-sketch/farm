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

  // PHASE7A_DUCKS_POND
  function isPointInPondWater(x, y) {
    var h = DF.Data.POND_HABITAT;
    var nx = (x - h.centerX) / h.waterRx;
    var ny = (y - h.centerY) / h.waterRy;
    return nx * nx + ny * ny <= 1.0;
  }

  function randomPondPoint(preferWater) {
    var h = DF.Data.POND_HABITAT;
    if (preferWater) {
      var ang = Math.random() * Math.PI * 2;
      var rad = Math.sqrt(Math.random()) * 0.85;
      return {
        x: h.centerX + Math.cos(ang) * h.waterRx * rad,
        y: h.centerY + Math.sin(ang) * h.waterRy * rad
      };
    }
    return {
      x: h.shoreXMin + Math.random() * (h.shoreXMax - h.shoreXMin),
      y: h.shoreYMin + Math.random() * (h.shoreYMax - h.shoreYMin)
    };
  }

  function createDuck(id, name, breedId, role, ageDays, x, y) {
    var breed = DF.Data.DUCK_BREEDS[breedId] || DF.Data.DUCK_BREEDS.pekin;
    return {
      id: id,
      species: "duck",
      role: role,
      name: name,
      breed: breed.id,
      ageDays: ageDays,
      mood: 85,
      health: 100,
      sick: false,
      growTimer: 0,
      inWater: isPointInPondWater(x, y),
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      facing: Math.random() < 0.5 ? -1 : 1,
      aiState: "swim",
      stateTimer: 1.5 + Math.random() * 2.5,
      animPhase: Math.random() * Math.PI * 2,
      speed: role === "duckling" ? 26 : 24
    };
  }

  function updateDuck(duck, dt) {
    duck.stateTimer -= dt;
    duck.inWater = isPointInPondWater(duck.x, duck.y);
    if (duck.aiState === "move") {
      var dx = duck.targetX - duck.x;
      var dy = duck.targetY - duck.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 4 || duck.stateTimer <= 0) {
        if (duck.inWater) {
          duck.aiState = Math.random() < 0.45 ? "dabble" : "idle";
        } else {
          duck.aiState = "idle";
        }
        duck.stateTimer = 1.6 + Math.random() * 2.4;
      } else {
        var step = Math.min(dist, duck.speed * dt);
        duck.x += (dx / dist) * step;
        duck.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) {
          duck.facing = dx >= 0 ? 1 : -1;
        }
        duck.animPhase += dt * (duck.inWater ? 4.5 : 8.5);
      }
    } else if (duck.aiState === "dabble") {
      duck.animPhase += dt * 3.2;
      if (duck.stateTimer <= 0) {
        var pt = randomPondPoint(Math.random() < 0.78);
        duck.targetX = pt.x;
        duck.targetY = pt.y;
        duck.aiState = "move";
        duck.stateTimer = 4 + Math.random() * 3.5;
      }
    } else {
      duck.animPhase += dt * 1.8;
      if (duck.stateTimer <= 0) {
        var nextPt = randomPondPoint(Math.random() < 0.75);
        duck.targetX = nextPt.x;
        duck.targetY = nextPt.y;
        duck.aiState = "move";
        duck.stateTimer = 4 + Math.random() * 3.5;
      }
    }
  }

  // PHASE7B_SHEEP_GOATS
  function randomPenPoint() {
    var b = DF.Data.SHEEP_PEN_BOUNDS;
    return {
      x: b.xMin + Math.random() * (b.xMax - b.xMin),
      y: b.yMin + Math.random() * (b.yMax - b.yMin)
    };
  }

  function createSheep(id, name, breedId, role, ageDays, x, y) {
    var b = DF.Data.SHEEP_BREEDS[breedId] || DF.Data.SHEEP_BREEDS.merino;
    return {
      id: id,
      species: "sheep",
      role: role,
      name: name,
      breed: b.id,
      ageDays: ageDays,
      mood: 84,
      health: 100,
      sick: false,
      woolReady: role === "sheep",
      woolTimer: 0,
      growTimer: 0,
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      facing: Math.random() < 0.5 ? -1 : 1,
      aiState: "graze",
      stateTimer: 2 + Math.random() * 2.5,
      animPhase: Math.random() * Math.PI * 2,
      speed: role === "lamb" ? 26 : 20
    };
  }

  function createGoat(id, name, breedId, role, ageDays, x, y) {
    var b = DF.Data.GOAT_BREEDS[breedId] || DF.Data.GOAT_BREEDS.alpine;
    return {
      id: id,
      species: "goat",
      role: role,
      name: name,
      breed: b.id,
      ageDays: ageDays,
      mood: 84,
      health: 100,
      sick: false,
      milkReady: role === "goat",
      milkCooldown: 0,
      growTimer: 0,
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      facing: Math.random() < 0.5 ? -1 : 1,
      aiState: "graze",
      stateTimer: 1.8 + Math.random() * 2.5,
      animPhase: Math.random() * Math.PI * 2,
      speed: role === "kid" ? 28 : 23
    };
  }

  function updatePenAnimal(a, dt) {
    a.stateTimer -= dt;
    if (a.aiState === "walk") {
      var dx = a.targetX - a.x;
      var dy = a.targetY - a.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 5 || a.stateTimer <= 0) {
        a.aiState = Math.random() < 0.65 ? "graze" : "idle";
        a.stateTimer = 2 + Math.random() * 2.8;
      } else {
        var step = Math.min(dist, a.speed * dt);
        a.x += (dx / dist) * step;
        a.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) a.facing = dx >= 0 ? 1 : -1;
        a.animPhase += dt * 6.2;
      }
    } else {
      a.animPhase += dt * 2.2;
      if (a.stateTimer <= 0) {
        if (Math.random() < 0.6) {
          var pt = randomPenPoint();
          a.targetX = pt.x;
          a.targetY = pt.y;
          a.aiState = "walk";
          a.stateTimer = 4 + Math.random() * 3;
        } else {
          a.aiState = a.aiState === "graze" ? "idle" : "graze";
          a.stateTimer = 2 + Math.random() * 2.5;
        }
      }
    }
  }

  // PHASE7C_HORSE_RABBITS
  function randomHorsePoint() {
    var b = DF.Data.HORSE_PADDOCK;
    return {
      x: b.xMin + Math.random() * (b.xMax - b.xMin),
      y: b.yMin + Math.random() * (b.yMax - b.yMin)
    };
  }

  function randomRabbitPoint() {
    var b = DF.Data.RABBIT_PEN;
    return {
      x: b.xMin + Math.random() * (b.xMax - b.xMin),
      y: b.yMin + Math.random() * (b.yMax - b.yMin)
    };
  }

  function createHorse(id, name, x, y) {
    return {
      id: id,
      species: "horse",
      role: "horse",
      name: name,
      breed: "chestnut",
      ageDays: 540,
      mood: 86,
      health: 100,
      trust: 70,
      sick: false,
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      facing: -1,
      aiState: "idle",
      stateTimer: 2.5,
      animPhase: 0,
      speed: DF.Data.HORSE_CONFIG.wanderSpeed
    };
  }

  function createRabbit(id, name, breedId, role, ageDays, x, y) {
    var b = DF.Data.RABBIT_BREEDS[breedId] || DF.Data.RABBIT_BREEDS.dutch;
    return {
      id: id,
      species: "rabbit",
      role: role,
      name: name,
      breed: b.id,
      ageDays: ageDays,
      mood: 85,
      health: 100,
      sick: false,
      growTimer: 0,
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      facing: Math.random() < 0.5 ? -1 : 1,
      aiState: "idle",
      stateTimer: 1.5 + Math.random() * 2,
      animPhase: Math.random() * Math.PI * 2,
      speed: role === "kit" ? 30 : 26
    };
  }

  function updateHorse(horse, dt) {
    var st = DF.State.get();
    if (st.stable && st.stable.riding) {
      var dx = horse.targetX - horse.x;
      var dy = horse.targetY - horse.y;
      var dist = Math.hypot(dx, dy);
      if (dist > 6) {
        var spd = DF.Data.HORSE_CONFIG.rideSpeed;
        var step = Math.min(dist, spd * dt);
        horse.x += (dx / dist) * step;
        horse.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) horse.facing = dx >= 0 ? 1 : -1;
        horse.aiState = "walk";
        horse.animPhase += dt * 11;
        st.camera.targetX = horse.x;
        st.camera.targetY = horse.y;
        DF.State.markDirty();
      } else {
        horse.aiState = "idle";
      }
      return;
    }

    horse.stateTimer -= dt;
    if (horse.aiState === "walk") {
      var wx = horse.targetX - horse.x;
      var wy = horse.targetY - horse.y;
      var wd = Math.hypot(wx, wy);
      if (wd < 6 || horse.stateTimer <= 0) {
        horse.aiState = "idle";
        horse.stateTimer = 2.5 + Math.random() * 3;
      } else {
        var wStep = Math.min(wd, horse.speed * dt);
        horse.x += (wx / wd) * wStep;
        horse.y += (wy / wd) * wStep;
        if (Math.abs(wx) > 1) horse.facing = wx >= 0 ? 1 : -1;
        horse.animPhase += dt * 5.8;
      }
    } else {
      horse.animPhase += dt * 1.4;
      if (horse.stateTimer <= 0) {
        var pt = randomHorsePoint();
        horse.targetX = pt.x;
        horse.targetY = pt.y;
        horse.aiState = "walk";
        horse.stateTimer = 4 + Math.random() * 3.5;
      }
    }
  }

  function updateRabbit(r, dt) {
    r.stateTimer -= dt;
    if (r.aiState === "hop") {
      var dx = r.targetX - r.x;
      var dy = r.targetY - r.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 4 || r.stateTimer <= 0) {
        r.aiState = "idle";
        r.stateTimer = 1.6 + Math.random() * 2.4;
      } else {
        var step = Math.min(dist, r.speed * dt);
        r.x += (dx / dist) * step;
        r.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) r.facing = dx >= 0 ? 1 : -1;
        r.animPhase += dt * 10;
      }
    } else {
      r.animPhase += dt * 2.0;
      if (r.stateTimer <= 0) {
        var pt = randomRabbitPoint();
        r.targetX = pt.x;
        r.targetY = pt.y;
        r.aiState = "hop";
        r.stateTimer = 2.5 + Math.random() * 2.5;
      }
    }
  }

  // PHASE16_DOG_EVENTS_FAIRS
  function randomDogPoint() {
    var b = DF.Data.DOG_PATROL;
    return {
      x: b.xMin + Math.random() * (b.xMax - b.xMin),
      y: b.yMin + Math.random() * (b.yMax - b.yMin)
    };
  }

  function createDog(id, name, x, y) {
    return {
      id: id,
      species: "dog",
      role: "dog",
      name: name,
      breed: "collie",
      ageDays: 420,
      mood: 92,
      health: 100,
      trust: 85,
      sick: false,
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      facing: 1,
      aiState: "sit",
      stateTimer: 2.5,
      animPhase: 0,
      speed: 52
    };
  }

  function updateDog(dog, dt) {
    dog.stateTimer -= dt;
    if (dog.aiState === "walk") {
      var dx = dog.targetX - dog.x;
      var dy = dog.targetY - dog.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 6 || dog.stateTimer <= 0) {
        dog.aiState = Math.random() < 0.55 ? "sit" : "idle";
        dog.stateTimer = 2.5 + Math.random() * 3.5;
      } else {
        var step = Math.min(dist, dog.speed * dt);
        dog.x += (dx / dist) * step;
        dog.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) dog.facing = dx >= 0 ? 1 : -1;
        dog.animPhase += dt * 9.5;
      }
    } else {
      dog.animPhase += dt * 3.0;
      if (dog.stateTimer <= 0) {
        var pt = randomDogPoint();
        dog.targetX = pt.x;
        dog.targetY = pt.y;
        dog.aiState = "walk";
        dog.stateTimer = 4 + Math.random() * 3.5;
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
      // PHASE16_DOG_EVENTS_FAIRS
      st.animals.push(createDog("dog_1", "Scout", 1085, 535));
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
        } else if (a.species === "duck") {
          updateDuck(a, dt);
        } else if (a.species === "sheep" || a.species === "goat") {
          updatePenAnimal(a, dt);
        } else if (a.species === "horse") {
          updateHorse(a, dt);
        } else if (a.species === "rabbit") {
          updateRabbit(a, dt);
        } else if (a.species === "dog") {
          updateDog(a, dt);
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
      // PHASE7A_DUCKS_POND: Pond care, duck eggs & duckling growth
      var pond = DF.State.get().pond;
      if (pond && pond.shelterBuilt) {
        var dCfg = DF.Data.DUCK_CONFIG;
        var adultDucks = 0;
        for (var di = 0; di < animals.length; di++) {
          if (animals[di].species === "duck" && animals[di].role === "duck") adultDucks++;
        }
        pond.feed = Math.max(0, pond.feed - dt * (0.15 + adultDucks * 0.05));
        var duckHungry = pond.feed <= 1;

        for (var dj = 0; dj < animals.length; dj++) {
          var dk = animals[dj];
          if (dk.species !== "duck") continue;
          var targetDMood = Math.max(35, Math.min(100, pond.feed + 22));
          dk.mood += (targetDMood - dk.mood) * Math.min(1, dt * 0.07);
          if (duckHungry) {
            dk.health = Math.max(20, dk.health - dt * 0.45);
            if (dk.health < 55) dk.sick = true;
          } else if (!dk.sick && dk.health < 100) {
            dk.health = Math.min(100, dk.health + dt * 0.45);
          }
          if (dk.role === "duckling") {
            dk.growTimer = (dk.growTimer || 0) + dt;
            if (dk.growTimer >= dCfg.ducklingGrowSeconds) {
              dk.role = "duck";
              dk.ageDays = Math.max(dk.ageDays, 24);
              dk.speed = 24;
              DF.State.markDirty();
              if (DF.UI) {
                DF.UI.showToast(dk.name + " grew into an adult duck!");
              }
            }
          }
        }

        if (pond.feed > 5 && adultDucks > 0 && pond.eggs < 10) {
          pond.eggTimer += dt;
          if (pond.eggTimer >= dCfg.eggIntervalSeconds) {
            pond.eggTimer = 0;
            pond.eggs += 1;
            DF.State.markDirty();
          }
        }
      }
      // PHASE7B_SHEEP_GOATS: Pen hay, wool, goat milk & young growth
      var pen = DF.State.get().sheepPen;
      if (pen && pen.built) {
        var pCfg = DF.Data.PEN_CONFIG;
        var penN = this.getSheepPenCount();
        pen.hay = Math.max(0, pen.hay - dt * (0.14 + penN * 0.06));
        var penHungry = pen.hay <= 1;

        for (var si = 0; si < animals.length; si++) {
          var pa = animals[si];
          if (pa.species !== "sheep" && pa.species !== "goat") continue;
          var tMood = Math.max(35, Math.min(100, pen.hay + 18));
          pa.mood += (tMood - pa.mood) * Math.min(1, dt * 0.06);
          if (penHungry) {
            pa.health = Math.max(20, pa.health - dt * 0.5);
            if (pa.health < 55) pa.sick = true;
          } else if (!pa.sick && pa.health < 100) {
            pa.health = Math.min(100, pa.health + dt * 0.45);
          }

          if (pa.species === "sheep") {
            if (pa.role === "sheep" && !pa.woolReady && pen.hay > 5 && !pa.sick) {
              pa.woolTimer = (pa.woolTimer || 0) + dt;
              if (pa.woolTimer >= pCfg.woolIntervalSeconds) {
                pa.woolTimer = 0;
                pa.woolReady = true;
                DF.State.markDirty();
              }
            } else if (pa.role === "lamb") {
              pa.growTimer = (pa.growTimer || 0) + dt;
              if (pa.growTimer >= pCfg.youngGrowSeconds) {
                pa.role = "sheep";
                pa.ageDays = Math.max(pa.ageDays, 90);
                pa.speed = 20;
                pa.woolReady = true;
                DF.State.markDirty();
                if (DF.UI) DF.UI.showToast(pa.name + " grew into a woolly sheep!");
              }
            }
          } else if (pa.species === "goat") {
            if (pa.role === "goat" && !pa.milkReady && pen.hay > 5 && !pa.sick) {
              pa.milkCooldown = (pa.milkCooldown || 0) + dt;
              if (pa.milkCooldown >= pCfg.goatMilkIntervalSeconds) {
                pa.milkCooldown = 0;
                pa.milkReady = true;
                DF.State.markDirty();
              }
            } else if (pa.role === "kid") {
              pa.growTimer = (pa.growTimer || 0) + dt;
              if (pa.growTimer >= pCfg.youngGrowSeconds) {
                pa.role = "goat";
                pa.ageDays = Math.max(pa.ageDays, 90);
                pa.speed = 23;
                pa.milkReady = true;
                DF.State.markDirty();
                if (DF.UI) DF.UI.showToast(pa.name + " grew into an adult dairy goat!");
              }
            }
          }
        }
      }
      // PHASE7C_HORSE_RABBITS: Stable & Hutch care + kit growth
      var stHR = DF.State.get();
      if (stHR.stable && stHR.stable.built) {
        stHR.stable.hay = Math.max(0, stHR.stable.hay - dt * 0.14);
        var horse = this.getHorse();
        if (horse) {
          var tHM = Math.max(35, Math.min(100, stHR.stable.hay + 20));
          horse.mood += (tHM - horse.mood) * Math.min(1, dt * 0.06);
          if (stHR.stable.hay <= 1) {
            horse.health = Math.max(25, horse.health - dt * 0.45);
            if (horse.health < 55) horse.sick = true;
          } else if (!horse.sick && horse.health < 100) {
            horse.health = Math.min(100, horse.health + dt * 0.45);
          }
        }
      }
      if (stHR.hutch && stHR.hutch.built) {
        var rN = this.getRabbitCount();
        stHR.hutch.feed = Math.max(0, stHR.hutch.feed - dt * (0.12 + rN * 0.04));
        stHR.hutch.clean = Math.max(0, stHR.hutch.clean - dt * (0.1 + rN * 0.03));
        var hPoor = stHR.hutch.feed <= 1 || stHR.hutch.clean < 20;
        for (var ri = 0; ri < animals.length; ri++) {
          var rb = animals[ri];
          if (rb.species !== "rabbit") continue;
          var tRM = Math.max(35, Math.min(100, (stHR.hutch.feed + stHR.hutch.clean) * 0.5 + 15));
          rb.mood += (tRM - rb.mood) * Math.min(1, dt * 0.07);
          if (hPoor) {
            rb.health = Math.max(25, rb.health - dt * 0.45);
            if (rb.health < 55) rb.sick = true;
          } else if (!rb.sick && rb.health < 100) {
            rb.health = Math.min(100, rb.health + dt * 0.45);
          }
          if (rb.role === "kit") {
            rb.growTimer = (rb.growTimer || 0) + dt;
            if (rb.growTimer >= DF.Data.RABBIT_CONFIG.kitGrowSeconds) {
              rb.role = "rabbit";
              rb.ageDays = Math.max(rb.ageDays, 45);
              rb.speed = 26;
              DF.State.markDirty();
              if (DF.UI) DF.UI.showToast(rb.name + " grew into a lovely pet rabbit!");
            }
          }
        }
      }
      // PHASE7D_BEES_HIVES: Apiary care & honey production
      var ap = DF.State.get().apiary;
      // PHASE11_SEASONS: Bees rest during Winter
      var isWinter = DF.Weather && DF.Weather.getSeasonName() === "Winter";
      if (ap && ap.built && ap.hives > 0 && !isWinter) {
        var bCfg = DF.Data.BEE_CONFIG;
        ap.care = Math.max(0, ap.care - dt * 0.08);
        if (ap.care > 10 && ap.honey < ap.hives * 3) {
          ap.honeyTimer += dt * (0.65 + ap.hives * 0.35);
          if (ap.honeyTimer >= bCfg.honeyIntervalSeconds) {
            ap.honeyTimer = 0;
            ap.honey += 1;
            DF.State.markDirty();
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
    },

    // PHASE7A_DUCKS_POND
    getDuckCount: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "duck") n++;
      }
      return n;
    },

    buildDuckShelter: function () {
      var st = DF.State.get();
      var cfg = DF.Data.DUCK_CONFIG;
      if (st.pond.shelterBuilt) {
        return { ok: false, reason: "Duck shelter is already built." };
      }
      if (!DF.Economy.spendMoney(cfg.shelterCost)) {
        return { ok: false, reason: "Need " + cfg.shelterCost + " Coins to build the Duck Shelter." };
      }
      st.pond.shelterBuilt = true;
      st.pond.feed = 85;
      st.pond.eggs = 1;
      st.animals.push(createDuck("duck_1", "Puddles", "pekin", "duck", 36, 1985, 355));
      st.animals.push(createDuck("duck_2", "Quackers", "mallard", "duck", 40, 2045, 385));
      DF.State.markDirty();
      return { ok: true };
    },

    feedDucks: function () {
      var st = DF.State.get();
      if (st.inventory.poultryFeed <= 0) return false;
      st.inventory.poultryFeed -= 1;
      st.pond.feed = 100;
      for (var i = 0; i < st.animals.length; i++) {
        if (st.animals[i].species === "duck") {
          st.animals[i].mood = Math.min(100, st.animals[i].mood + 9);
        }
      }
      DF.State.markDirty();
      return true;
    },

    collectDuckEggs: function () {
      var st = DF.State.get();
      var got = st.pond.eggs || 0;
      if (got > 0) {
        st.inventory.duckEggs = (st.inventory.duckEggs || 0) + got;
        st.pond.eggs = 0;
        DF.State.markDirty();
      }
      return got;
    },

    hatchDuckling: function () {
      var st = DF.State.get();
      var cfg = DF.Data.DUCK_CONFIG;
      if (this.getDuckCount() >= cfg.pondCapacity) {
        return { ok: false, reason: "Pond shelter is full (" + cfg.pondCapacity + " ducks max)." };
      }
      if ((st.pond.eggs || 0) > 0) {
        st.pond.eggs -= 1;
      } else if ((st.inventory.duckEggs || 0) > 0) {
        st.inventory.duckEggs -= 1;
      } else {
        return { ok: false, reason: "Need a duck egg to hatch a duckling." };
      }
      var breeds = ["pekin", "mallard", "runner"];
      var breedId = breeds[Math.floor(Math.random() * breeds.length)];
      var name = cfg.duckNames[Math.floor(Math.random() * cfg.duckNames.length)];
      var pt = randomPondPoint(true);
      var id = "duckling_" + Date.now() + "_" + Math.floor(Math.random() * 999);
      var duckling = createDuck(id, name, breedId, "duckling", 1, pt.x, pt.y);
      st.animals.push(duckling);
      DF.State.markDirty();
      return { ok: true, duck: duckling };
    },

    buyDuck: function (breedId) {
      var st = DF.State.get();
      var cfg = DF.Data.DUCK_CONFIG;
      if (!st.pond.shelterBuilt) {
        return { ok: false, reason: "Build the Duck Shelter at the Spring Pond first." };
      }
      if (this.getDuckCount() >= cfg.pondCapacity) {
        return { ok: false, reason: "Pond shelter is full (" + cfg.pondCapacity + " ducks max)." };
      }
      if (!DF.Economy.spendMoney(cfg.buyDuckPrice)) {
        return { ok: false, reason: "Need " + cfg.buyDuckPrice + " Coins." };
      }
      var name = cfg.duckNames[Math.floor(Math.random() * cfg.duckNames.length)];
      var pt = randomPondPoint(true);
      var id = "duck_" + Date.now() + "_" + Math.floor(Math.random() * 999);
      var duck = createDuck(id, name, breedId || "runner", "duck", 30, pt.x, pt.y);
      st.animals.push(duck);
      DF.State.markDirty();
      return { ok: true, duck: duck };
    },

    sellDuck: function (animalId) {
      var st = DF.State.get();
      var cfg = DF.Data.DUCK_CONFIG;
      for (var i = 0; i < st.animals.length; i++) {
        var a = st.animals[i];
        if (a.id === animalId) {
          var price = a.role === "duckling" ? cfg.sellDucklingPrice : cfg.sellDuckPrice;
          st.animals.splice(i, 1);
          DF.Economy.addMoney(price);
          DF.State.setSelection(null);
          return { ok: true, name: a.name, price: price };
        }
      }
      return { ok: false };
    },

    // PHASE7B_SHEEP_GOATS
    getSheepPenCount: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "sheep" || animals[i].species === "goat") n++;
      }
      return n;
    },

    getReadyWoolCount: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "sheep" && animals[i].role === "sheep" && animals[i].woolReady && !animals[i].sick) n++;
      }
      return n;
    },

    getReadyGoatMilkCount: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "goat" && animals[i].role === "goat" && animals[i].milkReady && !animals[i].sick) n++;
      }
      return n;
    },

    buildSheepPen: function () {
      var st = DF.State.get();
      var cfg = DF.Data.PEN_CONFIG;
      if (st.sheepPen.built) {
        return { ok: false, reason: "Sheep & Goat Pen is already built." };
      }
      if (!DF.Economy.spendMoney(cfg.buildCost)) {
        return { ok: false, reason: "Need " + cfg.buildCost + " Coins to build the pen." };
      }
      st.sheepPen.built = true;
      st.sheepPen.hay = 85;
      st.animals.push(createSheep("sheep_1", "Woolly", "merino", "sheep", 140, 380, 1375));
      st.animals.push(createGoat("goat_1", "Nanny", "alpine", "goat", 130, 560, 1385));
      DF.State.markDirty();
      return { ok: true };
    },

    feedSheepPen: function () {
      var st = DF.State.get();
      if (st.inventory.cattleFeed <= 0) return false;
      st.inventory.cattleFeed -= 1;
      st.sheepPen.hay = 100;
      for (var i = 0; i < st.animals.length; i++) {
        if (st.animals[i].species === "sheep" || st.animals[i].species === "goat") {
          st.animals[i].mood = Math.min(100, st.animals[i].mood + 8);
        }
      }
      DF.State.markDirty();
      return true;
    },

    shearSheep: function (sheep) {
      if (!sheep || sheep.species !== "sheep" || sheep.role !== "sheep" || !sheep.woolReady || sheep.sick) return false;
      sheep.woolReady = false;
      sheep.woolTimer = 0;
      DF.State.get().inventory.wool = (DF.State.get().inventory.wool || 0) + 1;
      DF.State.markDirty();
      return true;
    },

    shearAllReadySheep: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (this.shearSheep(animals[i])) n++;
      }
      return n;
    },

    milkGoat: function (goat) {
      if (!goat || goat.species !== "goat" || goat.role !== "goat" || !goat.milkReady || goat.sick) return false;
      goat.milkReady = false;
      goat.milkCooldown = 0;
      DF.State.get().inventory.goatMilk = (DF.State.get().inventory.goatMilk || 0) + 1;
      DF.State.markDirty();
      return true;
    },

    milkAllReadyGoats: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (this.milkGoat(animals[i])) n++;
      }
      return n;
    },

    breedPenYoung: function (species) {
      var st = DF.State.get();
      var cfg = DF.Data.PEN_CONFIG;
      if (this.getSheepPenCount() >= cfg.capacity) {
        return { ok: false, reason: "Pen is full (" + cfg.capacity + " animals max)." };
      }
      if (st.sheepPen.hay < 25) {
        return { ok: false, reason: "Stock the pen hay rack first." };
      }
      var pt = randomPenPoint();
      var created = null;
      if (species === "sheep") {
        var sName = cfg.sheepNames[Math.floor(Math.random() * cfg.sheepNames.length)];
        var sBreed = Math.random() < 0.5 ? "merino" : "suffolk";
        created = createSheep("lamb_" + Date.now() + "_" + Math.floor(Math.random() * 999), sName, sBreed, "lamb", 1, pt.x, pt.y);
      } else {
        var gName = cfg.goatNames[Math.floor(Math.random() * cfg.goatNames.length)];
        var gBreed = Math.random() < 0.5 ? "alpine" : "saanen";
        created = createGoat("kid_" + Date.now() + "_" + Math.floor(Math.random() * 999), gName, gBreed, "kid", 1, pt.x, pt.y);
      }
      st.animals.push(created);
      st.sheepPen.hay = Math.max(0, st.sheepPen.hay - 20);
      DF.State.markDirty();
      return { ok: true, animal: created };
    },

    buyPenAnimal: function (species) {
      var st = DF.State.get();
      var cfg = DF.Data.PEN_CONFIG;
      if (this.getSheepPenCount() >= cfg.capacity) {
        return { ok: false, reason: "Pen is full (" + cfg.capacity + " animals max)." };
      }
      var cost = species === "sheep" ? cfg.buySheepPrice : cfg.buyGoatPrice;
      if (!DF.Economy.spendMoney(cost)) {
        return { ok: false, reason: "Need " + cost + " Coins." };
      }
      var pt = randomPenPoint();
      var created = null;
      if (species === "sheep") {
        var sName = cfg.sheepNames[Math.floor(Math.random() * cfg.sheepNames.length)];
        created = createSheep("sheep_" + Date.now() + "_" + Math.floor(Math.random() * 999), sName, "suffolk", "sheep", 120, pt.x, pt.y);
      } else {
        var gName = cfg.goatNames[Math.floor(Math.random() * cfg.goatNames.length)];
        created = createGoat("goat_" + Date.now() + "_" + Math.floor(Math.random() * 999), gName, "saanen", "goat", 120, pt.x, pt.y);
      }
      st.animals.push(created);
      DF.State.markDirty();
      return { ok: true, animal: created };
    },

    sellPenAnimal: function (animalId) {
      var st = DF.State.get();
      var cfg = DF.Data.PEN_CONFIG;
      for (var i = 0; i < st.animals.length; i++) {
        var a = st.animals[i];
        if (a.id === animalId) {
          var isYoung = a.role === "lamb" || a.role === "kid";
          var price = isYoung ? cfg.sellYoungPrice : a.species === "sheep" ? cfg.sellSheepPrice : cfg.sellGoatPrice;
          st.animals.splice(i, 1);
          DF.Economy.addMoney(price);
          DF.State.setSelection(null);
          return { ok: true, name: a.name, price: price };
        }
      }
      return { ok: false };
    },

    // PHASE7C_HORSE_RABBITS
    getHorse: function () {
      var animals = DF.State.get().animals;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "horse") return animals[i];
      }
      return null;
    },

    getRabbitCount: function () {
      var animals = DF.State.get().animals;
      var n = 0;
      for (var i = 0; i < animals.length; i++) {
        if (animals[i].species === "rabbit") n++;
      }
      return n;
    },

    buildHorseStable: function () {
      var st = DF.State.get();
      var cost = DF.Data.HORSE_CONFIG.buildCost;
      if (st.stable.built) return { ok: false, reason: "Stable is already built." };
      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };
      st.stable.built = true;
      st.stable.hay = 90;
      st.animals.push(createHorse("horse_1", "Chestnut", 1740, 1365));
      DF.State.markDirty();
      return { ok: true };
    },

    feedHorse: function () {
      var st = DF.State.get();
      if (st.inventory.cattleFeed <= 0) return false;
      st.inventory.cattleFeed -= 1;
      st.stable.hay = 100;
      var h = this.getHorse();
      if (h) h.mood = Math.min(100, h.mood + 10);
      DF.State.markDirty();
      return true;
    },

    brushHorse: function (horse) {
      if (!horse) return;
      horse.trust = Math.min(100, Math.round((horse.trust || 70) + 8));
      horse.mood = Math.min(100, Math.round(horse.mood + 10));
      DF.State.markDirty();
    },

    toggleRideHorse: function () {
      var st = DF.State.get();
      var h = this.getHorse();
      if (!h || !st.stable.built) return false;
      st.stable.riding = !st.stable.riding;
      if (st.stable.riding) {
        st.stable.cartHitched = false;
        h.targetX = h.x;
        h.targetY = h.y;
      } else {
        var pt = randomHorsePoint();
        h.targetX = pt.x;
        h.targetY = pt.y;
        h.aiState = "walk";
      }
      DF.State.markDirty();
      return st.stable.riding;
    },

    rideHorseTo: function (wx, wy) {
      var st = DF.State.get();
      var h = this.getHorse();
      if (!h || !st.stable.riding) return;
      var w = DF.Data.WORLD;
      h.targetX = Math.max(96, Math.min(w.WIDTH - 96, wx));
      h.targetY = Math.max(96, Math.min(w.HEIGHT - 96, wy));
      DF.State.markDirty();
    },

    toggleHitchCart: function () {
      var st = DF.State.get();
      if (!st.stable.built) return false;
      st.stable.riding = false;
      st.stable.cartHitched = !st.stable.cartHitched;
      DF.State.markDirty();
      return st.stable.cartHitched;
    },

    buildRabbitHutch: function () {
      var st = DF.State.get();
      var cost = DF.Data.RABBIT_CONFIG.buildCost;
      if (st.hutch.built) return { ok: false, reason: "Rabbit Hutch is already built." };
      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };
      st.hutch.built = true;
      st.hutch.feed = 90;
      st.hutch.clean = 95;
      st.animals.push(createRabbit("rab_1", "Clover", "dutch", "rabbit", 60, 1930, 622));
      st.animals.push(createRabbit("rab_2", "Mochi", "lop", "rabbit", 55, 2005, 628));
      DF.State.markDirty();
      return { ok: true };
    },

    feedRabbits: function () {
      var st = DF.State.get();
      if (st.inventory.poultryFeed <= 0) return false;
      st.inventory.poultryFeed -= 1;
      st.hutch.feed = 100;
      DF.State.markDirty();
      return true;
    },

    cleanHutch: function () {
      DF.State.get().hutch.clean = 100;
      DF.State.markDirty();
    },

    breedRabbitKit: function () {
      var st = DF.State.get();
      var cfg = DF.Data.RABBIT_CONFIG;
      if (this.getRabbitCount() >= cfg.capacity) {
        return { ok: false, reason: "Hutch is full (" + cfg.capacity + " rabbits max)." };
      }
      if (st.hutch.feed < 25) {
        return { ok: false, reason: "Feed the rabbits first." };
      }
      var breeds = ["dutch", "lop", "angora"];
      var bId = breeds[Math.floor(Math.random() * breeds.length)];
      var name = cfg.rabbitNames[Math.floor(Math.random() * cfg.rabbitNames.length)];
      var pt = randomRabbitPoint();
      var kit = createRabbit("kit_" + Date.now() + "_" + Math.floor(Math.random() * 999), name, bId, "kit", 1, pt.x, pt.y);
      st.animals.push(kit);
      st.hutch.feed = Math.max(0, st.hutch.feed - 20);
      DF.State.markDirty();
      return { ok: true, rabbit: kit };
    },

    adoptOutRabbit: function (animalId) {
      var st = DF.State.get();
      var cfg = DF.Data.RABBIT_CONFIG;
      for (var i = 0; i < st.animals.length; i++) {
        var a = st.animals[i];
        if (a.id === animalId) {
          var price = a.role === "kit" ? cfg.adoptKitPrice : cfg.adoptAdultPrice;
          st.animals.splice(i, 1);
          DF.Economy.addMoney(price);
          DF.State.setSelection(null);
          return { ok: true, name: a.name, price: price };
        }
      }
      return { ok: false };
    },

    // PHASE7D_BEES_HIVES
    buildApiary: function () {
      var st = DF.State.get();
      var cost = DF.Data.BEE_CONFIG.buildCost;
      if (st.apiary.built) return { ok: false, reason: "Apiary is already built." };
      if (!DF.Economy.spendMoney(cost)) return { ok: false, reason: "Need " + cost + " Coins." };
      st.apiary.built = true;
      st.apiary.hives = 1;
      st.apiary.care = 95;
      st.apiary.honey = 1;
      DF.State.markDirty();
      return { ok: true };
    },

    addBeehive: function () {
      var st = DF.State.get();
      var cfg = DF.Data.BEE_CONFIG;
      if (!st.apiary.built) return { ok: false, reason: "Build the Apiary first." };
      if (st.apiary.hives >= cfg.maxHives) return { ok: false, reason: "Maximum " + cfg.maxHives + " hives reached." };
      if (!DF.Economy.spendMoney(cfg.extraHiveCost)) return { ok: false, reason: "Need " + cfg.extraHiveCost + " Coins." };
      st.apiary.hives += 1;
      DF.State.markDirty();
      return { ok: true, hives: st.apiary.hives };
    },

    tendApiary: function () {
      DF.State.get().apiary.care = 100;
      DF.State.markDirty();
    },

    harvestHoney: function () {
      var st = DF.State.get();
      var got = st.apiary.honey || 0;
      if (got > 0) {
        st.inventory.honey = (st.inventory.honey || 0) + got;
        st.apiary.honey = 0;
        DF.State.markDirty();
      }
      return got;
    },

    getPollinationBonusAt: function (worldX, worldY) {
      var st = DF.State.get();
      if (!st.apiary || !st.apiary.built || st.apiary.hives <= 0 || st.apiary.care < 15) {
        return 1.0;
      }
      var cfg = DF.Data.BEE_CONFIG;
      var dist = Math.hypot(worldX - cfg.centerX, worldY - cfg.centerY);
      if (dist <= cfg.pollinationRadius) {
        return 1.0 + cfg.basePollinationBonus + (st.apiary.hives - 1) * cfg.perExtraHiveBonus;
      }
      return 1.0;
    },

    // PHASE16_DOG_EVENTS_FAIRS
    dogPatrolFields: function () {
      var st = DF.State.get();
      var cleared = 0;
      for (var i = 0; i < st.plots.length; i++) {
        if (st.plots[i].threat === "birds") {
          st.plots[i].threat = null;
          cleared++;
        }
      }
      for (var a = 0; a < st.animals.length; a++) {
        if (st.animals[a].species === "dog") {
          st.animals[a].targetX = 1160;
          st.animals[a].targetY = 705;
          st.animals[a].aiState = "walk";
          st.animals[a].stateTimer = 5;
          st.animals[a].mood = Math.min(100, st.animals[a].mood + 8);
        }
      }
      DF.State.markDirty();
      return cleared;
    }

    // ANCHOR: animals_methods
  };
})();