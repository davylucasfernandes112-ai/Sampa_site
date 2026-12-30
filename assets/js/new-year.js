(function () {
  "use strict";

  /* Sampa 2027: desligamento global em um único ponto. */
  var CONFIG = {
    enabled: true,
    creatorId: "1101690741694144693",
    timezone: "America/Sao_Paulo",
    startsAt: "2026-12-29T00:00:00-03:00",
    countdownDay: "2026-12-31",
    endsAt: "2027-01-08T00:00:00-03:00"
  };

  var simMode = "real";
  var simNow = null;
  var simAnchorReal = 0;
  var layer = null;
  var countdownCard = null;
  var testDialog = null;
  var greetingDialog = null;
  var lastCursorAt = 0;
  var lastBurstAt = 0;
  var greetingShown = false;
  var burstCount = 0;
  var timer = null;

  function byId(id) { return document.getElementById(id); }
  function brNow() {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: CONFIG.timezone, year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date()).reduce(function (out, part) {
      if (part.type !== "literal") out[part.type] = part.value;
      return out;
    }, {});
    return new Date(parts.year + "-" + parts.month + "-" + parts.day + "T" +
      parts.hour + ":" + parts.minute + ":" + parts.second + "-03:00");
  }
  function effectiveNow() {
    return simNow ? new Date(simNow.getTime() + (Date.now() - simAnchorReal)) : brNow();
  }
  function isCreator() {
    var profile = byId("personalUserId");
    return !!profile && profile.textContent.replace(/\D/g, "") === CONFIG.creatorId;
  }
  function isLoggedIn() {
    var shell = document.querySelector(".app-shell");
    return !!shell && !shell.hidden;
  }
  function greetingStorageKey() {
    var profile = byId("personalUserId");
    var userId = profile ? profile.textContent.replace(/\D/g, "") : "unknown";
    return "sampa.newyear.greeting.seen.2027." + (userId || "unknown");
  }
  function reduceMotion() {
    var toggle = byId("reduceMotionToggle");
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) ||
      !!(toggle && toggle.checked);
  }
  function activeByDate(now) {
    return CONFIG.enabled && localStorage.getItem("sampa.newyear.disabled") !== "1" && now >= new Date(CONFIG.startsAt) && now < new Date(CONFIG.endsAt);
  }
  function setText(node, value) { if (node) node.textContent = value; }
  function formatCountdown(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var days = Math.floor(total / 86400);
    var hours = Math.floor((total % 86400) / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var seconds = total % 60;
    return { days: days, hours: hours, minutes: minutes, seconds: seconds };
  }
  function pad(value) { return String(value).padStart(2, "0"); }

  function ensureLayer() {
    if (layer || !document.querySelector(".content")) return;
    layer = document.createElement("div");
    layer.className = "newyear-effects-layer";
    layer.setAttribute("aria-hidden", "true");
    document.querySelector(".content").prepend(layer);
  }

  function ensureCountdown() {
    if (countdownCard || !byId("page-inicio")) return;
    countdownCard = document.createElement("section");
    countdownCard.className = "newyear-countdown-card";
    countdownCard.id = "newyearCountdown";
    countdownCard.setAttribute("aria-live", "off");
    countdownCard.innerHTML =
      '<div class="newyear-countdown-copy"><span class="newyear-eyebrow">CONTAGEM REGRESSIVA</span>' +
      '<strong>Estamos chegando à virada.</strong><small id="newyearCountdownCaption">A contagem termina à meia-noite de Brasília.</small></div>' +
      '<div class="newyear-countdown-time" aria-label="Tempo restante">' +
      '<span><b id="newyearDays">00</b><small>dias</small></span>' +
      '<span><b id="newyearHours">00</b><small>horas</small></span>' +
      '<span><b id="newyearMinutes">00</b><small>min</small></span>' +
      '<span><b id="newyearSeconds">00</b><small>seg</small></span></div>';
    var hero = document.querySelector("#page-inicio .personal-hero-card");
    if (hero && hero.parentNode) hero.parentNode.insertBefore(countdownCard, hero.nextSibling);
  }

  function createDialog(className, title, body, buttonLabel) {
    var dialog = document.createElement("div");
    dialog.className = className;
    dialog.hidden = true;
    dialog.innerHTML = '<div class="newyear-dialog-backdrop" data-newyear-close></div>' +
      '<section class="newyear-dialog-card" role="dialog" aria-modal="true" aria-labelledby="' +
      className + '-title"><span class="newyear-dialog-mark" aria-hidden="true">✦</span>' +
      '<p class="newyear-eyebrow">CENTRAL DA STAFF</p><h2 id="' + className +
      '-title"></h2><p class="newyear-dialog-copy"></p><button type="button" class="newyear-primary" data-newyear-close></button></section>';
    dialog.querySelector("h2").textContent = title;
    dialog.querySelector(".newyear-dialog-copy").textContent = body;
    dialog.querySelector("button").textContent = buttonLabel;
    dialog.addEventListener("click", function (event) {
      if (event.target.closest("[data-newyear-close]")) closeDialog(dialog);
    });
    document.body.appendChild(dialog);
    return dialog;
  }
  function closeDialog(dialog) {
    if (dialog) dialog.hidden = true;
    if (layer) layer.classList.remove("newyear-celebrating");
  }
  function showGreeting(force) {
    if (!greetingDialog) {
      greetingDialog = createDialog(
        "newyear-greeting-dialog", "Feliz 2027!",
        "Que este novo ano traga conquistas, união e novas histórias para toda a equipe.",
        "Entrar na Central"
      );
      var yearTransition = document.createElement("div");
      yearTransition.className = "newyear-year-transition";
      yearTransition.innerHTML = '<span>2026</span><i aria-hidden="true">→</i><strong>2027</strong>';
      greetingDialog.querySelector(".newyear-dialog-card").insertBefore(yearTransition, greetingDialog.querySelector("h2"));
    }
    if (!force && localStorage.getItem(greetingStorageKey()) === "2027") return;
    greetingDialog.hidden = false;
    if (layer && !reduceMotion()) layer.classList.add("newyear-celebrating");
    if (!force) localStorage.setItem(greetingStorageKey(), "2027");
    launchConfetti(34);
  }

  function launchConfetti(amount) {
    if (!layer || reduceMotion() || !activeByDate(effectiveNow()) || localStorage.getItem("sampa.newyear.discreet") === "1") return;
    var count = Math.min(amount || 22, 42);
    for (var i = 0; i < count; i++) {
      var piece = document.createElement("i");
      piece.className = "newyear-confetti";
      piece.style.left = (5 + Math.random() * 90) + "%";
      piece.style.setProperty("--fall-delay", (Math.random() * 450) + "ms");
      piece.style.setProperty("--fall-x", ((Math.random() - .5) * 180) + "px");
      piece.style.setProperty("--fall-rotate", ((Math.random() - .5) * 700) + "deg");
      layer.appendChild(piece);
      window.setTimeout(function (node) { if (node && node.parentNode) node.remove(); }, 2600, piece);
    }
  }

  function createBurst(x, y, size) {
    if (!layer || reduceMotion() || burstCount >= 7) return;
    var burst = document.createElement("span");
    burst.className = "newyear-firework-burst";
    burst.style.left = x + "px";
    burst.style.top = y + "px";
    var particles = 16;
    for (var i = 0; i < particles; i++) {
      var spark = document.createElement("i");
      var angle = (Math.PI * 2 * i / particles) + (Math.random() * .14);
      var distance = (size || 34) * (.72 + Math.random() * .48);
      spark.style.setProperty("--spark-x", (Math.cos(angle) * distance) + "px");
      spark.style.setProperty("--spark-y", (Math.sin(angle) * distance) + "px");
      spark.style.setProperty("--spark-delay", (Math.random() * 70) + "ms");
      spark.className = i % 4 === 0 ? "is-red" : (i % 3 === 0 ? "is-white" : "is-gold");
      burst.appendChild(spark);
    }
    layer.appendChild(burst);
    burstCount++;
    window.setTimeout(function () {
      burst.remove();
      burstCount = Math.max(0, burstCount - 1);
    }, 850);
  }

  function targetIsProtected(target) {
    return !!target.closest([
      ".panel-card", ".stat-card", ".personal-hero-card", ".profile-detail-card",
      ".calendar-event-card", ".calendar-month-card", ".calendar-selected-day-card",
      ".ranking-podium-card", ".ranking-row", ".chart-card", ".chart-panel",
      "article", "button", "a", "input", "select", "textarea", "canvas", "svg",
      "[role]", "[data-page-link]", ".page-heading", ".section-title"
    ].join(","));
  }

  function addBackgroundFireworks() {
    var content = document.querySelector(".content");
    if (!content || content.dataset.newyearFireworksBound) return;
    content.dataset.newyearFireworksBound = "true";
    content.addEventListener("click", function (event) {
      if (!activeByDate(effectiveNow()) || !isLoggedIn() || localStorage.getItem("sampa.newyear.discreet") === "1") return;
      if (event.target.closest(".newyear-test-dialog,.newyear-greeting-dialog")) return;
      if (targetIsProtected(event.target)) return;
      var rect = content.getBoundingClientRect();
      var x = event.clientX - rect.left + content.scrollLeft;
      var y = event.clientY - rect.top + content.scrollTop;
      var now = Date.now();
      if (now - lastBurstAt < 90) return;
      lastBurstAt = now;
      createBurst(x, y, 34);
    });
  }

  function addCursorSparkles() {
    var content = document.querySelector(".content");
    if (!content || content.dataset.newyearCursorBound) return;
    content.dataset.newyearCursorBound = "true";
    content.addEventListener("pointermove", function (event) {
      if (event.pointerType !== "mouse" || !activeByDate(effectiveNow()) || !isLoggedIn() ||
          reduceMotion() || localStorage.getItem("sampa.newyear.discreet") === "1" ||
          targetIsProtected(event.target)) return;
      var now = Date.now();
      if (now - lastCursorAt < 115) return;
      lastCursorAt = now;
      var sparkle = document.createElement("i");
      sparkle.className = "newyear-cursor-sparkle";
      var rect = content.getBoundingClientRect();
      sparkle.style.left = (event.clientX - rect.left + content.scrollLeft) + "px";
      sparkle.style.top = (event.clientY - rect.top + content.scrollTop) + "px";
      layer.appendChild(sparkle);
      window.setTimeout(function () { sparkle.remove(); }, 650);
    });
  }

  function buildDiscreetSetting() {
    var settings = document.querySelector(".sidebar-settings");
    if (!settings || byId("newyearDiscreetToggle")) return;
    var label = document.createElement("label");
    label.className = "motion-setting newyear-discreet-setting";
    label.id = "newyearDiscreetSetting";
    label.hidden = true;
    label.htmlFor = "newyearDiscreetToggle";
    label.innerHTML = '<span><strong>Decoração discreta</strong><small>Desativa fogos e partículas</small></span><input id="newyearDiscreetToggle" type="checkbox"><i aria-hidden="true"></i>';
    var motion = byId("reduceMotionToggle");
    if (motion && motion.closest(".motion-setting")) motion.closest(".motion-setting").insertAdjacentElement("afterend", label);
    else settings.appendChild(label);
    byId("newyearDiscreetToggle").addEventListener("change", function (event) {
      localStorage.setItem("sampa.newyear.discreet", event.target.checked ? "1" : "0");
      render();
    });
  }

  function buildTestPanel() {
    var settings = document.querySelector(".sidebar-settings");
    if (!settings || byId("newyearTestOpen")) return;
    var button = document.createElement("button");
    button.type = "button";
    button.id = "newyearTestOpen";
    button.className = "newyear-test-open";
    button.hidden = true;
    button.innerHTML = '<span aria-hidden="true">✦</span> Testes da edição Sampa 2027';
    settings.appendChild(button);

    testDialog = document.createElement("div");
    testDialog.className = "newyear-test-dialog";
    testDialog.hidden = true;
    testDialog.innerHTML =
      '<div class="newyear-dialog-backdrop" data-test-close></div><section class="newyear-test-panel" role="dialog" aria-modal="true" aria-labelledby="newyearTestTitle">' +
      '<div class="newyear-test-heading"><div><span class="newyear-eyebrow">ACESSO EXCLUSIVO DO CRIADOR</span><h2 id="newyearTestTitle">Central de Testes</h2></div><button type="button" class="newyear-test-close" data-test-close aria-label="Fechar">×</button></div>' +
      '<p class="newyear-test-description">Simule cada etapa sem alterar a data real, os dados ou a experiência dos demais integrantes.</p>' +
      '<div class="newyear-test-status" id="newyearTestStatus">Modo real · aguardando cenário</div>' +
      '<div class="newyear-test-scenarios">' +
      '<button type="button" data-sim="minute">Faltando 1 minuto</button><button type="button" data-sim="ten">Últimos 10 segundos</button>' +
      '<button type="button" data-sim="midnight">Meia-noite · virada</button><button type="button" data-sim="after">Depois da virada</button>' +
      '<button type="button" data-sim="jan7">7 de janeiro</button><button type="button" data-sim="jan8">8 de janeiro · encerrado</button></div>' +
      '<div class="newyear-test-controls"><button type="button" id="newyearReplay">Reproduzir boas-vindas</button><button type="button" id="newyearConfetti">Testar confetes</button><button type="button" id="newyearFirework">Testar fogos</button><button type="button" id="newyearDiscreet">Ativar modo discreto</button><button type="button" id="newyearDisable">Desativar decoração neste navegador</button></div>' +
      '<div class="newyear-test-footer"><button type="button" id="newyearRestore">Restaurar data real</button><span>Simulações somente neste navegador</span></div></section>';
    document.body.appendChild(testDialog);
    button.addEventListener("click", function () { testDialog.hidden = false; });
    testDialog.addEventListener("click", function (event) {
      var close = event.target.closest("[data-test-close]");
      if (close) testDialog.hidden = true;
      var scenario = event.target.closest("[data-sim]");
      if (scenario) setScenario(scenario.dataset.sim);
    });
    byId("newyearReplay").addEventListener("click", function () { showGreeting(true); });
    byId("newyearConfetti").addEventListener("click", function () { testDialog.hidden = true; launchConfetti(38); });
    byId("newyearFirework").addEventListener("click", function () { testDialog.hidden = true; createBurst(Math.max(80, layer.clientWidth / 2), 180, 48); });
    byId("newyearDisable").addEventListener("click", function () {
      var disabled = localStorage.getItem("sampa.newyear.disabled") !== "1";
      localStorage.setItem("sampa.newyear.disabled", disabled ? "1" : "0");
      byId("newyearDisable").textContent = disabled ? "Reativar decoração neste navegador" : "Desativar decoração neste navegador";
      render();
    });
    byId("newyearDiscreet").addEventListener("click", function () {
      var enabled = localStorage.getItem("sampa.newyear.discreet") !== "1";
      localStorage.setItem("sampa.newyear.discreet", enabled ? "1" : "0");
      byId("newyearDiscreet").textContent = enabled ? "Desativar modo discreto" : "Ativar modo discreto";
      render();
    });
    byId("newyearRestore").addEventListener("click", function () {
      simMode = "real";
      simNow = null;
      simAnchorReal = 0;
      greetingShown = false;
      setText(byId("newyearTestStatus"), "Modo real · aguardando cenário");
      render();
    });
  }

  function setScenario(name) {
    simMode = name;
    var dates = {
      minute: "2026-12-31T23:59:00-03:00",
      ten: "2026-12-31T23:59:50-03:00",
      midnight: "2027-01-01T00:00:00-03:00",
      after: "2027-01-01T00:05:00-03:00",
      jan7: "2027-01-07T12:00:00-03:00",
      jan8: "2027-01-08T00:00:00-03:00"
    };
    simNow = new Date(dates[name]);
    simAnchorReal = Date.now();
    greetingShown = false;
    if (testDialog) testDialog.hidden = true;
    var homeNav = document.querySelector('.nav-link[data-page="inicio"]');
    if (homeNav) homeNav.click();
    render();
    var status = byId("newyearTestStatus");
    if (status) status.textContent = "Simulação: " + ({
      minute: "faltando 1 minuto", ten: "últimos 10 segundos", midnight: "meia-noite",
      after: "após a virada", jan7: "7 de janeiro", jan8: "8 de janeiro · decoração encerrada"
    }[name] || "cenário");
    if (name === "midnight" || name === "after") showGreeting(true);
  }

  function renderCountdown(now, enabled) {
    var isCountdownDay = now.getFullYear() === 2026 && now.getMonth() === 11 && now.getDate() === 31;
    if (!countdownCard) ensureCountdown();
    if (!countdownCard) return;
    countdownCard.hidden = !(enabled && isCountdownDay && document.querySelector("#page-inicio")?.classList.contains("active"));
    if (!countdownCard.hidden) {
      var remaining = formatCountdown(new Date("2027-01-01T00:00:00-03:00") - now);
      setText(byId("newyearDays"), pad(remaining.days));
      setText(byId("newyearHours"), pad(remaining.hours));
      setText(byId("newyearMinutes"), pad(remaining.minutes));
      setText(byId("newyearSeconds"), pad(remaining.seconds));
    }
  }

  function render() {
    var now = effectiveNow();
    var active = activeByDate(now);
    var logged = isLoggedIn();
    ensureLayer();
    ensureCountdown();
    if (layer) {
      layer.hidden = !(active && logged);
      layer.classList.toggle("newyear-effects-muted", localStorage.getItem("sampa.newyear.discreet") === "1" || reduceMotion());
    }
    document.body.classList.toggle("sampa-newyear-active", active && logged);
    document.body.classList.toggle("sampa-newyear-discreet", localStorage.getItem("sampa.newyear.discreet") === "1");
    renderCountdown(now, active && logged);
    var open = byId("newyearTestOpen");
    if (open) open.hidden = !(logged && isCreator());
    var discreetSetting = byId("newyearDiscreetSetting");
    var discreetToggle = byId("newyearDiscreetToggle");
    if (discreetSetting) discreetSetting.hidden = !(active && logged);
    if (discreetToggle) discreetToggle.checked = localStorage.getItem("sampa.newyear.discreet") === "1";
    if (testDialog && !(logged && isCreator())) testDialog.hidden = true;
    if (active && logged && now >= new Date("2027-01-01T00:00:00-03:00") && simMode === "real" && !greetingShown) {
      greetingShown = true;
      if (localStorage.getItem(greetingStorageKey()) !== "2027") showGreeting(false);
    }
    if (!active) {
      if (greetingDialog) greetingDialog.hidden = true;
      if (layer) layer.classList.remove("newyear-celebrating");
    }
    var discreetButton = byId("newyearDiscreet");
    if (discreetButton) discreetButton.textContent = localStorage.getItem("sampa.newyear.discreet") === "1" ? "Desativar modo discreto" : "Ativar modo discreto";
    var disableButton = byId("newyearDisable");
    if (disableButton) disableButton.textContent = localStorage.getItem("sampa.newyear.disabled") === "1" ? "Reativar decoração neste navegador" : "Desativar decoração neste navegador";
  }

  function boot() {
    ensureLayer();
    ensureCountdown();
    buildDiscreetSetting();
    buildTestPanel();
    addBackgroundFireworks();
    addCursorSparkles();
    render();
    if (timer) clearInterval(timer);
    var now = effectiveNow();
    var isCountdownDay = now.getFullYear() === 2026 && now.getMonth() === 11 && now.getDate() === 31;
    timer = window.setInterval(render, isCountdownDay ? 1000 : 15000);
    var appShell = document.querySelector(".app-shell");
    if (appShell) {
      var observer = new MutationObserver(function () {
        render();
      });
      observer.observe(appShell, { attributes: true, attributeFilter: ["hidden"] });
    }
    var motion = byId("reduceMotionToggle");
    if (motion) motion.addEventListener("change", render);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();