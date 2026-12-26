#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const MARKER = "VISUAL_OVERHAUL_STORYBOOK_V1";

function readNormalized(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  return { text: raw.replace(/\r\n/g, "\n"), eol };
}

function writeWithEol(filePath, text, eol) {
  const out = eol === "\r\n" ? text.replace(/\n/g, "\r\n") : text;
  fs.writeFileSync(filePath, out, "utf8");
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let pos = 0;
  while (true) {
    const idx = haystack.indexOf(needle, pos);
    if (idx === -1) break;
    count++;
    pos = idx + needle.length;
  }
  return count;
}

const VISUALS_JS_CONTENT = `/* ${MARKER} — Dawnfield Farm Storybook Visual & HUD Overhaul */
(function (DF) {
  "use strict";

  var FALLBACK_ZONES = [
    { id: "farmhouse", name: "Grandparents' Farmhouse", x: 1030, y: 290, w: 260, h: 170 },
    { id: "barn", name: "Dairy Barn & Pasture", x: 350, y: 315, w: 460, h: 280 },
    { id: "coop", name: "Hen Coop", x: 1460, y: 315, w: 280, h: 210 },
    { id: "pond", name: "Spring Pond", x: 1820, y: 290, w: 280, h: 220 },
    { id: "silo", name: "Grain Silo", x: 875, y: 495, w: 120, h: 120 },
    { id: "cellar", name: "Root Cellar", x: 875, y: 635, w: 120, h: 90 },
    { id: "rabbit_hutch", name: "Rabbit Hutch", x: 1850, y: 530, w: 240, h: 140 },
    { id: "meadow", name: "Hay Meadow", x: 250, y: 740, w: 440, h: 420 },
    { id: "fields", name: "Main Crop Fields", x: 760, y: 740, w: 840, h: 400 },
    { id: "orchard", name: "Apple & Pear Orchard", x: 1660, y: 740, w: 360, h: 350 },
    { id: "sheep_pen", name: "Sheep & Goat Pen", x: 260, y: 1210, w: 460, h: 270 },
    { id: "apiary", name: "Beehives & Apiary", x: 1340, y: 1200, w: 230, h: 170 },
    { id: "horse_stable", name: "Horse Stable", x: 1620, y: 1200, w: 270, h: 250 },
    { id: "market_road", name: "Village Market Road", x: 1020, y: 1310, w: 300, h: 140 }
  ];

  var SEASON_PALETTES = {
    Spring: {
      base: "#6b8f48", hillA: "#7aa152", hillB: "#5d7e3d", clear: "#86ad5c",
      road: "#c4a77d", roadEdge: "#a68b63", treeA: "#4a7335", treeB: "#638f44",
      flowerA: "#fff6cc", flowerB: "#f2a7b8", pondShallow: "#5ba9b5", pondDeep: "#367b8c",
      meadowTall: "#75a349", meadowStripe: "#82b053", hedge: "#3d612c"
    },
    Summer: {
      base: "#63853c", hillA: "#739645", hillB: "#547332", clear: "#85a64e",
      road: "#ccb082", roadEdge: "#ab8e62", treeA: "#3d6629", treeB: "#568238",
      flowerA: "#ffe066", flowerB: "#f79c4c", pondShallow: "#4fa3b8", pondDeep: "#2c6d85",
      meadowTall: "#7ea140", meadowStripe: "#90b048", hedge: "#345724"
    },
    Autumn: {
      base: "#8a7f42", hillA: "#9e8b48", hillB: "#736b38", clear: "#b09950",
      road: "#b8966b", roadEdge: "#967751", treeA: "#a8562b", treeB: "#c98732",
      flowerA: "#f09d3e", flowerB: "#d95b38", pondShallow: "#568f9c", pondDeep: "#356473",
      meadowTall: "#a89444", meadowStripe: "#ba9f4d", hedge: "#6e4e2a"
    },
    Winter: {
      base: "#b8c9ce", hillA: "#cddbe0", hillB: "#9fb5bd", clear: "#dde8ec",
      road: "#9c9487", roadEdge: "#827c72", treeA: "#58736b", treeB: "#78948b",
      flowerA: "#eef6fa", flowerB: "#c5dbe6", pondShallow: "#77a8ba", pondDeep: "#4d7d94",
      meadowTall: "#a9bcc2", meadowStripe: "#c2d3d9", hedge: "#5c706b"
    }
  };

  var TOOL_ICONS = {
    pan: "✋",
    plough: "⛏",
    compost: "🌿",
    sow: "🌱",
    water: "💧",
    weed: "✂",
    protect: "🛡",
    harvest: "🌾"
  };

  var vState = {
    canvas: null,
    ctx: null,
    terrainCanvas: null,
    terrainKey: "",
    worldW: 2400,
    worldH: 1650,
    origRenderer: {},
    ambientSeeds: [],
    smokePuffs: [],
    lastNow: 0,
    initialized: false
  };

  function seededRand(seed) {
    var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function getSeason() {
    if (DF.Weather && DF.Weather.getSeasonName) return DF.Weather.getSeasonName();
    return "Spring";
  }

  function getGfx() {
    if (DF.State && DF.State.getGraphicsConfig) return DF.State.getGraphicsConfig();
    var low = document.body.classList.contains("gfx-low");
    return {
      shadows: !low,
      ambientMotion: !low,
      particles: !low,
      smoothCamera: !low
    };
  }

  function getZonesList() {
    var src = DF.Data && DF.Data.ZONES;
    var out = [];
    if (Array.isArray(src) && src.length > 0) {
      for (var i = 0; i < src.length; i++) out.push(src[i]);
    } else if (src && typeof src === "object") {
      var keys = Object.keys(src);
      for (var k = 0; k < keys.length; k++) {
        var z = src[keys[k]];
        if (z && typeof z === "object") {
          out.push(Object.assign({ id: keys[k] }, z));
        }
      }
    }
    if (out.length === 0) return FALLBACK_ZONES;
    return out;
  }

  function findZone(zones, id) {
    for (var i = 0; i < zones.length; i++) {
      if (zones[i].id === id) return zones[i];
    }
    for (var j = 0; j < FALLBACK_ZONES.length; j++) {
      if (FALLBACK_ZONES[j].id === id) return FALLBACK_ZONES[j];
    }
    return null;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function detectWorldBounds(zones) {
    var w = (DF.Data && DF.Data.WORLD && DF.Data.WORLD.width) || DF.Data.WORLD_WIDTH || 2350;
    var h = (DF.Data && DF.Data.WORLD && DF.Data.WORLD.height) || DF.Data.WORLD_HEIGHT || 1620;
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];
      if (z.x + z.w + 180 > w) w = z.x + z.w + 180;
      if (z.y + z.h + 180 > h) h = z.y + z.h + 180;
    }
    vState.worldW = Math.ceil(w);
    vState.worldH = Math.ceil(h);
  }

  // ---------- 1. ORGANIC VALLEY TERRAIN CACHE ----------

  function drawFenceRect(ctx, x, y, w, h, gateSide) {
    ctx.save();
    var step = 28;
    var gapStart = 0.42;
    var gapEnd = 0.58;

    function drawRun(x1, y1, x2, y2, hasGate) {
      var dist = Math.hypot(x2 - x1, y2 - y1);
      var posts = Math.max(2, Math.round(dist / step));
      // Rails
      ctx.strokeStyle = "#7a5230";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      for (var p = 0; p < posts; p++) {
        var t0 = p / posts;
        var t1 = (p + 1) / posts;
        if (hasGate && t0 >= gapStart && t1 <= gapEnd) continue;
        var ax = x1 + (x2 - x1) * t0;
        var ay = y1 + (y2 - y1) * t0;
        var bx = x1 + (x2 - x1) * t1;
        var by = y1 + (y2 - y1) * t1;
        ctx.beginPath(); ctx.moveTo(ax, ay - 3); ctx.lineTo(bx, by - 3); ctx.stroke();
        ctx.strokeStyle = "#9c6d42";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ax, ay - 8); ctx.lineTo(bx, by - 8); ctx.stroke();
        ctx.strokeStyle = "#7a5230";
        ctx.lineWidth = 3.2;
      }
      // Posts
      for (var q = 0; q <= posts; q++) {
        var t = q / posts;
        if (hasGate && t > gapStart + 0.02 && t < gapEnd - 0.02) continue;
        var px = x1 + (x2 - x1) * t;
        var py = y1 + (y2 - y1) * t;
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath(); ctx.ellipse(px + 2, py + 2, 4.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#613e20";
        ctx.fillRect(px - 2.6, py - 11, 5.2, 12);
        ctx.fillStyle = "#b08052";
        ctx.fillRect(px - 2.2, py - 11, 4.4, 2.5);
      }
    }

    drawRun(x, y, x + w, y, gateSide === "top");
    drawRun(x + w, y, x + w, y + h, gateSide === "right");
    drawRun(x, y + h, x + w, y + h, gateSide === "bottom");
    drawRun(x, y, x, y + h, gateSide === "left");
    ctx.restore();
  }

  function drawWindingPath(ctx, points, width, pal) {
    if (points.length < 2) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Soft outer sandy shoulder
    ctx.strokeStyle = pal.roadEdge;
    ctx.lineWidth = width + 10;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();

    // Inner warm dirt path
    ctx.strokeStyle = pal.road;
    ctx.lineWidth = width;
    ctx.stroke();

    // Subtle wagon ruts
    ctx.strokeStyle = "rgba(110, 82, 50, 0.22)";
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function buildTerrainCache(st, zones) {
    var season = getSeason();
    var pal = SEASON_PALETTES[season] || SEASON_PALETTES.Spring;
    detectWorldBounds(zones);

    if (!vState.terrainCanvas) {
      vState.terrainCanvas = document.createElement("canvas");
    }
    var c = vState.terrainCanvas;
    c.width = vState.worldW;
    c.height = vState.worldH;
    var tctx = c.getContext("2d");

    // Base valley turf
    tctx.fillStyle = pal.base;
    tctx.fillRect(0, 0, c.width, c.height);

    // Soft organic meadow contours & sunlit clearings
    for (var h = 0; h < 26; h++) {
      var hx = seededRand(h * 11 + 1) * c.width;
      var hy = seededRand(h * 11 + 2) * c.height;
      var rx = 140 + seededRand(h * 11 + 3) * 260;
      var ry = 80 + seededRand(h * 11 + 4) * 170;
      tctx.fillStyle = h % 3 === 0 ? pal.clear : h % 2 === 0 ? pal.hillA : pal.hillB;
      tctx.globalAlpha = 0.34;
      tctx.beginPath();
      tctx.ellipse(hx, hy, rx, ry, seededRand(h * 11 + 5) * Math.PI, 0, Math.PI * 2);
      tctx.fill();
    }
    tctx.globalAlpha = 1;

    // Winding farm paths connecting key zones
    var fh = findZone(zones, "farmhouse");
    var barn = findZone(zones, "barn");
    var coop = findZone(zones, "coop");
    var fields = findZone(zones, "fields");
    var mktRoad = findZone(zones, "market_road");
    var orchard = findZone(zones, "orchard");
    var stable = findZone(zones, "horse_stable");
    var sheep = findZone(zones, "sheep_pen");

    var hubX = fh ? fh.x + fh.w * 0.5 : 1160;
    var hubY = fh ? fh.y + fh.h + 48 : 500;

    drawWindingPath(tctx, [
      [hubX, hubY - 40],
      [hubX - 14, hubY + 140],
      [hubX + 18, fields ? fields.y - 34 : 700]
    ], 44, pal);

    // East-West farm lane across north yard
    drawWindingPath(tctx, [
      [barn ? barn.x + barn.w - 30 : 760, hubY + 18],
      [hubX, hubY + 8],
      [coop ? coop.x + 60 : 1540, hubY + 24],
      [1820, hubY + 34]
    ], 36, pal);

    // South road to Village Market & Stable/Sheep
    var southY = fields ? fields.y + fields.h + 52 : 1190;
    drawWindingPath(tctx, [
      [hubX - 24, fields ? fields.y + fields.h + 10 : 1140],
      [mktRoad ? mktRoad.x + mktRoad.w * 0.5 : 1170, mktRoad ? mktRoad.y + 70 : 1380],
      [mktRoad ? mktRoad.x + mktRoad.w * 0.5 : 1170, c.height]
    ], 48, pal);

    drawWindingPath(tctx, [
      [sheep ? sheep.x + sheep.w : 720, southY + 30],
      [mktRoad ? mktRoad.x + mktRoad.w * 0.5 : 1170, southY + 38],
      [stable ? stable.x + 40 : 1650, southY + 32]
    ], 30, pal);

    if (orchard) {
      drawWindingPath(tctx, [
        [coop ? coop.x + 80 : 1560, hubY + 30],
        [orchard.x - 24, orchard.y + 70]
      ], 26, pal);
    }

    // Cobblestone apron at Village Market Road
    if (mktRoad) {
      tctx.save();
      tctx.fillStyle = "#8a8274";
      roundRectPath(tctx, mktRoad.x + 12, mktRoad.y + 20, mktRoad.w - 24, mktRoad.h - 24, 18);
      tctx.fill();
      tctx.fillStyle = "#9c9486";
      for (var cs = 0; cs < 26; cs++) {
        var cx = mktRoad.x + 24 + seededRand(cs * 7 + 1) * (mktRoad.w - 58);
        var cy = mktRoad.y + 30 + seededRand(cs * 7 + 2) * (mktRoad.h - 46);
        roundRectPath(tctx, cx, cy, 16, 9, 4);
        tctx.fill();
      }
      tctx.restore();
    }

    // Stepping stones at Farmhouse porch
    if (fh) {
      tctx.fillStyle = "#a69f92";
      for (var ss = 0; ss < 4; ss++) {
        tctx.beginPath();
        tctx.ellipse(fh.x + fh.w * 0.5 + (ss % 2 ? -6 : 6), fh.y + fh.h + 10 + ss * 16, 13, 6.5, 0, 0, Math.PI * 2);
        tctx.fill();
      }
    }

    // Scattered grass tufts, clover, mossy rocks & wildflowers
    for (var g = 0; g < 180; g++) {
      var gx = 60 + seededRand(g * 17 + 1) * (c.width - 120);
      var gy = 60 + seededRand(g * 17 + 2) * (c.height - 120);
      if (g % 9 === 0) {
        // Mossy pebble
        tctx.fillStyle = "#7e857c";
        tctx.beginPath(); tctx.ellipse(gx, gy, 7, 4.5, 0.2, 0, Math.PI * 2); tctx.fill();
        tctx.fillStyle = "#969e94";
        tctx.beginPath(); tctx.ellipse(gx - 1.5, gy - 1, 3.5, 2, 0, 0, Math.PI * 2); tctx.fill();
      } else if (g % 5 === 0) {
        // Wildflower cluster
        tctx.fillStyle = g % 2 === 0 ? pal.flowerA : pal.flowerB;
        tctx.beginPath(); tctx.arc(gx, gy, 2.6, 0, Math.PI * 2); tctx.fill();
        tctx.beginPath(); tctx.arc(gx + 5, gy + 2, 2.2, 0, Math.PI * 2); tctx.fill();
        tctx.beginPath(); tctx.arc(gx - 4, gy + 3, 2, 0, Math.PI * 2); tctx.fill();
      } else {
        // Grass blades
        tctx.strokeStyle = "rgba(42, 66, 26, 0.35)";
        tctx.lineWidth = 1.6;
        tctx.beginPath();
        tctx.moveTo(gx, gy); tctx.lineTo(gx - 3, gy - 7);
        tctx.moveTo(gx + 2, gy); tctx.lineTo(gx + 4, gy - 8);
        tctx.stroke();
      }
    }

    // Perimeter valley hedgerow & cozy border trees
    for (var tx = 30; tx < c.width; tx += 74) {
      drawBorderTree(tctx, tx + seededRand(tx) * 18, 46 + seededRand(tx + 5) * 28, pal, tx);
      if (Math.abs(tx - (mktRoad ? mktRoad.x + mktRoad.w * 0.5 : 1170)) > 190) {
        drawBorderTree(tctx, tx + seededRand(tx + 9) * 16, c.height - 48, pal, tx + 3);
      }
    }
    for (var ty = 120; ty < c.height - 100; ty += 84) {
      drawBorderTree(tctx, 54 + seededRand(ty) * 22, ty, pal, ty + 11);
      drawBorderTree(tctx, c.width - 54 - seededRand(ty + 2) * 22, ty, pal, ty + 19);
    }

    // Soft pasture tints & wooden post-and-rail fences for fenced zones
    var fenceZones = [
      { id: "barn", gate: "right", tint: "rgba(116, 156, 68, 0.25)" },
      { id: "coop", gate: "bottom", tint: "rgba(158, 138, 86, 0.2)" },
      { id: "meadow", gate: "right", tint: null },
      { id: "fields", gate: "top", tint: "rgba(110, 82, 48, 0.16)" },
      { id: "orchard", gate: "left", tint: "rgba(104, 146, 60, 0.18)" },
      { id: "sheep_pen", gate: "right", tint: "rgba(122, 158, 72, 0.24)" },
      { id: "rabbit_hutch", gate: "left", tint: "rgba(120, 166, 78, 0.22)" },
      { id: "horse_stable", gate: "left", tint: "rgba(148, 124, 78, 0.22)" }
    ];
    for (var f = 0; f < fenceZones.length; f++) {
      var fz = findZone(zones, fenceZones[f].id);
      if (!fz) continue;
      if (fenceZones[f].tint) {
        tctx.fillStyle = fenceZones[f].tint;
        roundRectPath(tctx, fz.x + 4, fz.y + 4, fz.w - 8, fz.h - 8, 14);
        tctx.fill();
      }
      drawFenceRect(tctx, fz.x, fz.y, fz.w, fz.h, fenceZones[f].gate);
    }

    vState.terrainKey = season;
  }

  function drawBorderTree(ctx, x, y, pal, seed) {
    var r = 24 + seededRand(seed + 1) * 14;
    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.beginPath(); ctx.ellipse(x + 5, y + r * 0.65, r * 0.85, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5c3f26";
    ctx.fillRect(x - 4, y + 4, 8, r * 0.65);
    ctx.fillStyle = pal.treeA;
    ctx.beginPath(); ctx.arc(x - r * 0.3, y, r * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.32, y + 2, r * 0.68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.treeB;
    ctx.beginPath(); ctx.arc(x, y - r * 0.26, r * 0.78, 0, Math.PI * 2); ctx.fill();
  }

  // ---------- 2. WOODEN SIGNPOSTS & 2.5D STORYBOOK BUILDINGS ----------

  function drawWoodenSignpost(ctx, x, y, text) {
    ctx.save();
    ctx.font = "bold 11.5px system-ui, -apple-system, sans-serif";
    var tw = Math.min(175, ctx.measureText(text).width + 18);
    var bh = 20;
    var sx = x;
    var sy = y;
    // Wooden post
    ctx.fillStyle = "#59391e";
    ctx.fillRect(sx + 10, sy + bh - 2, 4, 10);
    // Plaque shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    roundRectPath(ctx, sx + 2, sy + 2, tw, bh, 5);
    ctx.fill();
    // Timber plaque
    ctx.fillStyle = "#7a512c";
    roundRectPath(ctx, sx, sy, tw, bh, 5);
    ctx.fill();
    ctx.strokeStyle = "#472c14";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Brass nails
    ctx.fillStyle = "#e6c36c";
    ctx.beginPath(); ctx.arc(sx + 5, sy + bh * 0.5, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + tw - 5, sy + bh * 0.5, 1.4, 0, Math.PI * 2); ctx.fill();
    // Engraved cream label
    ctx.fillStyle = "#fdf4dc";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, sx + 10, sy + bh * 0.5 + 0.5, tw - 20);
    ctx.restore();
  }

  function drawUnbuiltPlot(ctx, z, label) {
    ctx.save();
    ctx.strokeStyle = "rgba(240, 214, 146, 0.72)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    roundRectPath(ctx, z.x + 22, z.y + 22, z.w - 44, z.h - 44, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    // Corner stakes
    var pts = [
      [z.x + 24, z.y + 24], [z.x + z.w - 24, z.y + 24],
      [z.x + 24, z.y + z.h - 24], [z.x + z.w - 24, z.y + z.h - 24]
    ];
    for (var i = 0; i < pts.length; i++) {
      ctx.fillStyle = "#8a5c32";
      ctx.fillRect(pts[i][0] - 2.5, pts[i][1] - 10, 5, 13);
      ctx.fillStyle = "#e7c05b";
      ctx.fillRect(pts[i][0] - 2.5, pts[i][1] - 10, 5, 3);
    }
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillStyle = "#fff4d1";
    ctx.textAlign = "center";
    ctx.fillText("Tap to Build " + label, z.x + z.w * 0.5, z.y + z.h * 0.5);
    ctx.restore();
  }

  function drawFarmhouse(ctx, z, st, gfx, isEvening, nowS) {
    var repaired = !!(st.upgrades && st.upgrades.farmhouseRepaired);
    var bx = z.x + 36;
    var by = z.y + 26;
    var bw = z.w - 72;
    var bh = z.h - 54;

    if (gfx.shadows) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
      roundRectPath(ctx, bx + 10, by + 14, bw + 6, bh + 18, 10);
      ctx.fill();
    }

    // Wrap-around wooden porch
    ctx.fillStyle = repaired ? "#9e7044" : "#7d6044";
    roundRectPath(ctx, bx - 8, by + bh - 12, bw + 16, 26, 5);
    ctx.fill();
    ctx.strokeStyle = "#54371d";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Cream clapboard walls
    ctx.fillStyle = repaired ? "#f5ebd4" : "#d9cdb4";
    ctx.fillRect(bx, by + 26, bw, bh - 26);
    ctx.strokeStyle = "#877558";
    ctx.strokeRect(bx, by + 26, bw, bh - 26);

    // Pitched roof (weathered slate/moss vs warm restored terracotta)
    ctx.fillStyle = repaired ? "#a84432" : "#6b6359";
    ctx.beginPath();
    ctx.moveTo(bx - 12, by + 34);
    ctx.lineTo(bx + bw * 0.5, by - 14);
    ctx.lineTo(bx + bw + 12, by + 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = repaired ? "#6e291d" : "#45403a";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Moss patches if not yet repaired
    if (!repaired) {
      ctx.fillStyle = "rgba(92, 128, 62, 0.65)";
      ctx.beginPath(); ctx.ellipse(bx + bw * 0.34, by + 16, 18, 8, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + bw * 0.68, by + 22, 14, 6, 0.2, 0, Math.PI * 2); ctx.fill();
    }

    // Stone chimney + gentle smoke puffs
    var chX = bx + bw - 34;
    var chY = by - 8;
    ctx.fillStyle = "#857d73";
    ctx.fillRect(chX, chY, 16, 28);
    ctx.strokeStyle = "#4d4842";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(chX, chY, 16, 28);

    if (gfx.particles) {
      for (var sm = 0; sm < 3; sm++) {
        var ph = (nowS * 0.45 + sm * 0.33) % 1;
        var sx = chX + 8 + Math.sin(ph * 4 + sm) * 10 + ph * 12;
        var sy = chY - 6 - ph * 38;
        ctx.fillStyle = "rgba(245, 242, 235, " + ((1 - ph) * 0.42).toFixed(2) + ")";
        ctx.beginPath(); ctx.arc(sx, sy, 5 + ph * 9, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Front door & glowing shuttered windows
    ctx.fillStyle = repaired ? "#6b3f22" : "#5c4330";
    roundRectPath(ctx, bx + bw * 0.5 - 12, by + bh - 34, 24, 34, 4);
    ctx.fill();
    ctx.fillStyle = "#e8c460";
    ctx.beginPath(); ctx.arc(bx + bw * 0.5 + 7, by + bh - 16, 2.2, 0, Math.PI * 2); ctx.fill();

    var winXs = [bx + 22, bx + bw - 48];
    for (var wi = 0; wi < winXs.length; wi++) {
      var wx = winXs[wi];
      var wy = by + bh - 44;
      // Shutters
      ctx.fillStyle = repaired ? "#476e42" : "#5e6357";
      ctx.fillRect(wx - 5, wy, 5, 22);
      ctx.fillRect(wx + 26, wy, 5, 22);
      // Glass
      ctx.fillStyle = isEvening ? "#ffe184" : "#89b5c9";
      ctx.fillRect(wx, wy, 26, 22);
      ctx.strokeStyle = "#f7f1e3";
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, wy, 26, 22);
      // Flowerbox
      ctx.fillStyle = "#7a4e28";
      ctx.fillRect(wx - 2, wy + 22, 30, 6);
      if (repaired) {
        ctx.fillStyle = "#e85d75";
        ctx.beginPath(); ctx.arc(wx + 5, wy + 22, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f7d459";
        ctx.beginPath(); ctx.arc(wx + 13, wy + 21, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e85d75";
        ctx.beginPath(); ctx.arc(wx + 21, wy + 22, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawDairyBarn(ctx, z, st, gfx, isEvening) {
    var bx = z.x + 22;
    var by = z.y + 18;
    var bw = Math.min(200, z.w * 0.46);
    var bh = 114;

    if (gfx.shadows) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
      roundRectPath(ctx, bx + 10, by + 16, bw + 8, bh + 6, 8);
      ctx.fill();
    }

    // Red timber barn body
    ctx.fillStyle = "#94352b";
    ctx.fillRect(bx, by + 34, bw, bh - 34);
    ctx.strokeStyle = "#5c1f18";
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by + 34, bw, bh - 34);

    // Classic gambrel roof
    ctx.fillStyle = "#61251e";
    ctx.beginPath();
    ctx.moveTo(bx - 10, by + 38);
    ctx.lineTo(bx + bw * 0.22, by + 4);
    ctx.lineTo(bx + bw * 0.5, by - 12);
    ctx.lineTo(bx + bw * 0.78, by + 4);
    ctx.lineTo(bx + bw + 10, by + 38);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f4efe2";
    ctx.lineWidth = 3;
    ctx.stroke();

    // White X-braced double barn doors
    var dx = bx + bw * 0.5 - 26;
    var dy = by + bh - 46;
    ctx.fillStyle = "#6e251d";
    ctx.fillRect(dx, dy, 52, 46);
    ctx.strokeStyle = "#f4efe2";
    ctx.lineWidth = 3;
    ctx.strokeRect(dx, dy, 52, 46);
    ctx.beginPath();
    ctx.moveTo(dx + 26, dy); ctx.lineTo(dx + 26, dy + 46);
    ctx.moveTo(dx, dy); ctx.lineTo(dx + 52, dy + 46);
    ctx.moveTo(dx + 52, dy); ctx.lineTo(dx, dy + 46);
    ctx.stroke();

    // Hayloft window
    ctx.fillStyle = isEvening ? "#ffe184" : "#3b2019";
    ctx.fillRect(bx + bw * 0.5 - 12, by + 12, 24, 18);
    ctx.strokeStyle = "#f4efe2";
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + bw * 0.5 - 12, by + 12, 24, 18);

    // Stacked Hay Bales beside barn reflecting actual inventory
    var bales = Math.min(8, Math.floor((st.inventory && st.inventory.hayBales) || 0));
    for (var b = 0; b < bales; b++) {
      var col = b % 4;
      var row = Math.floor(b / 4);
      var hx = bx + 14 + col * 24;
      var hy = by + bh + 18 - row * 12;
      ctx.fillStyle = "#d9b452";
      ctx.beginPath(); ctx.ellipse(hx, hy, 11, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#8a6823";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawGrainSilo(ctx, z, gfx) {
    var cx = z.x + z.w * 0.5;
    var cy = z.y + z.h * 0.55;
    var r = Math.min(34, z.w * 0.34);

    if (gfx.shadows) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
      ctx.beginPath(); ctx.ellipse(cx + 12, cy + 16, r * 1.05, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Cylindrical shaded tower
    var g = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    g.addColorStop(0, "#7c878c");
    g.addColorStop(0.42, "#cfd7db");
    g.addColorStop(1, "#626d73");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - 42, r * 2, 54);
    ctx.beginPath(); ctx.ellipse(cx, cy + 12, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();

    // Ribbed rings
    ctx.strokeStyle = "rgba(55, 65, 70, 0.45)";
    ctx.lineWidth = 1.5;
    for (var ry = -28; ry <= 4; ry += 11) {
      ctx.beginPath(); ctx.ellipse(cx, cy + ry, r, r * 0.34, 0, 0, Math.PI); ctx.stroke();
    }
    // Metallic dome cap
    var dg = ctx.createRadialGradient(cx - 8, cy - 54, 4, cx, cy - 42, r * 1.1);
    dg.addColorStop(0, "#edf2f5");
    dg.addColorStop(1, "#6b7880");
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.arc(cx, cy - 40, r, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#4c575c";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Vertical ladder
    ctx.strokeStyle = "#4d3826";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + r - 8, cy - 36); ctx.lineTo(cx + r - 8, cy + 12);
    ctx.moveTo(cx + r - 2, cy - 36); ctx.lineTo(cx + r - 2, cy + 12);
    ctx.stroke();
  }

  function drawRootCellar(ctx, z, gfx) {
    var cx = z.x + z.w * 0.5;
    var cy = z.y + z.h * 0.55;
    if (gfx.shadows) {
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.beginPath(); ctx.ellipse(cx + 4, cy + 16, 46, 18, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Turf-covered mound
    ctx.fillStyle = "#5b7d3b";
    ctx.beginPath(); ctx.ellipse(cx, cy, 44, 28, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#445e2c";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Arched stone facade & heavy timber door
    ctx.fillStyle = "#8a857c";
    ctx.beginPath(); ctx.arc(cx, cy + 4, 22, Math.PI, 0); ctx.lineTo(cx + 22, cy + 14); ctx.lineTo(cx - 22, cy + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#6e4624";
    ctx.beginPath(); ctx.arc(cx, cy + 4, 15, Math.PI, 0); ctx.lineTo(cx + 15, cy + 14); ctx.lineTo(cx - 15, cy + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e6c465";
    ctx.beginPath(); ctx.arc(cx + 8, cy + 6, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  function drawHenCoop(ctx, z, st, gfx) {
    var bx = z.x + 28;
    var by = z.y + 24;
    var bw = 112;
    var bh = 64;
    if (gfx.shadows) {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      roundRectPath(ctx, bx + 8, by + 16, bw + 4, bh + 8, 6);
      ctx.fill();
    }
    // Stilts
    ctx.fillStyle = "#593b21";
    ctx.fillRect(bx + 8, by + bh - 4, 6, 16);
    ctx.fillRect(bx + bw - 14, by + bh - 4, 6, 16);
    // Warm timber clapboard body
    ctx.fillStyle = "#c99557";
    ctx.fillRect(bx, by + 16, bw, bh - 16);
    ctx.strokeStyle = "#6e4823";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, by + 16, bw, bh - 16);
    // Sloped corrugated roof
    ctx.fillStyle = "#7a3b2e";
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + 22);
    ctx.lineTo(bx + bw * 0.5, by - 6);
    ctx.lineTo(bx + bw + 8, by + 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#4d231a";
    ctx.stroke();

    // Slatted chicken ramp
    ctx.fillStyle = "#b07f46";
    ctx.beginPath();
    ctx.moveTo(bx + 42, by + bh);
    ctx.lineTo(bx + 64, by + bh);
    ctx.lineTo(bx + 72, by + bh + 24);
    ctx.lineTo(bx + 34, by + bh + 24);
    ctx.closePath();
    ctx.fill();

    // Side nesting box + visible eggs cue
    ctx.fillStyle = "#b58246";
    ctx.fillRect(bx + bw, by + 34, 24, 22);
    ctx.strokeRect(bx + bw, by + 34, 24, 22);
    var coopEggs = (st.coop && (st.coop.eggs || st.coop.pendingEggs || st.coop.uncollectedEggs)) || 0;
    if (coopEggs > 0) {
      ctx.fillStyle = "#faf3e3";
      for (var e = 0; e < Math.min(4, coopEggs); e++) {
        ctx.beginPath(); ctx.ellipse(bx + bw + 7 + (e % 2) * 9, by + 43 + Math.floor(e / 2) * 6, 3.8, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawSpringPond(ctx, z, st, gfx, pal, nowS) {
    var cx = z.x + z.w * 0.5;
    var cy = z.y + z.h * 0.54;
    var rx = z.w * 0.44;
    var ry = z.h * 0.4;

    // Sandy pebble bank
    ctx.fillStyle = "#c9b389";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 10, ry + 8, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Organic shallow & deep teal water
    ctx.fillStyle = pal.pondShallow;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.pondDeep;
    ctx.beginPath();
    ctx.ellipse(cx + 8, cy + 5, rx * 0.72, ry * 0.68, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Gentle shimmer lines (High graphics)
    if (gfx.ambientMotion) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1.6;
      for (var w = 0; w < 4; w++) {
        var shX = cx - 40 + w * 26 + Math.sin(nowS * 1.8 + w) * 6;
        var shY = cy - 18 + (w % 2) * 28;
        ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(shX + 18, shY); ctx.stroke();
      }
    }

    // Lily pads & pink lotus
    var pads = [[cx - 46, cy + 20], [cx + 42, cy - 22], [cx + 26, cy + 32]];
    for (var p = 0; p < pads.length; p++) {
      ctx.fillStyle = "#4f8c42";
      ctx.beginPath(); ctx.arc(pads[p][0], pads[p][1], 9, 0.3, Math.PI * 2 - 0.3); ctx.lineTo(pads[p][0], pads[p][1]); ctx.closePath(); ctx.fill();
      if (p === 0) {
        ctx.fillStyle = "#f7a8be";
        ctx.beginPath(); ctx.arc(pads[p][0] - 1, pads[p][1] - 2, 4, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Cattail reeds on edge
    var reeds = [[cx - rx + 10, cy - 16], [cx + rx - 14, cy + 16]];
    for (var r = 0; r < reeds.length; r++) {
      ctx.strokeStyle = "#486e30";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(reeds[r][0], reeds[r][1] + 10); ctx.lineTo(reeds[r][0] - 4, reeds[r][1] - 12); ctx.stroke();
      ctx.fillStyle = "#6e4324";
      ctx.fillRect(reeds[r][0] - 6, reeds[r][1] - 12, 4, 9);
    }

    // Plank dock + Duck Shelter if built
    if (st.pond && st.pond.shelterBuilt) {
      var dx = z.x + 18;
      var dy = z.y + 18;
      ctx.fillStyle = "#9e7246";
      ctx.fillRect(dx + 22, dy + 44, 46, 16);
      ctx.fillStyle = "#5c8c7c";
      ctx.fillRect(dx, dy + 14, 52, 34);
      ctx.fillStyle = "#7a442e";
      ctx.beginPath(); ctx.moveTo(dx - 5, dy + 16); ctx.lineTo(dx + 26, dy); ctx.lineTo(dx + 57, dy + 16); ctx.closePath(); ctx.fill();
    }
  }

  function drawHabitatDioramas(ctx, zones, st, gfx, nowS) {
    // Rabbit Hutch
    var hutchZ = findZone(zones, "rabbit_hutch");
    if (hutchZ) {
      if (st.hutch && st.hutch.built) {
        var hx = hutchZ.x + 28, hy = hutchZ.y + 22;
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0,0,0,0.2)";
          ctx.fillRect(hx + 6, hy + 14, 86, 44);
        }
        ctx.fillStyle = "#b87a44";
        ctx.fillRect(hx, hy + 10, 82, 40);
        ctx.fillStyle = "#40382e";
        ctx.fillRect(hx + 8, hy + 18, 30, 24);
        ctx.fillRect(hx + 44, hy + 18, 30, 24);
        ctx.fillStyle = "#7a442a";
        ctx.fillRect(hx - 6, hy + 4, 94, 10);
      } else {
        drawUnbuiltPlot(ctx, hutchZ, "Rabbit Hutch");
      }
    }

    // Sheep & Goat Pen
    var sheepZ = findZone(zones, "sheep_pen");
    if (sheepZ) {
      if (st.sheepPen && st.sheepPen.built) {
        var sx = sheepZ.x + 24, sy = sheepZ.y + 20;
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.fillRect(sx + 8, sy + 14, 134, 62);
        }
        ctx.fillStyle = "#8f8a80";
        ctx.fillRect(sx, sy + 18, 128, 52);
        ctx.fillStyle = "#6e4e32";
        ctx.fillRect(sx - 6, sy + 8, 140, 16);
      } else {
        drawUnbuiltPlot(ctx, sheepZ, "Sheep & Goat Pen");
      }
    }

    // Apiary & Beehives
    var apiZ = findZone(zones, "apiary");
    if (apiZ) {
      if (st.apiary && st.apiary.built) {
        var cx = apiZ.x + apiZ.w * 0.5;
        var cy = apiZ.y + apiZ.h * 0.5;
        // Pollination halo
        ctx.save();
        ctx.strokeStyle = "rgba(245, 212, 92, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(cx, cy, 115, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Lavender bushes
        for (var lv = 0; lv < 6; lv++) {
          ctx.fillStyle = "#8c6bb5";
          ctx.beginPath(); ctx.arc(apiZ.x + 28 + lv * 34, apiZ.y + apiZ.h - 24, 9, 0, Math.PI * 2); ctx.fill();
        }
        // Tiered white Langstroth hives
        var hives = Math.max(1, Math.min(4, st.apiary.hives || 1));
        var honeyReady = !!(st.apiary.honeyReady || (st.apiary.pendingHoney && st.apiary.pendingHoney > 0));
        for (var hv = 0; hv < hives; hv++) {
          var hvx = apiZ.x + 36 + hv * 46;
          var hvy = apiZ.y + 52;
          if (gfx.shadows) {
            ctx.fillStyle = "rgba(0,0,0,0.2)";
            ctx.fillRect(hvx + 4, hvy + 26, 30, 8);
          }
          ctx.fillStyle = "#f5f0e1";
          ctx.fillRect(hvx, hvy, 28, 28);
          ctx.strokeStyle = "#b8ad94";
          ctx.strokeRect(hvx, hvy, 28, 28);
          ctx.fillStyle = "#c98b44";
          ctx.fillRect(hvx - 3, hvy - 5, 34, 7);
          if (honeyReady) {
            ctx.fillStyle = "#f2b830";
            ctx.beginPath(); ctx.arc(hvx + 14, hvy + 14, 4.5, 0, Math.PI * 2); ctx.fill();
          }
        }
        // Orbiting bees (High mode, non-Winter)
        if (gfx.ambientMotion && getSeason() !== "Winter") {
          for (var be = 0; be < hives * 2; be++) {
            var ang = nowS * 2.2 + be * 1.4;
            var bx = cx + Math.cos(ang) * (42 + (be % 3) * 20);
            var by = cy + Math.sin(ang * 1.3) * (26 + (be % 2) * 14);
            ctx.fillStyle = "#f7d44a";
            ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else {
        drawUnbuiltPlot(ctx, apiZ, "Beehives & Apiary");
      }
    }

    // Horse Stable
    var stbZ = findZone(zones, "horse_stable");
    if (stbZ) {
      if (st.stable && st.stable.built) {
        var tx = stbZ.x + 24, ty = stbZ.y + 20;
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.fillRect(tx + 8, ty + 16, 132, 72);
        }
        ctx.fillStyle = "#8a5330";
        ctx.fillRect(tx, ty + 22, 126, 60);
        ctx.fillStyle = "#5c331c";
        ctx.beginPath(); ctx.moveTo(tx - 8, ty + 24); ctx.lineTo(tx + 63, ty - 6); ctx.lineTo(tx + 134, ty + 24); ctx.closePath(); ctx.fill();
        // Dutch stall door
        ctx.fillStyle = "#4d2a16";
        ctx.fillRect(tx + 44, ty + 40, 36, 42);
        ctx.strokeStyle = "#d4a66a";
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 44, ty + 40, 36, 42);
        // Parked Market Cart if hitched
        if (st.stable.cartHitched) {
          ctx.fillStyle = "#9c6633";
          ctx.fillRect(tx + 144, ty + 52, 44, 22);
          ctx.fillStyle = "#3b2414";
          ctx.beginPath(); ctx.arc(tx + 154, ty + 76, 8, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(tx + 178, ty + 76, 8, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        drawUnbuiltPlot(ctx, stbZ, "Horse Stable");
      }
    }

    // Mini Striped Awning Stall at Village Market Road
    var mkZ = findZone(zones, "market_road");
    if (mkZ) {
      var mx = mkZ.x + mkZ.w * 0.5 - 52;
      var my = mkZ.y + 26;
      ctx.fillStyle = "#7a4e28";
      ctx.fillRect(mx, my + 24, 104, 22);
      for (var s = 0; s < 6; s++) {
        ctx.fillStyle = s % 2 === 0 ? "#b83b2f" : "#f5ecdb";
        ctx.fillRect(mx - 4 + s * 18.6, my + 4, 18.6, 20);
      }
    }
  }

  // ---------- 3. TACTILE FIELDS, CROPS, ORCHARD & HAY MEADOW ----------

  function drawHayMeadow(ctx, z, st, gfx, pal, nowS) {
    if (!z) return;
    var md = st.meadow || {};
    var stage = String(md.stage || md.state || "tall").toLowerCase();
    var pad = 16;
    var x = z.x + pad, y = z.y + pad, w = z.w - pad * 2, h = z.h - pad * 2;

    // Base meadow soil/turf
    ctx.fillStyle = stage === "regrowing" || stage === "baled" ? "#7c9452" : pal.meadowTall;
    roundRectPath(ctx, x, y, w, h, 10);
    ctx.fill();

    var rows = 7;
    var rowH = h / rows;
    if (stage === "tall" || stage === "ready" || stage === "grown") {
      for (var r = 0; r < rows; r++) {
        ctx.fillStyle = r % 2 === 0 ? pal.meadowStripe : pal.meadowTall;
        ctx.fillRect(x + 4, y + r * rowH + 2, w - 8, rowH - 3);
      }
      // Swaying grass blades
      var sway = gfx.ambientMotion ? Math.sin(nowS * 2.4) * 3.5 : 0;
      ctx.strokeStyle = "rgba(235, 240, 175, 0.45)";
      ctx.lineWidth = 1.6;
      for (var b = 0; b < 42; b++) {
        var bx = x + 16 + seededRand(b * 9 + 1) * (w - 32);
        var by = y + 18 + seededRand(b * 9 + 2) * (h - 30);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + sway, by - 11); ctx.stroke();
      }
    } else if (stage === "mowed" || stage === "cut" || stage === "turned" || stage === "drying" || stage === "dry") {
      var isGolden = stage === "dry" || stage === "turned";
      ctx.fillStyle = isGolden ? "#d9b452" : "#6c9e47";
      for (var wr = 0; wr < 5; wr++) {
        var wy = y + 26 + wr * ((h - 52) / 4);
        roundRectPath(ctx, x + 22, wy - 9, w - 44, 18, 9);
        ctx.fill();
        ctx.strokeStyle = isGolden ? "#a6822d" : "#4a732d";
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    } else if (stage === "baled") {
      // 4 chunky twine-bound round hay bales
      var bPos = [
        [x + w * 0.28, y + h * 0.34], [x + w * 0.72, y + h * 0.34],
        [x + w * 0.28, y + h * 0.68], [x + w * 0.72, y + h * 0.68]
      ];
      for (var bi = 0; bi < bPos.length; bi++) {
        if (gfx.shadows) {
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.beginPath(); ctx.ellipse(bPos[bi][0] + 6, bPos[bi][1] + 10, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#dfb855";
        ctx.beginPath(); ctx.ellipse(bPos[bi][0], bPos[bi][1], 24, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#8c6922";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath(); ctx.arc(bPos[bi][0], bPos[bi][1], 8, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  function drawCropFields(ctx, z, st, gfx, nowS) {
    if (!z) return;
    var plots = st.plots || [];
    for (var i = 0; i < plots.length; i++) {
      var p = plots[i];
      var px = typeof p.x === "number" ? p.x : (z.x + 28 + (i % 10) * 78);
      var py = typeof p.y === "number" ? p.y : (z.y + 32 + Math.floor(i / 10) * 68);
      var pw = p.w || 64;
      var ph = p.h || 54;

      var isPloughed = !!(p.ploughed || p.tilled || (p.state && p.state !== "fallow" && p.state !== "empty") || p.cropId);
      var isWatered = !!(p.watered || (typeof p.moisture === "number" && p.moisture > 45));
      var isComposted = !!(p.composted || p.fertilized || (typeof p.fertility === "number" && p.fertility > 70));

      // Rounded soil bed
      ctx.fillStyle = !isPloughed ? "#7d684c" : isWatered ? "#47301e" : "#6b4a2e";
      roundRectPath(ctx, px + 2, py + 2, pw - 4, ph - 4, 8);
      ctx.fill();

      // Parallel loam furrows when ploughed
      if (isPloughed) {
        ctx.strokeStyle = isWatered ? "rgba(30, 18, 10, 0.55)" : "rgba(74, 48, 26, 0.48)";
        ctx.lineWidth = 2;
        for (var fy = py + 12; fy < py + ph - 8; fy += 10) {
          ctx.beginPath(); ctx.moveTo(px + 8, fy); ctx.lineTo(px + pw - 8, fy); ctx.stroke();
        }
        if (isWatered) {
          ctx.fillStyle = "rgba(150, 210, 255, 0.14)";
          roundRectPath(ctx, px + 4, py + 4, pw - 8, ph - 8, 6);
          ctx.fill();
        }
      }

      // Golden compost flecks
      if (isComposted) {
        ctx.fillStyle = "#d9b45a";
        ctx.fillRect(px + 10, py + 10, 3, 3);
        ctx.fillRect(px + pw - 14, py + ph - 14, 3, 3);
        ctx.fillRect(px + pw * 0.5, py + 14, 3, 3);
      }

      // Crop silhouettes by stage (1..4)
      var cropId = p.cropId || p.crop;
      var stage = Math.max(0, Math.min(4, p.stage || (cropId ? 1 : 0)));
      if (cropId && stage > 0) {
        var cx = px + pw * 0.5;
        var cy = py + ph * 0.55;
        var sway = gfx.ambientMotion ? Math.sin(nowS * 2.5 + i) * 1.8 : 0;
        var scale = 0.45 + stage * 0.16;

        if (cropId === "wheat" || cropId === "barley" || cropId === "oat" || cropId === "alfalfa") {
          ctx.strokeStyle = stage >= 4 ? "#e8c44f" : "#6ca844";
          ctx.lineWidth = 2.4;
          for (var s = -2; s <= 2; s++) {
            ctx.beginPath();
            ctx.moveTo(cx + s * 7, cy + 10);
            ctx.lineTo(cx + s * 7 + sway, cy + 10 - 22 * scale);
            ctx.stroke();
          }
        } else if (cropId === "carrot" || cropId === "potato" || cropId === "radish" || cropId === "turnip") {
          ctx.fillStyle = "#4d8c37";
          ctx.beginPath(); ctx.ellipse(cx + sway * 0.5, cy - 4 * scale, 13 * scale, 8 * scale, 0, 0, Math.PI * 2); ctx.fill();
          if (stage >= 3) {
            ctx.fillStyle = cropId === "carrot" ? "#e87a2c" : cropId === "radish" ? "#d9455f" : "#d9ba7c";
            ctx.beginPath(); ctx.arc(cx - 5, cy + 4, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + 6, cy + 5, 4.5, 0, Math.PI * 2); ctx.fill();
          }
        } else if (cropId === "tomato" || cropId === "corn" || cropId === "sunflower") {
          ctx.fillStyle = "#3f7a30";
          ctx.fillRect(cx - 2, cy - 16 * scale, 4, 24 * scale);
          ctx.beginPath(); ctx.arc(cx + sway * 0.5, cy - 10 * scale, 11 * scale, 0, Math.PI * 2); ctx.fill();
          if (stage >= 4) {
            ctx.fillStyle = cropId === "tomato" ? "#d93b32" : "#f5c842";
            ctx.beginPath(); ctx.arc(cx - 5, cy - 8, 4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + 5, cy - 4, 4, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // Broad-leaf / pumpkin / berry / cabbage
          ctx.fillStyle = "#4f8c3c";
          ctx.beginPath(); ctx.arc(cx - 6, cy, 9 * scale, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + 6, cy, 9 * scale, 0, Math.PI * 2); ctx.fill();
          if (stage >= 4) {
            ctx.fillStyle = cropId === "pumpkin" ? "#e37e2b" : "#d94e5a";
            ctx.beginPath(); ctx.arc(cx, cy + 2, 7.5, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Golden harvest-ready sparkle
        if (stage >= 4) {
          var gl = gfx.ambientMotion ? (0.65 + 0.35 * Math.sin(nowS * 5 + i)) : 0.9;
          ctx.fillStyle = "rgba(255, 232, 120, " + gl.toFixed(2) + ")";
          ctx.beginPath(); ctx.arc(px + pw - 10, py + 10, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Visual threat badges
      if (p.threat) {
        ctx.fillStyle = p.threat === "weeds" ? "#3c6e26" : p.threat === "frost" ? "#a8e1ff" : "#d94136";
        ctx.beginPath(); ctx.arc(px + 12, py + 12, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.threat === "weeds" ? "W" : p.threat === "birds" ? "B" : "!", px + 12, py + 12.5);
      }
    }

    // Scarecrow, Sprinklers & Vintage Tractor visuals
    if (st.fieldProtections && st.fieldProtections.scarecrow) {
      var scx = z.x + z.w - 30, scy = z.y + 42;
      ctx.strokeStyle = "#6e4624"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(scx, scy - 16); ctx.lineTo(scx, scy + 18); ctx.moveTo(scx - 14, scy - 2); ctx.lineTo(scx + 14, scy - 2); ctx.stroke();
      ctx.fillStyle = "#d9a94e"; ctx.beginPath(); ctx.arc(scx, scy - 14, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5c3b1e"; ctx.fillRect(scx - 11, scy - 21, 22, 4);
    }
    if (st.upgrades && st.upgrades.sprinklers && gfx.particles) {
      var arc = (nowS * 2) % 1;
      ctx.strokeStyle = "rgba(165, 224, 255, " + ((1 - arc) * 0.55).toFixed(2) + ")";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(z.x + z.w * 0.5, z.y + z.h * 0.5, 16 + arc * 48, 0, Math.PI * 2); ctx.stroke();
    }
    if (st.upgrades && st.upgrades.tractor) {
      var trx = z.x + 26, tryy = z.y - 22;
      ctx.fillStyle = "#bd372d";
      roundRectPath(ctx, trx, tryy, 34, 20, 5); ctx.fill();
      ctx.fillStyle = "#2b2b2b";
      ctx.beginPath(); ctx.arc(trx + 7, tryy + 20, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(trx + 28, tryy + 22, 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawOrchard(ctx, z, st, gfx) {
    if (!z) return;
    var trees = (st.orchard && st.orchard.trees) || [];
    var season = getSeason();
    var leafMain = season === "Autumn" ? "#cc7e33" : season === "Winter" ? "#8fa8a8" : "#4b8238";
    var leafLight = season === "Autumn" ? "#e3a644" : season === "Winter" ? "#c2d6d6" : "#69a64c";

    for (var i = 0; i < Math.max(12, trees.length); i++) {
      var t = trees[i];
      var col = i % 4;
      var row = Math.floor(i / 4);
      var tx = (t && typeof t.x === "number") ? t.x : (z.x + 56 + col * 82);
      var ty = (t && typeof t.y === "number") ? t.y : (z.y + 68 + row * 94);

      if (!t || !t.cropId) {
        ctx.fillStyle = "rgba(84, 62, 38, 0.35)";
        ctx.beginPath(); ctx.ellipse(tx, ty + 14, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
        continue;
      }

      var stg = Math.max(1, Math.min(4, t.stage || 2));
      var r = 10 + stg * 5.5;
      if (gfx.shadows) {
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.beginPath(); ctx.ellipse(tx + 5, ty + 18, r * 0.9, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#694527";
      ctx.fillRect(tx - 4, ty - 2, 8, 20);
      ctx.fillStyle = leafMain;
      ctx.beginPath(); ctx.arc(tx - r * 0.32, ty - 8, r * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(tx + r * 0.32, ty - 6, r * 0.68, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = leafLight;
      ctx.beginPath(); ctx.arc(tx, ty - 14, r * 0.76, 0, Math.PI * 2); ctx.fill();

      // Spring blossoms or ripe fruit
      var ripe = !!(t.ready || t.fruitReady || t.hasFruit || stg >= 4);
      if (season === "Spring" && !ripe) {
        ctx.fillStyle = "#ffdbe8";
        ctx.beginPath(); ctx.arc(tx - 6, ty - 14, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(tx + 7, ty - 10, 3, 0, Math.PI * 2); ctx.fill();
      } else if (ripe) {
        ctx.fillStyle = t.cropId === "pear" ? "#e6d24c" : "#d93b32";
        ctx.beginPath(); ctx.arc(tx - 8, ty - 12, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(tx + 7, ty - 16, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(tx + 2, ty - 5, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // ---------- 4. EXPRESSIVE ANIMALS & CARE CUES ----------

  function drawAnimals(ctx, st, gfx, nowS) {
    var list = (st.animals || []).slice().sort(function (a, b) { return a.y - b.y; });
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var bob = a.aiState === "walk" && gfx.ambientMotion ? Math.abs(Math.sin(a.animPhase || nowS * 8)) * -2.2 : 0;
      var facing = a.facing < 0 ? -1 : 1;
      var isYoung = a.role === "chick" || a.role === "calf" || a.role === "duckling" || a.role === "lamb" || a.role === "kid" || a.role === "kit";
      var sc = isYoung ? 0.68 : 1;

      ctx.save();
      // Swimming water ripple for ducks
      if (a.species === "duck" && gfx.ambientMotion) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(a.x, a.y + 4, 14 + Math.sin(nowS * 4 + i) * 2.5, 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (gfx.shadows) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
        ctx.beginPath();
        ctx.ellipse(a.x, a.y + 5, (a.species === "cow" || a.species === "horse" ? 18 : 11) * sc, 5 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(a.x, a.y - 6 + bob);
      ctx.scale(facing * sc, sc);

      if (a.species === "poultry") {
        var isRooster = a.role === "rooster";
        ctx.fillStyle = isYoung ? "#f5d75f" : isRooster ? "#b84a2c" : "#f2e7d0";
        ctx.beginPath(); ctx.ellipse(0, 0, 9.5, 6.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(8, -5, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e09a36";
        ctx.beginPath(); ctx.moveTo(12, -5); ctx.lineTo(16, -3.5); ctx.lineTo(12, -2); ctx.closePath(); ctx.fill();
        if (!isYoung) {
          ctx.fillStyle = "#c9322c";
          ctx.beginPath(); ctx.arc(8, -10, isRooster ? 3.4 : 2.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (a.species === "cow") {
        var jersey = a.breed === "jersey";
        ctx.fillStyle = jersey ? "#b87a46" : "#f5f2eb";
        roundRectPath(ctx, -17, -11, 30, 18, 8); ctx.fill();
        if (!jersey) {
          ctx.fillStyle = "#2b2623";
          ctx.beginPath(); ctx.ellipse(-5, -3, 6, 4.5, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(6, -6, 4.5, 3.5, -0.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = jersey ? "#a36838" : "#f5f2eb";
        roundRectPath(ctx, 11, -13, 12, 11, 4); ctx.fill();
        ctx.fillStyle = "#e6b3a8";
        ctx.fillRect(19, -7, 5, 5);
        ctx.fillStyle = "#332c28";
        ctx.fillRect(-13, 6, 4, 8); ctx.fillRect(6, 6, 4, 8);
      } else if (a.species === "duck") {
        ctx.fillStyle = isYoung ? "#f7df68" : "#f5f4ee";
        ctx.beginPath(); ctx.ellipse(0, 1, 10, 6.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = !isYoung && a.breed === "mallard" ? "#2e6b4f" : "#f5f4ee";
        ctx.beginPath(); ctx.arc(8, -5, 4.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e88b2c";
        ctx.beginPath(); ctx.ellipse(13, -4, 4.2, 2.1, 0, 0, Math.PI * 2); ctx.fill();
      } else if (a.species === "sheep") {
        var woolReady = a.woolReady !== false;
        ctx.fillStyle = woolReady ? "#f7f3e8" : "#cfc7b8";
        ctx.beginPath(); ctx.ellipse(0, -1, woolReady ? 14 : 11, woolReady ? 10 : 7, 0, 0, Math.PI * 2); ctx.fill();
        if (woolReady) {
          ctx.beginPath(); ctx.arc(-6, -6, 6, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(4, -7, 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#3b3530";
        ctx.beginPath(); ctx.arc(12, -3, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-9, 6, 3, 7); ctx.fillRect(5, 6, 3, 7);
      } else if (a.species === "goat") {
        ctx.fillStyle = "#ded6c5";
        roundRectPath(ctx, -12, -8, 22, 13, 5); ctx.fill();
        ctx.beginPath(); ctx.arc(11, -7, 4.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#6e5c47"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(10, -11); ctx.lineTo(6, -16); ctx.stroke();
        ctx.fillStyle = "#5c5349";
        ctx.fillRect(-9, 4, 3, 7); ctx.fillRect(5, 4, 3, 7);
      } else if (a.species === "horse") {
        ctx.fillStyle = "#8f4926";
        roundRectPath(ctx, -18, -14, 34, 18, 8); ctx.fill();
        ctx.beginPath(); ctx.moveTo(11, -10); ctx.lineTo(20, -24); ctx.lineTo(27, -20); ctx.lineTo(17, -4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#3b2012";
        ctx.fillRect(-14, 4, 4, 11); ctx.fillRect(10, 4, 4, 11);
        ctx.beginPath(); ctx.moveTo(-18, -10); ctx.lineTo(-24, 3); ctx.lineWidth = 3.5; ctx.strokeStyle = "#3b2012"; ctx.stroke();
      } else if (a.species === "rabbit") {
        ctx.fillStyle = a.breed === "angora" ? "#f5f1e8" : "#c79f78";
        ctx.beginPath(); ctx.ellipse(0, 1, 7.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6, -3, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(5, -10, 1.8, 5, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-7, 1, 2.8, 0, Math.PI * 2); ctx.fill();
      } else if (a.species === "dog") {
        ctx.fillStyle = "#3a2e28";
        ctx.beginPath(); ctx.ellipse(0, 0, 12, 6.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f2eee6";
        ctx.beginPath(); ctx.ellipse(8, 0, 5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#c9382e";
        ctx.beginPath(); ctx.moveTo(6, -5); ctx.lineTo(13, -4); ctx.lineTo(10, 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#3a2e28";
        ctx.beginPath(); ctx.arc(13, -6, 5.2, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();

      // Readiness sparkle cue (milk / wool)
      if ((a.milkReady || a.readyToMilk) && !isYoung) {
        ctx.fillStyle = "#fff6cf";
        ctx.beginPath(); ctx.arc(a.x + 14, a.y - 24, 4, 0, Math.PI * 2); ctx.fill();
      }

      // Selection ring
      if (st.selection && st.selection.type === "animal" && st.selection.id === a.id) {
        ctx.strokeStyle = "#f5d66b";
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(a.x, a.y + 3, 21 * sc, 9 * sc, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  // ---------- 5. ATMOSPHERE, LIGHTING, WEATHER & TUTORIAL BEACON ----------

  function getLightingMode(st) {
    var btn = document.getElementById("btn-light");
    if (btn && btn.textContent) {
      var t = btn.textContent.toLowerCase();
      if (t.indexOf("dawn") !== -1) return "dawn";
      if (t.indexOf("noon") !== -1 || t.indexOf("day") !== -1) return "day";
      if (t.indexOf("gold") !== -1 || t.indexOf("afternoon") !== -1) return "golden";
      if (t.indexOf("dusk") !== -1 || t.indexOf("night") !== -1 || t.indexOf("evening") !== -1) return "dusk";
    }
    var mins = (st.time && st.time.minutes) || 540;
    if (mins < 480) return "dawn";
    if (mins < 960) return "day";
    if (mins < 1100) return "golden";
    return "dusk";
  }

  function drawAtmosphere(ctx, vw, vh, st, gfx, zones, worldToScreenFn, nowS) {
    var light = getLightingMode(st);
    var season = getSeason();
    var weatherStr = String((st.weather && (st.weather.current || st.weather.type || st.weather.condition)) || "Sunny").toLowerCase();
    var isRain = weatherStr.indexOf("rain") !== -1 || weatherStr.indexOf("storm") !== -1;
    var isSnow = season === "Winter" && (isRain || weatherStr.indexOf("snow") !== -1);

    // Drifting soft cloud shadows (High graphics)
    if (gfx.ambientMotion && !isRain) {
      ctx.save();
      ctx.fillStyle = "rgba(18, 28, 16, 0.07)";
      for (var c = 0; c < 3; c++) {
        var cx = ((nowS * (14 + c * 4) + c * 420) % (vw + 380)) - 190;
        var cy = vh * (0.22 + c * 0.28);
        ctx.beginPath(); ctx.ellipse(cx, cy, 170, 68, -0.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Time-of-day colour grading
    var tint = null;
    if (light === "dawn") tint = "rgba(255, 198, 138, 0.13)";
    else if (light === "golden") tint = "rgba(242, 166, 78, 0.16)";
    else if (light === "dusk") tint = "rgba(22, 32, 68, 0.34)";
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, vw, vh);
    }

    // Dusk warm lantern halos (High graphics)
    if (light === "dusk" && gfx.particles) {
      var lampZones = ["farmhouse", "barn", "coop", "market_road"];
      for (var l = 0; l < lampZones.length; l++) {
        var lz = findZone(zones, lampZones[l]);
        if (!lz) continue;
        var pt = worldToScreenFn(lz.x + lz.w * 0.5, lz.y + lz.h * 0.55);
        var grad = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, 95);
        grad.addColorStop(0, "rgba(255, 220, 120, 0.45)");
        grad.addColorStop(1, "rgba(255, 190, 70, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 95, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Weather & ambient life particles (High graphics)
    if (gfx.particles) {
      ctx.save();
      if (isSnow) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        for (var s = 0; s < 38; s++) {
          var sx = ((s * 97 + nowS * 28 + Math.sin(nowS + s) * 20) % (vw + 20)) - 10;
          var sy = ((s * 61 + nowS * 54) % (vh + 20)) - 10;
          ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (isRain) {
        ctx.strokeStyle = "rgba(185, 224, 255, 0.52)";
        ctx.lineWidth = 1.3;
        for (var r = 0; r < 46; r++) {
          var rx = ((r * 83 + nowS * 140) % (vw + 40)) - 20;
          var ry = ((r * 53 + nowS * 380) % (vh + 40)) - 20;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 14); ctx.stroke();
        }
      } else if (light === "dusk") {
        // Gentle golden fireflies
        for (var ff = 0; ff < 14; ff++) {
          var fx = (seededRand(ff * 5 + 1) * vw + Math.sin(nowS * 0.9 + ff) * 35 + vw) % vw;
          var fy = (seededRand(ff * 5 + 2) * vh + Math.cos(nowS * 0.7 + ff) * 28 + vh) % vh;
          var fa = 0.35 + 0.65 * Math.abs(Math.sin(nowS * 2.2 + ff));
          ctx.fillStyle = "rgba(255, 240, 140, " + fa.toFixed(2) + ")";
          ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      } else if (season === "Autumn") {
        for (var lf = 0; lf < 14; lf++) {
          var lx = ((lf * 113 + nowS * 32) % (vw + 30)) - 15;
          var ly = ((lf * 71 + nowS * 44) % (vh + 30)) - 15;
          ctx.fillStyle = lf % 2 === 0 ? "#d97732" : "#e3b242";
          ctx.beginPath(); ctx.ellipse(lx, ly, 3.8, 2, nowS + lf, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  function drawTutorialBeacon(ctx, gfx, nowMs) {
    if (!DF.UI || !DF.UI.getActiveTutorialTarget) return;
    var tutTarget = DF.UI.getActiveTutorialTarget();
    if (!tutTarget) return;
    var tPulse = gfx.ambientMotion ? (0.5 + 0.5 * Math.sin(nowMs * 0.0065)) : 0.5;
    var ringR = 40 + tPulse * 16;
    var ping = DF.UI.getTutorialFocusPing ? DF.UI.getTutorialFocusPing() : null;
    ctx.save();
    if (ping) {
      var pR = 26 + ping.progress * 115;
      var pAlpha = Math.max(0, 1 - ping.progress);
      ctx.strokeStyle = "rgba(255, 232, 138, " + (pAlpha * 0.95).toFixed(2) + ")";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(tutTarget.x, tutTarget.y, pR, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(20, 26, 16, 0.72)";
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(tutTarget.x, tutTarget.y, ringR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#f7dc7a";
    ctx.fillStyle = "rgba(247, 220, 122, 0.18)";
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(tutTarget.x, tutTarget.y, ringR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff4bd";
    ctx.beginPath(); ctx.arc(tutTarget.x, tutTarget.y, 5, 0, Math.PI * 2); ctx.fill();

    var arrowY = tutTarget.y - ringR - 18 - (gfx.ambientMotion ? tPulse * 10 : 0);
    ctx.fillStyle = "#1a2216";
    ctx.beginPath();
    ctx.moveTo(tutTarget.x, arrowY + 19); ctx.lineTo(tutTarget.x - 15, arrowY - 2); ctx.lineTo(tutTarget.x + 15, arrowY - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f7dc7a";
    ctx.beginPath();
    ctx.moveTo(tutTarget.x, arrowY + 15); ctx.lineTo(tutTarget.x - 11, arrowY); ctx.lineTo(tutTarget.x + 11, arrowY);
    ctx.closePath(); ctx.fill();

    var label = (ping && ping.label) || tutTarget.title || "Focus Target";
    ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var bw = ctx.measureText(label).width + 22;
    var bh = 26;
    var bx = tutTarget.x - bw * 0.5;
    var by = arrowY - bh - 6;
    ctx.fillStyle = "rgba(22, 30, 19, 0.92)";
    ctx.strokeStyle = "#f7dc7a";
    ctx.lineWidth = 2;
    roundRectPath(ctx, bx, by, bw, bh, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff5cc";
    ctx.fillText(label, tutTarget.x, by + bh * 0.5);
    ctx.restore();
  }

  // ---------- MAIN OVERHAULED RENDER PASS ----------

  function renderStorybookFarm() {
    var canvas = vState.canvas || document.getElementById("farm-canvas") || document.querySelector("canvas");
    if (!canvas) return;
    vState.canvas = canvas;
    if (!vState.ctx) vState.ctx = canvas.getContext("2d");
    var ctx = vState.ctx;
    var st = DF.State.get();
    if (!st) return;

    var gfx = getGfx();
    var season = getSeason();
    var pal = SEASON_PALETTES[season] || SEASON_PALETTES.Spring;
    var zones = getZonesList();
    if (!vState.terrainCanvas || vState.terrainKey !== season) {
      buildTerrainCache(st, zones);
    }

    var vw = Math.max(1, canvas.clientWidth || window.innerWidth);
    var vh = Math.max(1, canvas.clientHeight || window.innerHeight);
    var dpr = canvas.width / vw;
    if (!isFinite(dpr) || dpr <= 0) dpr = 1;

    // Match DF.Renderer's exact screen-to-world camera mapping
    var cam = st.camera || { x: 1160, y: 780, zoom: 1 };
    var zoom = cam.zoom || 1;
    var offX = vw * 0.5 - cam.x * zoom;
    var offY = vh * 0.5 - cam.y * zoom;
    if (vState.origRenderer.worldToScreen) {
      try {
        var p0 = vState.origRenderer.worldToScreen(0, 0);
        var p1 = vState.origRenderer.worldToScreen(100, 0);
        if (p0 && p1 && isFinite(p0.x) && isFinite(p1.x) && Math.abs(p1.x - p0.x) > 0.1) {
          zoom = (p1.x - p0.x) / 100;
          offX = p0.x;
          offY = p0.y;
        }
      } catch (e) { /* use default */ }
    }

    var nowMs = performance.now();
    var nowS = nowMs * 0.001;
    var isEvening = getLightingMode(st) === "dusk";

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = pal.hedge;
    ctx.fillRect(0, 0, vw, vh);

    // Enter World Space
    ctx.save();
    ctx.translate(offX, offY);
    ctx.scale(zoom, zoom);

    // 1. Pre-rendered organic valley terrain
    ctx.drawImage(vState.terrainCanvas, 0, 0);

    // 2. Living Hay Meadow, Main Crop Fields, Pond & Orchard
    drawHayMeadow(ctx, findZone(zones, "meadow"), st, gfx, pal, nowS);
    drawCropFields(ctx, findZone(zones, "fields"), st, gfx, nowS);
    var pondZ = findZone(zones, "pond");
    if (pondZ) drawSpringPond(ctx, pondZ, st, gfx, pal, nowS);
    drawOrchard(ctx, findZone(zones, "orchard"), st, gfx);

    // 3. 2.5D Storybook Buildings & Habitats
    var fhZ = findZone(zones, "farmhouse");
    if (fhZ) drawFarmhouse(ctx, fhZ, st, gfx, isEvening, nowS);
    var barnZ = findZone(zones, "barn");
    if (barnZ) drawDairyBarn(ctx, barnZ, st, gfx, isEvening);
    var siloZ = findZone(zones, "silo");
    if (siloZ) drawGrainSilo(ctx, siloZ, gfx);
    var celZ = findZone(zones, "cellar");
    if (celZ) drawRootCellar(ctx, celZ, gfx);
    var coopZ = findZone(zones, "coop");
    if (coopZ) drawHenCoop(ctx, coopZ, st, gfx);
    drawHabitatDioramas(ctx, zones, st, gfx, nowS);

    // 4. Expressive Animals
    drawAnimals(ctx, st, gfx, nowS);

    // 5. Zone selection highlight & Rustic Wooden Signposts
    for (var zi = 0; zi < zones.length; zi++) {
      var z = zones[zi];
      if (st.selection && st.selection.type === "zone" && st.selection.id === z.id) {
        ctx.strokeStyle = "#f7dc7a";
        ctx.lineWidth = 3.5;
        roundRectPath(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, 14);
        ctx.stroke();
      }
      if (z.name) {
        drawWoodenSignpost(ctx, z.x + 8, z.y + z.h - 24, z.name);
      }
    }

    // 6. Interactive Tutorial Beacon
    drawTutorialBeacon(ctx, gfx, nowMs);

    ctx.restore(); // End World Space

    // 7. Screen-space Atmosphere, Lighting & Weather
    drawAtmosphere(ctx, vw, vh, st, gfx, zones, function (wx, wy) {
      return { x: wx * zoom + offX, y: wy * zoom + offY };
    }, nowS);

    ctx.restore();
  }

  // ---------- 6. UNIFIED STORYBOOK UI & SLIM MOBILE HUD ----------

  function initStorybookHUD() {
    var hudTop = document.getElementById("hud-top");
    if (!hudTop || hudTop.getAttribute("data-storybook-hud") === "1") return;
    hudTop.setAttribute("data-storybook-hud", "1");

    // Create Menu button & popover drawer without cloning/breaking any existing event listeners
    var groups = hudTop.querySelectorAll(".hud-group");
    var actionsGroup = groups.length > 1 ? groups[groups.length - 1] : hudTop;

    var menuBtn = document.createElement("button");
    menuBtn.id = "btn-df-menu";
    menuBtn.type = "button";
    menuBtn.className = "hud-btn df-menu-toggle";
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open Farm Menu");
    menuBtn.textContent = "☰ Menu";

    var drawer = document.createElement("div");
    drawer.id = "df-menu-drawer";
    drawer.className = "df-menu-drawer hidden";
    drawer.setAttribute("role", "menu");

    // Keep Market & Village on the slim top bar; move all utility controls cleanly into the drawer
    var keepIds = {
      "btn-open-market": true,
      "btn-open-village": true,
      "btn-df-menu": true
    };
    var btns = Array.prototype.slice.call(actionsGroup.querySelectorAll("button"));
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!keepIds[b.id]) {
        drawer.appendChild(b);
      }
    }

    actionsGroup.appendChild(menuBtn);
    document.body.appendChild(drawer);

    var closeDrawer = function () {
      drawer.classList.add("hidden");
      menuBtn.setAttribute("aria-expanded", "false");
    };

    menuBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = drawer.classList.toggle("hidden") === false;
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (DF.Audio && DF.Audio.playClick) DF.Audio.playClick(open ? 540 : 420);
    });

    drawer.addEventListener("click", function (e) {
      var targetBtn = e.target.closest ? e.target.closest("button") : null;
      // Close drawer automatically after launching a modal (keep open for quick GFX/Sound/Light toggles)
      if (targetBtn && (targetBtn.id === "btn-open-journal" || targetBtn.id === "btn-open-save" || targetBtn.id === "btn-open-tutorial")) {
        closeDrawer();
      }
    });

    document.addEventListener("click", function (e) {
      if (!drawer.classList.contains("hidden") && !drawer.contains(e.target) && e.target !== menuBtn) {
        closeDrawer();
      }
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });

    // Icon-first bottom Field Toolbar medallions
    var toolbar = document.getElementById("field-toolbar");
    if (toolbar) {
      var tBtns = toolbar.querySelectorAll("button");
      for (var ti = 0; ti < tBtns.length; ti++) {
        var tb = tBtns[ti];
        if (tb.getAttribute("data-iconized") === "1") continue;
        var key = (tb.getAttribute("data-tool") || tb.textContent || "").trim().toLowerCase();
        var ico = TOOL_ICONS[key];
        if (ico) {
          tb.setAttribute("data-iconized", "1");
          tb.innerHTML = '<span class="df-tool-ico">' + ico + '</span><span class="df-tool-lbl">' + tb.textContent.trim() + '</span>';
        }
      }
    }

    // Add Minimize/Expand pill toggle inside Tutorial Banner
    var tutBanner = document.getElementById("tutorial-banner");
    var tutClose = document.getElementById("btn-tut-close");
    if (tutBanner && tutClose && !document.getElementById("btn-tut-min")) {
      var minBtn = document.createElement("button");
      minBtn.id = "btn-tut-min";
      minBtn.type = "button";
      minBtn.className = "hud-btn icon-btn";
      minBtn.setAttribute("aria-label", "Minimize Guide");
      minBtn.textContent = "▾";
      tutClose.parentNode.insertBefore(minBtn, tutClose);
      minBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var collapsed = tutBanner.classList.toggle("df-tut-collapsed");
        minBtn.textContent = collapsed ? "▴" : "▾";
        if (DF.Audio && DF.Audio.playClick) DF.Audio.playClick(480);
      });
    }
  }

  DF.Visuals = {
    init: function () {
      if (vState.initialized) return;
      vState.initialized = true;
      document.body.classList.add("df-storybook-ui");

      initStorybookHUD();

      if (DF.Renderer) {
        vState.origRenderer.render = DF.Renderer.render;
        vState.origRenderer.invalidateCache = DF.Renderer.invalidateCache;
        vState.origRenderer.worldToScreen = DF.Renderer.worldToScreen ? DF.Renderer.worldToScreen.bind(DF.Renderer) : null;

        DF.Renderer.invalidateCache = function () {
          vState.terrainKey = "";
          if (vState.origRenderer.invalidateCache) {
            try { vState.origRenderer.invalidateCache.call(DF.Renderer); } catch (e) {}
          }
        };

        DF.Renderer.render = function () {
          renderStorybookFarm();
        };
      }
    }
  };
})(window.DF = window.DF || {});
`;

const CSS_ADDITION =
  "/* " + MARKER + " — Unified Storybook Parchment & Timber UI */\n" +
  "body.df-storybook-ui {\n" +
  "  --panel-bg: linear-gradient(180deg, #3c2b1c 0%, #2b1f14 100%);\n" +
  "  --panel-border: #8c6239;\n" +
  "  --accent-gold: #f2cf68;\n" +
  "  --accent-green: #69a64c;\n" +
  "  --text-main: #fdf5e1;\n" +
  "}\n\n" +
  "/* Slim timber-trimmed top HUD */\n" +
  "body.df-storybook-ui #hud-top {\n" +
  "  background: linear-gradient(180deg, rgba(46, 33, 21, 0.94), rgba(34, 24, 15, 0.88));\n" +
  "  border-bottom: 2px solid #8c6239;\n" +
  "  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.34);\n" +
  "  padding: 6px 10px;\n" +
  "  gap: 8px;\n" +
  "  flex-direction: row;\n" +
  "  align-items: center;\n" +
  "  justify-content: space-between;\n" +
  "}\n\n" +
  "body.df-storybook-ui .hud-pill {\n" +
  "  background: rgba(246, 236, 210, 0.14);\n" +
  "  border: 1px solid rgba(242, 207, 104, 0.4);\n" +
  "  color: #fdf4db;\n" +
  "  border-radius: 999px;\n" +
  "  padding: 5px 10px;\n" +
  "  font-size: 0.8rem;\n" +
  "}\n\n" +
  "body.df-storybook-ui .hud-btn {\n" +
  "  background: linear-gradient(180deg, #543b24, #3d2a19);\n" +
  "  border: 1px solid #9e7244;\n" +
  "  color: #fdf4db;\n" +
  "  border-radius: 10px;\n" +
  "  font-weight: 600;\n" +
  "  transition: transform 0.12s ease, border-color 0.15s ease;\n" +
  "}\n\n" +
  "body.df-storybook-ui .hud-btn:hover { border-color: #f2cf68; }\n" +
  "body.df-storybook-ui .hud-btn:active { transform: scale(0.96); }\n\n" +
  "body.df-storybook-ui .hud-btn.btn-gold {\n" +
  "  background: linear-gradient(180deg, #f2cf68, #cfa13a);\n" +
  "  color: #24190d;\n" +
  "  border-color: #ffe38f;\n" +
  "}\n\n" +
  "body.df-storybook-ui .hud-btn.btn-primary {\n" +
  "  background: linear-gradient(180deg, #5c9140, #3f6b29);\n" +
  "  color: #f8ffef;\n" +
  "  border-color: #88bf65;\n" +
  "}\n\n" +
  "/* Collapsible Menu Drawer */\n" +
  ".df-menu-drawer {\n" +
  "  position: fixed;\n" +
  "  top: 56px;\n" +
  "  right: 10px;\n" +
  "  width: min(260px, calc(100vw - 20px));\n" +
  "  background: #f5ecd3;\n" +
  "  border: 3px solid #78502b;\n" +
  "  border-radius: 12px;\n" +
  "  padding: 10px;\n" +
  "  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45);\n" +
  "  display: grid;\n" +
  "  grid-template-columns: 1fr 1fr;\n" +
  "  gap: 7px;\n" +
  "  z-index: 48;\n" +
  "}\n\n" +
  ".df-menu-drawer.hidden { display: none; }\n" +
  ".df-menu-drawer .hud-btn { width: 100%; justify-content: center; text-align: center; font-size: 0.8rem; min-height: 38px; }\n\n" +
  "/* Icon-first Bottom Tool Dock */\n" +
  "body.df-storybook-ui #field-toolbar {\n" +
  "  background: linear-gradient(180deg, rgba(52, 37, 23, 0.95), rgba(36, 25, 16, 0.95));\n" +
  "  border: 2px solid #966b3e;\n" +
  "  border-radius: 14px;\n" +
  "  padding: 5px 7px;\n" +
  "  gap: 5px;\n" +
  "  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);\n" +
  "}\n\n" +
  "body.df-storybook-ui #field-toolbar button {\n" +
  "  display: inline-flex;\n" +
  "  flex-direction: column;\n" +
  "  align-items: center;\n" +
  "  justify-content: center;\n" +
  "  min-width: 50px;\n" +
  "  padding: 4px 7px;\n" +
  "  gap: 1px;\n" +
  "}\n\n" +
  ".df-tool-ico { font-size: 1rem; line-height: 1; }\n" +
  ".df-tool-lbl { font-size: 0.68rem; line-height: 1.1; }\n" +
  "body.df-storybook-ui #field-toolbar button.active {\n" +
  "  background: linear-gradient(180deg, #f2cf68, #c99934);\n" +
  "  color: #21170c;\n" +
  "  border-color: #fff0b3;\n" +
  "}\n\n" +
  "/* Warm Parchment Inspector & Modals */\n" +
  "body.df-storybook-ui #inspector-card {\n" +
  "  background: #f5ecd3;\n" +
  "  color: #2b2014;\n" +
  "  border: 3px solid #7a522d;\n" +
  "  border-radius: 14px;\n" +
  "  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.38);\n" +
  "}\n\n" +
  "body.df-storybook-ui #inspector-card h2,\n" +
  "body.df-storybook-ui #inspector-card h3 { color: #543318; }\n" +
  "body.df-storybook-ui #inspector-card .inspector-sub,\n" +
  "body.df-storybook-ui #inspector-card .inspector-body { color: #473623; }\n\n" +
  "body.df-storybook-ui .modal-card:not(.mkt-card) {\n" +
  "  background: #f5ecd3;\n" +
  "  color: #2b2014;\n" +
  "  border: 3px solid #7a522d;\n" +
  "  border-radius: 14px;\n" +
  "}\n\n" +
  "body.df-storybook-ui .modal-card:not(.mkt-card) h2 { color: #523217; }\n" +
  "body.df-storybook-ui .modal-card:not(.mkt-card) .inspector-sub { color: #5e4a33; }\n" +
  "body.df-storybook-ui .modal-card:not(.mkt-card) .market-card {\n" +
  "  background: #efe3c2;\n" +
  "  border: 1px solid #c9b48a;\n" +
  "  color: #2b2014;\n" +
  "}\n" +
  "body.df-storybook-ui .modal-card:not(.mkt-card) .market-badge {\n" +
  "  background: #59391e;\n" +
  "  color: #f7da78;\n" +
  "}\n\n" +
  "/* Pocket Field-Note Tutorial Card */\n" +
  "body.df-storybook-ui #tutorial-banner {\n" +
  "  background: #f6eed6;\n" +
  "  color: #2b2014;\n" +
  "  border: 3px solid #8a5e32;\n" +
  "  border-radius: 12px;\n" +
  "}\n" +
  "body.df-storybook-ui #tut-title { color: #593518; }\n" +
  "body.df-storybook-ui #tutorial-banner .inspector-sub,\n" +
  "body.df-storybook-ui #tutorial-banner .inspector-body { color: #3d2e1e; }\n" +
  "body.df-storybook-ui .tut-task-pill {\n" +
  "  background: rgba(214, 166, 56, 0.22);\n" +
  "  border-color: #b5852a;\n" +
  "  color: #3b2a14;\n" +
  "}\n" +
  "body.df-storybook-ui .tut-task-pill.done {\n" +
  "  background: rgba(89, 148, 61, 0.25);\n" +
  "  border-color: #467a2e;\n" +
  "  color: #1f4213;\n" +
  "}\n" +
  "#tutorial-banner.df-tut-collapsed #tut-body,\n" +
  "#tutorial-banner.df-tut-collapsed #tut-task-pill,\n" +
  "#tutorial-banner.df-tut-collapsed .inspector-actions { display: none !important; }\n\n" +
  "/* Mobile Slim Layout Fix */\n" +
  "@media (max-width: 680px) {\n" +
  "  body.df-storybook-ui #hud-top {\n" +
  "    flex-direction: column;\n" +
  "    align-items: stretch;\n" +
  "    padding: 5px 7px;\n" +
  "    gap: 4px;\n" +
  "  }\n" +
  "  body.df-storybook-ui #hud-top .hud-group {\n" +
  "    flex-wrap: nowrap;\n" +
  "    overflow-x: auto;\n" +
  "    gap: 5px;\n" +
  "  }\n" +
  "  body.df-storybook-ui #hud-top .hud-pill,\n" +
  "  body.df-storybook-ui #hud-top .hud-btn {\n" +
  "    font-size: 0.72rem;\n" +
  "    padding: 4px 8px;\n" +
  "    min-height: 32px;\n" +
  "  }\n" +
  "  .df-menu-drawer { top: 82px; right: 8px; }\n" +
  "  body.df-storybook-ui #field-toolbar button { min-width: 44px; padding: 3px 5px; }\n" +
  "}\n\n" +
  "body.gfx-low #hud-top,\n" +
  "body.gfx-low #inspector-card,\n" +
  "body.gfx-low .df-menu-drawer,\n" +
  "body.gfx-low #field-toolbar { box-shadow: none; }\n\n" +
  "/* ANCHOR: css_extra */";

function run() {
  const root = process.cwd();
  const reqFiles = ["index.html", "js/main.js", "styles.css"];
  const loaded = new Map();
  let alreadyCount = 0;

  for (const f of reqFiles) {
    const full = path.join(root, f);
    if (!fs.existsSync(full)) {
      console.error("[ERROR] Missing required file:", f);
      process.exit(1);
    }
    const data = readNormalized(full);
    loaded.set(f, data);
    if (data.text.includes(MARKER)) alreadyCount++;
  }

  const visualsPath = path.join(root, "js/visuals.js");
  if (alreadyCount === reqFiles.length && fs.existsSync(visualsPath)) {
    console.log("Storybook Visual Overhaul is already applied. Nothing to do.");
    process.exit(0);
  }
  if (alreadyCount > 0) {
    console.error("[ERROR] Partial Storybook Visual Overhaul state detected. Aborting.");
    process.exit(1);
  }

  const planned = [
    "  + js/visuals.js: Create Storybook Visual & HUD Overhaul module (organic valley cache, 2.5D buildings, tactile crops/orchard/meadow, expressive animals, atmosphere, slim HUD menu)"
  ];

  // 1. index.html
  let htmlText = loaded.get("index.html").text;
  const mainScriptMatch = htmlText.match(/<script\s+src="(\.\/)?js\/main\.js"><\/script>/);
  if (!mainScriptMatch) {
    console.error('[ERROR] index.html: Could not find <script src="js/main.js"></script>. Aborting.');
    process.exit(1);
  }
  const prefix = mainScriptMatch[1] || "";
  htmlText = htmlText.replace(
    mainScriptMatch[0],
    `<!-- ${MARKER} -->\n  <script src="${prefix}js/visuals.js"></script>\n  ${mainScriptMatch[0]}`
  );
  loaded.get("index.html").nextText = htmlText;
  planned.push("  - index.html: Load js/visuals.js before js/main.js");

  // 2. js/main.js
  let mainText = loaded.get("js/main.js").text;
  if (countOccurrences(mainText, "// ANCHOR: main_init_done") !== 1) {
    console.error("[ERROR] js/main.js: main_init_done anchor not uniquely matched. Aborting.");
    process.exit(1);
  }
  mainText = mainText.replace(
    "// ANCHOR: main_init_done",
    `// ${MARKER}\n      if (DF.Visuals && DF.Visuals.init) DF.Visuals.init();\n      // ANCHOR: main_init_done`
  );
  loaded.get("js/main.js").nextText = mainText;
  planned.push("  - js/main.js: Initialize DF.Visuals on startup");

  // 3. styles.css
  let cssText = loaded.get("styles.css").text;
  if (countOccurrences(cssText, "/* ANCHOR: css_extra */") !== 1) {
    console.error("[ERROR] styles.css: css_extra anchor not uniquely matched. Aborting.");
    process.exit(1);
  }
  cssText = cssText.replace("/* ANCHOR: css_extra */", CSS_ADDITION);
  loaded.get("styles.css").nextText = cssText;
  planned.push("  - styles.css: Add Storybook parchment modals, slim mobile HUD, menu drawer & icon tool dock styles");

  // 4. sw.js (auto-precache + version bump if present)
  const swPath = path.join(root, "sw.js");
  let swData = null;
  if (fs.existsSync(swPath)) {
    swData = readNormalized(swPath);
    let swText = swData.text;
    if (!swText.includes("./js/visuals.js") && swText.includes('"./js/main.js"')) {
      swText = swText.replace('"./js/main.js"', '"./js/visuals.js",\n  "./js/main.js"');
      planned.push("  - sw.js: Precache ./js/visuals.js for offline PWA play");
    }
    const verMatch = swText.match(/const CACHE_NAME = "dawnfield-farm-v(\d+)";/);
    if (verMatch) {
      const nextV = parseInt(verMatch[1], 10) + 1;
      swText = swText.replace(verMatch[0], `const CACHE_NAME = "dawnfield-farm-v${nextV}";`);
      planned.push(`  - sw.js: Bump CACHE_NAME to dawnfield-farm-v${nextV}`);
    }
    swData.nextText = swText;
  }

  console.log(
    APPLY
      ? "Applying Complete Storybook Visual Overhaul:"
      : "Dry run — planned Complete Storybook Visual Overhaul changes:"
  );
  planned.forEach((l) => console.log(l));

  if (!APPLY) {
    console.log("\nNo files were modified. Run with --apply to write changes.");
    return;
  }

  fs.writeFileSync(visualsPath, VISUALS_JS_CONTENT, "utf8");
  for (const f of reqFiles) {
    const entry = loaded.get(f);
    writeWithEol(path.join(root, f), entry.nextText, entry.eol);
  }
  if (swData && swData.nextText) {
    writeWithEol(swPath, swData.nextText, swData.eol);
  }
  console.log("\nComplete Storybook Visual Overhaul applied successfully!");
}

run();