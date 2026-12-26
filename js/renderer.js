(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  var canvas = null;
  var ctx = null;
  var viewWidth = 0;
  var viewHeight = 0;
  var dpr = 1;

  // Cached offscreen ground canvas
  var groundCache = null;
  var groundCacheMode = null;

  // Deterministic grass tuft positions for High mode ambient sway
  var grassTufts = [];

  function buildGrassTufts() {
    grassTufts = [];
    var seed = 4219;
    function nextRand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    var w = DF.Data.WORLD.WIDTH;
    var h = DF.Data.WORLD.HEIGHT;
    for (var i = 0; i < 140; i++) {
      var gx = 80 + nextRand() * (w - 160);
      var gy = 80 + nextRand() * (h - 160);
      // Skip pond area
      if (gx > 1840 && gx < 2180 && gy > 240 && gy < 500) {
        continue;
      }
      grassTufts.push({
        x: gx,
        y: gy,
        phase: nextRand() * Math.PI * 2,
        scale: 0.75 + nextRand() * 0.5
      });
    }
  }

  // PHASE2_SCENERY_LIGHTING
  function drawWoodPlanks(gctx, x, y, w, h, baseColor, grainColor, horizontal) {
    gctx.fillStyle = baseColor;
    gctx.fillRect(x, y, w, h);
    gctx.strokeStyle = grainColor;
    gctx.lineWidth = 1.5;
    if (horizontal) {
      for (var py = y + 10; py < y + h; py += 10) {
        gctx.beginPath();
        gctx.moveTo(x, py);
        gctx.lineTo(x + w, py);
        gctx.stroke();
      }
    } else {
      for (var px = x + 12; px < x + w; px += 12) {
        gctx.beginPath();
        gctx.moveTo(px, y);
        gctx.lineTo(px, y + h);
        gctx.stroke();
      }
    }
  }

  function drawShingledRoof(gctx, x, y, w, h, topCol, botCol, ridgeCol) {
    var mid = y + h * 0.5;
    gctx.fillStyle = topCol;
    gctx.fillRect(x, y, w, h * 0.5);
    gctx.fillStyle = botCol;
    gctx.fillRect(x, mid, w, h * 0.5);
    gctx.strokeStyle = "rgba(0,0,0,0.16)";
    gctx.lineWidth = 1;
    for (var sy = y + 12; sy < y + h; sy += 12) {
      gctx.beginPath();
      gctx.moveTo(x, sy);
      gctx.lineTo(x + w, sy);
      gctx.stroke();
    }
    gctx.fillStyle = ridgeCol;
    gctx.fillRect(x - 3, mid - 4, w + 6, 8);
  }

  function drawPostFence(gctx, x, y, w, h, step) {
    gctx.strokeStyle = "#7a5837";
    gctx.lineWidth = 4;
    gctx.strokeRect(x, y, w, h);
    gctx.fillStyle = "#4f3620";
    for (var px = x; px <= x + w; px += step) {
      gctx.fillRect(px - 3, y - 3, 6, 6);
      gctx.fillRect(px - 3, y + h - 3, 6, 6);
    }
    for (var py = y; py <= y + h; py += step) {
      gctx.fillRect(x - 3, py - 3, 6, 6);
      gctx.fillRect(x + w - 3, py - 3, 6, 6);
    }
  }

  function drawTreeCanopy(gctx, cx, cy, r, gfx) {
    if (gfx.shadows) {
      gctx.fillStyle = "rgba(18, 28, 12, 0.28)";
      gctx.beginPath();
      gctx.ellipse(cx + 10, cy + 12, r * 0.95, r * 0.78, 0, 0, Math.PI * 2);
      gctx.fill();
    }
    gctx.fillStyle = "#365427";
    gctx.beginPath();
    gctx.arc(cx, cy, r, 0, Math.PI * 2);
    gctx.fill();
    gctx.fillStyle = "#486e33";
    gctx.beginPath();
    gctx.arc(cx - r * 0.22, cy - r * 0.18, r * 0.72, 0, Math.PI * 2);
    gctx.fill();
    if (gfx.shadows) {
      gctx.fillStyle = "#628c44";
      gctx.beginPath();
      gctx.arc(cx - r * 0.34, cy - r * 0.32, r * 0.38, 0, Math.PI * 2);
      gctx.fill();
    }
  }

  function drawZonePlate(gctx, z) {
    gctx.fillStyle = "rgba(22, 28, 19, 0.74)";
    var pw = Math.min(z.w - 16, 215);
    gctx.fillRect(z.x + 8, z.y + z.h - 32, pw, 24);
    gctx.fillStyle = "#f4f1e6";
    gctx.font = "600 13px system-ui, sans-serif";
    gctx.textBaseline = "middle";
    gctx.fillText(z.name, z.x + 15, z.y + z.h - 20);
  }

  function buildGroundCache(gfx) {
    var world = DF.Data.WORLD;
    if (!groundCache) {
      groundCache = document.createElement("canvas");
      groundCache.width = world.WIDTH;
      groundCache.height = world.HEIGHT;
    }
    var gctx = groundCache.getContext("2d");

    // Deterministic PRNG for organic terrain patches
    var s = 9187;
    function rand() {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    }

    // PHASE11_SEASONS: 1. Seasonal base valley grass
    var curS = DF.Weather ? DF.Weather.getSeasonName() : "Spring";
    var sPal = (DF.Data.SEASON_CONFIG && DF.Data.SEASON_CONFIG.palettes[curS]) || { grass: "#5c7c3e" };
    gctx.fillStyle = sPal.grass;
    gctx.fillRect(0, 0, world.WIDTH, world.HEIGHT);

    // Soft organic meadow variation patches
    for (var p = 0; p < 85; p++) {
      var px = rand() * world.WIDTH;
      var py = rand() * world.HEIGHT;
      var rx = 70 + rand() * 160;
      var ry = 50 + rand() * 120;
      gctx.fillStyle = p % 2 === 0 ? "rgba(109, 143, 68, 0.38)" : "rgba(74, 102, 46, 0.28)";
      gctx.beginPath();
      gctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      gctx.fill();
    }

    // 2. Gravel & dirt farm roads with wheel ruts
    gctx.fillStyle = "#b79e76";
    gctx.fillRect(1140, 460, 120, 960);
    gctx.fillRect(580, 560, 1240, 94);
    gctx.fillRect(760, 650, 66, 280);

    gctx.strokeStyle = "#9c835c";
    gctx.lineWidth = 6;
    gctx.beginPath();
    gctx.moveTo(1176, 480); gctx.lineTo(1176, 1410);
    gctx.moveTo(1224, 480); gctx.lineTo(1224, 1410);
    gctx.moveTo(600, 592); gctx.lineTo(1800, 592);
    gctx.moveTo(600, 622); gctx.lineTo(1800, 622);
    gctx.stroke();

    // Road pebbles
    gctx.fillStyle = "#8a7554";
    for (var pb = 0; pb < 90; pb++) {
      var bx = 1148 + rand() * 104;
      var by = 480 + rand() * 900;
      gctx.fillRect(bx, by, 3, 2);
    }

    // 3. Render each zone with tailored scenery
    var zones = DF.Data.ZONES;
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];

      if (z.id === "farmhouse") {
        if (gfx.shadows) {
          gctx.fillStyle = "rgba(0,0,0,0.24)";
          gctx.fillRect(z.x + 12, z.y + 14, z.w, z.h);
        }
        // Stone foundation & front porch
        gctx.fillStyle = "#7a756b";
        gctx.fillRect(z.x, z.y + z.h - 42, z.w, 42);
        drawWoodPlanks(gctx, z.x + 12, z.y + z.h - 38, z.w - 24, 34, "#a67c52", "#7d5936", true);
        // Main shingled roof
        drawShingledRoof(gctx, z.x + 6, z.y + 8, z.w - 12, z.h - 48, "#6f4a32", "#593925", "#3f2718");
        // Stone chimney
        gctx.fillStyle = "#6e6a63";
        gctx.fillRect(z.x + z.w - 64, z.y + 24, 34, 42);
        gctx.fillStyle = "#3a3733";
        gctx.fillRect(z.x + z.w - 57, z.y + 30, 20, 26);
        // Porch steps
        gctx.fillStyle = "#8a623e";
        gctx.fillRect(z.x + z.w * 0.5 - 30, z.y + z.h - 4, 60, 14);
      } else if (z.id === "coop") {
        // Scratch yard dirt & straw
        gctx.fillStyle = "#9c8257";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        gctx.fillStyle = "#c9ae6b";
        for (var st = 0; st < 28; st++) {
          gctx.fillRect(z.x + 18 + rand() * (z.w - 36), z.y + 110 + rand() * (z.h - 130), 12, 2);
        }
        // Timber coop structure
        if (gfx.shadows) {
          gctx.fillStyle = "rgba(0,0,0,0.22)";
          gctx.fillRect(z.x + 28, z.y + 24, 150, 92);
        }
        drawShingledRoof(gctx, z.x + 20, z.y + 16, 150, 88, "#8c5c38", "#6f4628", "#4f301a");
        // Chicken ramp
        drawWoodPlanks(gctx, z.x + 76, z.y + 104, 34, 36, "#b58b59", "#805e38", true);
        drawPostFence(gctx, z.x + 3, z.y + 3, z.w - 6, z.h - 6, 36);
      } else if (z.id === "barn") {
        // Clover pasture
        gctx.fillStyle = "#6b8f43";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        // Barn building on left half
        if (gfx.shadows) {
          gctx.fillStyle = "rgba(0,0,0,0.25)";
          gctx.fillRect(z.x + 22, z.y + 26, 220, 175);
        }
        drawShingledRoof(gctx, z.x + 14, z.y + 18, 220, 170, "#8f372e", "#732922", "#521c17");
        // White barn ridge trim
        gctx.strokeStyle = "#e8e2d5";
        gctx.lineWidth = 3;
        gctx.strokeRect(z.x + 16, z.y + 20, 216, 166);
        // Water trough in pasture
        gctx.fillStyle = "#6e553b";
        gctx.fillRect(z.x + 300, z.y + 42, 74, 28);
        gctx.fillStyle = "#4c89a6";
        gctx.fillRect(z.x + 305, z.y + 47, 64, 18);
        drawPostFence(gctx, z.x + 3, z.y + 3, z.w - 6, z.h - 6, 44);
      } else if (z.id === "silo") {
        var scx = z.x + z.w * 0.5;
        var scy = z.y + z.h * 0.5;
        if (gfx.shadows) {
          gctx.fillStyle = "rgba(0,0,0,0.25)";
          gctx.beginPath();
          gctx.arc(scx + 10, scy + 12, 48, 0, Math.PI * 2);
          gctx.fill();
        }
        gctx.fillStyle = "#8a9299";
        gctx.beginPath();
        gctx.arc(scx, scy, 48, 0, Math.PI * 2);
        gctx.fill();
        gctx.fillStyle = "#b0b8bf";
        gctx.beginPath();
        gctx.arc(scx - 8, scy - 8, 32, 0, Math.PI * 2);
        gctx.fill();
        gctx.strokeStyle = "#5b6369";
        gctx.lineWidth = 4;
        gctx.beginPath();
        gctx.arc(scx, scy, 48, 0, Math.PI * 2);
        gctx.stroke();
      } else if (z.id === "cellar") {
        // Turf mound & stone entry
        gctx.fillStyle = "#527035";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        gctx.fillStyle = "#757065";
        gctx.fillRect(z.x + 16, z.y + 18, z.w - 32, z.h - 36);
        drawWoodPlanks(gctx, z.x + 48, z.y + 28, 74, 52, "#6e4b2c", "#472f1a", false);
      } else if (z.id === "crops") {
        gctx.fillStyle = "#7a593a";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        gctx.strokeStyle = "#593e26";
        gctx.lineWidth = 5;
        gctx.strokeRect(z.x + 2, z.y + 2, z.w - 4, z.h - 4);
      } else if (z.id === "orchard") {
        gctx.fillStyle = "#56783d";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        // Mulch rings for future apple & pear trees
        for (var oy = 0; oy < 3; oy++) {
          for (var ox = 0; ox < 4; ox++) {
            var tx = z.x + 68 + ox * 106;
            var ty = z.y + 78 + oy * 118;
            gctx.fillStyle = "#6e5135";
            gctx.beginPath();
            gctx.arc(tx, ty, 22, 0, Math.PI * 2);
            gctx.fill();
            drawTreeCanopy(gctx, tx, ty - 6, 30, gfx);
          }
        }
        drawPostFence(gctx, z.x + 3, z.y + 3, z.w - 6, z.h - 6, 48);
      } else if (z.id === "meadow") {
        gctx.fillStyle = "#8aa34a";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        // Subtle hayfield mowing strips
        gctx.fillStyle = "rgba(116, 145, 56, 0.42)";
        for (var ms = z.y + 12; ms < z.y + z.h - 12; ms += 36) {
          gctx.fillRect(z.x + 10, ms, z.w - 20, 16);
        }
        drawPostFence(gctx, z.x + 3, z.y + 3, z.w - 6, z.h - 6, 52);
      } else if (z.id === "pond") {
        var pcx = z.x + z.w * 0.5;
        var pcy = z.y + z.h * 0.5;
        // Mud & pebble shore
        gctx.fillStyle = "#7d7158";
        gctx.beginPath();
        gctx.ellipse(pcx, pcy, z.w * 0.49, z.h * 0.48, 0, 0, Math.PI * 2);
        gctx.fill();
        // Shallow water
        gctx.fillStyle = "#4889a6";
        gctx.beginPath();
        gctx.ellipse(pcx, pcy, z.w * 0.43, z.h * 0.42, 0, 0, Math.PI * 2);
        gctx.fill();
        // Deep center
        gctx.fillStyle = "#2f647d";
        gctx.beginPath();
        gctx.ellipse(pcx + 8, pcy + 4, z.w * 0.28, z.h * 0.27, 0, 0, Math.PI * 2);
        gctx.fill();
        // Lily pads
        gctx.fillStyle = "#4b823c";
        gctx.beginPath(); gctx.arc(pcx - 58, pcy - 22, 11, 0.3, Math.PI * 2); gctx.fill();
        gctx.beginPath(); gctx.arc(pcx - 40, pcy - 34, 8, 0.5, Math.PI * 2); gctx.fill();
        gctx.beginPath(); gctx.arc(pcx + 56, pcy + 28, 10, 0.2, Math.PI * 2); gctx.fill();
      } else if (z.id === "sheep_pen") {
        // PHASE7B_SHEEP_GOATS: Clover paddock
        gctx.fillStyle = "#6c8c46";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        drawPostFence(gctx, z.x + 3, z.y + 3, z.w - 6, z.h - 6, 44);
      } else if (z.id === "horse_stable") {
        // PHASE7C_HORSE_RABBITS
        gctx.fillStyle = "#7a8c4a";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        drawPostFence(gctx, z.x + 3, z.y + 3, z.w - 6, z.h - 6, 44);
      } else if (z.id === "rabbit_hutch") {
        gctx.fillStyle = "#678742";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        drawPostFence(gctx, z.x + 3, z.y + 3, z.w - 6, z.h - 6, 32);
      } else if (z.id === "apiary") {
        // PHASE7D_BEES_HIVES: Wildflower meadow
        gctx.fillStyle = "#739142";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        var fCols = ["#f2d16b", "#e8849a", "#f5f1e6", "#a892e0"];
        for (var fl = 0; fl < 32; fl++) {
          gctx.fillStyle = fCols[fl % fCols.length];
          gctx.beginPath();
          gctx.arc(z.x + 14 + rand() * (z.w - 28), z.y + 14 + rand() * (z.h - 46), 3, 0, Math.PI * 2);
          gctx.fill();
        }
        drawPostFence(gctx, z.x + 3, z.y + 3, z.w - 6, z.h - 6, 36);
      } else {
        // Market gate & stone posts
        gctx.fillStyle = "#a8916b";
        gctx.fillRect(z.x, z.y, z.w, z.h);
        gctx.fillStyle = "#736e66";
        gctx.fillRect(z.x + 14, z.y + 18, 28, 28);
        gctx.fillRect(z.x + z.w - 42, z.y + 18, 28, 28);
      }

      drawZonePlate(gctx, z);
    }

    // 4. Perimeter fence & bordering woodland trees
    drawPostFence(gctx, 64, 64, world.WIDTH - 128, world.HEIGHT - 128, 64);
    var borderTrees = [
      [110, 120, 42], [230, 105, 38], [410, 115, 44], [640, 108, 40],
      [840, 118, 46], [1560, 112, 42], [1760, 108, 45], [2250, 140, 44],
      [2280, 380, 40], [2265, 640, 46], [2280, 960, 44], [2240, 1340, 48],
      [120, 1360, 46], [110, 1040, 40], [115, 640, 42], [1860, 1440, 44]
    ];
    for (var t = 0; t < borderTrees.length; t++) {
      drawTreeCanopy(gctx, borderTrees[t][0], borderTrees[t][1], borderTrees[t][2], gfx);
    }

    // ANCHOR: renderer_ground_cache
    groundCacheMode = gfx.id + "_" + (DF.Weather ? DF.Weather.getSeasonName() : "Spring");
  }

  // PHASE9A_FIELD_CROPS
  function drawPlots(st, gfx) {
    var plots = st.plots;
    var swayT = gfx.ambientMotion ? performance.now() * 0.0028 : 0;
    for (var i = 0; i < plots.length; i++) {
      var p = plots[i];
      var wet = p.moisture > 55;
      if (p.state === "fallow") {
        ctx.fillStyle = wet ? "#63462c" : "#785738";
      } else {
        ctx.fillStyle = wet ? "#4a301b" : "#5e3e24";
      }
      ctx.fillRect(p.x, p.y, p.size, p.size);

      // Ploughed furrow lines
      if (p.state !== "fallow") {
        ctx.strokeStyle = wet ? "#382212" : "#4a301c";
        ctx.lineWidth = 2;
        for (var fy = p.y + 12; fy < p.y + p.size - 6; fy += 14) {
          ctx.beginPath();
          ctx.moveTo(p.x + 5, fy);
          ctx.lineTo(p.x + p.size - 5, fy);
          ctx.stroke();
        }
      }

      // Compost speckles
      if (p.fertilised) {
        ctx.fillStyle = "rgba(38, 26, 14, 0.55)";
        ctx.fillRect(p.x + 12, p.y + 10, 4, 3);
        ctx.fillRect(p.x + 54, p.y + 24, 4, 3);
        ctx.fillRect(p.x + 28, p.y + 56, 4, 3);
      }

      // 4 visible crop growth stages
      if (p.state === "planted" && p.cropId) {
        var spec = DF.Data.CROPS[p.cropId];
        if (spec) {
          var sway = gfx.ambientMotion ? Math.sin(swayT + p.col * 0.7 + p.row * 0.5) * (1.2 + p.stage * 0.7) : 0;
          for (var gy = 0; gy < 3; gy++) {
            for (var gx = 0; gx < 3; gx++) {
              var cx = p.x + 16 + gx * 22;
              var cy = p.y + 18 + gy * 22;
              if (p.stage === 0) {
                // Stage 0: tiny green sprout
                ctx.fillStyle = "#8bc45a";
                ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
              } else if (p.stage === 1) {
                // Stage 1: leafy shoot
                ctx.fillStyle = spec.color;
                ctx.beginPath(); ctx.ellipse(cx + sway * 0.4, cy - 2, 5.5, 4, 0, 0, Math.PI * 2); ctx.fill();
              } else if (p.stage === 2) {
                // Stage 2: tall growing foliage
                ctx.fillStyle = spec.color;
                ctx.beginPath(); ctx.ellipse(cx + sway * 0.7, cy - 4, 7.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
              } else {
                // Stage 3: ripe & ready to harvest
                ctx.fillStyle = spec.color;
                ctx.beginPath(); ctx.ellipse(cx + sway, cy - 3, 8, 6.5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = spec.ripeColor;
                ctx.beginPath(); ctx.arc(cx + sway, cy - 6, 4.2, 0, Math.PI * 2); ctx.fill();
              }
            }
          }
          // Ripe harvest indicator dot
          if (p.stage === 3) {
            ctx.fillStyle = "#f2d16b";
            ctx.beginPath(); ctx.arc(p.x + p.size - 9, p.y + 9, 4.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // PHASE9B_ORCHARDS_THREATS: Pest & Bird threat indicators
      if (p.threat === "pests") {
        ctx.fillStyle = "#5c2618";
        ctx.beginPath(); ctx.arc(p.x + 22, p.y + 24, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(p.x + 48, p.y + 42, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#d94a38";
        ctx.beginPath(); ctx.arc(p.x + 12, p.y + 12, 5, 0, Math.PI * 2); ctx.fill();
      } else if (p.threat === "birds") {
        ctx.strokeStyle = "#2b2826";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x + 26, p.y + 24); ctx.quadraticCurveTo(p.x + 34, p.y + 16, p.x + 40, p.y + 24);
        ctx.quadraticCurveTo(p.x + 46, p.y + 16, p.x + 54, p.y + 24);
        ctx.stroke();
      }

      // Weeds overlay
      if (p.weeds) {
        ctx.strokeStyle = "#3a6e28";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x + 10, p.y + p.size - 8); ctx.lineTo(p.x + 14, p.y + p.size - 18);
        ctx.moveTo(p.x + 14, p.y + p.size - 8); ctx.lineTo(p.x + 19, p.y + p.size - 16);
        ctx.stroke();
      }

      if (st.selection && st.selection.type === "plot" && st.selection.id === p.id) {
        ctx.strokeStyle = "#f2d16b";
        ctx.lineWidth = 4;
        ctx.strokeRect(p.x - 1, p.y - 1, p.size + 2, p.size + 2);
      }
    }
  }

  function drawAmbientHigh(now) {
    var t = now * 0.0022;

    // Gentle pond water ripples
    ctx.strokeStyle = "rgba(210, 238, 250, 0.35)";
    ctx.lineWidth = 2;
    for (var r = 0; r < 3; r++) {
      var rx = 1930 + r * 75;
      var ry = 340 + (r % 2) * 58;
      var radius = 14 + ((t * 14 + r * 11) % 24);
      ctx.beginPath();
      ctx.ellipse(rx, ry, radius, radius * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle swaying grass blades
    ctx.strokeStyle = "#48682e";
    ctx.lineWidth = 2;
    for (var i = 0; i < grassTufts.length; i++) {
      var g = grassTufts[i];
      var sway = Math.sin(t + g.phase) * 3.2 * g.scale;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x + sway - 3, g.y - 10 * g.scale);
      ctx.moveTo(g.x + 4, g.y);
      ctx.lineTo(g.x + 4 + sway + 2, g.y - 12 * g.scale);
      ctx.stroke();
    }
  }

  // PHASE3_HEN_ART
  var poultrySpriteCache = {};

  function getPoultrySprite(breedId, role, pose) {
    var key = breedId + "_" + role + "_" + pose;
    if (poultrySpriteCache[key]) {
      return poultrySpriteCache[key];
    }
    var b = DF.Data.HEN_BREEDS[breedId] || DF.Data.HEN_BREEDS.rhode_island;
    var isRooster = role === "rooster";
    var isChick = role === "chick";
    var c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    var sctx = c.getContext("2d");
    sctx.translate(32, 38);

    // PHASE5_CHICKS_BREEDING: Downy chick sprite
    if (isChick) {
      var downCol = breedId === "ameraucana" ? "#b8c0c4" : breedId === "rhode_island" ? "#e3b768" : "#f2d66d";
      var leg1 = pose === "walk1" ? -2.5 : pose === "walk2" ? 2.5 : -1.5;
      var leg2 = pose === "walk1" ? 2.5 : pose === "walk2" ? -2.5 : 2;
      sctx.strokeStyle = "#d49b3b";
      sctx.lineWidth = 1.6;
      sctx.beginPath();
      sctx.moveTo(-1, 5); sctx.lineTo(leg1, 11);
      sctx.moveTo(1.5, 5); sctx.lineTo(leg2, 11);
      sctx.stroke();
      // Round fluffy body
      sctx.fillStyle = downCol;
      sctx.beginPath();
      sctx.ellipse(0, 2, 6.8, 5.6, 0, 0, Math.PI * 2);
      sctx.fill();
      // Head
      var chx = pose === "peck" ? 6.5 : 4.5;
      var chy = pose === "peck" ? 4.5 : -3.5;
      sctx.beginPath();
      sctx.arc(chx, chy, 4.2, 0, Math.PI * 2);
      sctx.fill();
      // Tiny beak & eye
      sctx.fillStyle = "#e09c34";
      sctx.beginPath();
      sctx.moveTo(chx + 3.5, chy - 0.8);
      sctx.lineTo(chx + 6.5, chy + 0.5);
      sctx.lineTo(chx + 3.5, chy + 1.5);
      sctx.closePath();
      sctx.fill();
      sctx.fillStyle = "#181512";
      sctx.beginPath();
      sctx.arc(chx + 1.5, chy - 0.6, 0.9, 0, Math.PI * 2);
      sctx.fill();
      poultrySpriteCache[key] = c;
      return c;
    }
    if (isRooster) {
      sctx.scale(1.16, 1.16);
    }

    // Legs & feet
    var legA = pose === "walk1" ? -4 : pose === "walk2" ? 4 : -2;
    var legB = pose === "walk1" ? 4 : pose === "walk2" ? -4 : 3;
    sctx.strokeStyle = "#c99238";
    sctx.lineWidth = 2;
    sctx.beginPath();
    sctx.moveTo(-2, 4); sctx.lineTo(legA, 14); sctx.lineTo(legA + 4, 15);
    sctx.moveTo(2, 4); sctx.lineTo(legB, 14); sctx.lineTo(legB + 4, 15);
    sctx.stroke();

    // Tail feathers
    sctx.fillStyle = b.tail;
    if (isRooster) {
      // Sweeping iridescent rooster plumes
      sctx.beginPath();
      sctx.moveTo(-10, -2);
      sctx.quadraticCurveTo(-24, -18, -16, -24);
      sctx.quadraticCurveTo(-10, -14, -6, -4);
      sctx.fill();
      sctx.fillStyle = "#2b4a42";
      sctx.beginPath();
      sctx.moveTo(-11, 0);
      sctx.quadraticCurveTo(-26, -12, -21, -20);
      sctx.quadraticCurveTo(-14, -10, -8, 1);
      sctx.fill();
    } else {
      sctx.beginPath();
      sctx.moveTo(-9, -1);
      sctx.lineTo(-18, -10);
      sctx.lineTo(-14, 2);
      sctx.closePath();
      sctx.fill();
    }

    // Plump teardrop body
    sctx.fillStyle = b.body;
    sctx.beginPath();
    sctx.ellipse(-1, 0, 12, 8.5, -0.1, 0, Math.PI * 2);
    sctx.fill();

    // Soft highlight on upper back
    sctx.fillStyle = b.highlight;
    sctx.beginPath();
    sctx.ellipse(-1, -3.2, 8, 3.6, -0.1, 0, Math.PI * 2);
    sctx.fill();

    // Layered wing with subtle feather lines
    sctx.fillStyle = b.wing;
    sctx.beginPath();
    sctx.ellipse(-2.5, 0.8, 8.2, 4.8, 0.12, 0, Math.PI * 2);
    sctx.fill();
    sctx.strokeStyle = "rgba(0,0,0,0.22)";
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.moveTo(-8, 0); sctx.lineTo(2, 2);
    sctx.moveTo(-7, 2.5); sctx.lineTo(1, 3.8);
    sctx.stroke();

    // Neck & head position (dips down when pecking)
    var hx = pose === "peck" ? 14 : 10;
    var hy = pose === "peck" ? 6 : -8;
    sctx.fillStyle = b.body;
    sctx.beginPath();
    sctx.moveTo(6, -3);
    sctx.lineTo(hx, hy);
    sctx.lineTo(hx - 4, hy + 5);
    sctx.lineTo(5, 3);
    sctx.closePath();
    sctx.fill();

    // Head
    sctx.fillStyle = b.body;
    sctx.beginPath();
    sctx.arc(hx, hy, 4.6, 0, Math.PI * 2);
    sctx.fill();

    // Comb & wattle
    sctx.fillStyle = b.comb;
    var combScale = isRooster ? 1.45 : 1.0;
    sctx.beginPath();
    sctx.arc(hx - 1.2, hy - 4.4 * combScale, 2.0 * combScale, 0, Math.PI * 2);
    sctx.arc(hx + 1.1, hy - 4.8 * combScale, 2.2 * combScale, 0, Math.PI * 2);
    sctx.fill();
    sctx.beginPath();
    sctx.arc(hx + 2.2, hy + 3.2, isRooster ? 2.2 : 1.4, 0, Math.PI * 2);
    sctx.fill();

    // Beak
    sctx.fillStyle = b.beak;
    sctx.beginPath();
    sctx.moveTo(hx + 4, hy - 1.2);
    sctx.lineTo(hx + 8.5, hy + 0.6);
    sctx.lineTo(hx + 3.8, hy + 2.2);
    sctx.closePath();
    sctx.fill();

    // Eye
    sctx.fillStyle = "#181512";
    sctx.beginPath();
    sctx.arc(hx + 1.6, hy - 0.8, 1.1, 0, Math.PI * 2);
    sctx.fill();

    poultrySpriteCache[key] = c;
    return c;
  }

  // PHASE6_COW_ART
  var cowSpriteCache = {};

  function getCowSprite(breedId, role, pose) {
    var key = breedId + "_" + role + "_" + pose;
    if (cowSpriteCache[key]) {
      return cowSpriteCache[key];
    }
    var b = DF.Data.COW_BREEDS[breedId] || DF.Data.COW_BREEDS.holstein;
    var isCalf = role === "calf";
    var isLying = pose === "lie";
    var isGrazing = pose === "graze";
    var c = document.createElement("canvas");
    c.width = 112;
    c.height = 84;
    var sctx = c.getContext("2d");
    sctx.translate(56, 52);
    if (isCalf) {
      sctx.scale(0.68, 0.68);
    }

    var bodyY = isLying ? 6 : -4;

    // Tail with dark tuft
    sctx.strokeStyle = b.shade;
    sctx.lineWidth = 2.4;
    sctx.beginPath();
    sctx.moveTo(-24, bodyY - 4);
    sctx.quadraticCurveTo(-32, bodyY + 6, -29, bodyY + 15);
    sctx.stroke();
    sctx.fillStyle = b.patch;
    sctx.beginPath();
    sctx.ellipse(-29, bodyY + 16, 2.6, 4.2, 0.2, 0, Math.PI * 2);
    sctx.fill();

    // Legs & hooves
    if (!isLying) {
      var stepA = pose === "walk1" ? -4 : pose === "walk2" ? 4 : 0;
      var stepB = -stepA;
      var legs = [
        { x: -17, dx: stepB, col: b.shade },
        { x: 14, dx: stepA, col: b.shade },
        { x: -12, dx: stepA, col: b.hide },
        { x: 18, dx: stepB, col: b.hide }
      ];
      for (var li = 0; li < legs.length; li++) {
        var lg = legs[li];
        sctx.strokeStyle = lg.col;
        sctx.lineWidth = 4.6;
        sctx.lineCap = "round";
        sctx.beginPath();
        sctx.moveTo(lg.x, bodyY + 8);
        sctx.lineTo(lg.x + lg.dx, 20);
        sctx.stroke();
        sctx.fillStyle = b.hoof;
        sctx.fillRect(lg.x + lg.dx - 2.6, 19, 5.4, 3.2);
      }
      // Udder (adult cows)
      if (!isCalf) {
        sctx.fillStyle = "#e6b3b3";
        sctx.beginPath();
        sctx.ellipse(-6, bodyY + 13, 6.5, 4.5, 0, 0, Math.PI * 2);
        sctx.fill();
      }
    } else {
      // Folded resting legs
      sctx.fillStyle = b.shade;
      sctx.beginPath();
      sctx.ellipse(-10, bodyY + 12, 11, 4.2, 0.1, 0, Math.PI * 2);
      sctx.ellipse(14, bodyY + 12, 10, 4.2, -0.1, 0, Math.PI * 2);
      sctx.fill();
    }

    // Main barrel body
    sctx.fillStyle = b.hide;
    sctx.beginPath();
    sctx.ellipse(0, bodyY, 26, 14.5, 0, 0, Math.PI * 2);
    sctx.fill();

    // Subtle belly shade
    sctx.fillStyle = b.shade;
    sctx.beginPath();
    sctx.ellipse(0, bodyY + 8, 22, 6, 0, 0, Math.PI);
    sctx.fill();

    // Breed hide patches
    sctx.fillStyle = b.patch;
    if (breedId === "holstein") {
      sctx.beginPath(); sctx.ellipse(-10, bodyY - 4, 9, 7, 0.25, 0, Math.PI * 2); sctx.fill();
      sctx.beginPath(); sctx.ellipse(9, bodyY + 1, 8, 6.5, -0.2, 0, Math.PI * 2); sctx.fill();
      sctx.beginPath(); sctx.ellipse(-19, bodyY + 3, 5, 4.5, 0.1, 0, Math.PI * 2); sctx.fill();
    } else {
      // Soft shoulder & hip shading for solid dairy breeds
      sctx.beginPath(); sctx.ellipse(-14, bodyY - 2, 8, 6, 0.1, 0, Math.PI * 2); sctx.fill();
      sctx.beginPath(); sctx.ellipse(12, bodyY - 3, 7, 5, -0.15, 0, Math.PI * 2); sctx.fill();
    }

    // Neck & head
    var hx = isGrazing ? 33 : 29;
    var hy = isGrazing ? 12 : bodyY - 9;
    sctx.fillStyle = b.hide;
    sctx.beginPath();
    sctx.moveTo(16, bodyY - 9);
    sctx.lineTo(hx - 2, hy - 4);
    sctx.lineTo(hx - 4, hy + 6);
    sctx.lineTo(18, bodyY + 5);
    sctx.closePath();
    sctx.fill();

    // Small curved horns
    sctx.strokeStyle = "#dfd7c3";
    sctx.lineWidth = 2.2;
    sctx.beginPath();
    sctx.moveTo(hx - 3, hy - 6); sctx.quadraticCurveTo(hx - 7, hy - 12, hx - 2, hy - 13);
    sctx.moveTo(hx + 1, hy - 6); sctx.quadraticCurveTo(hx + 5, hy - 12, hx + 1, hy - 13);
    sctx.stroke();

    // Ears
    sctx.fillStyle = b.shade;
    sctx.beginPath();
    sctx.ellipse(hx - 6, hy - 3, 4.5, 2.2, -0.4, 0, Math.PI * 2);
    sctx.fill();

    // Head oval
    sctx.fillStyle = b.hide;
    sctx.beginPath();
    sctx.ellipse(hx, hy, 8.5, 6.8, isGrazing ? 0.55 : 0.2, 0, Math.PI * 2);
    sctx.fill();

    // Muzzle
    sctx.fillStyle = b.muzzle;
    sctx.beginPath();
    sctx.ellipse(hx + (isGrazing ? 4 : 6.5), hy + (isGrazing ? 5 : 2.5), 4.6, 3.8, 0.2, 0, Math.PI * 2);
    sctx.fill();

    // Eye
    sctx.fillStyle = "#181512";
    sctx.beginPath();
    sctx.arc(hx + 2, hy - 1.8, 1.5, 0, Math.PI * 2);
    sctx.fill();

    cowSpriteCache[key] = c;
    return c;
  }

  // PHASE7A_DUCKS_POND
  var duckSpriteCache = {};

  function getDuckSprite(breedId, role, pose) {
    var key = breedId + "_" + role + "_" + pose;
    if (duckSpriteCache[key]) {
      return duckSpriteCache[key];
    }
    var b = DF.Data.DUCK_BREEDS[breedId] || DF.Data.DUCK_BREEDS.pekin;
    var isDuckling = role === "duckling";
    var isSwim = pose === "swim";
    var isDabble = pose === "dabble";
    var c = document.createElement("canvas");
    c.width = 56;
    c.height = 56;
    var sctx = c.getContext("2d");
    sctx.translate(28, 34);
    if (isDuckling) {
      sctx.scale(0.65, 0.65);
    }

    // Dabbling pose: tail tipped up in water
    if (isDabble) {
      sctx.fillStyle = b.body;
      sctx.beginPath();
      sctx.ellipse(-2, -3, 9, 11, -0.45, 0, Math.PI * 2);
      sctx.fill();
      sctx.fillStyle = b.wing;
      sctx.beginPath();
      sctx.moveTo(-8, -11); sctx.lineTo(-14, -18); sctx.lineTo(-3, -13);
      sctx.closePath(); sctx.fill();
      duckSpriteCache[key] = c;
      return c;
    }

    // Webbed orange feet (only visible on land)
    if (!isSwim) {
      var legA = pose === "walk1" ? -3.5 : pose === "walk2" ? 3.5 : -1.5;
      var legB = pose === "walk1" ? 3.5 : pose === "walk2" ? -3.5 : 2.5;
      sctx.strokeStyle = "#de7e26";
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.moveTo(-2, 4); sctx.lineTo(legA, 12); sctx.lineTo(legA + 4, 12.5);
      sctx.moveTo(2, 4); sctx.lineTo(legB, 12); sctx.lineTo(legB + 4, 12.5);
      sctx.stroke();
    }

    // Boat-shaped body
    sctx.fillStyle = isDuckling ? "#f2d66b" : b.body;
    sctx.beginPath();
    sctx.ellipse(-1, isSwim ? 1 : 0, 12.5, 7.2, -0.08, 0, Math.PI * 2);
    sctx.fill();

    // Upturned tail tip
    sctx.beginPath();
    sctx.moveTo(-10, -2); sctx.lineTo(-16, -6); sctx.lineTo(-11, 3); sctx.closePath();
    sctx.fill();

    // Wing
    sctx.fillStyle = isDuckling ? "#dec054" : b.wing;
    sctx.beginPath();
    sctx.ellipse(-2, isSwim ? 1.5 : 0.5, 8.2, 4.2, 0.1, 0, Math.PI * 2);
    sctx.fill();

    // Neck & head
    var hx = 10;
    var hy = isSwim ? -7.5 : -8.5;
    sctx.fillStyle = isDuckling ? "#f5dc78" : b.head;
    sctx.beginPath();
    sctx.moveTo(5, -2); sctx.lineTo(hx - 1, hy); sctx.lineTo(hx - 4, hy + 5); sctx.lineTo(5, 3);
    sctx.closePath();
    sctx.fill();
    sctx.beginPath();
    sctx.arc(hx, hy, 4.6, 0, Math.PI * 2);
    sctx.fill();

    // Broad duck bill
    sctx.fillStyle = b.bill;
    sctx.beginPath();
    sctx.ellipse(hx + 6, hy + 0.8, 4.2, 2.0, 0.08, 0, Math.PI * 2);
    sctx.fill();

    // Eye
    sctx.fillStyle = "#181512";
    sctx.beginPath();
    sctx.arc(hx + 1.6, hy - 1.0, 1.1, 0, Math.PI * 2);
    sctx.fill();

    duckSpriteCache[key] = c;
    return c;
  }

  // PHASE7B_SHEEP_GOATS
  var sheepSpriteCache = {};
  var goatSpriteCache = {};

  function getSheepSprite(breedId, role, pose, woolly) {
    var key = breedId + "_" + role + "_" + pose + "_" + (woolly ? "w" : "s");
    if (sheepSpriteCache[key]) return sheepSpriteCache[key];
    var b = DF.Data.SHEEP_BREEDS[breedId] || DF.Data.SHEEP_BREEDS.merino;
    var isLamb = role === "lamb";
    var isGraze = pose === "graze";
    var c = document.createElement("canvas");
    c.width = 76; c.height = 64;
    var sctx = c.getContext("2d");
    sctx.translate(38, 40);
    if (isLamb) sctx.scale(0.68, 0.68);

    var stepA = pose === "walk1" ? -3 : pose === "walk2" ? 3 : 0;
    sctx.strokeStyle = b.face;
    sctx.lineWidth = 3.4;
    sctx.lineCap = "round";
    sctx.beginPath();
    sctx.moveTo(-10, 4); sctx.lineTo(-10 - stepA, 15);
    sctx.moveTo(9, 4); sctx.lineTo(9 + stepA, 15);
    sctx.moveTo(-6, 5); sctx.lineTo(-6 + stepA, 15);
    sctx.moveTo(12, 5); sctx.lineTo(12 - stepA, 15);
    sctx.stroke();

    // Fluffy scalloped fleece (fuller when ready to shear)
    sctx.fillStyle = woolly ? b.wool : b.shade;
    var puffs = woolly
      ? [[-12, -2, 8.5], [-4, -6, 9.5], [5, -5, 9], [11, -1, 7.5], [-8, 3, 8], [2, 3, 8.5]]
      : [[-9, -1, 6.5], [0, -2, 7], [8, -1, 6]];
    for (var pi = 0; pi < puffs.length; pi++) {
      sctx.beginPath();
      sctx.arc(puffs[pi][0], puffs[pi][1], puffs[pi][2], 0, Math.PI * 2);
      sctx.fill();
    }

    // Head & floppy ear
    var hx = isGraze ? 22 : 19;
    var hy = isGraze ? 8 : -5;
    sctx.fillStyle = b.face;
    sctx.beginPath();
    sctx.ellipse(hx, hy, 6.2, 4.8, isGraze ? 0.5 : 0.15, 0, Math.PI * 2);
    sctx.fill();
    sctx.beginPath();
    sctx.ellipse(hx - 4, hy - 1, 3.8, 1.8, -0.5, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = "#181512";
    sctx.beginPath(); sctx.arc(hx + 2, hy - 1.2, 1.1, 0, Math.PI * 2); sctx.fill();

    sheepSpriteCache[key] = c;
    return c;
  }

  function getGoatSprite(breedId, role, pose) {
    var key = breedId + "_" + role + "_" + pose;
    if (goatSpriteCache[key]) return goatSpriteCache[key];
    var b = DF.Data.GOAT_BREEDS[breedId] || DF.Data.GOAT_BREEDS.alpine;
    var isKid = role === "kid";
    var isGraze = pose === "graze";
    var c = document.createElement("canvas");
    c.width = 76; c.height = 64;
    var sctx = c.getContext("2d");
    sctx.translate(38, 40);
    if (isKid) sctx.scale(0.68, 0.68);

    var stepA = pose === "walk1" ? -3.5 : pose === "walk2" ? 3.5 : 0;
    sctx.strokeStyle = b.shade;
    sctx.lineWidth = 3.2;
    sctx.lineCap = "round";
    sctx.beginPath();
    sctx.moveTo(-11, 3); sctx.lineTo(-11 - stepA, 15);
    sctx.moveTo(10, 3); sctx.lineTo(10 + stepA, 15);
    sctx.moveTo(-7, 4); sctx.lineTo(-7 + stepA, 15);
    sctx.moveTo(13, 4); sctx.lineTo(13 - stepA, 15);
    sctx.stroke();

    // Upright goat tail
    sctx.strokeStyle = b.coat;
    sctx.lineWidth = 2.6;
    sctx.beginPath(); sctx.moveTo(-15, -3); sctx.lineTo(-19, -9); sctx.stroke();

    // Sleek body
    sctx.fillStyle = b.coat;
    sctx.beginPath(); sctx.ellipse(0, -1, 16, 8.8, 0, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = b.belly;
    sctx.beginPath(); sctx.ellipse(0, 3, 12, 4, 0, 0, Math.PI); sctx.fill();

    // Neck & head
    var hx = isGraze ? 22 : 18;
    var hy = isGraze ? 7 : -9;
    sctx.fillStyle = b.coat;
    sctx.beginPath();
    sctx.moveTo(9, -6); sctx.lineTo(hx - 1, hy - 2); sctx.lineTo(hx - 4, hy + 5); sctx.lineTo(11, 3);
    sctx.closePath(); sctx.fill();
    sctx.beginPath(); sctx.ellipse(hx, hy, 6.2, 4.4, isGraze ? 0.5 : 0.15, 0, Math.PI * 2); sctx.fill();

    // Swept-back horns & goatee
    sctx.strokeStyle = b.horn;
    sctx.lineWidth = 2;
    sctx.beginPath();
    sctx.moveTo(hx - 2, hy - 4); sctx.quadraticCurveTo(hx - 7, hy - 11, hx - 10, hy - 10);
    sctx.stroke();
    sctx.fillStyle = b.shade;
    sctx.beginPath(); sctx.moveTo(hx + 2, hy + 4); sctx.lineTo(hx + 4, hy + 9); sctx.lineTo(hx - 1, hy + 5); sctx.closePath(); sctx.fill();

    sctx.fillStyle = "#181512";
    sctx.beginPath(); sctx.arc(hx + 2, hy - 1, 1.1, 0, Math.PI * 2); sctx.fill();

    goatSpriteCache[key] = c;
    return c;
  }

  // PHASE7C_HORSE_RABBITS
  var horseSpriteCache = {};
  var rabbitSpriteCache = {};

  function getHorseSprite(pose, riding) {
    var key = pose + "_" + (riding ? "r" : "f");
    if (horseSpriteCache[key]) return horseSpriteCache[key];
    var c = document.createElement("canvas");
    c.width = 116; c.height = 92;
    var sctx = c.getContext("2d");
    sctx.translate(58, 56);

    var stepA = pose === "walk1" ? -6 : pose === "walk2" ? 6 : 0;
    // Flowing dark tail
    sctx.strokeStyle = "#2b1c14";
    sctx.lineWidth = 4.5;
    sctx.lineCap = "round";
    sctx.beginPath();
    sctx.moveTo(-24, -6); sctx.quadraticCurveTo(-36, 2, -32, 16);
    sctx.stroke();

    // Muscular legs & hooves
    var legs = [
      { x: -18, dx: -stepA, col: "#6b381e" },
      { x: 16, dx: stepA, col: "#6b381e" },
      { x: -13, dx: stepA, col: "#8c4a27" },
      { x: 20, dx: -stepA, col: "#8c4a27" }
    ];
    for (var i = 0; i < legs.length; i++) {
      var lg = legs[i];
      sctx.strokeStyle = lg.col;
      sctx.lineWidth = 4.4;
      sctx.beginPath(); sctx.moveTo(lg.x, 4); sctx.lineTo(lg.x + lg.dx, 24); sctx.stroke();
      sctx.fillStyle = "#241d1a";
      sctx.fillRect(lg.x + lg.dx - 2.5, 23, 5, 3.2);
    }

    // Barrel body
    sctx.fillStyle = "#8c4a27";
    sctx.beginPath(); sctx.ellipse(0, -4, 25, 13, 0, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = "#a35a33";
    sctx.beginPath(); sctx.ellipse(0, -8, 18, 6, 0, 0, Math.PI * 2); sctx.fill();

    // Arched neck & dark mane
    sctx.fillStyle = "#8c4a27";
    sctx.beginPath();
    sctx.moveTo(14, -12); sctx.lineTo(28, -26); sctx.lineTo(34, -20); sctx.lineTo(22, 2);
    sctx.closePath(); sctx.fill();
    sctx.strokeStyle = "#2b1c14";
    sctx.lineWidth = 3.5;
    sctx.beginPath(); sctx.moveTo(15, -13); sctx.lineTo(27, -26); sctx.stroke();

    // Head, ears & white blaze
    sctx.fillStyle = "#8c4a27";
    sctx.beginPath(); sctx.ellipse(34, -22, 9.5, 5.2, 0.45, 0, Math.PI * 2); sctx.fill();
    sctx.beginPath(); sctx.moveTo(27, -27); sctx.lineTo(25, -34); sctx.lineTo(30, -28); sctx.fill();
    sctx.fillStyle = "#f2ede1";
    sctx.beginPath(); sctx.ellipse(39, -19, 3.2, 1.8, 0.45, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = "#181512";
    sctx.beginPath(); sctx.arc(33, -24, 1.4, 0, Math.PI * 2); sctx.fill();

    // Saddle & farmer silhouette when riding
    if (riding) {
      sctx.fillStyle = "#4a2c18";
      sctx.fillRect(-7, -18, 16, 7);
      sctx.fillStyle = "#4d7841";
      sctx.beginPath(); sctx.ellipse(1, -26, 6, 9, 0.1, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = "#d9b382";
      sctx.beginPath(); sctx.arc(2, -37, 4.5, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = "#c99b49";
      sctx.beginPath(); sctx.ellipse(2, -40, 8, 2.5, 0, 0, Math.PI * 2); sctx.fill();
    }

    horseSpriteCache[key] = c;
    return c;
  }

  function getRabbitSprite(breedId, role, hop) {
    var key = breedId + "_" + role + "_" + (hop ? "h" : "s");
    if (rabbitSpriteCache[key]) return rabbitSpriteCache[key];
    var b = DF.Data.RABBIT_BREEDS[breedId] || DF.Data.RABBIT_BREEDS.dutch;
    var c = document.createElement("canvas");
    c.width = 40; c.height = 40;
    var sctx = c.getContext("2d");
    sctx.translate(20, 26);
    if (role === "kit") sctx.scale(0.7, 0.7);

    // Cotton tail
    sctx.fillStyle = "#ffffff";
    sctx.beginPath(); sctx.arc(-8, 1, 3.2, 0, Math.PI * 2); sctx.fill();
    // Plump body
    sctx.fillStyle = b.coat;
    sctx.beginPath(); sctx.ellipse(0, 1, 8.2, 5.8, hop ? -0.25 : 0, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = b.patch;
    sctx.beginPath(); sctx.ellipse(-2, 1, 5, 4.5, 0, 0, Math.PI * 2); sctx.fill();
    // Head & long ears
    sctx.fillStyle = b.coat;
    sctx.beginPath(); sctx.arc(7, -3, 4.4, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = b.ear;
    if (breedId === "lop") {
      sctx.beginPath(); sctx.ellipse(5, 0, 2.2, 5.2, 0.2, 0, Math.PI * 2); sctx.fill();
    } else {
      sctx.beginPath(); sctx.ellipse(5.5, -10, 1.8, 5.5, -0.25, 0, Math.PI * 2); sctx.fill();
      sctx.beginPath(); sctx.ellipse(8.2, -10, 1.8, 5.2, 0.1, 0, Math.PI * 2); sctx.fill();
    }
    sctx.fillStyle = "#181512";
    sctx.beginPath(); sctx.arc(9, -3.6, 1, 0, Math.PI * 2); sctx.fill();

    rabbitSpriteCache[key] = c;
    return c;
  }

  // PHASE16_DOG_EVENTS_FAIRS
  var dogSpriteCache = {};

  function getDogSprite(pose) {
    if (dogSpriteCache[pose]) return dogSpriteCache[pose];
    var c = document.createElement("canvas");
    c.width = 64; c.height = 56;
    var sctx = c.getContext("2d");
    sctx.translate(32, 36);
    var isSit = pose === "sit";
    var stepA = pose === "walk1" ? -4 : pose === "walk2" ? 4 : 0;

    // Wagging fluffy tail
    sctx.strokeStyle = "#3a2e28";
    sctx.lineWidth = 3.2;
    sctx.lineCap = "round";
    sctx.beginPath();
    sctx.moveTo(-12, isSit ? 4 : -2); sctx.quadraticCurveTo(-22, -6, -18, -12);
    sctx.stroke();

    // Legs
    sctx.strokeStyle = "#f2eee6";
    sctx.lineWidth = 3.2;
    sctx.beginPath();
    if (isSit) {
      sctx.moveTo(6, 0); sctx.lineTo(7, 13);
      sctx.moveTo(10, 0); sctx.lineTo(11, 13);
    } else {
      sctx.moveTo(-9, 3); sctx.lineTo(-9 - stepA, 13);
      sctx.moveTo(8, 3); sctx.lineTo(8 + stepA, 13);
      sctx.moveTo(-5, 3); sctx.lineTo(-5 + stepA, 13);
      sctx.moveTo(11, 3); sctx.lineTo(11 - stepA, 13);
    }
    sctx.stroke();

    // Body (warm dark coat + white chest)
    sctx.fillStyle = "#3a2e28";
    sctx.beginPath(); sctx.ellipse(0, isSit ? 3 : -1, 13, 7.2, isSit ? -0.35 : 0, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = "#f2eee6";
    sctx.beginPath(); sctx.ellipse(9, isSit ? 1 : 0, 5.5, 5, 0, 0, Math.PI * 2); sctx.fill();

    // Red farm bandana
    sctx.fillStyle = "#c9382e";
    sctx.beginPath(); sctx.moveTo(7, -5); sctx.lineTo(14, -4); sctx.lineTo(11, 2); sctx.closePath(); sctx.fill();

    // Head, snout & floppy ears
    var hx = 14, hy = isSit ? -10 : -8;
    sctx.fillStyle = "#3a2e28";
    sctx.beginPath(); sctx.arc(hx, hy, 5.6, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = "#f2eee6";
    sctx.beginPath(); sctx.ellipse(hx + 5, hy + 1, 3.8, 2.4, 0, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = "#2b211c";
    sctx.beginPath(); sctx.ellipse(hx - 3, hy - 1, 2.6, 4.5, 0.3, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = "#181512";
    sctx.beginPath(); sctx.arc(hx + 2, hy - 1.5, 1.1, 0, Math.PI * 2); sctx.fill();
    sctx.beginPath(); sctx.arc(hx + 8.2, hy + 0.5, 1.3, 0, Math.PI * 2); sctx.fill();

    dogSpriteCache[pose] = c;
    return c;
  }

  function drawAnimals(st, gfx) {
    var animals = st.animals;
    if (!animals || animals.length === 0) return;

    // Depth-sort by y so closer animals overlap naturally
    var sorted = animals.slice().sort(function (a, b) {
      return a.y - b.y;
    });

    for (var i = 0; i < sorted.length; i++) {
      var a = sorted[i];
      if (a.species === "cow") {
        var cPose = "stand";
        var cBob = 0;
        if (a.aiState === "walk") {
          cPose = Math.sin(a.animPhase) >= 0 ? "walk1" : "walk2";
          cBob = Math.abs(Math.sin(a.animPhase)) * -1.4;
        } else if (a.aiState === "graze") {
          cPose = "graze";
        } else if (a.aiState === "lie") {
          cPose = "lie";
        }
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
          ctx.beginPath();
          ctx.ellipse(a.x, a.y + 5, a.role === "calf" ? 18 : 26, a.role === "calf" ? 7 : 10, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        var cowSprite = getCowSprite(a.breed, a.role, cPose);
        ctx.save();
        ctx.translate(a.x, a.y - 16 + cBob);
        ctx.scale(a.facing, 1);
        ctx.drawImage(cowSprite, -56, -52);
        ctx.restore();
        // PHASE7_COW_CARE: Milk-ready badge
        if (a.role === "cow" && a.milkReady && !a.sick) {
          ctx.fillStyle = "#f7f3e6";
          ctx.strokeStyle = "#6d7f59";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(a.x + 18, a.y - 34, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#4fa3c7";
          ctx.beginPath();
          ctx.moveTo(a.x + 18, a.y - 39);
          ctx.quadraticCurveTo(a.x + 22, a.y - 33, a.x + 18, a.y - 30);
          ctx.quadraticCurveTo(a.x + 14, a.y - 33, a.x + 18, a.y - 39);
          ctx.fill();
        }
        if (a.sick) {
          ctx.fillStyle = "#5ba4d6";
          ctx.beginPath();
          ctx.arc(a.x, a.y - 44, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(a.x - 1, a.y - 47, 2, 6);
          ctx.fillRect(a.x - 3, a.y - 45, 6, 2);
        }
        if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {
          ctx.strokeStyle = "#f2d16b";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(a.x, a.y + 4, 34, 14, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        continue;
      }
      if (a.species === "duck") {
        var dPose = a.inWater ? (a.aiState === "dabble" ? "dabble" : "swim") : "stand";
        var dBob = 0;
        if (!a.inWater && a.aiState === "move") {
          dPose = Math.sin(a.animPhase) >= 0 ? "walk1" : "walk2";
          dBob = Math.abs(Math.sin(a.animPhase)) * -1.4;
        } else if (a.inWater) {
          dBob = Math.sin(a.animPhase) * 1.1;
          // Gentle pond wake ring
          ctx.strokeStyle = "rgba(220, 244, 255, 0.42)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(a.x, a.y + 1, a.role === "duckling" ? 10 : 15, a.role === "duckling" ? 5 : 7, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (gfx.shadows) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
          ctx.beginPath();
          ctx.ellipse(a.x, a.y + 4, a.role === "duckling" ? 7 : 11, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        var duckSprite = getDuckSprite(a.breed, a.role, dPose);
        ctx.save();
        ctx.translate(a.x, a.y - 8 + dBob);
        ctx.scale(a.facing, 1);
        ctx.drawImage(duckSprite, -28, -34);
        ctx.restore();
        if (a.sick) {
          ctx.fillStyle = "#5ba4d6";
          ctx.beginPath(); ctx.arc(a.x, a.y - 24, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(a.x - 1, a.y - 27, 2, 6); ctx.fillRect(a.x - 3, a.y - 25, 6, 2);
        }
        if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {
          ctx.strokeStyle = "#f2d16b";
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, 18, 9, 0, 0, Math.PI * 2); ctx.stroke();
        }
        continue;
      }
      if (a.species === "sheep" || a.species === "goat") {
        var pPose = a.aiState === "graze" ? "graze" : "stand";
        var pBob = 0;
        if (a.aiState === "walk") {
          pPose = Math.sin(a.animPhase) >= 0 ? "walk1" : "walk2";
          pBob = Math.abs(Math.sin(a.animPhase)) * -1.4;
        }
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
          ctx.beginPath();
          var isY = a.role === "lamb" || a.role === "kid";
          ctx.ellipse(a.x, a.y + 4, isY ? 12 : 17, isY ? 5 : 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        var pSprite = a.species === "sheep"
          ? getSheepSprite(a.breed, a.role, pPose, a.woolReady || a.role === "lamb")
          : getGoatSprite(a.breed, a.role, pPose);
        ctx.save();
        ctx.translate(a.x, a.y - 12 + pBob);
        ctx.scale(a.facing, 1);
        ctx.drawImage(pSprite, -38, -40);
        ctx.restore();

        // Wool-ready or Goat-milk-ready badge
        if (a.species === "sheep" && a.role === "sheep" && a.woolReady && !a.sick) {
          ctx.fillStyle = "#f7f3e6";
          ctx.strokeStyle = "#8a7a5c";
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(a.x + 14, a.y - 28, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (a.species === "goat" && a.role === "goat" && a.milkReady && !a.sick) {
          ctx.fillStyle = "#f7f3e6";
          ctx.strokeStyle = "#6d7f59";
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(a.x + 14, a.y - 28, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#4fa3c7";
          ctx.beginPath(); ctx.arc(a.x + 14, a.y - 28, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        if (a.sick) {
          ctx.fillStyle = "#5ba4d6";
          ctx.beginPath(); ctx.arc(a.x, a.y - 34, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(a.x - 1, a.y - 37, 2, 6); ctx.fillRect(a.x - 3, a.y - 35, 6, 2);
        }
        if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {
          ctx.strokeStyle = "#f2d16b";
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(a.x, a.y + 3, 24, 10, 0, 0, Math.PI * 2); ctx.stroke();
        }
        continue;
      }
      if (a.species === "horse") {
        var hPose = a.aiState === "walk" ? (Math.sin(a.animPhase) >= 0 ? "walk1" : "walk2") : "stand";
        var hBob = a.aiState === "walk" ? Math.abs(Math.sin(a.animPhase)) * -2.2 : 0;
        var isRid = !!(st.stable && st.stable.riding);
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
          ctx.beginPath(); ctx.ellipse(a.x, a.y + 5, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
        }
        var hSprite = getHorseSprite(hPose, isRid);
        ctx.save();
        ctx.translate(a.x, a.y - 18 + hBob);
        ctx.scale(a.facing, 1);
        ctx.drawImage(hSprite, -58, -56);
        ctx.restore();
        if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {
          ctx.strokeStyle = "#f2d16b";
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(a.x, a.y + 4, 34, 14, 0, 0, Math.PI * 2); ctx.stroke();
        }
        continue;
      }
      if (a.species === "rabbit") {
        var isHop = a.aiState === "hop";
        var rBob = isHop ? Math.abs(Math.sin(a.animPhase)) * -4.5 : 0;
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
          ctx.beginPath(); ctx.ellipse(a.x, a.y + 3, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        }
        var rSprite = getRabbitSprite(a.breed, a.role, isHop);
        ctx.save();
        ctx.translate(a.x, a.y - 6 + rBob);
        ctx.scale(a.facing, 1);
        ctx.drawImage(rSprite, -20, -26);
        ctx.restore();
        if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {
          ctx.strokeStyle = "#f2d16b";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, 14, 7, 0, 0, Math.PI * 2); ctx.stroke();
        }
        continue;
      }
      if (a.species === "dog") {
        var dogPose = a.aiState === "sit" ? "sit" : a.aiState === "walk" ? (Math.sin(a.animPhase) >= 0 ? "walk1" : "walk2") : "stand";
        var dogBob = a.aiState === "walk" ? Math.abs(Math.sin(a.animPhase)) * -1.8 : 0;
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
          ctx.beginPath(); ctx.ellipse(a.x, a.y + 4, 14, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        }
        var dSp = getDogSprite(dogPose);
        ctx.save();
        ctx.translate(a.x, a.y - 10 + dogBob);
        ctx.scale(a.facing, 1);
        ctx.drawImage(dSp, -32, -36);
        ctx.restore();
        if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {
          ctx.strokeStyle = "#f2d16b";
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, 20, 9, 0, 0, Math.PI * 2); ctx.stroke();
        }
        continue;
      }
      if (a.species !== "poultry") continue;

      var pose = "stand";
      var bob = 0;
      if (a.aiState === "walk") {
        pose = Math.sin(a.animPhase) >= 0 ? "walk1" : "walk2";
        bob = Math.abs(Math.sin(a.animPhase)) * -1.8;
      } else if (a.aiState === "peck") {
        pose = Math.sin(a.animPhase) > 0.15 ? "peck" : "stand";
      }

      if (gfx.shadows) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
        ctx.beginPath();
        ctx.ellipse(a.x, a.y + 4, a.role === "rooster" ? 14 : a.role === "chick" ? 6.5 : 11, a.role === "chick" ? 3 : 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      var sprite = getPoultrySprite(a.breed, a.role, pose);
      ctx.save();
      ctx.translate(a.x, a.y - 10 + bob);
      ctx.scale(a.facing, 1);
      ctx.drawImage(sprite, -32, -38);
      ctx.restore();

      if (a.sick) {
        ctx.fillStyle = "#5ba4d6";
        ctx.beginPath();
        ctx.arc(a.x, a.y - 26, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(a.x - 1, a.y - 29, 2, 6);
        ctx.fillRect(a.x - 3, a.y - 27, 6, 2);
      }

      if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {
        ctx.strokeStyle = "#f2d16b";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(a.x, a.y + 2, 18, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // PHASE4_HEN_CARE_STALL
  function drawCoopAndStallDetails(st, gfx) {
    var coop = st.coop;
    if (coop) {
      // Feed trough (shows golden grain level)
      ctx.fillStyle = "#5c3f24";
      ctx.fillRect(1468, 412, 48, 16);
      var feedW = Math.round(42 * (coop.feed / 100));
      if (feedW > 0) {
        ctx.fillStyle = "#deb349";
        ctx.fillRect(1471, 415, feedW, 10);
      }

      // Water dish (shows blue water level)
      ctx.fillStyle = "#6e7378";
      ctx.beginPath();
      ctx.ellipse(1548, 420, 15, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      if (coop.water > 5) {
        ctx.fillStyle = "#4fa3c7";
        ctx.beginPath();
        ctx.ellipse(1548, 420, 11 * (0.4 + 0.6 * (coop.water / 100)), 7 * (0.4 + 0.6 * (coop.water / 100)), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Coop dirt indicator if cleanliness < 65
      if (coop.cleanliness < 65) {
        ctx.fillStyle = "rgba(82, 58, 34, 0.55)";
        ctx.beginPath(); ctx.ellipse(1590, 445, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(1645, 468, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Nesting box with waiting eggs
      ctx.fillStyle = "#7a5330";
      ctx.fillRect(1622, 310, 56, 26);
      ctx.fillStyle = "#cfa95d";
      ctx.fillRect(1626, 314, 48, 18);

      var eggCount = DF.Animals.getCoopEggCount();
      if (eggCount > 0) {
        var keys = ["brown", "white", "cream", "blue"];
        var drawn = 0;
        for (var k = 0; k < keys.length && drawn < 5; k++) {
          var n = coop.eggs[keys[k]] || 0;
          for (var j = 0; j < n && drawn < 5; j++) {
            ctx.fillStyle = DF.Data.EGG_TYPES[keys[k]].color;
            ctx.beginPath();
            ctx.ellipse(1634 + drawn * 8, 323, 3.8, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            drawn++;
          }
        }
        // Golden egg badge
        ctx.fillStyle = "#e7c05b";
        ctx.beginPath();
        ctx.arc(1680, 310, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1d2619";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(eggCount), 1680, 310);
        ctx.textAlign = "left";
      }
    }

      // PHASE5_CHICKS_BREEDING: Incubating eggs beside nesting box
      if (coop.hatching && coop.hatching.length > 0) {
        ctx.fillStyle = "#a67843";
        ctx.beginPath();
        ctx.ellipse(1716, 323, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        var topEgg = coop.hatching[0];
        var eggCol = (DF.Data.EGG_TYPES[topEgg.eggKey] || DF.Data.EGG_TYPES.brown).color;
        ctx.fillStyle = eggCol;
        ctx.beginPath();
        ctx.ellipse(1716, 322, 4.5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Progress bar
        var pct = Math.max(0, Math.min(1, 1 - topEgg.timer / topEgg.duration));
        ctx.fillStyle = "rgba(20,26,18,0.75)";
        ctx.fillRect(1698, 338, 36, 5);
        ctx.fillStyle = "#e7c05b";
        ctx.fillRect(1699, 339, Math.round(34 * pct), 3);
      }

    // PHASE7_COW_CARE: Barn hay rack & bedding indicator
    var barn = st.barn;
    if (barn) {
      // Hay rack beside barn door
      ctx.fillStyle = "#5c3f24";
      ctx.fillRect(584, 342, 46, 22);
      var hayW = Math.round(40 * (barn.hay / 100));
      if (hayW > 0) {
        ctx.fillStyle = "#d9b452";
        ctx.fillRect(587, 345, hayW, 16);
      }
      // Straw bedding patch near barn entrance
      ctx.fillStyle = barn.bedding > 55 ? "rgba(218, 190, 108, 0.55)" : "rgba(110, 84, 52, 0.55)";
      ctx.fillRect(420, 496, 118, 22);
    }

    // PHASE7A_DUCKS_POND: Duck Shelter & nest at Spring Pond
    var pond = st.pond;
    if (pond && pond.shelterBuilt) {
      if (gfx.shadows) {
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.fillRect(1874, 272, 62, 44);
      }
      ctx.fillStyle = "#8a623c";
      ctx.fillRect(1868, 268, 62, 42);
      ctx.fillStyle = "#614125";
      ctx.fillRect(1868, 268, 62, 18);
      ctx.fillStyle = "#2b1d12";
      ctx.fillRect(1891, 294, 16, 16);

      // Duck feed bowl
      ctx.fillStyle = "#6e553b";
      ctx.fillRect(1938, 286, 28, 12);
      var dFeedW = Math.round(24 * (pond.feed / 100));
      if (dFeedW > 0) {
        ctx.fillStyle = "#deb349";
        ctx.fillRect(1940, 288, dFeedW, 8);
      }

      // Duck egg nest badge
      if (pond.eggs > 0) {
        ctx.fillStyle = "#c9e6df";
        ctx.beginPath(); ctx.ellipse(1948, 274, 5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e7c05b";
        ctx.beginPath(); ctx.arc(1962, 268, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1d2619";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(pond.eggs), 1962, 268);
        ctx.textAlign = "left";
      }
    }

    // PHASE7B_SHEEP_GOATS: Sheep & Goat Pen shelter & hay rack
    var pen = st.sheepPen;
    if (pen && pen.built) {
      if (gfx.shadows) {
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.fillRect(286, 1252, 138, 66);
      }
      ctx.fillStyle = "#7d5836";
      ctx.fillRect(280, 1246, 138, 64);
      ctx.fillStyle = "#593d24";
      ctx.fillRect(280, 1246, 138, 28);
      // Pen hay rack
      ctx.fillStyle = "#5c3f24";
      ctx.fillRect(436, 1264, 48, 20);
      var pHayW = Math.round(42 * (pen.hay / 100));
      if (pHayW > 0) {
        ctx.fillStyle = "#d9b452";
        ctx.fillRect(439, 1267, pHayW, 14);
      }
    }

    // PHASE7C_HORSE_RABBITS: Horse Stable & Market Cart
    if (st.stable && st.stable.built) {
      ctx.fillStyle = "#6e4628";
      ctx.fillRect(1596, 1222, 146, 72);
      ctx.fillStyle = "#4f311b";
      ctx.fillRect(1596, 1222, 146, 30);
      // Hay rack
      ctx.fillStyle = "#5c3f24";
      ctx.fillRect(1756, 1244, 44, 18);
      var sHayW = Math.round(38 * (st.stable.hay / 100));
      if (sHayW > 0) { ctx.fillStyle = "#d9b452"; ctx.fillRect(1759, 1247, sHayW, 12); }
      // Wooden Market Cart
      ctx.fillStyle = st.stable.cartHitched ? "#a6753f" : "#7d5836";
      ctx.fillRect(1820, 1236, 72, 40);
      ctx.strokeStyle = "#3b2716";
      ctx.lineWidth = 3;
      ctx.strokeRect(1820, 1236, 72, 40);
    }

    // Rabbit Hutch shelter
    if (st.hutch && st.hutch.built) {
      ctx.fillStyle = "#8a623c";
      ctx.fillRect(1874, 540, 110, 42);
      ctx.fillStyle = "#614125";
      ctx.fillRect(1874, 540, 110, 18);
    }

    // PHASE7D_BEES_HIVES: Wooden hives, honey badge & bees
    var ap = st.apiary;
    if (ap && ap.built && ap.hives > 0) {
      var bCfg = DF.Data.BEE_CONFIG;
      // Show pollination radius when apiary is selected
      if (st.selection && st.selection.type === "zone" && st.selection.id === "apiary") {
        ctx.save();
        ctx.strokeStyle = "rgba(231, 192, 91, 0.55)";
        ctx.fillStyle = "rgba(231, 192, 91, 0.08)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(bCfg.centerX, bCfg.centerY, bCfg.pollinationRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      var hivePositions = [
        [1392, 1244], [1442, 1244], [1492, 1244], [1442, 1292]
      ];
      var nowT = performance.now() * 0.004;
      for (var hi = 0; hi < ap.hives && hi < hivePositions.length; hi++) {
        var hx = hivePositions[hi][0];
        var hy = hivePositions[hi][1];
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.fillRect(hx + 3, hy + 4, 28, 24);
        }
        // Stacked wooden hive box
        ctx.fillStyle = "#e6cfa3";
        ctx.fillRect(hx, hy, 28, 24);
        ctx.fillStyle = "#c9a66b";
        ctx.fillRect(hx, hy + 12, 28, 2);
        ctx.fillStyle = "#7a5330";
        ctx.fillRect(hx - 2, hy - 3, 32, 6);
        ctx.fillStyle = "#2b1d12";
        ctx.fillRect(hx + 9, hy + 19, 10, 4);

        // Animated buzzing bees in High mode, static minimal dots in Low mode
        var beeCount = gfx.ambientMotion ? 3 : 1;
        for (var bi = 0; bi < beeCount; bi++) {
          var bx = hx + 14 + (gfx.ambientMotion ? Math.cos(nowT + hi * 2 + bi * 2.1) * 18 : (bi - 0.5) * 6);
          var by = hy + 14 + (gfx.ambientMotion ? Math.sin(nowT * 1.4 + hi + bi * 1.7) * 12 : 10);
          ctx.fillStyle = "#f2c94c";
          ctx.fillRect(bx - 1.5, by - 1, 3, 2);
          ctx.fillStyle = "#1d1a14";
          ctx.fillRect(bx, by - 1, 1, 2);
        }
      }

      // Golden honey badge when jars are ready
      if (ap.honey > 0) {
        ctx.fillStyle = "#e8a825";
        ctx.beginPath(); ctx.arc(1534, 1230, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1d2619";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(ap.honey), 1534, 1230);
        ctx.textAlign = "left";
      }
    }

    // PHASE8_HAY_CYCLE: Live Hay Meadow stages
    var m = st.meadow;
    if (m) {
      var mx = 232, my = 752, mw = 476, mh = 400;
      if (m.stage === "mowed" || m.stage === "turned" || m.stage === "dry") {
        var rowCol = m.stage === "mowed" ? "#6c8c3a" : m.stage === "turned" ? "#b8a848" : "#deb954";
        ctx.fillStyle = rowCol;
        for (var ry = my + 16; ry < my + mh - 20; ry += 42) {
          ctx.fillRect(mx + 14, ry, mw - 28, 16);
        }
        if (m.stage === "mowed" || m.stage === "turned") {
          ctx.fillStyle = "rgba(20,26,18,0.75)";
          ctx.fillRect(mx + 140, my + mh - 18, 196, 8);
          ctx.fillStyle = "#e7c05b";
          ctx.fillRect(mx + 141, my + mh - 17, Math.round(194 * (m.progress / 100)), 6);
        }
      } else if (m.stage === "baled") {
        var balePts = [[310, 840], [540, 860], [340, 1020], [560, 1030]];
        for (var bi = 0; bi < m.balesOnField && bi < balePts.length; bi++) {
          var bx = balePts[bi][0], by = balePts[bi][1];
          if (gfx.shadows) {
            ctx.fillStyle = "rgba(0,0,0,0.22)";
            ctx.beginPath(); ctx.ellipse(bx + 4, by + 16, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = "#d9b24c";
          ctx.fillRect(bx - 24, by - 14, 48, 28);
          ctx.fillStyle = "#c29838";
          ctx.beginPath(); ctx.ellipse(bx + 24, by, 7, 14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#7a5330";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx - 10, by - 14); ctx.lineTo(bx - 10, by + 14);
          ctx.moveTo(bx + 8, by - 14); ctx.lineTo(bx + 8, by + 14);
          ctx.stroke();
        }
      } else if (m.stage === "spoiled") {
        ctx.fillStyle = "rgba(74, 56, 36, 0.72)";
        for (var sy = my + 16; sy < my + mh - 20; sy += 42) {
          ctx.fillRect(mx + 14, sy, mw - 28, 16);
        }
      } else if (m.stage === "growing") {
        ctx.fillStyle = "rgba(20,26,18,0.7)";
        ctx.fillRect(mx + 140, my + mh - 18, 196, 8);
        ctx.fillStyle = "#8bb567";
        ctx.fillRect(mx + 141, my + mh - 17, Math.round(194 * (m.progress / 100)), 6);
      }
    }

    // Stacked Hay Bales beside Dairy Barn
    var stacked = (st.inventory && st.inventory.hayBales) || 0;
    if (stacked > 0) {
      var drawN = Math.min(stacked, 6);
      for (var sb = 0; sb < drawN; sb++) {
        var sbx = 236 + (sb % 3) * 28;
        var sby = 562 - Math.floor(sb / 3) * 16;
        ctx.fillStyle = "#d9b24c";
        ctx.fillRect(sbx, sby, 24, 14);
        ctx.strokeStyle = "#7a5330";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sbx, sby, 24, 14);
      }
    }

    // PHASE9B_ORCHARDS_THREATS: Field Scarecrow
    if (st.fieldProtections && st.fieldProtections.scarecrow) {
      var scx = 834, scy = 740;
      ctx.strokeStyle = "#6e4b2c";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(scx, scy + 22); ctx.lineTo(scx, scy - 16);
      ctx.moveTo(scx - 16, scy - 4); ctx.lineTo(scx + 16, scy - 4);
      ctx.stroke();
      ctx.fillStyle = "#d4a84f";
      ctx.beginPath(); ctx.arc(scx, scy - 16, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#7a5330";
      ctx.beginPath(); ctx.ellipse(scx, scy - 21, 12, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Live Orchard Trees (Sapling -> Fruiting)
    var oTrees = st.orchard ? st.orchard.trees : [];
    for (var oi = 0; oi < oTrees.length; oi++) {
      var tr = oTrees[oi];
      if (!tr.cropId) continue;
      var tSpec = DF.Data.CROPS[tr.cropId];
      var r = tr.stage === 0 ? 11 : tr.stage === 1 ? 18 : 26;
      ctx.fillStyle = "#5c3f24";
      ctx.fillRect(tr.x - 3, tr.y - 6, 6, 14);
      ctx.fillStyle = tr.stage === 0 ? "#7bb34d" : "#4a7832";
      ctx.beginPath(); ctx.arc(tr.x, tr.y - 10, r, 0, Math.PI * 2); ctx.fill();
      if (tr.stage >= 3 && tSpec) {
        ctx.fillStyle = tSpec.ripeColor;
        var fPts = [[-10, -14], [9, -16], [0, -4], [-8, -2], [11, -5]];
        for (var fi = 0; fi < fPts.length; fi++) {
          ctx.beginPath(); ctx.arc(tr.x + fPts[fi][0], tr.y + fPts[fi][1], 4, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // PHASE14_BUILDINGS_UPGRADES: Visual farm upgrades
    var upg = st.upgrades || {};
    if (upg.farmhouseRepaired) {
      // Restored porch flower boxes
      ctx.fillStyle = "#5c3b20";
      ctx.fillRect(1022, 474, 68, 12);
      ctx.fillRect(1230, 474, 68, 12);
      var fbCols = ["#e85d75", "#f2d16b", "#ffffff"];
      for (var f = 0; f < 6; f++) {
        ctx.fillStyle = fbCols[f % fbCols.length];
        ctx.beginPath(); ctx.arc(1030 + f * 10, 478, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(1238 + f * 10, 478, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (upg.landExpanded) {
      // Extended soil bed for rows 6 & 7
      ctx.strokeStyle = "#593e26";
      ctx.lineWidth = 5;
      ctx.strokeRect(822, 1170, 716, 174);
    }
    if (upg.sprinklers) {
      var spPts = [[980, 880], [1180, 880], [1380, 880], [980, 1050], [1180, 1050], [1380, 1050]];
      var spT = gfx.ambientMotion ? performance.now() * 0.005 : 0;
      for (var si = 0; si < spPts.length; si++) {
        var sx = spPts[si][0], sy = spPts[si][1];
        ctx.fillStyle = "#cfd6db";
        ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
        if (gfx.ambientMotion) {
          ctx.strokeStyle = "rgba(180, 226, 250, 0.45)";
          ctx.lineWidth = 1.5;
          var rad = 10 + ((spT * 12 + si * 7) % 18);
          ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    if (upg.tractor) {
      // Parked red vintage tractor beside the barn
      var tx = 842, ty = 505;
      if (gfx.shadows) {
        ctx.fillStyle = "rgba(0,0,0,0.24)";
        ctx.fillRect(tx + 4, ty + 6, 56, 30);
      }
      ctx.fillStyle = "#c43429";
      ctx.fillRect(tx, ty, 52, 26);
      ctx.fillStyle = "#2b2826";
      ctx.fillRect(tx + 4, ty - 4, 16, 6);
      ctx.fillRect(tx + 4, ty + 24, 16, 6);
      ctx.fillRect(tx + 36, ty - 2, 10, 4);
      ctx.fillRect(tx + 36, ty + 24, 10, 4);
      ctx.fillStyle = "#e7c05b";
      ctx.fillRect(tx + 48, ty + 6, 5, 14);
    }

    // MOBILE_FOCUS_VISIBLE_V5: High-visibility focus beacon, ping ripple & zone label
    if (DF.UI && DF.UI.getActiveTutorialTarget) {
      var tutTarget = DF.UI.getActiveTutorialTarget();
      if (tutTarget) {
        var nowMs = performance.now();
        var tPulse = gfx.ambientMotion ? (0.5 + 0.5 * Math.sin(nowMs * 0.0065)) : 0.5;
        var ringR = 40 + tPulse * 16;
        var ping = DF.UI.getTutorialFocusPing ? DF.UI.getTutorialFocusPing() : null;
        ctx.save();

        // Expanding sonar focus ripple on Focus Here / step change
        if (ping) {
          var pR = 26 + ping.progress * 115;
          var pAlpha = Math.max(0, 1 - ping.progress);
          ctx.strokeStyle = "rgba(255, 232, 138, " + (pAlpha * 0.95).toFixed(2) + ")";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(tutTarget.x, tutTarget.y, pR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Outer dark halo + bright golden target ring (readable on light & dark terrain)
        ctx.strokeStyle = "rgba(20, 26, 16, 0.72)";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(tutTarget.x, tutTarget.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "#f7dc7a";
        ctx.fillStyle = "rgba(247, 220, 122, 0.18)";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(tutTarget.x, tutTarget.y, ringR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Center dot crosshair
        ctx.fillStyle = "#fff4bd";
        ctx.beginPath();
        ctx.arc(tutTarget.x, tutTarget.y, 5, 0, Math.PI * 2);
        ctx.fill();

        // Bouncing pointer chevron above target
        var arrowY = tutTarget.y - ringR - 18 - (gfx.ambientMotion ? tPulse * 10 : 0);
        ctx.fillStyle = "#1a2216";
        ctx.beginPath();
        ctx.moveTo(tutTarget.x, arrowY + 19);
        ctx.lineTo(tutTarget.x - 15, arrowY - 2);
        ctx.lineTo(tutTarget.x + 15, arrowY - 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f7dc7a";
        ctx.beginPath();
        ctx.moveTo(tutTarget.x, arrowY + 15);
        ctx.lineTo(tutTarget.x - 11, arrowY);
        ctx.lineTo(tutTarget.x + 11, arrowY);
        ctx.closePath();
        ctx.fill();

        // Floating zone title pill above the arrow
        var label = (ping && ping.label) || tutTarget.title || "Focus Target";
        ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        var tw = ctx.measureText(label).width;
        var bw = tw + 22;
        var bh = 26;
        var bx = tutTarget.x - bw * 0.5;
        var by = arrowY - bh - 6;
        ctx.fillStyle = "rgba(22, 30, 19, 0.92)";
        ctx.strokeStyle = "#f7dc7a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff5cc";
        ctx.fillText(label, tutTarget.x, by + bh * 0.5);
        ctx.restore();
      }
    }

    // Simple Sell Stall awning at Village Market Road
    if (gfx.shadows) {
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.fillRect(1136, 1366, 136, 48);
    }
    ctx.fillStyle = "#6e4928";
    ctx.fillRect(1132, 1362, 136, 46);
    for (var s = 0; s < 6; s++) {
      ctx.fillStyle = s % 2 === 0 ? "#b83c32" : "#f2ead8";
      ctx.fillRect(1134 + s * 22, 1364, 22, 22);
    }
  }

  function drawZoneSelection(st) {
    if (!st.selection || st.selection.type !== "zone") {
      return;
    }
    var z = st.selection.data;
    ctx.strokeStyle = "#f2d16b";
    ctx.lineWidth = 5;
    ctx.strokeRect(z.x - 2, z.y - 2, z.w + 4, z.h + 4);
  }

  DF.Renderer = {
    init: function (canvasEl) {
      canvas = canvasEl;
      ctx = canvas.getContext("2d", { alpha: false });
      buildGrassTufts();
      this.resize();
    },

    resize: function () {
      if (!canvas) {
        return;
      }
      var gfx = DF.State.getGraphicsConfig();
      dpr = Math.min(window.devicePixelRatio || 1, gfx.maxDpr);
      viewWidth = window.innerWidth;
      viewHeight = window.innerHeight;

      canvas.width = Math.max(1, Math.floor(viewWidth * dpr));
      canvas.height = Math.max(1, Math.floor(viewHeight * dpr));
      canvas.style.width = viewWidth + "px";
      canvas.style.height = viewHeight + "px";

      DF.State.markDirty();
    },

    invalidateCache: function () {
      groundCacheMode = null;
      DF.State.markDirty();
    },

    getViewport: function () {
      return { width: viewWidth, height: viewHeight };
    },

    screenToWorld: function (sx, sy) {
      var cam = DF.State.get().camera;
      return {
        x: (sx - viewWidth * 0.5) / cam.zoom + cam.x,
        y: (sy - viewHeight * 0.5) / cam.zoom + cam.y
      };
    },

    worldToScreen: function (wx, wy) {
      var cam = DF.State.get().camera;
      return {
        x: (wx - cam.x) * cam.zoom + viewWidth * 0.5,
        y: (wy - cam.y) * cam.zoom + viewHeight * 0.5
      };
    },

    render: function (now) {
      var st = DF.State.get();
      var gfx = DF.State.getGraphicsConfig();

      var expectedCacheKey = gfx.id + "_" + (DF.Weather ? DF.Weather.getSeasonName() : "Spring");
      if (groundCacheMode !== expectedCacheKey) {
        buildGroundCache(gfx);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Clear letterbox / outside world margin
      ctx.fillStyle = "#2b3a22";
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // Apply camera transform
      var cam = st.camera;
      ctx.save();
      ctx.translate(viewWidth * 0.5, viewHeight * 0.5);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      // 1. Cached static terrain & zones
      ctx.drawImage(groundCache, 0, 0);

      // 2. Interactive crop plots
      drawPlots(st, gfx);

      // 3. Ambient motion (High graphics only)
      if (gfx.ambientMotion) {
        drawAmbientHigh(now);
      }

      // Warm window glow at dusk & night
      var lightInfo = DF.Weather.getLighting();
      if (lightInfo.windowGlow > 0) {
        ctx.fillStyle = "rgba(255, 214, 122, " + (0.75 * lightInfo.windowGlow).toFixed(2) + ")";
        // Farmhouse porch windows
        ctx.fillRect(1040, 446, 44, 10);
        ctx.fillRect(1236, 446, 44, 10);
        // Barn lantern by door
        ctx.fillRect(450, 486, 28, 10);
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(255, 198, 92, " + (0.22 * lightInfo.windowGlow).toFixed(2) + ")";
          ctx.beginPath(); ctx.arc(1062, 460, 36, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(1258, 460, 36, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(464, 496, 32, 0, Math.PI * 2); ctx.fill();
        }
      }

      // 3a. Coop troughs, eggs & sell stall
      drawCoopAndStallDetails(st, gfx);

      // 3b. Farm animals
      drawAnimals(st, gfx);

      // ANCHOR: renderer_world_layers

      // 4. Active zone selection highlight
      drawZoneSelection(st);

      ctx.restore();

      // Natural time-of-day lighting overlay
      var lighting = DF.Weather.getLighting();
      ctx.fillStyle = lighting.tint;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // PHASE10_DAY_WEATHER_FINANCE: Weather overlays
      var w = st.weather;
      if (w && w.raining) {
        ctx.fillStyle = "rgba(42, 62, 82, 0.16)";
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        if (gfx.ambientMotion) {
          ctx.strokeStyle = "rgba(195, 224, 245, 0.42)";
          ctx.lineWidth = 1.2;
          var rt = now * 0.45;
          ctx.beginPath();
          for (var r = 0; r < 65; r++) {
            var rx = ((r * 97 + rt * 0.35) % (viewWidth + 80)) - 40;
            var ry = ((r * 61 + rt) % (viewHeight + 60)) - 30;
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 5, ry + 16);
          }
          ctx.stroke();
        }
      } else if (w && w.frost) {
        ctx.strokeStyle = "rgba(190, 228, 255, 0.38)";
        ctx.lineWidth = 14;
        ctx.strokeRect(0, 0, viewWidth, viewHeight);
      }

      // PHASE11_SEASONS: Seasonal tint & Winter snow
      var renSeason = DF.Weather ? DF.Weather.getSeasonName() : "Spring";
      var renPal = DF.Data.SEASON_CONFIG && DF.Data.SEASON_CONFIG.palettes[renSeason];
      if (renPal && renPal.tint) {
        ctx.fillStyle = renPal.tint;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
      }
      if (renSeason === "Winter" && gfx.ambientMotion) {
        ctx.fillStyle = "rgba(245, 250, 255, 0.7)";
        var stNow = now * 0.06;
        for (var sf = 0; sf < 42; sf++) {
          var sx = (sf * 131 + Math.sin(stNow * 0.02 + sf) * 24 + stNow * 0.4) % viewWidth;
          var sy = (sf * 89 + stNow * 1.1) % viewHeight;
          ctx.beginPath(); ctx.arc(sx < 0 ? sx + viewWidth : sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }

      // ANCHOR: renderer_screen_overlay
    }

    // ANCHOR: renderer_methods
  };
})();