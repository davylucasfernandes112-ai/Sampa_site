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

  function drawLineChart(period) {
    var data = lineData[period];
    var line = byId("chartLine");
    var area = byId("chartArea");
    var pointsGroup = byId("chartPoints");
    var labelsGroup = byId("chartLabels");
    if (!data || !line || !area || !pointsGroup || !labelsGroup) return;

    var left = 48, right = 660, top = 25, bottom = 190;
    var max = Math.max.apply(null, data.values) * 1.2;
    var points = data.values.map(function (value, index) {
      return {
        x: left + (right - left) * (index / (data.values.length - 1)),
        y: bottom - (value / max) * (bottom - top),
        value: value,
        label: data.labels[index]
      };
    });
    var path = points.map(function (point, index) {
      return (index ? "L " : "M ") + point.x + " " + point.y;
    }).join(" ");
    line.setAttribute("d", path);
    area.setAttribute("d", path + " L " + right + " " + bottom + " L " + left + " " + bottom + " Z");

    pointsGroup.innerHTML = points.map(function (point) {
      return '<circle class="chart-point" tabindex="0" role="img" aria-label="' +
        point.label + ': ' + point.value + ' tickets (demonstração)" cx="' +
        point.x + '" cy="' + point.y + '" r="4" fill="#ed3348" stroke="#191a1d" stroke-width="2"><title>' +
        point.label + ': ' + point.value + ' tickets (demonstração)</title></circle>';
    }).join("");

    labelsGroup.innerHTML = points.map(function (point) {
      return '<text x="' + point.x + '" y="218" fill="#858892" text-anchor="middle" font-size="11">' +
        point.label + '</text>';
    }).join("");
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

  function drawDonut(period) {
    var chart = byId("donutChart");
    var totalNode = byId("donutTotal");
    var labelNode = byId("donutCenterLabel");
    var legend = byId("donutLegend");
    var categories = categoryData[period];
    if (!chart || !totalNode || !labelNode || !legend || !categories) return;

    var total = categories.reduce(function (sum, item) { return sum + item.value; }, 0);
    var cursor = 0;
    var slices = categories.map(function (item) {
      var start = cursor;
      cursor += item.value / total * 100;
      return item.color + " " + start + "% " + cursor + "%";
    });
    chart.style.background = "conic-gradient(" + slices.join(",") + ")";
    chart.style.filter = "none";
    totalNode.textContent = String(total);
    labelNode.textContent = "tickets";

    legend.innerHTML = categories.map(function (item, index) {
      return '<button type="button" data-category="' + index + '" aria-pressed="false">' +
        '<i class="legend-dot" style="background:' + item.color + '"></i>' +
        item.name + '<b>' + item.value + '</b></button>';
    }).join("");

    all("#donutLegend button").forEach(function (button) {
      button.addEventListener("click", function () {
        var index = Number(button.getAttribute("data-category"));
        selectedCategory = selectedCategory === index ? null : index;
        var chosen = selectedCategory === null ? null : categories[selectedCategory];
        totalNode.textContent = chosen ? String(chosen.value) : String(total);
        labelNode.textContent = chosen ? chosen.name : "tickets";
        all("#donutLegend button").forEach(function (entry) {
          var active = Number(entry.getAttribute("data-category")) === selectedCategory;
          entry.classList.toggle("active", active);
          entry.setAttribute("aria-pressed", String(active));
        });
        chart.style.filter = chosen ? "drop-shadow(0 0 9px " + chosen.color + "55)" : "none";
      });
    });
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
      if (chart === "donut") {
        selectedCategory = null;
        drawDonut(period);
      }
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
