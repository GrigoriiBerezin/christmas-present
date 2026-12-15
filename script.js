/* ============================================================
   СЕМЕЙНАЯ ПОЧТА — логика
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Тексты для каждой семьи ---------- */

  var FAMILIES = {
    parents: {
      greeting: "Дорогие мама и папа!",
      dedication: "Для мамы и папы",
      prize: "Взаимная, крепкая и настоящая любовь",
      signature: "С любовью, ваши дети",
      number: "БИЛЕТ № 07-01"
    },
    grandparents: {
      greeting: "Дорогие бабушка и дедушка!",
      dedication: "Для бабушки и дедушки",
      prize: "Бесконечная нежность и наша благодарность",
      signature: "С любовью, ваши внуки",
      number: "БИЛЕТ № 07-02"
    }
  };

  /* ---------- Элементы ---------- */

  var sceneTable = document.getElementById("scene-table");
  var sceneOpen = document.getElementById("scene-open");
  var sceneTicket = document.getElementById("scene-ticket");

  var envelope = document.getElementById("envelope");
  var letterGreeting = document.getElementById("letterGreeting");

  var ticketDedication = document.getElementById("ticketDedication");
  var ticketNumber = document.getElementById("ticketNumber");
  var ticketSignature = document.getElementById("ticketSignature");
  var prizeEl = document.getElementById("prize");

  var canvas = document.getElementById("scratch");
  var scratchHint = document.getElementById("scratchHint");
  var btnBack = document.getElementById("btnBack");

  var currentFamily = null;
  var session = 0;        // защита от «прострелов» таймеров после смены сцены
  var openPlayed = false; // анимация вскрытия уже запущена

  var scratch = null;     // текущее состояние стирашки (пересоздаётся на каждый билет)

  /* ============================================================
     ПЕРЕХОДЫ МЕЖДУ СЦЕНАМИ
     ============================================================ */

  function showScene(scene) {
    [sceneTable, sceneOpen, sceneTicket].forEach(function (s) { s.hidden = true; });
    scene.hidden = false;
    window.scrollTo(0, 0);
  }

  document.querySelectorAll(".env-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      session++;
      currentFamily = FAMILIES[btn.dataset.family];
      openPlayed = false;
      setupEnvelope();
      showScene(sceneOpen);
    });
  });

  btnBack.addEventListener("click", function () {
    session++;
    currentFamily = null;
    showScene(sceneTable);
  });

  /* ============================================================
     СЦЕНА 2: КОНВЕРТ + ВСКРЫТИЕ ПРИ ПРОЛИСТЫВАНИИ
     ============================================================ */

  function setupEnvelope() {
    envelope.classList.remove("is-cracked", "is-open", "is-flown");
    letterGreeting.textContent = currentFamily.greeting;
    // Запас высоты для пролистывания задан в CSS (.scene--open { min-height: 175vh }),
    // конверт «прилип» к экрану (.open-stage { position: sticky })
  }

  window.addEventListener("scroll", throttle(onScroll, 80));

  function onScroll() {
    if (sceneOpen.hidden || !currentFamily || openPlayed) return;
    var rect = sceneOpen.getBoundingClientRect();
    if (-rect.top > 30) playOpenAnimation();
  }

  function playOpenAnimation() {
    openPlayed = true;
    var token = session;

    envelope.classList.add("is-cracked"); // печать треснула

    setTimeout(function () {
      if (token !== session) return;
      envelope.classList.add("is-open");  // крышка открылась, письмо выехало
    }, 450);

    setTimeout(function () {
      if (token !== session) return;
      envelope.classList.add("is-flown"); // конверт с письмом улетают
    }, 1600);

    setTimeout(function () {
      if (token !== session) return;
      showTicket();
    }, 2350);
  }

  /* ============================================================
     СЦЕНА 3: БИЛЕТ СО СТИРАЕМОЙ ПОЛОСКОЙ
     ============================================================ */

  function showTicket() {
    ticketDedication.textContent = currentFamily.dedication;
    ticketNumber.textContent = currentFamily.number;
    ticketSignature.textContent = currentFamily.signature;
    prizeEl.textContent = currentFamily.prize;
    prizeEl.classList.remove("is-revealed");

    showScene(sceneTicket);

    // Ждём отрисовки сцены, затем готовим свежую стирашку
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        initScratch();
      });
    });
  }

  /* ---------- Стираемая полоска ---------- */

  function initScratch() {
    var ctx = canvas.getContext("2d");
    var wrap = canvas.parentElement;

    scratch = {
      ctx: ctx,
      wrap: wrap,
      scale: 1,
      finished: false,
      dragging: false,
      lastX: null,
      lastY: null,
      strokes: 0
    };

    paintCover();
  }

  function paintCover() {
    var ctx = scratch.ctx;
    var wrap = scratch.wrap;
    var dpr = window.devicePixelRatio || 1;
    var w = wrap.clientWidth;
    var h = wrap.clientHeight;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scratch.scale = dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";

    // Металлическая поверхность «стирашки»
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#9aa0a6");
    grad.addColorStop(0.25, "#c6cbd1");
    grad.addColorStop(0.5, "#8d9399");
    grad.addColorStop(0.75, "#b8bec4");
    grad.addColorStop(1, "#9aa0a6");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Горизонтальные полоски
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1;
    for (var y = 6; y < h; y += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Надпись на покрытии
    ctx.fillStyle = "rgba(55,55,55,0.8)";
    ctx.font = "bold " + Math.max(12, Math.round(w * 0.05)) + "px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ПОТРИТЕ ЗДЕСЬ", w / 2, h / 2);

    scratchHint.classList.remove("is-hidden");
  }

  function scratchAt(x, y) {
    var ctx = scratch.ctx;
    var s = scratch.scale;
    var cx = x * s;
    var cy = y * s;

    ctx.globalCompositeOperation = "destination-out";

    if (scratch.lastX !== null) {
      ctx.beginPath();
      ctx.lineWidth = 48 * s;
      ctx.lineCap = "round";
      ctx.moveTo(scratch.lastX * s, scratch.lastY * s);
      ctx.lineTo(cx, cy);
      ctx.strokeStyle = "#000";
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
    ctx.fill();

    scratch.lastX = x;
    scratch.lastY = y;

    // Подсказку убираем после первых штрихов
    if (scratch.strokes === 1) scratchHint.classList.add("is-hidden");
    scratch.strokes++;

    if (scratch.strokes % 8 === 0) checkProgress();
  }

  function checkProgress() {
    if (scratch.finished) return;
    var ctx = scratch.ctx;
    var data;
    try {
      data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    } catch (err) {
      return; // недоступно — просто не проверяем
    }

    var clear = 0;
    var total = 0;
    var step = 16; // выборка каждого 4-го пикселя
    for (var i = 3; i < data.length; i += 4 * step) {
      total++;
      if (data[i] < 16) clear++;
    }

    if (total > 0 && clear / total > 0.55) {
      scratch.finished = true;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      scratchHint.classList.add("is-hidden");
      prizeEl.classList.add("is-revealed");
    }
  }

  /* ---------- События стирашки (вешаются один раз) ---------- */

  function pointerPos(e) {
    var r = canvas.getBoundingClientRect();
    var src = e.touches ? e.touches[0] : e;
    return { x: src.clientX - r.left, y: src.clientY - r.top };
  }

  canvas.addEventListener("mousedown", function (e) {
    if (!scratch || scratch.finished) return;
    scratch.dragging = true;
    scratch.lastX = scratch.lastY = null;
    var p = pointerPos(e);
    scratchAt(p.x, p.y);
    e.preventDefault();
  });

  window.addEventListener("mousemove", function (e) {
    if (!scratch || !scratch.dragging || scratch.finished) return;
    var p = pointerPos(e);
    scratchAt(p.x, p.y);
    e.preventDefault();
  });

  window.addEventListener("mouseup", function () {
    if (scratch && scratch.dragging) {
      checkProgress(); // финальная проверка, если остановились между отсечками
    }
    if (scratch) {
      scratch.dragging = false;
      scratch.lastX = scratch.lastY = null;
    }
  });

  canvas.addEventListener("touchstart", function (e) {
    if (!scratch || scratch.finished) return;
    scratch.dragging = true;
    scratch.lastX = scratch.lastY = null;
    var p = pointerPos(e);
    scratchAt(p.x, p.y);
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener("touchmove", function (e) {
    if (!scratch || !scratch.dragging || scratch.finished) return;
    var p = pointerPos(e);
    scratchAt(p.x, p.y);
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener("touchend", function () {
    if (scratch && scratch.dragging) {
      checkProgress(); // финальная проверка, если остановились между отсечками
    }
    if (scratch) {
      scratch.dragging = false;
      scratch.lastX = scratch.lastY = null;
    }
  });

  // Поворот экрана / изменение окна: перерисовываем покрытие,
  // если стирашка ещё не вскрыта
  var resizeTimer = null;
  window.addEventListener("resize", function () {
    if (!scratch || scratch.finished) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(paintCover, 200);
  });

  /* ---------- Утилита ---------- */

  function throttle(fn, ms) {
    var t = 0;
    return function () {
      var now = Date.now();
      if (now - t >= ms) {
        t = now;
        fn.apply(this, arguments);
      }
    };
  }
})();
