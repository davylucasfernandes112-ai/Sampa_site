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
      var title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = point.label + ": " + point.value + " tickets (demonstração)";
      circle.appendChild(title);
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

  var activeDonutPeriod = "daily";

  function drawDonut(period) {
    var chart = byId("donutChart");
    var totalNode = byId("donutTotal");
    var labelNode = byId("donutCenterLabel");
    var legend = byId("donutLegend");
    var categories = categoryData[period] || categoryData.daily;
    if (!chart || !totalNode || !labelNode || !legend || !categories) return;

    activeDonutPeriod = period;
    chart.style.display = "grid";
    chart.style.backgroundImage = "conic-gradient(" + categories.map(function (item, index) {
      var previous = categories.slice(0, index).reduce(function (sum, entry) { return sum + entry.value; }, 0);
      var totalValue = categories.reduce(function (sum, entry) { return sum + entry.value; }, 0);
      var from = previous / totalValue * 100;
      var to = (previous + item.value) / totalValue * 100;
      return item.color + " " + from + "% " + to + "%";
    }).join(", ") + ")";

    var total = categories.reduce(function (sum, item) { return sum + item.value; }, 0);
    totalNode.textContent = String(total);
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
      value.textContent = String(item.value);
      button.appendChild(dot);
      button.appendChild(name);
      button.appendChild(value);

      button.addEventListener("click", function () {
        var alreadySelected = button.classList.contains("active");
        all("#donutLegend button").forEach(function (entry) {
          entry.classList.remove("active");
          entry.setAttribute("aria-pressed", "false");
        });
        if (alreadySelected) {
          totalNode.textContent = String(total);
          labelNode.textContent = "tickets";
        } else {
          button.classList.add("active");
          button.setAttribute("aria-pressed", "true");
          totalNode.textContent = String(item.value);
          labelNode.textContent = item.name;
        }
      });
      legend.appendChild(button);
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
