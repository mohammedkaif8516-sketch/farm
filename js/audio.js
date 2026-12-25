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
    },

    // PHASE17_AUDIO
    _tone: function (type, f1, f2, dur, vol, delay) {
      if (muted) return;
      this.unlock();
      if (!audioCtx || audioCtx.state !== "running") return;
      var t0 = audioCtx.currentTime + (delay || 0);
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(f1, t0);
      if (f2 && f2 !== f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
      }
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.06, t0 + Math.min(0.02, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.01);
    },

    playAnimal: function (species) {
      if (muted) return;
      if (species === "poultry") {
        this._tone("triangle", 520, 340, 0.06, 0.06, 0);
        this._tone("triangle", 590, 380, 0.07, 0.06, 0.08);
      } else if (species === "cow") {
        this._tone("sawtooth", 145, 118, 0.36, 0.05, 0);
        this._tone("triangle", 145, 118, 0.36, 0.05, 0);
      } else if (species === "duck") {
        this._tone("sawtooth", 390, 290, 0.09, 0.05, 0);
        this._tone("sawtooth", 410, 300, 0.09, 0.05, 0.11);
      } else if (species === "sheep") {
        this._tone("sawtooth", 260, 235, 0.26, 0.045, 0);
      } else if (species === "goat") {
        this._tone("sawtooth", 340, 310, 0.18, 0.045, 0);
      } else if (species === "horse") {
        this._tone("triangle", 320, 480, 0.14, 0.055, 0);
        this._tone("triangle", 460, 280, 0.18, 0.05, 0.13);
      } else if (species === "rabbit") {
        this._tone("sine", 780, 960, 0.05, 0.04, 0);
      } else if (species === "dog") {
        this._tone("sawtooth", 290, 170, 0.08, 0.06, 0);
        this._tone("sawtooth", 310, 180, 0.09, 0.06, 0.11);
      } else if (species === "bee") {
        this._tone("sawtooth", 185, 195, 0.18, 0.025, 0);
      } else {
        this.playClick(500);
      }
    },

    playTool: function (tool, harvested) {
      if (muted) return;
      if (harvested || tool === "harvest") {
        this._tone("sine", 587, 587, 0.08, 0.06, 0);
        this._tone("sine", 880, 880, 0.12, 0.06, 0.07);
      } else if (tool === "water") {
        this._tone("sine", 340, 620, 0.09, 0.055, 0);
      } else if (tool === "plough") {
        this._tone("triangle", 160, 95, 0.09, 0.07, 0);
      } else {
        this._tone("triangle", 420, 320, 0.05, 0.05, 0);
      }
    },

    playCoin: function () {
      if (muted) return;
      this._tone("sine", 988, 988, 0.07, 0.05, 0);
      this._tone("sine", 1318, 1318, 0.13, 0.055, 0.06);
    }

    // ANCHOR: audio_methods
  };
})();