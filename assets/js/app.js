(function () {
  "use strict";

  function byId(id) { return document.getElementById(id); }
  function all(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }

  var pageNames = {
    inicio: "Meu Painel",
    tickets: "Central de Tickets",
    auditoria: "Auditoria",
    rankings: "Rankings",
    equipe: "Equipe",
    comunicados: "Comunicados",
    avaliacoes: "Avaliações",
    sugestoes: "Sugestões para o bot"
  };

  function closeMobileMenu() {
    var sidebar = byId("sidebar");
    var overlay = byId("sidebarOverlay");
    var toggle = byId("menuToggle");
    if (sidebar) sidebar.classList.remove("open");
    if (overlay) overlay.classList.remove("visible");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  function openPage(page, updateHash) {
    if (!pageNames[page]) page = "inicio";
    all(".page").forEach(function (element) {
      element.classList.toggle("active", element.id === "page-" + page);
    });
    all(".nav-link").forEach(function (element) {
      var active = element.getAttribute("data-page") === page;
      element.classList.toggle("active", active);
      if (active) element.setAttribute("aria-current", "page");
      else element.removeAttribute("aria-current");
    });
    var breadcrumb = byId("breadcrumbCurrent");
    if (breadcrumb) breadcrumb.textContent = pageNames[page];
    closeMobileMenu();
    if (page === "tickets") {
      window.requestAnimationFrame(function () {
        drawLineChart(activeLinePeriod);
        drawDonut(activeDonutPeriod);
      });
    }

    var popover = byId("notificationPopover");
    var notificationToggle = byId("notificationToggle");
    if (popover) popover.hidden = true;
    if (notificationToggle) notificationToggle.setAttribute("aria-expanded", "false");

    if (updateHash !== false) {
      var hash = "#" + page;
      if (window.location.hash !== hash) history.replaceState(null, "", hash);
    }
  }

  all(".nav-link").forEach(function (button) {
    button.addEventListener("click", function () {
      openPage(button.getAttribute("data-page"));
    });
  });

  var menuToggle = byId("menuToggle");
  var sidebar = byId("sidebar");
  var overlay = byId("sidebarOverlay");

  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", function () {
      var opened = sidebar.classList.toggle("open");
      if (overlay) overlay.classList.toggle("visible", opened);
      menuToggle.setAttribute("aria-expanded", String(opened));
    });
  }
  if (overlay) overlay.addEventListener("click", closeMobileMenu);

  var notificationToggle = byId("notificationToggle");
  var notificationPopover = byId("notificationPopover");
  if (notificationToggle && notificationPopover) {
    notificationToggle.addEventListener("click", function (event) {
      event.stopPropagation();
      notificationPopover.hidden = !notificationPopover.hidden;
      notificationToggle.setAttribute("aria-expanded", String(!notificationPopover.hidden));
    });
    document.addEventListener("click", function (event) {
      if (!event.target.closest(".notification-wrap")) {
        notificationPopover.hidden = true;
        notificationToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (notificationPopover) notificationPopover.hidden = true;
      if (notificationToggle) notificationToggle.setAttribute("aria-expanded", "false");
      closeMobileMenu();
    }
  });

  window.addEventListener("hashchange", function () {
    openPage(window.location.hash.slice(1), false);
  });

  var lineData = {
    daily: { labels: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"], values: [12, 18, 9, 24, 17, 29, 21] },
    weekly: { labels: ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5"], values: [62, 85, 71, 104, 92] }
  };

  var chartModal = null;

  function showChartDetails(title, subtitle, rows, accent) {
    if (!chartModal) {
      chartModal = document.createElement("div");
      chartModal.className = "chart-modal";
      chartModal.hidden = true;
      chartModal.innerHTML = '<div class="chart-modal-backdrop" data-close-chart></div>' +
        '<section class="chart-modal-card" role="dialog" aria-modal="true" aria-labelledby="chartModalTitle">' +
        '<button class="chart-modal-close" type="button" aria-label="Fechar" data-close-chart>×</button>' +
        '<span class="chart-modal-kicker">DETALHES DO GRÁFICO</span>' +
        '<h2 id="chartModalTitle"></h2><p class="chart-modal-subtitle"></p>' +
        '<div class="chart-modal-content"></div></section>';
      document.body.appendChild(chartModal);
      chartModal.addEventListener("click", function (event) {
        if (event.target.closest("[data-close-chart]")) hideChartDetails();
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && chartModal && !chartModal.hidden) hideChartDetails();
      });
    }
    chartModal.querySelector("#chartModalTitle").textContent = title;
    chartModal.querySelector(".chart-modal-subtitle").textContent = subtitle;
    var content = chartModal.querySelector(".chart-modal-content");
    content.replaceChildren();
    rows.forEach(function (row) {
      var item = document.createElement("div");
      item.className = "chart-modal-row";
      var label = document.createElement("span");
      label.textContent = row.label;
      var value = document.createElement("strong");
      value.textContent = row.value;
      item.appendChild(label);
      item.appendChild(value);
      content.appendChild(item);
    });
    chartModal.querySelector(".chart-modal-kicker").style.color = accent || "#ed3348";
    chartModal.hidden = false;
    document.body.classList.add("modal-open");
    var close = chartModal.querySelector(".chart-modal-close");
    if (close) close.focus();
  }

  function hideChartDetails() {
    if (!chartModal) return;
    chartModal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  var activeLinePeriod = "daily";

  function drawLineChart(period) {
    var data = lineData[period] || lineData.daily;
    var svg = byId("ticketsLineChart");
    var line = byId("chartLine");
    var area = byId("chartArea");
    var pointsGroup = byId("chartPoints");
    var labelsGroup = byId("chartLabels");
    if (!data || !svg || !line || !area || !pointsGroup || !labelsGroup) return;

    activeLinePeriod = period;
    svg.style.display = "block";
    svg.style.width = "100%";
    svg.style.height = "auto";
    svg.setAttribute("viewBox", "0 0 680 250");

    var left = 48, right = 660, top = 28, bottom = 185;
    var max = Math.max.apply(null, data.values) * 1.18;
    var points = data.values.map(function (value, index) {
      var ratio = data.values.length === 1 ? 0 : index / (data.values.length - 1);
      return {
        x: left + (right - left) * ratio,
        y: bottom - (value / max) * (bottom - top),
        value: value,
        label: data.labels[index]
      };
    });

    var linePath = points.map(function (point, index) {
      return (index === 0 ? "M " : "L ") + point.x.toFixed(2) + " " + point.y.toFixed(2);
    }).join(" ");
    line.setAttribute("d", linePath);
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", "#ed3348");
    line.setAttribute("stroke-width", "3");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("stroke-linejoin", "round");

    area.setAttribute("d", linePath + " L " + right + " " + bottom + " L " + left + " " + bottom + " Z");
    area.setAttribute("fill", "url(#areaFill)");

    pointsGroup.replaceChildren();
    labelsGroup.replaceChildren();
    points.forEach(function (point) {
      var circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", point.x);
      circle.setAttribute("cy", point.y);
      circle.setAttribute("r", "5");
      circle.setAttribute("fill", "#ed3348");
      circle.setAttribute("stroke", "#191a1d");
      circle.setAttribute("stroke-width", "2");
      circle.setAttribute("class", "chart-point");
      circle.setAttribute("tabindex", "0");
      circle.setAttribute("role", "button");
      circle.setAttribute("aria-label", point.label + ": " + point.value + " tickets. Toque para ver detalhes.");
      var title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = point.label + ": " + point.value + " tickets. Toque para ver detalhes.";
      circle.appendChild(title);
      function openPointDetails() {
        showChartDetails("Tickets abertos", point.label + " · " + (period === "daily" ? "Visão diária" : "Visão semanal"), [
          { label: "Período", value: point.label },
          { label: "Novos tickets", value: String(point.value) },
          { label: "Origem", value: "Dados demonstrativos" }
        ], "#ed3348");
      }
      circle.addEventListener("click", openPointDetails);
      circle.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openPointDetails();
        }
      });
      pointsGroup.appendChild(circle);

      var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", point.x);
      label.setAttribute("y", "218");
      label.setAttribute("fill", "#858892");
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("font-size", "11");
      label.textContent = point.label;
      labelsGroup.appendChild(label);
    });
  }

  var categoryData = {
    daily: [
      { name: "Suporte", value: 35, color: "#ed3348" },
      { name: "Cidadão", value: 25, color: "#f59e45" },
      { name: "Staff", value: 20, color: "#36b9d6" },
      { name: "Parcerias", value: 12, color: "#9270db" },
      { name: "Outros", value: 8, color: "#737781" }
    ],
    weekly: [
      { name: "Suporte", value: 42, color: "#ed3348" },
      { name: "Cidadão", value: 31, color: "#f59e45" },
      { name: "Staff", value: 27, color: "#36b9d6" },
      { name: "Parcerias", value: 18, color: "#9270db" },
      { name: "Outros", value: 12, color: "#737781" }
    ]
  };
  var selectedCategory = null;

  function openCategoryDetails(item, categories, period) {
    var total = categories.reduce(function (sum, entry) { return sum + entry.value; }, 0);
    var share = total ? (item.value / total * 100).toFixed(1).replace(".", ",") : "0";
    showChartDetails(item.name, period === "daily" ? "Distribuição diária de tickets" : "Distribuição semanal de tickets", [
      { label: "Tickets da categoria", value: String(item.value) },
      { label: "Participação no total", value: share + "%" },
      { label: "Total no período", value: String(total) },
      { label: "Período", value: period === "daily" ? "Diário" : "Semanal" },
      { label: "Origem", value: "Dados demonstrativos" }
    ], item.color);
  }

  var activeDonutPeriod = "daily";

  var donutAnimationFrame = null;
  var donutCurrentValues = null;
  var donutCurrentTotal = 0;

  function drawDonut(period) {
    var chart = byId("donutChart");
    var totalNode = byId("donutTotal");
    var labelNode = byId("donutCenterLabel");
    var legend = byId("donutLegend");
    var categories = categoryData[period] || categoryData.daily;
    if (!chart || !totalNode || !labelNode || !legend || !categories) return;

    activeDonutPeriod = period;
    var total = categories.reduce(function (sum, item) { return sum + item.value; }, 0);
    var values = categories.map(function (item) { return item.value; });
    var circumference = 2 * Math.PI * 76;
    var hasPreviousData = !!(donutCurrentValues && donutCurrentValues.length === values.length);
    var oldValues = hasPreviousData ? donutCurrentValues.slice() : values.slice();
    var oldTotal = hasPreviousData ? donutCurrentTotal : total;

    chart.style.backgroundImage = "none";
    chart.style.position = "relative";
    chart.style.display = "grid";
    chart.style.placeItems = "center";

    var svg = chart.querySelector("svg.donut-arcs");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "donut-arcs");
      svg.setAttribute("viewBox", "0 0 180 180");
      svg.setAttribute("aria-hidden", "true");
      svg.style.position = "absolute";
      svg.style.inset = "0";
      svg.style.width = "100%";
      svg.style.height = "100%";
      svg.style.overflow = "visible";
      svg.style.pointerEvents = "none";
      chart.insertBefore(svg, chart.firstChild);
    }
    svg.replaceChildren();
    var ring = document.createElementNS("http://www.w3.org/2000/svg", "g");
    ring.setAttribute("transform", "rotate(-90 90 90)");
    svg.appendChild(ring);

    var circles = categories.map(function (item) {
      var circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", "90");
      circle.setAttribute("cy", "90");
      circle.setAttribute("r", "76");
      circle.setAttribute("fill", "none");
      circle.setAttribute("stroke", item.color);
      circle.setAttribute("stroke-width", "22");
      circle.setAttribute("stroke-linecap", "butt");
      circle.setAttribute("stroke-dasharray", "0 " + circumference);
      circle.setAttribute("stroke-dashoffset", "0");
      ring.appendChild(circle);
      return circle;
    });

    chart.setAttribute("tabindex", "0");
    chart.setAttribute("role", "button");
    chart.setAttribute("aria-label", "Gráfico de rosca clicável. Toque em uma fatia para ver detalhes.");
    chart.onclick = function (event) {
      var bounds = chart.getBoundingClientRect();
      var x = event.clientX - (bounds.left + bounds.width / 2);
      var y = event.clientY - (bounds.top + bounds.height / 2);
      var angle = (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360;
      var percentage = angle / 360 * 100;
      var accumulated = 0;
      var chosen = categories[categories.length - 1];
      for (var sliceIndex = 0; sliceIndex < categories.length; sliceIndex++) {
        accumulated += categories[sliceIndex].value / total * 100;
        if (percentage <= accumulated) { chosen = categories[sliceIndex]; break; }
      }
      openCategoryDetails(chosen, categories, period);
    };
    chart.onkeydown = function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openCategoryDetails(categories[0], categories, period);
      }
    };

    totalNode.textContent = String(oldTotal);
    labelNode.textContent = "tickets";
    legend.replaceChildren();
    categories.forEach(function (item, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.setAttribute("data-category", String(index));
      button.setAttribute("aria-pressed", "false");
      var dot = document.createElement("i");
      dot.className = "legend-dot";
      dot.style.backgroundColor = item.color;
      var name = document.createElement("span");
      name.textContent = item.name;
      var value = document.createElement("b");
      value.textContent = String(Math.round(oldValues[index] || 0));
      button.appendChild(dot);
      button.appendChild(name);
      button.appendChild(value);
      button.addEventListener("click", function () {
        all("#donutLegend button").forEach(function (entry) {
          entry.classList.remove("active");
          entry.setAttribute("aria-pressed", "false");
        });
        button.classList.add("active");
        button.setAttribute("aria-pressed", "true");
        totalNode.textContent = String(item.value);
        labelNode.textContent = item.name;
        openCategoryDetails(item, categories, period);
      });
      legend.appendChild(button);
    });

    if (donutAnimationFrame) window.cancelAnimationFrame(donutAnimationFrame);
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fastSpinDuration = reduceMotion ? 0 : 680;
    var brakeDuration = reduceMotion ? 0 : 420;
    var revealDuration = reduceMotion ? 0 : 320;
    var fastTurns = reduceMotion ? 0 : 9;
    var brakeTurns = reduceMotion ? 0 : 2;
    var totalRotation = 360 * (fastTurns + brakeTurns);
    var startedAt = null;
    chart.style.pointerEvents = fastSpinDuration ? "none" : "auto";

    function paintSlices(sourceValues) {
      var sum = sourceValues.reduce(function (acc, value) { return acc + value; }, 0) || 1;
      var offset = 0;
      circles.forEach(function (circle, index) {
        var length = sourceValues[index] / sum * circumference;
        circle.setAttribute("stroke-dasharray", length + " " + (circumference - length));
        circle.setAttribute("stroke-dashoffset", -offset);
        offset += length;
      });
    }

    function animate(timestamp) {
      if (startedAt === null) startedAt = timestamp;
      var elapsed = timestamp - startedAt;
      var spinProgress = fastSpinDuration ? Math.min(elapsed / fastSpinDuration, 1) : 1;
      var rotation;
      if (elapsed <= fastSpinDuration) {
        rotation = 360 * fastTurns * spinProgress;
        paintSlices(oldValues);
        totalNode.textContent = String(oldTotal);
        all("#donutLegend button b").forEach(function (node, index) {
          node.textContent = String(Math.round(oldValues[index]));
        });
      } else {
        var brakeProgress = Math.min((elapsed - fastSpinDuration) / (brakeDuration || 1), 1);
        var brakeEase = 1 - Math.pow(1 - brakeProgress, 4);
        rotation = 360 * fastTurns + 360 * brakeTurns * brakeEase;
        paintSlices(oldValues);
        totalNode.textContent = String(oldTotal);
        if (brakeProgress >= 1) {
          var revealProgress = Math.min((elapsed - fastSpinDuration - brakeDuration) / (revealDuration || 1), 1);
          var revealEase = 1 - Math.pow(1 - revealProgress, 3);
          var revealedValues = values.map(function (value, index) {
            return oldValues[index] + (value - oldValues[index]) * revealEase;
          });
          paintSlices(revealedValues);
          totalNode.textContent = String(Math.round(oldTotal + (total - oldTotal) * revealEase));
          all("#donutLegend button b").forEach(function (node, index) {
            node.textContent = String(Math.round(revealedValues[index]));
          });
        }
      }
      ring.setAttribute("transform", "rotate(" + (-90 + rotation) + " 90 90)");
      if (elapsed < fastSpinDuration + brakeDuration + revealDuration) {
        donutAnimationFrame = window.requestAnimationFrame(animate);
      } else {
        donutAnimationFrame = null;
        ring.setAttribute("transform", "rotate(" + (-90 + totalRotation) + " 90 90)");
        paintSlices(values);
        totalNode.textContent = String(total);
        all("#donutLegend button b").forEach(function (node, index) {
          node.textContent = String(values[index]);
        });
        chart.style.pointerEvents = "auto";
        donutCurrentValues = values.slice();
        donutCurrentTotal = total;
      }
    }

    if (reduceMotion) {
      paintSlices(values);
      totalNode.textContent = String(total);
      chart.style.pointerEvents = "auto";
      donutCurrentValues = values.slice();
      donutCurrentTotal = total;
    } else {
      donutAnimationFrame = window.requestAnimationFrame(animate);
    }
  }

  all(".period-button").forEach(function (button) {
    button.addEventListener("click", function () {
      var chart = button.getAttribute("data-chart");
      var period = button.getAttribute("data-period");
      all('.period-button[data-chart="' + chart + '"]').forEach(function (item) {
        var active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      if (chart === "line") drawLineChart(period);
      if (chart === "donut") drawDonut(period);
    });
  });

  var dateNode = byId("todayDate");
  if (dateNode) {
    var date = new Intl.DateTimeFormat("pt-BR", {
      weekday: "long", day: "2-digit", month: "long", year: "numeric"
    }).format(new Date());
    dateNode.textContent = date.charAt(0).toUpperCase() + date.slice(1);
  }

  drawLineChart("daily");
  drawDonut("daily");
  var initialPage = window.location.hash.slice(1);
  openPage(pageNames[initialPage] ? initialPage : "inicio", false);
  document.documentElement.classList.add("app-js-ready");
})();
