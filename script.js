/* ============================================================
   НОВОГОДНЯЯ ПОЧТА — логика
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Тексты для каждой семьи ---------- */

  var FAMILIES = {
    parents: {
      greeting: "Дорогие мама и папа!",
      dedication: "Для мамы и папы",
      prize: "Вы станете<br>бабушкой и дедушкой 👶🍼",
      signature: "С любовью, ваши дети",
      number: "БИЛЕТ № 07-01"
    },
    grandparents: {
      greeting: "Дорогие бабушка и дедушка!",
      dedication: "Для бабушки и дедушки",
      prize: "Вы станете прабабушкой и прадедушкой 👶🍼✨",
      signature: "С любовью, ваши внуки",
      number: "БИЛЕТ № 07-02"
    }
  };

  /* Доля стёртой поверхности, при которой полоска открывается целиком.
     Меньше — покажется и при частичном стирании. */
  var FULL_REVEAL_THRESHOLD = 0.9;

  /* ---------- Элементы ---------- */

  var sceneTable = document.getElementById("scene-table");
  var sceneOpen = document.getElementById("scene-open");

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
  var currentBtn = null; // кнопка-конверт, из которого прилетел текущий
  var session = 0;   // защита от «прострелов» таймеров после смены сцены
  var openState = 0; // 0 — конверт закрыт, 1 — открытка выехала, 2 — открытка перевернута

  var openHint = document.getElementById("openHint");
  var btnHome = document.getElementById("btnHome");

  var scratch = null;     // текущее состояние стирашки (пересоздаётся на каждый билет)

  /* ============================================================
     ПЕРЕХОДЫ МЕЖДУ СЦЕНАМИ
     ============================================================ */

  function showScene(scene) {
    [sceneTable, sceneOpen].forEach(function (s) { s.hidden = true; });
    scene.hidden = false;
  }

  var tableBusy = false; // идёт перелёт конверта со стола

  document.querySelectorAll(".env-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (tableBusy) return;
      tableBusy = true;
      session++;
      currentFamily = FAMILIES[btn.dataset.family];
      currentBtn = btn;
      openState = 0;
      setupEnvelope();
      takeEnvelope(btn);
    });
  });

  /* Конверт со стола летит и вырастает ровно до места, где его уже
     ждёт «настоящий» конверт сцены вскрытия, и подменяется им без
     скачка. Летит клон-двойник: оригинал остаётся на столе и тает,
     поэтому раскладка стола не меняется и соседний конверт не дёргается */
  function takeEnvelope(btn) {
    var token = session;
    var env = btn.querySelector(".env-btn__envelope");

    // Сцена вскрытия показывается сразу — фон общий, а её конверт
    // спрятан классом is-preparing, так что внешне ничего не меняется.
    // Зато уже можно измерить, куда конверту нужно прилететь.
    sceneOpen.classList.add("is-preparing");
    sceneOpen.hidden = false;
    btnHome.classList.add("is-hidden");

    var target = envelope.getBoundingClientRect();

    var r = env.getBoundingClientRect();
    var ghost = env.cloneNode(true);
    ghost.classList.add("env-btn__envelope--ghost");
    ghost.style.left = r.left + "px";
    ghost.style.top = r.top + "px";
    ghost.style.width = r.width + "px";
    ghost.style.height = r.height + "px";
    document.body.appendChild(ghost);

    sceneTable.classList.add("is-taking");
    btn.classList.add("is-taking");

    // Стартуем со следующего кадра, чтобы браузер зафиксировал
    // исходные координаты клона до анимации
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        ghost.style.left = target.left + "px";
        ghost.style.top = target.top + "px";
        ghost.style.width = target.width + "px";
        ghost.style.height = target.height + "px";
      });
    });

    setTimeout(function () {
      ghost.remove();
      if (token !== session) return;
      // Двойник долетел — включаем настоящий конверт на его месте.
      // 1050мс чуть больше перехода 0.9с (стартованного на кадр позже):
      // даём двойнику полностью приземлиться, иначе подмена срежет анимацию
      sceneOpen.classList.remove("is-preparing");
      sceneTable.hidden = true;
      sceneTable.classList.remove("is-taking");
      btn.classList.remove("is-taking");
      btnHome.classList.remove("is-hidden");
      tableBusy = false;
      // Покрытие стирашки рисуем заранее, до переворота: иначе приз
      // мелькает под прозрачным canvas во время анимации
      initScratch();
    }, 1050);
  }

  /* Реверс перелёта: двойник летит от конверта сцены вскрытия обратно
     на место конверта на столе и подменяется настоящим. Стол в это время
     проявляется из тумана (is-taking → его снятие даёт fade-in декораций).
     Доступно, только пока конверт ещё не вскрыт */
  function putEnvelopeBack(btn) {
    var token = session;
    var env = btn.querySelector(".env-btn__envelope");

    // Конверт сцены исчезает — на его месте мгновенно возникает двойник
    sceneOpen.classList.add("is-preparing");
    btnHome.classList.add("is-hidden");

    // Слот конверта на столе пустует во время обратного полёта,
    // декорации стола стартуют скрытыми и проявятся после старта полёта
    btn.classList.add("is-taking");
    sceneTable.classList.add("is-taking");
    sceneTable.hidden = false;

    // Замерять слот можно только после показа стола: у display:none
    // getBoundingClientRect возвращает нули
    var slot = env.getBoundingClientRect();
    var from = envelope.getBoundingClientRect();

    var ghost = env.cloneNode(true);
    ghost.classList.add("env-btn__envelope--ghost");
    ghost.style.left = from.left + "px";
    ghost.style.top = from.top + "px";
    ghost.style.width = from.width + "px";
    ghost.style.height = from.height + "px";
    document.body.appendChild(ghost);

    // Со следующего кадра: стол проявляется, двойник летит в слот
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        sceneTable.classList.remove("is-taking");
        ghost.style.left = slot.left + "px";
        ghost.style.top = slot.top + "px";
        ghost.style.width = slot.width + "px";
        ghost.style.height = slot.height + "px";
      });
    });

    // Двойник приземлился: настоящий конверт проявляется ПОД ним
    // (пиксель в пиксель, переход невидим), затем двойник убираем
    setTimeout(function () {
      if (token === session) btn.classList.remove("is-taking");
      setTimeout(function () {
        ghost.remove();
        if (token !== session) return;
        sceneOpen.hidden = true;
        sceneOpen.classList.remove("is-preparing");
        // is-hidden с кнопки НЕ снимаем: мы на столе, кнопка нужна
        // только на сцене вскрытия и появится при следующем перелёте
        tableBusy = false;
      }, 500); // столько же, сколько fade-in кнопки
    }, 1050);
  }

  /* «Назад» на сцене вскрытия: работает, только пока конверт не вскрыт —
     после вскрытия возврат уже с билета (кнопка на самом билете) */
  btnHome.addEventListener("click", function () {
    if (openState !== 0 || tableBusy || !currentBtn) return;
    tableBusy = true;
    session++;
    var btn = currentBtn;
    currentFamily = null;
    currentBtn = null;
    openState = 0;
    scratch = null;
    putEnvelopeBack(btn);
  });

  /* «Назад» с билета: полный реверс. Открытка крутится обратно лицевой
     стороной → прыгает в конверт → конверт восстанавливается вокруг неё
     (карман и задник проявляются, крышка закрывается, печать встаёт
     на место) → целым конвертом летит назад на стол */
  btnBack.addEventListener("click", function (e) {
    e.stopPropagation(); // клик по кнопке не должен переворачивать открытку обратно
    if (tableBusy || openState !== 2) return;
    tableBusy = true;
    session++;
    var token = session;
    var btn = currentBtn;
    currentFamily = null;
    currentBtn = null;
    openState = 0;
    scratch = null;
    btnHome.classList.add("is-hidden");

    // Акт 1: снять переворот — открытка разворачивается лицевой стороной (0.8s)
    envelope.classList.remove("is-flipped");

    // Акт 2: открытка опускается в конверт (0.6s), одновременно конверт
    // восстанавливается: задник/карман проявляются, крышка закрывается (0.7s),
    // печать возвращается на место
    setTimeout(function () {
      if (token !== session) return;
      envelope.classList.remove("is-rising", "is-open", "is-cracked");
    }, 850);

    // Акт 3: конверт цел — знакомый обратный перелёт к слоту на столе
    setTimeout(function () {
      if (token !== session) return;
      putEnvelopeBack(btn);
    }, 1600);
  });

  /* ============================================================
     СЦЕНА 2: КОНВЕРТ + ВСКРЫТИЕ ПО КЛИКУ
     ============================================================ */

  function setupEnvelope() {
    envelope.classList.remove("is-cracked", "is-open", "is-flipped", "is-rising");
    letterGreeting.textContent = currentFamily.greeting;
    openHint.textContent = "Нажмите на конверт, чтобы вскрыть его";
    openHint.style.opacity = "";
    fillTicket();
  }

  function fillTicket() {
    ticketDedication.textContent = currentFamily.dedication;
    ticketNumber.textContent = currentFamily.number;
    ticketSignature.textContent = currentFamily.signature;
    prizeEl.innerHTML = currentFamily.prize; // в тексте приза бывает <br>
    prizeEl.classList.remove("is-revealed");
  }

  envelope.addEventListener("click", function () {
    if (sceneOpen.hidden || !currentFamily || tableBusy) return;
    if (openState === 0) playOpenAnimation();
    else if (openState === 1) playFlipAnimation();
  });

  function playOpenAnimation() {
    openState = 1;
    var token = session;

    envelope.classList.add("is-cracked"); // печать треснула
    btnHome.classList.add("is-hidden"); // назад — уже только с билета

    setTimeout(function () {
      if (token !== session) return;
      envelope.classList.add("is-open");  // крышка открывается, из прорези видна верхушка открытки
      openHint.textContent = "Нажмите на открытку, чтобы перевернуть её";
    }, 550); // даём печати почти отлететь, прежде чем крышка тронется

    // Крышка легла (0.55с + 0.7с) — теперь открытка выпрыгивает:
    // класс is-rising поднимает её z-index над конвертом и запускает анимацию
    setTimeout(function () {
      if (token !== session) return;
      envelope.classList.add("is-rising");
    }, 1250);
  }

  function playFlipAnimation() {
    openState = 2;

    envelope.classList.add("is-flipped"); // открытка разворачивается билетом к зрителю
    openHint.style.opacity = "0";

    // Покрытие уже нарисовано в initScratch при входе в сцену —
    // страховка на случай, если его вдруг нет
    if (!scratch) initScratch();
  }

  /* ---------- Стираемая полоска ---------- */

  function initScratch() {
    var ctx = canvas.getContext("2d");
    var wrap = canvas.parentElement;

    scratch = {
      ctx: ctx,
      wrap: wrap,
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

    // Все дальнейшие координаты — в CSS-пикселях: transform
    // масштабирует их во внутренние пиксели холста.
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

    // Координаты уже в CSS-пикселях (см. setTransform в paintCover) —
    // умножать на devicePixelRatio здесь нельзя, иначе будет сдвиг.
    ctx.globalCompositeOperation = "destination-out";

    if (scratch.lastX !== null) {
      ctx.beginPath();
      ctx.lineWidth = 48;
      ctx.lineCap = "round";
      ctx.moveTo(scratch.lastX, scratch.lastY);
      ctx.lineTo(x, y);
      ctx.strokeStyle = "#000";
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    scratch.lastX = x;
    scratch.lastY = y;

    // Подсказку убираем после первых штрихов
    if (scratch.strokes === 1) scratchHint.classList.add("is-hidden");
    scratch.strokes++;

    if (scratch.strokes % 6 === 0) checkProgress();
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
    var step = 8; // выборка каждого 2-го пикселя
    for (var i = 3; i < data.length; i += 4 * step) {
      total++;
      if (data[i] < 16) clear++;
    }

    // Полоска открывается целиком только при почти полном стирании
    if (total > 0 && clear / total >= FULL_REVEAL_THRESHOLD) {
      scratch.finished = true;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      scratchHint.classList.add("is-hidden");
      prizeEl.classList.add("is-revealed");
      throwConfetti();
    }
  }

  /* ---------- Конфети при полном стирании ---------- */

  function throwConfetti() {
    var COLORS = ["#e74c3c", "#f0cf6e", "#2e7d4f", "#5dade2", "#c94f7c", "#fff8e7"];
    var container = document.createElement("div");
    container.className = "confetti";
    document.body.appendChild(container);

    for (var i = 0; i < 60; i++) {
      var piece = document.createElement("i");
      var fromLeft = i % 2 === 0;
      piece.className = "confetti__piece " + (fromLeft ? "confetti__piece--left" : "confetti__piece--right");
      piece.style.left = fromLeft ? "0" : "100%";
      piece.style.top = (5 + Math.random() * 60) + "vh";
      piece.style.background = COLORS[i % COLORS.length];
      piece.style.width = (6 + Math.random() * 7) + "px";
      piece.style.height = (9 + Math.random() * 8) + "px";
      piece.style.animationDuration = (1.5 + Math.random() * 1.5) + "s";
      piece.style.animationDelay = (Math.random() * 0.4) + "s";
      container.appendChild(piece);
    }

    setTimeout(function () { container.remove(); }, 4000);
  }

  /* ---------- События стирашки (вешаются один раз) ---------- */

  function pointerPos(e) {
    var r = canvas.getBoundingClientRect();
    var src = e.touches ? e.touches[0] : e;
    return { x: src.clientX - r.left, y: src.clientY - r.top };
  }

  canvas.addEventListener("mousedown", function (e) {
    if (!scratch || scratch.finished || openState !== 2) return;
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
    if (!scratch || scratch.finished || openState !== 2) return;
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

  /* ============================================================
     СНЕГ
     ============================================================ */

  (function makeSnow() {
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
})();
