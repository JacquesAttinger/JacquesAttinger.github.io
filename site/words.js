/* Moves the bio from one length to another, word by word. The new text is in the page
   at once. For half a second it is hidden behind loose copies of its words, which slide
   from where they were to where they are. */
var Words = (function () {
  "use strict";

  function create(bio) {
    var nodes = [];       /* the bio's text nodes; a word is "node index:word index" */
    var spans = null;     /* the loose words while they are on their way, by word id */
    var walker = document.createTreeWalker(bio, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodes.push(walker.currentNode);

    /* Where each visible word stands in the window. */
    function measure() {
      var range = document.createRange();
      var found = {};
      var previous = "";
      nodes.forEach(function (node, i) {
        var link = !!node.parentElement.closest("a");
        var last = null;
        Array.from(node.data.matchAll(/\S+/g)).forEach(function (m, n) {
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          if (!range.getClientRects().length) return;
          var box = range.getBoundingClientRect();
          var spot = { x: box.left, y: box.top, w: box.width, h: box.height, seen: 1, text: m[0], link: link };
          /* Inside a link the underline also runs below the spaces. */
          if (last && link && last.y === spot.y) last.text += " ";
          /* A full stop belongs to the word before it. If that word goes, it goes too,
             rather than crossing the page alone to end another sentence. */
          previous = /^[.,:]$/.test(m[0]) ? previous + m[0] : i + ":" + n;
          found[previous] = last = spot;
        });
      });
      return found;
    }

    /* The same, but read from the loose words when a change is interrupted. */
    function snapshot() {
      if (!spans) return measure();
      var found = {};
      Object.keys(spans).forEach(function (id) {
        var item = spans[id];
        var box = item.span.getBoundingClientRect();
        var seen = Number(getComputedStyle(item.span).opacity);
        if (seen < 0.02) return;
        found[id] = { x: box.left, y: box.top, w: box.width, h: item.spot.h, seen: seen, text: item.spot.text, link: item.spot.link };
      });
      return found;
    }

    function loose(spot, origin) {
      var span = document.createElement("span");
      span.textContent = spot.text;
      if (spot.link) span.className = "a";
      span.style.left = spot.x - origin.left + "px";
      span.style.top = spot.y - origin.top + "px";
      span.style.lineHeight = spot.h + "px";
      return span;
    }

    function fly(before) {
      var after = measure();
      var origin = bio.getBoundingClientRect();
      var layer = document.createElement("div");
      var crossing = crossings(before, after);
      spans = {};
      layer.className = "flow";
      layer.setAttribute("aria-hidden", "true");
      Object.keys(before).concat(Object.keys(after)).forEach(function (id) {
        if (spans[id]) return;
        var from = before[id];
        var to = after[id];
        var span = loose(to || from, origin);
        spans[id] = { span: span, spot: to || from };
        layer.append(span);
        if (!to) Motion.leave(span, from.seen);
        else if (!from) Motion.enter(span);
        else {
          Motion.slide(span, from.x - to.x, from.y - to.y);
          if (crossing[id]) Motion.dip(span, from.seen);
          else Motion.recover(span, from.seen);
        }
      });
      bio.append(layer);
      bio.classList.add("moving");
      Motion.onLand(function () {
        layer.remove();
        bio.classList.remove("moving");
        spans = null;
      });
    }

    return { snapshot: snapshot, fly: fly };
  }

  /* Words that stay side by side travel as one run. */
  function runs(before, after) {
    var list = [];
    Object.keys(after).forEach(function (id) {
      var a = before[id];
      var b = after[id];
      if (!a) return;
      var run = list[list.length - 1];
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      if (run && Math.abs(run.dx - dx) < 2 && Math.abs(run.dy - dy) < 2 && run.y === a.y) {
        run.ids.push(id);
        run.w = a.x + a.w - run.x;
      } else list.push({ ids: [id], x: a.x, y: a.y, w: a.w, h: a.h, dx: dx, dy: dy });
    });
    return list;
  }

  /* When two runs would pass through each other, the shorter one fades out on
     the way and comes back where it lands. Returns the words that do so. */
  function crossings(before, after) {
    var list = runs(before, after);
    var hidden = {};
    function meet(a, b) {
      return [0.2, 0.35, 0.5, 0.65, 0.8].some(function (t) {
        var x = b.x + b.dx * t - a.x - a.dx * t;
        var y = b.y + b.dy * t - a.y - a.dy * t;
        return x < a.w && -x < b.w && Math.abs(y) < a.h * 0.7;
      });
    }
    list.forEach(function (a, i) {
      list.slice(i + 1).forEach(function (b) {
        if (!meet(a, b)) return;
        var shy = a.w < b.w ? a : b;
        shy.ids.forEach(function (id) { hidden[id] = true; });
      });
    });
    return hidden;
  }

  return { create: create };
})();
