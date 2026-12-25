(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  DF.Weather = {
    init: function () {
      // Initialized from DF.State time defaults
    },

    update: function (dt) {
      // ANCHOR: weather_update
      void dt;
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

    // ANCHOR: weather_methods
  };
})();