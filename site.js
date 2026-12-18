/* Shared keyboard behavior. Does not change page copy. */
(function () {
  document.querySelectorAll(".badge-date").forEach(function (el) {
    var prev = el.previousSibling;
    if (prev && prev.nodeType === 3) prev.textContent = prev.textContent.replace(/\s+$/, "\u00a0");
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = document.querySelectorAll("details[open]");
    for (var i = 0; i < open.length; i++) {
      var d = open[i];
      var summary = d.querySelector("summary");
      var inside = d.contains(document.activeElement);
      d.open = false;
      if (inside && summary) summary.focus();
    }
  });
})();
