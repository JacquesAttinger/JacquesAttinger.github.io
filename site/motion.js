/* One change of length, in three overlapping steps: what goes fades out, what stays
   slides to its new place, and what is new fades in once there is room for it. */
var Motion = (function () {
  "use strict";
  var EASE = "cubic-bezier(0.4, 0, 0.1, 1)";
  var LEAVE = 170;
  var WAIT = 60;
  var SLIDE = 480;
  var ENTER = WAIT + SLIDE * 0.7;
  var ARRIVE = 260;

  var moves = [];
  var after = [];   /* tidying up to do when the change has landed */

  function run(el, frames, time, delay, ease) {
    moves.push(el.animate(frames, { duration: time, delay: delay, easing: ease, fill: "both" }));
  }

  /* Ends the current change at once, in its final state. */
  function land() {
    moves.forEach(function (m) { m.cancel(); });
    after.forEach(function (f) { f(); });
    moves = [];
    after = [];
  }

  return {
    leave: function (el, seen) { run(el, { opacity: [seen, 0] }, LEAVE, 0, "ease-out"); },
    enter: function (el) { run(el, { opacity: [0, 1] }, ARRIVE, ENTER, "ease-in"); },
    /* From dx, dy away to where it stands. */
    slide: function (el, dx, dy) {
      if (dx || dy) run(el, { transform: ["translate(" + dx + "px," + dy + "px)", "none"] }, SLIDE, WAIT, EASE);
    },
    /* For what was still faint when a change was interrupted. */
    recover: function (el, seen) { if (seen < 1) run(el, { opacity: [seen, 1] }, ARRIVE, 0, "linear"); },
    /* Out on the way, and back where it lands. */
    dip: function (el, seen) {
      run(el, { opacity: [seen, 0, 0, 1], offset: [0, 0.2, 0.55, 1] }, SLIDE, WAIT, "linear");
    },
    onLand: function (f) { after.push(f); },
    settle: function () {
      var mine = moves;
      Promise.all(mine.map(function (m) { return m.finished; })).then(function () {
        if (moves === mine) land();
      }, function () { /* interrupted by another choice */ });
    },
    land: land
  };
})();
