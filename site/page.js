/* Builds the line with the three buttons and changes the version of the page. */
(function () {
  "use strict";
  var html = document.documentElement;
  var main = document.querySelector("main");
  var control = document.getElementById("control");
  var words = Words.create(document.getElementById("bio"));
  var blocks = Blocks.create(main, "h2, article, li, .contact div");
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var current = html.dataset.v;

  function element(tag, props, children) {
    var el = Object.assign(document.createElement(tag), props);
    el.append.apply(el, children || []);
    return el;
  }

  var buttons = Versions.IDS.map(function (id) {
    var symbol = element("span", { className: "symbol", textContent: Versions.SYMBOLS[id] });
    symbol.setAttribute("aria-hidden", "true");
    var button = element("button", { type: "button", value: id }, [
      symbol, element("span", { className: "name", textContent: id })
    ]);
    button.addEventListener("click", function () { show(id); });
    return button;
  });

  function build() {
    var ask = element("span", { id: "ask", textContent: "Pick one:" });
    var choices = element("span", { className: "choices" }, buttons);
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-labelledby", "ask");
    control.append(ask, " ", choices);
  }

  function mark() {
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.value === current)); });
  }

  /* Keeps ?v= in step, so that a reload or a copied address shows the same version. */
  function address() {
    var url = new URL(location.href);
    if (current === Versions.DEFAULT) url.searchParams.delete("v");
    else url.searchParams.set("v", current);
    try { history.replaceState(history.state, "", url); } catch (e) { /* some file:// pages */ }
  }

  function show(id) {
    if (id === current) return;
    var move = !calm.matches;
    var wordsBefore = move && words.snapshot();
    var blocksBefore = move && blocks.snapshot();
    Motion.land();
    /* A page that becomes too short to stay scrolled would jump, and the buttons with it. */
    document.body.style.minHeight = window.scrollY > 0 ? window.scrollY + window.innerHeight + "px" : "";
    html.dataset.v = current = id;
    mark();
    address();
    if (!move) return;
    words.fly(wordsBefore);
    blocks.fly(blocksBefore);
    Motion.settle();
  }

  window.addEventListener("resize", Motion.land);
  window.addEventListener("scroll", function () {
    if (window.scrollY <= 0) document.body.style.minHeight = "";
  }, { passive: true });

  build();
  mark();
})();
