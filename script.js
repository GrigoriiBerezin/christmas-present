/* ============================================================
   СЕМЕЙНАЯ ПОЧТА — заглушка до 7 января: только снег
   ============================================================ */

(function () {
  "use strict";

  var snow = document.getElementById("snow");
  if (!snow) return;

  var COUNT = 40;
  for (var i = 0; i < COUNT; i++) {
    var flake = document.createElement("span");
    flake.className = "snowflake";
    flake.textContent = "❄";
    flake.style.left = (Math.random() * 100) + "%";
    flake.style.fontSize = (9 + Math.random() * 16) + "px";
    flake.style.opacity = (0.35 + Math.random() * 0.55).toFixed(2);
    flake.style.animationDuration = (7 + Math.random() * 9) + "s";
    flake.style.animationDelay = (-Math.random() * 16) + "s";
    snow.appendChild(flake);
  }
})();
