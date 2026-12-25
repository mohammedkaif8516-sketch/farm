(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  var audioCtx = null;
  var muted = false;

  function loadMutePref() {
    try {
      return window.localStorage.getItem(DF.Data.STORAGE_KEYS.AUDIO_MUTED) === "1";
    } catch (e) {
      return false;
    }
  }

  function saveMutePref(val) {
    try {
      window.localStorage.setItem(DF.Data.STORAGE_KEYS.AUDIO_MUTED, val ? "1" : "0");
    } catch (e) {
      // Ignore storage errors
    }
  }

  DF.Audio = {
    init: function () {
      muted = loadMutePref();
    },

    unlock: function () {
      if (muted) {
        return;
      }
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) {
        return;
      }
      if (!audioCtx) {
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
    },

    isMuted: function () {
      return muted;
    },

    toggleMute: function () {
      muted = !muted;
      saveMutePref(muted);
      if (!muted) {
        this.unlock();
        this.playClick(520);
      }
      return muted;
    },

    playClick: function (freq) {
      if (muted) {
        return;
      }
      this.unlock();
      if (!audioCtx || audioCtx.state !== "running") {
        return;
      }

      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq || 420, now);
      osc.frequency.exponentialRampToValueAtTime((freq || 420) * 0.72, now + 0.055);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    // ANCHOR: audio_methods
  };
})();