/* Moves headings, papers and jobs from one length to another. Each is one
   block: it slides as a whole, and only the parts of it that change fade. */
var Blocks = (function () {
  "use strict";

  function visible(el) { return el.getClientRects().length > 0; }

  function create(root, selector) {
    var all = Array.from(root.querySelectorAll(selector));

    /* A copy of the block as it looks now, for the parts that will be gone. */
    function copy(el) {
      var ghost = el.cloneNode(true);
      var copies = Array.from(ghost.querySelectorAll("[data-in]"));
      var parts = [];
      Array.from(el.querySelectorAll("[data-in]")).forEach(function (part, i) {
        if (visible(part)) parts.push({ el: part, copy: copies[i] });
        else copies[i].remove();
      });
      [ghost].concat(parts.map(function (p) { return p.copy; })).forEach(function (c) {
        c.removeAttribute("data-in");
        c.removeAttribute("hidden");
      });
      ghost.querySelectorAll("[id]").forEach(function (c) { c.removeAttribute("id"); });
      ghost.removeAttribute("id");
      return { ghost: ghost, parts: parts };
    }

    function snapshot() {
      return all.map(function (el) {
        if (!visible(el)) return null;
        var box = el.getBoundingClientRect();
        var look = copy(el);
        return {
          x: box.left, y: box.top, w: box.width, seen: Number(getComputedStyle(el).opacity),
          ghost: look.ghost, parts: look.parts
        };
      });
    }

    function fly(before) {
      var origin = root.getBoundingClientRect();
      var layer = document.createElement("div");
      layer.className = "ghosts";
      layer.setAttribute("aria-hidden", "true");
      layer.inert = true;

      function haunt(was) {
        was.ghost.style.left = was.x - origin.left + "px";
        was.ghost.style.top = was.y - origin.top + "px";
        was.ghost.style.width = was.w + 0.05 + "px";
        layer.append(was.ghost);
        Motion.leave(was.ghost, was.seen);
      }

      all.forEach(function (el, i) {
        var was = before[i];
        var is = visible(el);
        if (was && !is) haunt(was);
        if (!was && is) Motion.enter(el);
        if (!was || !is) return;
        var box = el.getBoundingClientRect();
        Motion.slide(el, was.x - box.left, was.y - box.top);
        Motion.recover(el, was.seen);
        var kept = was.parts.map(function (p) { return p.el; });
        el.querySelectorAll("[data-in]").forEach(function (part) {
          if (visible(part) && kept.indexOf(part) < 0) Motion.enter(part);
        });
        var gone = was.parts.filter(function (p) { return !visible(p.el); });
        if (!gone.length) return;
        was.ghost.style.visibility = "hidden";
        gone.forEach(function (p) { p.copy.style.visibility = "visible"; });
        haunt(was);
      });
      root.append(layer);
      Motion.onLand(function () { layer.remove(); });
    }

    return { snapshot: snapshot, fly: fly };
  }

  return { create: create };
})();
