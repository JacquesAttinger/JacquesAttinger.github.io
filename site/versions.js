/* The versions of the page, shortest first. This is the only place that lists them.
   No page access, so tests/ can run it.

   The HTML marks the pieces of each version with data-in, and style.css has one rule
   per version that hides the others. */
var Versions = (function () {
  "use strict";

  var IDS = ["short", "medium", "long"];
  /* What the buttons show. If ε is tiny, 1/ε is huge. */
  var SYMBOLS = { short: "ε", medium: "1", long: "1/ε" };
  var DEFAULT = "medium";

  /* The version named by ?v= in the address, or the default. */
  function fromQuery(search) {
    var id = new URLSearchParams(search).get("v");
    return IDS.indexOf(id) < 0 ? DEFAULT : id;
  }

  return { IDS: IDS, SYMBOLS: SYMBOLS, DEFAULT: DEFAULT, fromQuery: fromQuery };
})();
if (typeof module !== "undefined") module.exports = Versions;
