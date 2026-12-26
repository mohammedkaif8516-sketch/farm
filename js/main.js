(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  var canvas = null;
  var rafId = null;
  var lastFrameTime = 0;
  var lastLowRenderTime = 0;
  var lowThrottleTimer = null;

  // Pointer & gesture tracking
  var activePointers = new Map();
  var isDragging = false;
  var dragMoved = false;
  var dragStartX = 0;
  var dragStartY = 0;
  var lastPointerX = 0;
  var lastPointerY = 0;
  var pinchStartDist = 0;
  var pinchStartZoom = 1;

  // Keyboard panning state
  var keysDown = {};

  function clampCamera(cam) {
    var world = DF.Data.WORLD;
    var margin = 120;
    cam.targetZoom = Math.max(world.MIN_ZOOM, Math.min(world.MAX_ZOOM, cam.targetZoom));
    cam.zoom = Math.max(world.MIN_ZOOM, Math.min(world.MAX_ZOOM, cam.zoom));

    cam.targetX = Math.max(margin, Math.min(world.WIDTH - margin, cam.targetX));
    cam.targetY = Math.max(margin, Math.min(world.HEIGHT - margin, cam.targetY));
    cam.x = Math.max(margin, Math.min(world.WIDTH - margin, cam.x));
    cam.y = Math.max(margin, Math.min(world.HEIGHT - margin, cam.y));
  }

  function applyCameraZoomAt(newZoom, screenX, screenY) {
    var st = DF.State.get();
    var cam = st.camera;
    var world = DF.Data.WORLD;
    var clampedZoom = Math.max(world.MIN_ZOOM, Math.min(world.MAX_ZOOM, newZoom));

    var before = DF.Renderer.screenToWorld(screenX, screenY);
    cam.targetZoom = clampedZoom;
    cam.zoom = clampedZoom;

    var after = DF.Renderer.screenToWorld(screenX, screenY);
    cam.x += before.x - after.x;
    cam.y += before.y - after.y;
    cam.targetX = cam.x;
    cam.targetY = cam.y;

    clampCamera(cam);
    DF.State.markDirty();
  }

  function handleTap(screenX, screenY) {
    var worldPos = DF.Renderer.screenToWorld(screenX, screenY);

    // PHASE7C_HORSE_RABBITS: Tap anywhere to gallop when riding
    var stRide = DF.State.get();
    if (stRide.stable && stRide.stable.riding) {
      DF.Animals.rideHorseTo(worldPos.x, worldPos.y);
      DF.Audio.playClick(420);
      return;
    }

    // PHASE3_HEN_ART: Check animals first
    var animal = DF.Animals.getAnimalAt(worldPos.x, worldPos.y);
    if (animal) {
      var animalSel = { type: "animal", id: animal.id, data: animal };
      DF.State.setSelection(animalSel);
      DF.UI.showInspector(animalSel);
      // PHASE17_AUDIO
      DF.Audio.playAnimal(animal.species);
      return;
    }

    // Check individual crop plots first
    var plot = DF.Crops.getPlotAt(worldPos.x, worldPos.y);
    if (plot) {
      var plotSel = { type: "plot", id: plot.id, data: plot };
      DF.State.setSelection(plotSel);
      DF.UI.showInspector(plotSel);
      DF.Audio.playClick(510);
      return;
    }

    // Check farm zones
    var zones = DF.Data.ZONES;
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];
      if (
        worldPos.x >= z.x &&
        worldPos.x <= z.x + z.w &&
        worldPos.y >= z.y &&
        worldPos.y <= z.y + z.h
      ) {
        var zoneSel = { type: "zone", id: z.id, data: z };
        DF.State.setSelection(zoneSel);
        DF.UI.showInspector(zoneSel);
        DF.Audio.playClick(440);
        return;
      }
    }

    // Tapped open pasture: clear selection
    DF.State.setSelection(null);
    DF.UI.hideInspector();
  }

  function getPinchDistance() {
    var pts = Array.from(activePointers.values());
    if (pts.length < 2) {
      return 0;
    }
    var dx = pts[0].x - pts[1].x;
    var dy = pts[0].y - pts[1].y;
    return Math.hypot(dx, dy);
  }

  function getPinchCenter() {
    var pts = Array.from(activePointers.values());
    return {
      x: (pts[0].x + pts[1].x) * 0.5,
      y: (pts[0].y + pts[1].y) * 0.5
    };
  }

  function bindInputEvents() {
    canvas.addEventListener("pointerdown", function (e) {
      DF.Audio.unlock();
      canvas.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        // PHASE9A_FIELD_CROPS: Apply active field tool on touch/drag over plots
        var stT = DF.State.get();
        if (stT.activeTool && stT.activeTool !== "pan") {
          var wp0 = DF.Renderer.screenToWorld(e.clientX, e.clientY);
          var p0 = DF.Crops.getPlotAt(wp0.x, wp0.y);
          if (p0) {
            DF.Main._toolDragging = true;
            DF.Main._workedPlots = {};
            DF.Main._workPlot(p0);
            return;
          }
        }
        isDragging = true;
        dragMoved = false;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        canvas.classList.add("dragging");
      } else if (activePointers.size === 2) {
        isDragging = false;
        dragMoved = true;
        pinchStartDist = getPinchDistance();
        pinchStartZoom = DF.State.get().camera.zoom;
      }
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!activePointers.has(e.pointerId)) {
        return;
      }
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2 && pinchStartDist > 0) {
        var dist = getPinchDistance();
        var center = getPinchCenter();
        var scale = dist / pinchStartDist;
        applyCameraZoomAt(pinchStartZoom * scale, center.x, center.y);
        return;
      }

      if (DF.Main._toolDragging && activePointers.size === 1) {
        var wpM = DF.Renderer.screenToWorld(e.clientX, e.clientY);
        var pM = DF.Crops.getPlotAt(wpM.x, wpM.y);
        if (pM) DF.Main._workPlot(pM);
        return;
      }

      if (isDragging && activePointers.size === 1) {
        var dx = e.clientX - lastPointerX;
        var dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        if (!dragMoved && Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 8) {
          dragMoved = true;
        }

        if (dragMoved) {
          var cam = DF.State.get().camera;
          var gfx = DF.State.getGraphicsConfig();
          cam.targetX -= dx / cam.zoom;
          cam.targetY -= dy / cam.zoom;
          if (!gfx.smoothCamera) {
            cam.x = cam.targetX;
            cam.y = cam.targetY;
          }
          clampCamera(cam);
          DF.State.markDirty();
        }
      }
    });

    function releasePointer(e) {
      var wasSingleTap = activePointers.size === 1 && isDragging && !dragMoved;
      activePointers.delete(e.pointerId);

      if (activePointers.size < 2) {
        pinchStartDist = 0;
      }
      if (activePointers.size === 0) {
        isDragging = false;
        DF.Main._toolDragging = false;
        canvas.classList.remove("dragging");
      }

      if (wasSingleTap) {
        handleTap(e.clientX, e.clientY);
      }
    }

    canvas.addEventListener("pointerup", releasePointer);
    canvas.addEventListener("pointercancel", releasePointer);

    canvas.addEventListener(
      "wheel",
      function (e) {
        e.preventDefault();
        var factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        applyCameraZoomAt(DF.State.get().camera.zoom * factor, e.clientX, e.clientY);
      },
      { passive: false }
    );

    window.addEventListener("keydown", function (e) {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
        return;
      }
      keysDown[e.key.toLowerCase()] = true;

      if (e.key === "+" || e.key === "=") {
        DF.Main.zoomBy(1.15);
      } else if (e.key === "-" || e.key === "_") {
        DF.Main.zoomBy(1 / 1.15);
      } else if (e.key === "0") {
        DF.Main.recenterCamera();
      } else if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].indexOf(
          e.key.toLowerCase()
        ) !== -1
      ) {
        DF.State.markDirty();
      }
    });

    window.addEventListener("keyup", function (e) {
      delete keysDown[e.key.toLowerCase()];
    });

    window.addEventListener("resize", function () {
      DF.Renderer.resize();
    });

    document.addEventListener("visibilitychange", function () {
      var st = DF.State.get();
      if (document.hidden) {
        st.paused = true;
        stopLoop();
      } else {
        st.paused = false;
        lastFrameTime = performance.now();
        DF.State.markDirty();
        startLoop();
      }
    });

    // PHASE20_POLISH_BALANCE
    window.addEventListener("blur", function () {
      keysDown = {};
    });

    // FULLSCREEN_TOGGLE
    window.addEventListener("keydown", function (e) {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) {
        return;
      }
      if (e.key && e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (DF.UI && DF.UI.toggleFullscreen) DF.UI.toggleFullscreen();
      }
    });

    // ANCHOR: main_input_bindings
  }

  function updateCamera(dt) {
    var st = DF.State.get();
    var cam = st.camera;
    var gfx = DF.State.getGraphicsConfig();

    var panSpeed = (520 / cam.zoom) * dt;
    var movedByKey = false;
    if (keysDown.w || keysDown.arrowup) {
      cam.targetY -= panSpeed;
      movedByKey = true;
    }
    if (keysDown.s || keysDown.arrowdown) {
      cam.targetY += panSpeed;
      movedByKey = true;
    }
    if (keysDown.a || keysDown.arrowleft) {
      cam.targetX -= panSpeed;
      movedByKey = true;
    }
    if (keysDown.d || keysDown.arrowright) {
      cam.targetX += panSpeed;
      movedByKey = true;
    }

    if (gfx.smoothCamera) {
      var lerp = Math.min(1, dt * 14);
      cam.x += (cam.targetX - cam.x) * lerp;
      cam.y += (cam.targetY - cam.y) * lerp;
      cam.zoom += (cam.targetZoom - cam.zoom) * lerp;
    } else {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
    }

    clampCamera(cam);
    if (movedByKey) {
      DF.State.markDirty();
    }
  }

  function stepSimulation(dt) {
    updateCamera(dt);
    DF.Weather.update(dt);
    DF.Crops.update(dt);
    DF.Animals.update(dt);
    // ANCHOR: main_sim_step
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (lowThrottleTimer !== null) {
      window.clearTimeout(lowThrottleTimer);
      lowThrottleTimer = null;
    }
  }

  function highLoop(now) {
    var st = DF.State.get();
    if (st.paused || st.graphicsMode !== "high") {
      rafId = null;
      return;
    }

    var dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    stepSimulation(dt);
    DF.State.consumeDirty();
    DF.Renderer.render(now);

    rafId = window.requestAnimationFrame(highLoop);
  }

  // FIX_LOW_GFX_ANIMALS
  function renderLowFrame(now) {
    rafId = null;
    var st = DF.State.get();
    if (st.paused || st.graphicsMode !== "low") {
      return;
    }

    var minInterval = 1000 / DF.Data.GRAPHICS.LOW.maxFps;
    var elapsed = lastLowRenderTime > 0 ? now - lastLowRenderTime : minInterval;
    if (elapsed < minInterval) {
      if (lowThrottleTimer === null) {
        lowThrottleTimer = window.setTimeout(function () {
          lowThrottleTimer = null;
          scheduleLowRender();
        }, Math.ceil(minInterval - elapsed));
      }
      return;
    }

    lastLowRenderTime = now;
    var dt = Math.min(0.12, Math.max(0.016, elapsed / 1000));
    stepSimulation(dt);
    DF.State.consumeDirty();
    DF.Renderer.render(now);

    // Step fast (30 FPS) while keys are held, or at a light 10 FPS so animals stay alive
    if (Object.keys(keysDown).length > 0) {
      DF.State.markDirty();
    } else if (st.animals && st.animals.length > 0 && lowThrottleTimer === null) {
      lowThrottleTimer = window.setTimeout(function () {
        lowThrottleTimer = null;
        scheduleLowRender();
      }, 100);
    }
  }

  function scheduleLowRender() {
    var st = DF.State.get();
    if (st.paused || st.graphicsMode !== "low") {
      return;
    }
    if (rafId === null && lowThrottleTimer === null) {
      rafId = window.requestAnimationFrame(renderLowFrame);
    }
  }

  function startLoop() {
    var st = DF.State.get();
    stopLoop();
    if (st.paused) {
      return;
    }
    if (st.graphicsMode === "high") {
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(highLoop);
    } else {
      scheduleLowRender();
    }
  }

  DF.Main = {
    init: function () {
      canvas = document.getElementById("farm-canvas");

      DF.State.init();
      DF.Audio.init();
      DF.Weather.init();
      DF.Economy.init();
      DF.Crops.init();
      DF.Animals.init();
      // PHASE18_SAVE_TUTORIAL: Restore saved farm if present
      DF.State.loadFromStorage();
      DF.Renderer.init(canvas);
      DF.UI.init();

      DF.State.onDirty(function () {
        if (DF.State.get().graphicsMode === "low") {
          scheduleLowRender();
        } else if (rafId === null && !DF.State.get().paused) {
          startLoop();
        }
      });

      bindInputEvents();
      startLoop();
      // PHASE18_SAVE_TUTORIAL: Auto-save & onboarding guide
      window.setInterval(function () {
        if (!document.hidden && !DF.State.get().paused) {
          DF.State.saveToStorage();
        }
      }, 30000);
      window.addEventListener("beforeunload", function () {
        DF.State.saveToStorage();
      });
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) DF.State.saveToStorage();
      });
      var tut = DF.State.get().tutorial;
      if (tut && !tut.dismissed && DF.UI && DF.UI.showTutorial) {
        DF.UI.showTutorial(tut.step || 0);
      }
      // PWA_OFFLINE_SUPPORT: Register Service Worker for offline play
      if ("serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.protocol === "http:")) {
        navigator.serviceWorker.register("./sw.js").catch(function () {
          // Ignore registration errors in restricted contexts
        });
      }
      // MARKET_INTERACTIVE_OVERHAUL_V1
      if (DF.Market && DF.Market.init) DF.Market.init();
      // VISUAL_OVERHAUL_STORYBOOK_V1
      if (DF.Visuals && DF.Visuals.init) DF.Visuals.init();
      // ANCHOR: main_init_done
    },

    zoomBy: function (factor) {
      var vp = DF.Renderer.getViewport();
      applyCameraZoomAt(DF.State.get().camera.zoom * factor, vp.width * 0.5, vp.height * 0.5);
    },

    recenterCamera: function () {
      var cam = DF.State.get().camera;
      var world = DF.Data.WORLD;
      cam.targetX = world.DEFAULT_CAM_X;
      cam.targetY = world.DEFAULT_CAM_Y;
      cam.targetZoom = world.DEFAULT_ZOOM;
      if (!DF.State.getGraphicsConfig().smoothCamera) {
        cam.x = cam.targetX;
        cam.y = cam.targetY;
        cam.zoom = cam.targetZoom;
      }
      clampCamera(cam);
      DF.State.markDirty();
    },

    // PHASE9A_FIELD_CROPS
    _toolDragging: false,
    _workedPlots: {},
    _workPlot: function (plot) {
      if (this._workedPlots[plot.id]) return;
      this._workedPlots[plot.id] = true;
      var st = DF.State.get();
      var res = DF.Crops.applyToolToPlot(plot, st.activeTool, st.selectedSeed);
      if (res.ok) {
        // PHASE17_AUDIO
        DF.Audio.playTool(st.activeTool, res.harvested);
        DF.UI.refreshHUD();
        if (res.harvested) {
          DF.UI.showToast("Harvested " + res.qty + " " + res.grade + " " + res.name + (res.rotated ? " (Rotation Bonus!)" : "!"));
        }
      // PHASE11_SEASONS
      } else if (res.wrongSeason) {
        DF.UI.showToast(res.name + " grows in " + res.seasons.join("/") + " (now " + res.current + ").");
      } else if (res.noSeeds) {
        DF.UI.showToast("Out of " + DF.Data.CROPS[st.selectedSeed].name + " seeds! Buy more at Market Road.");
      }
    }

    // ANCHOR: main_methods
  };

  window.addEventListener("DOMContentLoaded", function () {
    DF.Main.init();
  });
})();