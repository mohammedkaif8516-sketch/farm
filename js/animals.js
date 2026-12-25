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
      layingRate: role === "rooster" ? 0 : breed.layingRate,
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

  DF.Animals = {
    init: function () {
      var st = DF.State.get();
      st.animals = [
        createPoultry("hen_1", "Clover", "rhode_island", "hen", 42, 1510, 452),
        createPoultry("hen_2", "Pearl", "leghorn", "hen", 38, 1615, 476),
        createPoultry("hen_3", "Marigold", "orpington", "hen", 50, 1695, 424),
        createPoultry("rooster_1", "Barnaby", "rhode_island", "rooster", 65, 1665, 368)
      ];
      // ANCHOR: animals_init
    },

    update: function (dt) {
      var animals = DF.State.get().animals;
      for (var i = 0; i < animals.length; i++) {
        var a = animals[i];
        if (a.species === "poultry") {
          updatePoultry(a, dt);
        }
      }
      // ANCHOR: animals_update
    },

    getAnimalAt: function (worldX, worldY) {
      var animals = DF.State.get().animals;
      var best = null;
      var bestDist = 24;
      for (var i = 0; i < animals.length; i++) {
        var a = animals[i];
        var d = Math.hypot(worldX - a.x, worldY - (a.y - 6));
        if (d < bestDist) {
          bestDist = d;
          best = a;
        }
      }
      return best;
    }

    // ANCHOR: animals_methods
  };
})();