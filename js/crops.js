(function () {
  "use strict";

  var DF = (window.Dawnfield = window.Dawnfield || {});

  DF.Crops = {
    init: function () {
      var st = DF.State.get();
      var grid = DF.Data.CROP_GRID;
      st.plots = [];

      for (var r = 0; r < grid.rows; r++) {
        for (var c = 0; c < grid.cols; c++) {
          st.plots.push({
            id: "plot_" + r + "_" + c,
            row: r,
            col: c,
            x: grid.originX + c * (grid.tileSize + grid.gap),
            y: grid.originY + r * (grid.tileSize + grid.gap),
            size: grid.tileSize,
            state: "fallow",
            moisture: 45,
            fertility: 70,
            cropId: null,
            stage: 0
          });
        }
      }
    },

    update: function (dt) {
      // ANCHOR: crops_update
      void dt;
    },

    getPlotAt: function (worldX, worldY) {
      var plots = DF.State.get().plots;
      for (var i = 0; i < plots.length; i++) {
        var p = plots[i];
        if (
          worldX >= p.x &&
          worldX <= p.x + p.size &&
          worldY >= p.y &&
          worldY <= p.y + p.size
        ) {
          return p;
        }
      }
      return null;
    }

    // ANCHOR: crops_methods
  };
})();