(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  DF.Weather = {
    init: function () {
      // Initialized from DF.State time defaults
    },

    update: function (dt) {
      // PHASE10_DAY_WEATHER_FINANCE
      var st = DF.State.get();
      if (st.paused) return;
      // TUTORIAL_PAUSE_DAY_TIMERS
      if (DF.UI && DF.UI.isTutorialActive && DF.UI.isTutorialActive()) return;
      var prevMin = Math.floor(st.time.minutes);
      st.time.minutes += dt * 8;
      if (st.time.minutes >= 1440) {
        this.advanceDay();
        return;
      }
      if (Math.floor(st.time.minutes) !== prevMin && DF.UI) {
        DF.UI.refreshHUD();
      }
      // ANCHOR: weather_update
    },

    getSeasonName: function () {
      var st = DF.State.get();
      return DF.Data.SEASONS[st.time.seasonIndex] || "Spring";
    },

    getClockString: function () {
      var st = DF.State.get();
      var totalMins = Math.floor(st.time.minutes) % 1440;
      var h = Math.floor(totalMins / 60);
      var m = totalMins % 60;
      var hh = h < 10 ? "0" + h : String(h);
      var mm = m < 10 ? "0" + m : String(m);
      return this.getSeasonName() + " · Day " + st.time.day + " · " + hh + ":" + mm;
    },

    // PHASE2_SCENERY_LIGHTING
    getTimeOfDayLabel: function () {
      var m = Math.floor(DF.State.get().time.minutes) % 1440;
      if (m >= 330 && m < 540) return "Dawn";
      if (m >= 540 && m < 990) return "Noon";
      if (m >= 990 && m < 1200) return "Sunset";
      return "Night";
    },

    cyclePreviewTime: function () {
      var st = DF.State.get();
      var presets = [360, 750, 1080, 1350]; // 06:00, 12:30, 18:00, 22:30
      var cur = Math.floor(st.time.minutes) % 1440;
      var next = presets[0];
      for (var i = 0; i < presets.length; i++) {
        if (cur < presets[i] - 15) {
          next = presets[i];
          break;
        }
      }
      st.time.minutes = next;
      DF.State.markDirty();
      return this.getTimeOfDayLabel();
    },

    getLighting: function () {
      var m = Math.floor(DF.State.get().time.minutes) % 1440;
      // Returns ambient overlay rgba and window glow intensity (0..1)
      if (m >= 330 && m < 540) {
        // Warm golden-rose dawn
        return { tint: "rgba(255, 196, 130, 0.14)", windowGlow: 0.25, shadowX: 10, shadowY: 7 };
      }
      if (m >= 540 && m < 990) {
        // Clear natural daylight
        return { tint: "rgba(255, 250, 235, 0.03)", windowGlow: 0, shadowX: 6, shadowY: 9 };
      }
      if (m >= 990 && m < 1200) {
        // Amber sunset
        return { tint: "rgba(232, 128, 68, 0.24)", windowGlow: 0.65, shadowX: -11, shadowY: 8 };
      }
      // Cool moonlit night
      return { tint: "rgba(18, 28, 58, 0.48)", windowGlow: 1.0, shadowX: -6, shadowY: 6 };
    },

    // PHASE8_HAY_CYCLE
    isRaining: function () {
      var st = DF.State.get();
      return !!(st.weather && st.weather.raining);
    },

    // PHASE10_DAY_WEATHER_FINANCE
    // PHASE11_SEASONS: Season-aware weather probabilities
    rollCondition: function () {
      var s = this.getSeasonName();
      var r = Math.random();
      if (s === "Winter") {
        if (r < 0.55) return "frost";
        if (r < 0.8) return "windy";
        return "sunny";
      }
      if (s === "Summer") {
        if (r < 0.72) return "sunny";
        if (r < 0.9) return "rainy";
        return "windy";
      }
      if (s === "Autumn") {
        if (r < 0.4) return "sunny";
        if (r < 0.68) return "rainy";
        if (r < 0.9) return "windy";
        return "frost";
      }
      if (r < 0.48) return "sunny";
      if (r < 0.82) return "rainy";
      return "windy";
    },

    getWeatherLabel: function (cond) {
      if (cond === "rainy") return "Rainy";
      if (cond === "windy") return "Windy";
      if (cond === "frost") return "Frost";
      return "Sunny";
    },

    advanceDay: function () {
      var st = DF.State.get();
      var finishedDay = st.time.day;
      var seasonName = this.getSeasonName();
      var summary = DF.Economy.closeDaySummary(finishedDay, seasonName);

      // PHASE11_SEASONS: Advance day, season, and year
      st.time.day += 1;
      st.time.minutes = 360;
      var daysPer = DF.Data.SEASON_CONFIG.daysPerSeason;
      if (st.time.day > daysPer) {
        st.time.day = 1;
        st.time.seasonIndex = (st.time.seasonIndex + 1) % DF.Data.SEASONS.length;
        if (st.time.seasonIndex === 0) {
          st.time.year += 1;
        }
        if (DF.Renderer) DF.Renderer.invalidateCache();
      }

      // Winter hayloft auto-forage if barn hay is low
      if (this.getSeasonName() === "Winter" && st.barn && st.barn.hay < 40 && (st.inventory.hayBales || 0) > 0) {
        st.inventory.hayBales -= 1;
        st.barn.hay = Math.min(100, st.barn.hay + 50);
      }

      // Age all animals by 1 day
      for (var i = 0; i < st.animals.length; i++) {
        st.animals[i].ageDays = (st.animals[i].ageDays || 1) + 1;
      }

      // Apply forecasted weather and roll tomorrow's forecast
      var nextCond = (st.weather && st.weather.forecast) || this.rollCondition();
      st.weather.condition = nextCond;
      st.weather.raining = nextCond === "rainy";
      st.weather.windy = nextCond === "windy";
      st.weather.frost = nextCond === "frost";
      st.weather.forecast = this.rollCondition();

      // Frost check on unprotected planted plots
      var frostNote = "";
      if (st.weather.frost) {
        if (st.fieldProtections && st.fieldProtections.frostCloth) {
          frostNote = "Frost hit overnight, but your Frost Cloths kept every crop safe!";
        } else {
          var chilled = 0;
          for (var p = 0; p < st.plots.length; p++) {
            if (st.plots[p].state === "planted" && st.plots[p].stage < 3) {
              st.plots[p].growProgress = Math.max(0, st.plots[p].growProgress - 20);
              chilled++;
            }
          }
          frostNote = chilled > 0 ? "Overnight frost slowed " + chilled + " unprotected crops." : "A crisp frost dusted the valley.";
        }
      } else if (st.weather.raining) {
        frostNote = "Steady rain is watering your fields today. Keep cut hay dry!";
      } else {
        frostNote = "Today's weather: " + this.getWeatherLabel(nextCond) + ". Tomorrow's forecast: " + this.getWeatherLabel(st.weather.forecast) + ".";
      }

      summary.weatherNote = frostNote;
      // PHASE12_FULL_MARKET_LEDGER
      if (DF.Economy && DF.Economy.refreshOrders) {
        DF.Economy.refreshOrders();
      }

      // PHASE16_DOG_EVENTS_FAIRS: Random morning farm event
      var evRoll = Math.random();
      if (st.time.day === DF.Data.FAIR_CONFIG.fairDay) {
        summary.weatherNote += " Today is " + (DF.Data.FAIR_CONFIG.names[this.getSeasonName()] || "Fair Day") + "! Open Village to enter!";
      } else if (evRoll < 0.25) {
        st.inventory.seeds.wheat = (st.inventory.seeds.wheat || 0) + 3;
        summary.weatherNote += " Event: A traveling peddler left 3 free Wheat seeds at your gate!";
      } else if (evRoll < 0.45) {
        for (var ai = 0; ai < st.animals.length; ai++) {
          st.animals[ai].mood = Math.min(100, st.animals[ai].mood + 12);
        }
        summary.weatherNote += " Event: Crisp valley breeze! All farm animals feel extra cheerful (+12 Mood).";
      } else if (evRoll < 0.6) {
        DF.Economy.addMoney(20);
        summary.weatherNote += " Event: Clara shared +20 Coins from the village bake sale!";
      }
      DF.State.markDirty();
      if (DF.UI) {
        DF.UI.refreshHUD();
        DF.UI.showDaySummary(summary);
      }
    }

    // ANCHOR: weather_methods
  };
})();