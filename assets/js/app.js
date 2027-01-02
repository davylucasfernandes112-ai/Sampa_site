(function () {
  "use strict";

  function byId(id) { return document.getElementById(id); }
  function all(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }

  function initializeAppearanceSettings() {
    var root = document.documentElement;
    var savedTheme = localStorage.getItem("sampaTheme");
    var theme = savedTheme === "light" ? "light" : "dark";
    var reduceMotion = localStorage.getItem("sampaReduceMotion") === "true";
    function applyTheme(nextTheme) {
      theme = nextTheme === "light" ? "light" : "dark";
      root.setAttribute("data-theme", theme);
      var themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) themeColor.setAttribute("content", theme === "light" ? "#f4f5f7" : "#111214");
      localStorage.setItem("sampaTheme", theme);
      all("[data-theme-choice]").forEach(function (button) {
        var active = button.getAttribute("data-theme-choice") === theme;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }
    function applyMotion(value) {
      reduceMotion = Boolean(value);
      root.classList.toggle("reduce-motion", reduceMotion);
      localStorage.setItem("sampaReduceMotion", String(reduceMotion));
      var toggle = byId("reduceMotionToggle");
      if (toggle) toggle.checked = reduceMotion;
    }
    applyTheme(theme);
    applyMotion(reduceMotion);
    all("[data-theme-choice]").forEach(function (button) {
      button.addEventListener("click", function () {
        applyTheme(button.getAttribute("data-theme-choice"));
      });
    });
    var motionToggle = byId("reduceMotionToggle");
    if (motionToggle) motionToggle.addEventListener("change", function () {
      applyMotion(motionToggle.checked);
    });
  }
  initializeAppearanceSettings();

  function initializeAnalyticsPrivacyNotice() {
    var notice = byId("analyticsPrivacyNotice");
    var dismiss = byId("analyticsPrivacyNoticeDismiss");
    if (!notice || !dismiss) return;
    try {
      if (window.localStorage.getItem("sampaAnalyticsNoticeSeen") === "true") return;
      window.localStorage.setItem("sampaAnalyticsNoticeSeen", "true");
    } catch (_) {}
    notice.hidden = false;
    window.setTimeout(function () {
      notice.classList.add("is-leaving");
      window.setTimeout(function () { notice.hidden = true; }, 180);
    }, 2000);
    dismiss.addEventListener("click", function () {
      notice.classList.add("is-leaving");
      window.setTimeout(function () { notice.hidden = true; }, 180);
    }, { once: true });
  }
  initializeAnalyticsPrivacyNotice();


  var pageNames = {
    inicio: "Meu Painel",
    perfil: "Meu perfil",
    tickets: "Central de Tickets",
    auditoria: "Auditoria",
    rankings: "Ranking geral",
    conquistas: "Conquistas",
    equipe: "Equipe",
    comunicados: "Comunicados",
    novidades: "Novidades",
    sugestoes: "Sugestões para o bot",
    "admin-tickets": "Gerenciamento de tickets",
    "admin-sessions": "Revogar sessões",
    "admin-ids": "Gerenciamento de IDs",
    "admin-whitelist": "Reprocessamento de whitelist",
    "admin-announcements": "Comunicados",
    "authority-watch": "Modo Vigia",
    "authority-diagnostics": "Diagnóstico operacional",
    "authority-runtime": "Processo e manutenção",
    "authority-modules": "Gerenciamento de módulos",
    "authority-audit": "Histórico de operações",
    "authority-analytics": "Acessos do site"
  };

  var toastTimer = null;
  var currentProfileId = "";
  var currentProfileData = null;
  function showActionToast(message, isError) {
    var toast = byId("actionToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "actionToast";
      toast.className = "action-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    window.clearTimeout(toastTimer);
    toast.classList.remove("is-success", "is-error", "is-visible");
    toast.classList.add(isError ? "is-error" : "is-success");
    var icon = document.createElement("span");
    icon.className = "action-toast-icon";
    icon.textContent = isError ? "!" : "✓";
    var text = document.createElement("span");
    text.textContent = message || (isError ? "Não foi possível concluir a ação." : "Ação concluída com sucesso.");
    toast.replaceChildren(icon, text);
    requestAnimationFrame(function () { toast.classList.add("is-visible"); });
    toastTimer = window.setTimeout(function () { toast.classList.remove("is-visible"); }, 3600);
  }

 
  var globalErrorToastAt = 0;
  function reportUnexpectedClientError() {
    var now = Date.now();
    if (now - globalErrorToastAt < 8000) return;
    globalErrorToastAt = now;
    showActionToast("Ocorreu uma falha inesperada nesta tela. Atualize a página; se continuar, informe a equipe.", true);
  }
  window.addEventListener("error", function () {
    reportUnexpectedClientError();
  });
  window.addEventListener("unhandledrejection", function () {
    reportUnexpectedClientError();
  });

  var processModalReturnFocus = null;
  var processModalCancel = null;
  function closeProcessModal(cancelPending) {
    var modal = byId("processModal");
    if (!modal) return;
    if (cancelPending && processModalCancel) {
      var cancel = processModalCancel;
      processModalCancel = null;
      cancel();
      return;
    }
    modal.hidden = true;
    processModalCancel = null;
    if (window.__sampaProcessCloseTimer) window.clearTimeout(window.__sampaProcessCloseTimer);
    window.__sampaProcessCloseTimer = null;
    var returnTarget = processModalReturnFocus;
    processModalReturnFocus = null;
    if (returnTarget && returnTarget.isConnected && typeof returnTarget.focus === "function") returnTarget.focus();
  }
  function openProcessModal(title, description, steps) {
    var modal = byId("processModal"), list = byId("processSteps"), actions = byId("processModalActions");
    if (modal && modal.hidden) processModalReturnFocus = document.activeElement;
    processModalCancel = null;
    if (window.__sampaProcessCloseTimer) window.clearTimeout(window.__sampaProcessCloseTimer);
    if (!modal || !list) return null;
    byId("processModalTitle").textContent = title;
    byId("processModalIcon").textContent = "✦";
    byId("processModalDescription").textContent = description || "Aguarde enquanto a Central executa a operação.";
    list.replaceChildren();
    (steps || []).forEach(function (step) {
      var item = document.createElement("li");
      item.className = "process-step";
      var icon = document.createElement("span"); icon.className = "process-step-icon"; icon.textContent = "○";
      var label = document.createElement("span"); label.textContent = step;
      item.append(icon, label); list.appendChild(item);
    });
    byId("processProgressBar").style.width = "0%";
    byId("processModalResult").hidden = true;
    actions.replaceChildren();
    modal.setAttribute("aria-describedby", "processModalDescription");
    var modalCard = modal.querySelector(".process-modal-card");
    if (modalCard && !modalCard.hasAttribute("tabindex")) modalCard.setAttribute("tabindex", "-1");
    if (!modal.dataset.accessibilityReady) {
      modal.dataset.accessibilityReady = "true";
      modal.addEventListener("keydown", function(event) {
        if (event.key === "Escape" && !window.__sampaProcessActive) {
          event.preventDefault();
          closeProcessModal(true);
          return;
        }
        if (event.key !== "Tab") return;
        var focusable = Array.prototype.slice.call(modal.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])')).filter(function(node){return !node.hidden;});
        if (!focusable.length) { event.preventDefault(); if(modalCard)modalCard.focus(); return; }
        var first=focusable[0],last=focusable[focusable.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
      });
      var backdrop=modal.querySelector(".process-modal-backdrop");
      if(backdrop)backdrop.addEventListener("click",function(){if(!window.__sampaProcessActive)closeProcessModal(true);});
    }
    modal.hidden = false;
    window.requestAnimationFrame(function(){var target=modal.querySelector("input:not(:disabled),textarea:not(:disabled),button:not(:disabled),.process-modal-card");if(target)target.focus();});
    return {
      update: function (index) {
        Array.prototype.forEach.call(list.children, function (item, i) {
          item.classList.toggle("is-done", i < index);
          item.classList.toggle("is-active", i === index);
          item.querySelector(".process-step-icon").textContent = i < index ? "✓" : i === index ? "⟳" : "○";
        });
        byId("processProgressBar").style.width = Math.round(index / Math.max(list.children.length, 1) * 100) + "%";
        if (list.children[index]) byId("processModalDescription").textContent = list.children[index].lastElementChild.textContent;
      },
      finish: function (message, linkUrl) {
        Array.prototype.forEach.call(list.children, function (item) { item.classList.add("is-done"); item.classList.remove("is-active"); item.querySelector(".process-step-icon").textContent = "✓"; });
        byId("processProgressBar").style.width = "100%";
        byId("processModalIcon").textContent = "✓";
        byId("processModalDescription").textContent = message;
        byId("processModalResult").hidden = false;
        byId("processModalResult").classList.remove("is-error");
        byId("processModalResult").textContent = "Operação concluída.";
        showActionToast(message || "Ação concluída com sucesso.", false);
        actions.replaceChildren();
        if (linkUrl) {
          var link = document.createElement("a"); link.className = "primary-action"; link.href = linkUrl; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Abrir ticket no Discord"; actions.appendChild(link);
        }
        var close = document.createElement("button"); close.type = "button"; close.className = "period-button"; close.textContent = "Fechar";
        close.addEventListener("click", function () { closeProcessModal(); }); actions.appendChild(close);
        window.__sampaProcessCloseTimer = window.setTimeout(function () { closeProcessModal(); }, linkUrl ? 5000 : 2800);
      },
      pending: function (message) {
        if (window.__sampaProcessCloseTimer) window.clearTimeout(window.__sampaProcessCloseTimer);
        window.__sampaProcessCloseTimer = null;
        byId("processModalIcon").textContent = "…";
        byId("processModalDescription").textContent = message || "A solicitação foi aceita, mas o estado final ainda não foi confirmado."; 
        byId("processModalResult").hidden = false;
        byId("processModalResult").classList.remove("is-error");
        byId("processModalResult").textContent = "Aguardando confirmação da operação.";
        actions.replaceChildren();
        var close = document.createElement("button"); close.type = "button"; close.className = "period-button"; close.textContent = "Fechar";
        close.addEventListener("click", function () { closeProcessModal(); });
        actions.appendChild(close);
      },
      fail: function (message) {
        byId("processModalIcon").textContent = "!";
        byId("processModalDescription").textContent = message || "Não foi possível concluir a operação.";
        byId("processModalResult").hidden = false;
        byId("processModalResult").classList.add("is-error");
        byId("processModalResult").textContent = "Não foi possível confirmar a operação.";
        showActionToast(message || "Não foi possível concluir a ação.", true);
        actions.replaceChildren();
        var close = document.createElement("button"); close.type = "button"; close.className = "period-button"; close.textContent = "Fechar";
        close.addEventListener("click", function () { closeProcessModal(); }); actions.appendChild(close);
        if (window.__sampaProcessCloseTimer) window.clearTimeout(window.__sampaProcessCloseTimer);
        window.__sampaProcessCloseTimer = null;
      }
    };
  }
  async function runProcess(title, steps, task, successMessage, linkBuilder) {
    var ui = openProcessModal(title, "Executando a solicitação e aguardando a confirmação da API.", [
      "Aguardando a confirmação da operação"
    ]);
    try {
      window.__sampaProcessActive = true;
      if (ui) ui.update(0);
      var result = await task();
      window.__sampaProcessActive = false;
      if (ui) ui.finish(successMessage || "Operação concluída.", linkBuilder ? linkBuilder(result) : null);
      else showActionToast(successMessage || "Ação concluída com sucesso.", false);
      return result;
    } catch (error) {
      window.__sampaProcessActive = false;
      if (ui) ui.fail(error.message);
      else showActionToast(error.message, true);
      throw error;
    }
  }
  function confirmActionModal(title, description, confirmLabel) {
    return new Promise(function (resolve) {
      openProcessModal(title, description, []);
      var actions = byId("processModalActions");
      var cancel = document.createElement("button"); cancel.type = "button"; cancel.className = "period-button"; cancel.textContent = "Cancelar";
      processModalCancel = function(){closeProcessModal();resolve(false);};
      cancel.addEventListener("click", function () { processModalCancel = null; closeProcessModal(); resolve(false); });
      var confirm = document.createElement("button"); confirm.type = "button"; confirm.className = "primary-action"; confirm.textContent = confirmLabel || "Confirmar";
      confirm.addEventListener("click", function () { processModalCancel = null; closeProcessModal(); resolve(true); });
      actions.append(cancel, confirm);
    });
  }

  function requestReasonModal(title, description) {
    return new Promise(function (resolve) {
      openProcessModal(title, description, []);
      var actions = byId("processModalActions");
      var field = document.createElement("textarea"); field.className = "process-reason-input"; field.rows = 3; field.maxLength = 1000; field.placeholder = "Informe o motivo...";
      var cancel = document.createElement("button"); cancel.type = "button"; cancel.className = "period-button"; cancel.textContent = "Cancelar";
      processModalCancel = function(){closeProcessModal();resolve(null);};
      cancel.addEventListener("click", function () { processModalCancel = null; closeProcessModal(); resolve(null); });
      var submit = document.createElement("button"); submit.type = "button"; submit.className = "primary-action"; submit.textContent = "Continuar";
      submit.addEventListener("click", function () { if (!field.value.trim()) { field.focus(); return; } var value=field.value.trim(); processModalCancel = null; closeProcessModal(); resolve(value); });
      actions.append(field, cancel, submit); field.focus();
    });
  }

  function requestTextModal(title, description, placeholder, initialValue, inputMode) {
    return new Promise(function (resolve) {
      openProcessModal(title, description, []);
      var actions = byId("processModalActions");
      var field = document.createElement("input");
      field.className = "process-reason-input";
      field.type = "text";
      field.inputMode = inputMode || "text";
      field.maxLength = 100;
      field.placeholder = placeholder || "Digite aqui...";
      field.value = initialValue == null ? "" : String(initialValue);
      var cancel = document.createElement("button");
      cancel.type = "button"; cancel.className = "period-button"; cancel.textContent = "Cancelar";
      processModalCancel = function(){closeProcessModal();resolve(null);};
      cancel.addEventListener("click", function () { processModalCancel = null; closeProcessModal(); resolve(null); });
      var submit = document.createElement("button");
      submit.type = "button"; submit.className = "primary-action"; submit.textContent = "Continuar";
      submit.addEventListener("click", function () {
        var value = field.value.trim();
        if (!value) { field.focus(); return; }
        processModalCancel = null;
        closeProcessModal();
        resolve(value);
      });
      actions.append(field, cancel, submit);
      field.focus();
    });
  }

  function closeMobileMenu() {
    var sidebar = byId("sidebar");
    var overlay = byId("sidebarOverlay");
    var toggle = byId("menuToggle");
    if (sidebar) sidebar.classList.remove("open");
    if (overlay) overlay.classList.remove("visible");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  var analyticsPeriod = "daily";
  var analyticsRequestSequence = 0;
  var analyticsAutoRefreshTimer = null;
  var analyticsRequestInFlight = false;
  var analyticsRefreshQueued = false;
  var analyticsSessionId = null;
  function getAnalyticsSessionId() {
    if (analyticsSessionId) return analyticsSessionId;
    try {
      analyticsSessionId = window.sessionStorage.getItem("sampaAnalyticsSession");
      if (!analyticsSessionId) {
        analyticsSessionId = window.crypto && typeof window.crypto.randomUUID === "function"
          ? window.crypto.randomUUID()
          : (Date.now().toString(16) + "-" + Math.random().toString(16).slice(2) + "-" + Math.random().toString(16).slice(2));
        window.sessionStorage.setItem("sampaAnalyticsSession", analyticsSessionId);
      }
    } catch (_) {
      analyticsSessionId = Date.now().toString(16) + "-" + Math.random().toString(16).slice(2) + "-" + Math.random().toString(16).slice(2);
    }
    return analyticsSessionId;
  }
  var analyticsDeviceId = null;
  function getAnalyticsDeviceId() {
    if (analyticsDeviceId) return analyticsDeviceId;
    try {
      analyticsDeviceId = window.localStorage.getItem("sampaAnalyticsDevice");
      if (!analyticsDeviceId) {
        analyticsDeviceId = createAnalyticsEventId();
        window.localStorage.setItem("sampaAnalyticsDevice", analyticsDeviceId);
      }
    } catch (_) {
      analyticsDeviceId = createAnalyticsEventId();
    }
    return analyticsDeviceId;
  }
  var analyticsInitialEntrySent = false;
  var analyticsQueueKey = "sampaAnalyticsPendingEvents";
  var analyticsFlushRunning = false;
  var analyticsRetryTimer = null;
  function createAnalyticsEventId() {
    return window.crypto && typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : (Date.now().toString(16) + "-" + Math.random().toString(16).slice(2) + "-" + Math.random().toString(16).slice(2));
  }
  function readAnalyticsQueue() {
    try {
      var queue = JSON.parse(window.localStorage.getItem(analyticsQueueKey) || "[]");
      return Array.isArray(queue) ? queue : [];
    } catch (_) { return []; }
  }
  function writeAnalyticsQueue(queue) {
    try { window.localStorage.setItem(analyticsQueueKey, JSON.stringify(queue)); return true; } catch (_) { return false; }
  }
  function flushAnalyticsQueue() {
    if (!API_BASE_URL || analyticsFlushRunning || !window.navigator.onLine) return;
    var queue = readAnalyticsQueue();
    if (!queue.length) return;
    analyticsFlushRunning = true;
    var item = queue[0];
    var headers = { "Content-Type": "application/json" };
    if (staffSessionToken) headers.Authorization = "Bearer " + staffSessionToken;
    fetch(API_BASE_URL + "/api/v1/analytics/track", {
      method: "POST", headers: headers, body: JSON.stringify(item.payload),
      keepalive: true, credentials: "omit"
    }).then(function(response) {
      if (!response.ok) throw new Error("HTTP_" + response.status);
      var current = readAnalyticsQueue().filter(function(entry) { return entry.queueId !== item.queueId; });
      writeAnalyticsQueue(current);
      analyticsFlushRunning = false;
      if (current.length) flushAnalyticsQueue();
    }).catch(function(error) {
      analyticsFlushRunning = false;
      console.debug("[Central da Staff] Evento de acesso aguardando reenvio:", error && error.message);
      if (analyticsRetryTimer) window.clearTimeout(analyticsRetryTimer);
      analyticsRetryTimer = window.setTimeout(flushAnalyticsQueue, 5000);
    });
  }
  function trackSiteVisit(page) {
    if (!API_BASE_URL) return;
    var currentPage = String(page || "inicio").slice(0, 64);
    var events = [{ eventId: createAnalyticsEventId(), eventType: "pageview", page: currentPage }];
    if (!analyticsInitialEntrySent) {
      analyticsInitialEntrySent = true;
      events.push({ eventId: createAnalyticsEventId(), eventType: "entry", page: currentPage });
    }
    var payload = { sessionId: getAnalyticsSessionId(), deviceId: getAnalyticsDeviceId(), page: currentPage, events: events };
    var queue = readAnalyticsQueue();
    queue.push({ queueId: createAnalyticsEventId(), payload: payload });
    if (!writeAnalyticsQueue(queue)) {
      var fallbackHeaders = { "Content-Type": "application/json" };
      if (staffSessionToken) fallbackHeaders.Authorization = "Bearer " + staffSessionToken;
      fetch(API_BASE_URL + "/api/v1/analytics/track", {
        method: "POST", headers: fallbackHeaders, body: JSON.stringify(payload),
        keepalive: true, credentials: "omit"
      }).catch(function(error) {
        console.debug("[Central da Staff] Não foi possível enviar o evento de acesso:", error && error.message);
      });
      return;
    }
    flushAnalyticsQueue();
  }
  window.addEventListener("online", flushAnalyticsQueue);
  window.addEventListener("pageshow", flushAnalyticsQueue);
  function analyticsPageLabel(page) {
    var labels = {
      inicio:"Meu Painel",perfil:"Meu perfil",tickets:"Central de Tickets",auditoria:"Auditoria",
      rankings:"Ranking geral",conquistas:"Conquistas",equipe:"Equipe",comunicados:"Comunicados",
      sugestoes:"Sugestões para o bot","admin-tickets":"Gerenciamento de tickets",
      "admin-sessions":"Revogar sessões","admin-ids":"Gerenciamento de IDs",
      "admin-whitelist":"Reprocessamento de whitelist","admin-announcements":"Comunicados",
      "authority-watch":"Modo Vigia","authority-diagnostics":"Diagnóstico operacional",
      "authority-runtime":"Processo e manutenção","authority-modules":"Gerenciamento de módulos",
      "authority-audit":"Histórico de operações","authority-analytics":"Acessos do site"
    };
    return labels[page] || page;
  }
  function renderSiteAnalytics(data) {
    var summary = data.summary || {};
    [
      ["analyticsEntries",summary.entries],["analyticsSessions",summary.sessions],
      ["analyticsPageViews",summary.pageViews],["analyticsVisitors",summary.identifiedVisitors],
      ["analyticsAnonymous",summary.anonymousEntries]
    ].forEach(function(item){var node=byId(item[0]);if(node)node.textContent=Number(item[1]||0).toLocaleString("pt-BR");});

    var geoStatus = byId("analyticsGeoStatus");
    if (geoStatus) geoStatus.textContent = data.geoLookupConfigured
      ? "Análise de país/região e rede configurada. A precisão depende do provedor e do IP recebido pelo servidor."
      : "Análise geográfica ainda não ativada. Configure IPWHO_API_KEY nas variáveis da hospedagem para estimar país, região e VPN/Tor.";
    var rows = Array.isArray(data.daily) ? data.daily : [];
    var chartTitle = byId("analyticsChartTitle");
    var chartDescription = byId("analyticsChartDescription");
    var chartMode = data.period || analyticsPeriod;
    var chartTitles={daily:"Acessos únicos de hoje por hora",weekly:"Acessos únicos desta semana por dia",monthly:"Acessos únicos deste mês por semana",annual:"Acessos únicos deste ano por mês",general:"Histórico geral por mês"};
    var chartDescriptions={daily:"24 intervalos horários. Selecione uma barra para ver os detalhes.",weekly:"Uma barra por dia da semana. Selecione uma barra para ver os detalhes.",monthly:"Uma barra por semana do mês. Toque em uma semana para abrir o mini calendário e escolher um dia.",annual:"Uma barra por mês do ano. Selecione uma barra para ver os detalhes.",general:"Histórico de acessos únicos agrupado por mês. Selecione uma barra para ver os detalhes."};
    if (chartTitle) chartTitle.textContent = chartTitles[chartMode] || chartTitles.daily;
    if (chartDescription) chartDescription.textContent = chartDescriptions[chartMode] || chartDescriptions.daily;
    var svg = byId("analyticsEntryBarChart");
    if (svg) {
      svg.replaceChildren();
      var ns="http://www.w3.org/2000/svg",width=720,height=270,left=42,right=18,top=22,bottom=48;
      var values=rows.map(function(row){return Number(row.entries)||0;});
      var max=Math.max(1,...values),plotW=width-left-right,plotH=height-top-bottom;
      [0,.25,.5,.75,1].forEach(function(step){
        var y=top+plotH*step,line=document.createElementNS(ns,"line");
        line.setAttribute("x1",left);line.setAttribute("x2",width-right);
        line.setAttribute("y1",y);line.setAttribute("y2",y);line.setAttribute("class","analytics-svg-grid");
        svg.appendChild(line);
        var tick=document.createElementNS(ns,"text");tick.setAttribute("x",left-9);tick.setAttribute("y",y+3);tick.setAttribute("text-anchor","end");tick.setAttribute("class","analytics-svg-label");tick.textContent=Math.round(max*(1-step)).toLocaleString("pt-BR");svg.appendChild(tick);
      });
      if(rows.length){
        var slot=plotW/rows.length,barW=Math.max(3,Math.min(30,slot*.66));
        rows.forEach(function(row,index){
          var value=Number(row.entries)||0,x=left+index*slot+(slot-barW)/2,barH=value/max*plotH,y=top+plotH-barH;
          var group=document.createElementNS(ns,"g");group.setAttribute("class","analytics-bar-group");group.setAttribute("role","button");group.setAttribute("tabindex","0");group.setAttribute("aria-label",String(row.date||"")+"; "+value+" entradas");
          var rect=document.createElementNS(ns,"rect");rect.setAttribute("x",x);rect.setAttribute("y",value?y:top+plotH-2);rect.setAttribute("width",barW);rect.setAttribute("height",Math.max(2,barH));rect.setAttribute("rx",Math.min(5,barW/3));rect.setAttribute("class","analytics-svg-bar");
          var hit=document.createElementNS(ns,"rect");hit.setAttribute("x",left+index*slot);hit.setAttribute("y",top);hit.setAttribute("width",slot);hit.setAttribute("height",plotH+bottom);hit.setAttribute("fill","transparent");
          group.append(rect,hit);
          var periodLabel=String(row.label||row.date||"Data indisponível")+(row.rangeLabel?" · "+row.rangeLabel:"");
          var title=document.createElementNS(ns,"title");title.textContent=periodLabel+" · "+value+" acessos únicos · toque para detalhes";group.appendChild(title);
          var open=function(){openAnalyticsDayPopup(row,data.summary||{});};
          group.addEventListener("click",open);
          group.addEventListener("keydown",function(event){if(event.key==="Enter"||event.key===" "){event.preventDefault();open();}});
          svg.appendChild(group);
          var label=document.createElementNS(ns,"text");label.setAttribute("x",left+index*slot+slot/2);label.setAttribute("y",height-15);label.setAttribute("text-anchor","middle");label.setAttribute("class","analytics-svg-label");
          var labelStep=Math.max(1,Math.ceil(rows.length/10));
          label.textContent=(index%labelStep===0||index===rows.length-1)?String(row.label||""):"";
          svg.appendChild(label);
        });
      }else{
        var empty=document.createElementNS(ns,"text");empty.setAttribute("x",width/2);empty.setAttribute("y",height/2);empty.setAttribute("text-anchor","middle");empty.setAttribute("class","analytics-svg-label");empty.textContent="Sem entradas no período";svg.appendChild(empty);
      }
    }

    function renderDonut(targetId, legendId, items, nameKey) {
      var donut=byId(targetId),legend=byId(legendId);
      if(!donut||!legend)return;
      var colors=["#d83b52","#bd8b48","#737d8c","#8f5367","#557e86","#8b79a7","#b3a27c","#58616d"];
      var total=(items||[]).reduce(function(sum,item){return sum+Number(item.count||0);},0);
      var cursor=0,segments=[];
      (items||[]).forEach(function(item,index){
        var amount=total?Number(item.count||0)/total*100:0;
        segments.push(colors[index%colors.length]+" "+cursor.toFixed(2)+"% "+(cursor+amount).toFixed(2)+"%");
        cursor+=amount;
      });
      donut.style.background=total?"conic-gradient("+segments.join(",")+")":"conic-gradient(var(--border) 0 100%)";
      var center=donut.querySelector(".analytics-donut-center");
      if(center)center.textContent=total.toLocaleString("pt-BR");
      legend.replaceChildren();
      (items||[]).slice(0,8).forEach(function(item,index){
        var row=document.createElement("div");row.className="analytics-donut-legend-row";
        var swatch=document.createElement("i");swatch.style.background=colors[index%colors.length];
        var name=document.createElement("span");name.textContent=item[nameKey]||"Não identificado";
        var count=document.createElement("strong");count.textContent=Number(item.count||0).toLocaleString("pt-BR");
        row.append(swatch,name,count);legend.appendChild(row);
      });
      if(!legend.children.length)legend.textContent="Sem dados disponíveis.";
    }
    renderDonut("analyticsCountryDonut","analyticsCountryLegend",data.countries,"name");

    function renderBreakdown(id,items) {
      var target=byId(id);if(!target)return;target.replaceChildren();
      (items||[]).forEach(function(item,index){
        var row=document.createElement("div");row.className="analytics-list-row";
        var rank=document.createElement("small");rank.textContent="#"+(index+1);
        var name=document.createElement("span");name.textContent=item.name||"Não identificado";
        var count=document.createElement("strong");count.textContent=Number(item.count||0).toLocaleString("pt-BR");
        row.append(rank,name,count);target.appendChild(row);
      });
      if(!target.children.length)target.textContent="Sem dados disponíveis.";
    }
    renderBreakdown("analyticsNetworkList",data.networks);
    renderBreakdown("analyticsBrowserList",data.browsers);
    renderBreakdown("analyticsDeviceList",data.devices);

    var topPages=byId("analyticsTopPages");
    if(topPages){
      topPages.replaceChildren();
      (Array.isArray(data.topPages)?data.topPages:[]).forEach(function(item,index){
        var row=document.createElement("div");row.className="analytics-list-row";
        var name=document.createElement("span");name.textContent=analyticsPageLabel(item.page);
        var count=document.createElement("strong");count.textContent=Number(item.count||0).toLocaleString("pt-BR");
        var rank=document.createElement("small");rank.textContent="#"+(index+1);
        row.append(rank,name,count);topPages.appendChild(row);
      });
      if(!topPages.children.length)topPages.textContent="Nenhuma página registrada.";
    }
    var visitorList=byId("analyticsVisitorsList");
    if(visitorList){
      visitorList.replaceChildren();
      (Array.isArray(data.visitors)?data.visitors:[]).forEach(function(visitor){
        var row=document.createElement("div");row.className="analytics-visitor-row";
        var details=document.createElement("div");details.className="analytics-visitor-details";
        var name=document.createElement("strong");name.textContent=visitor.displayName||"Membro";
        var id=document.createElement("small");id.textContent=String(visitor.userId||"");
        var meta=document.createElement("span");meta.textContent=Number(visitor.entries||0).toLocaleString("pt-BR")+" entradas · último acesso "+formatAnalyticsDate(visitor.lastSeen);
        details.append(name,id,meta);
        var count=document.createElement("b");count.textContent=Number(visitor.entries||0).toLocaleString("pt-BR")+"×";
        row.append(details,count);visitorList.appendChild(row);
      });
      if(!visitorList.children.length)visitorList.textContent="Nenhum membro identificado neste período.";
    }
    var recent=byId("analyticsRecentEntries");
    if(recent){
      recent.replaceChildren();
      (Array.isArray(data.recentEntries)?data.recentEntries:[]).forEach(function(entry){
        var row=document.createElement("div");row.className="analytics-recent-entry";
        var primary=document.createElement("div");primary.className="analytics-recent-primary";
        var name=document.createElement("strong");name.textContent=entry.visitor||"Visitante anônimo";
        var location=document.createElement("span");location.textContent=[entry.region,entry.country].filter(Boolean).join(" · ")||"Localização indisponível";
        primary.append(name,location);
        var meta=document.createElement("small");meta.textContent=[Number(entry.entries||1).toLocaleString("pt-BR")+" acesso(s) no período",entry.networkType,entry.browser,entry.device,entry.os,analyticsPageLabel(entry.page),"último acesso "+formatAnalyticsDate(entry.createdAt)].join(" · ");
        row.append(primary,meta);recent.appendChild(row);
      });
      if(!recent.children.length)recent.textContent="Nenhuma entrada registrada neste período.";
    }
    var updated=byId("analyticsUpdatedAt");
    if(updated)updated.textContent="Atualizado em "+formatAnalyticsDate(data.generatedAt);
    all("[data-analytics-period]").forEach(function(button){
      var active=button.getAttribute("data-analytics-period")===analyticsPeriod;
      button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active));
    });
  }
  function openAnalyticsDayPopup(row,summary) {
    var popup=byId("analyticsDayPopup");
    if(!popup)return;
    var date=new Date(String(row.date||"")+"T12:00:00-03:00");
    var entries=Number(row.entries)||0,total=Number(summary.entries)||0;
    var dateLabel=String(row.label||"")+(row.rangeLabel?" · "+row.rangeLabel:"");
    if(!dateLabel){
      dateLabel=Number.isNaN(date.getTime())?String(row.date||"Data indisponível"):date.toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo",weekday:"long",day:"2-digit",month:"long",year:"numeric"});
    }
    var title=byId("analyticsDayPopupTitle"),value=byId("analyticsDayPopupEntries"),share=byId("analyticsDayPopupShare"),raw=byId("analyticsDayPopupDate");
    if(title)title.textContent=dateLabel.charAt(0).toUpperCase()+dateLabel.slice(1);
    if(value)value.textContent=entries.toLocaleString("pt-BR");
    if(share)share.textContent="Contagem deduplicada por membro ou sessão neste intervalo";
    if(raw)raw.textContent=row.granularity==="hour"?"Horário selecionado":row.granularity==="day"?"Dia selecionado":row.granularity==="week"?"Semana selecionada":"Período mensal";
    var calendar=byId("analyticsWeekCalendar");
    if(calendar){
      calendar.replaceChildren();
      calendar.hidden=row.granularity!=="week";
      if(row.granularity==="week"){
        var heading=document.createElement("strong");
        heading.className="analytics-week-calendar-title";
        heading.textContent="Escolha um dia desta semana";
        calendar.appendChild(heading);
        var grid=document.createElement("div");
        grid.className="analytics-week-calendar-grid";
        (Array.isArray(row.days)?row.days:[]).forEach(function(day){
          var button=document.createElement("button");
          button.type="button";
          button.className="analytics-week-day";
          var dayNumber=document.createElement("span");dayNumber.textContent=String(day.label||"").split("/")[0];
          var monthNumber=document.createElement("small");monthNumber.textContent=String(day.label||"").split("/")[1]||"";
          var dayCount=document.createElement("b");dayCount.textContent=Number(day.entries||0).toLocaleString("pt-BR");
          button.append(dayNumber,monthNumber,dayCount);
          button.setAttribute("aria-label",String(day.label||day.date)+": "+Number(day.entries||0)+" entradas");
          button.addEventListener("click",function(){openAnalyticsDayPopup(day,summary);});
          grid.appendChild(button);
        });
        calendar.appendChild(grid);
      }
    }
    popup.hidden=false;
    popup.setAttribute("aria-hidden","false");
    var panel=popup.querySelector(".analytics-day-dialog");
    if(panel){panel.style.left="";panel.style.top="";panel.style.right="";panel.style.bottom="";panel.style.width="";panel.style.height="";panel.style.transform="";}
  }
  function initializeAnalyticsDayPopup() {
    var popup=byId("analyticsDayPopup"),panel=popup&&popup.querySelector(".analytics-day-dialog");
    var close=byId("analyticsDayPopupClose"),handle=byId("analyticsDayPopupHeader");
    if(!popup||!panel||!close||!handle)return;
    var drag=null;
    function hide(){drag=null;popup.hidden=true;popup.setAttribute("aria-hidden","true");}
    close.addEventListener("click",function(event){event.stopPropagation();hide();});
    panel.addEventListener("click",function(event){event.stopPropagation();});
    popup.addEventListener("click",function(event){if(event.target===popup)hide();});
    document.addEventListener("keydown",function(event){if(event.key==="Escape"&&!popup.hidden)hide();});

    // Mantém o painel ancorado no centro e desloca apenas pela diferença do gesto.
    // Isso evita recalcular left/top ao remover o translate(-50%, -50%), causa comum do salto.
    function begin(x,y,id){
      var rect=panel.getBoundingClientRect();
      drag={x:x,y:y,left:rect.left,top:rect.top,width:rect.width,height:rect.height,id:id};
      panel.style.left="50%";panel.style.top="50%";
      panel.style.right="auto";panel.style.bottom="auto";
      panel.style.transform="translate(-50%, -50%)";
    }
    function placeAt(x,y){
      if(!drag)return;
      var dx=x-drag.x,dy=y-drag.y;
      var width=document.documentElement.clientWidth,height=document.documentElement.clientHeight;
      dx=Math.max(8-drag.left,Math.min(width-8-drag.left-drag.width,dx));
      dy=Math.max(8-drag.top,Math.min(height-8-drag.top-drag.height,dy));
      panel.style.transform="translate(calc(-50% + "+dx+"px), calc(-50% + "+dy+"px))";
    }
    function stop(){drag=null;}

    handle.addEventListener("pointerdown",function(event){
      if(event.pointerType==="touch"||event.button!==0||event.target.closest("button,a,input,textarea,select"))return;
      begin(event.clientX,event.clientY,event.pointerId);
      event.preventDefault();
    });
    document.addEventListener("pointermove",function(event){
      if(!drag||event.pointerId!==drag.id)return;
      placeAt(event.clientX,event.clientY);event.preventDefault();
    },{passive:false});
    document.addEventListener("pointerup",function(event){if(drag&&event.pointerId===drag.id)stop();});
    document.addEventListener("pointercancel",function(event){if(drag&&event.pointerId===drag.id)stop();});

    handle.addEventListener("touchstart",function(event){
      if(!event.touches.length||event.target.closest("button,a,input,textarea,select"))return;
      var touch=event.touches[0];begin(touch.clientX,touch.clientY,touch.identifier);
      event.preventDefault();
    },{passive:false});
    document.addEventListener("touchmove",function(event){
      if(!drag)return;
      for(var i=0;i<event.changedTouches.length;i++){
        var touch=event.changedTouches[i];
        if(touch.identifier===drag.id){placeAt(touch.clientX,touch.clientY);event.preventDefault();break;}
      }
    },{passive:false});
    document.addEventListener("touchend",function(event){
      if(!drag)return;
      for(var i=0;i<event.changedTouches.length;i++)if(event.changedTouches[i].identifier===drag.id){stop();break;}
    });
    document.addEventListener("touchcancel",stop);
    window.addEventListener("blur",stop);
  }
  initializeAnalyticsDayPopup();

  function formatAnalyticsDate(value) {
    var date=value?new Date(value):null;
    return date&&!Number.isNaN(date.getTime())
      ? date.toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",dateStyle:"short",timeStyle:"short"})
      : "indisponível";
  }
  async function loadSiteAnalytics(isAutomatic) {
    if(!staffApiConnected||!staffIsAuthority||staffUserId!=="1101690741694144693")return;
    if(analyticsRequestInFlight){analyticsRefreshQueued=true;return;}
    analyticsRequestInFlight=true;
    var request=++analyticsRequestSequence;
    var status=byId("analyticsSyncStatus");
    var refresh=byId("analyticsRefresh");
    if(status)status.textContent=isAutomatic?"Sincronizando automaticamente…":"Atualizando dados…";
    if(refresh){refresh.disabled=true;refresh.setAttribute("aria-busy","true");}
    try{
      var data=await staffApiRequest("/api/v1/analytics/overview?period="+analyticsPeriod);
      if(request!==analyticsRequestSequence)return;
      renderSiteAnalytics(data);
      if(status)status.textContent="Ao vivo · atualização automática a cada 15 segundos";
    }catch(error){
      if(request!==analyticsRequestSequence)return;
      if(status)status.textContent="Falha na sincronização · nova tentativa em até 15 segundos";
      console.error("[Central da Staff] Falha ao atualizar acessos:",error.message);
      if(!isAutomatic)showActionToast("Falha ao carregar os acessos do site.",true);
    }finally{
      if(request===analyticsRequestSequence){
        analyticsRequestInFlight=false;
        if(refresh){refresh.disabled=false;refresh.removeAttribute("aria-busy");}
        if(analyticsRefreshQueued){
          analyticsRefreshQueued=false;
          var active=byId("page-authority-analytics");
          if(active&&active.classList.contains("active"))loadSiteAnalytics(true);
        }
      }
    }
  }
  function stopAnalyticsAutoRefresh() {
    if(analyticsAutoRefreshTimer!==null){
      window.clearInterval(analyticsAutoRefreshTimer);
      analyticsAutoRefreshTimer=null;
    }
  }
  function startAnalyticsAutoRefresh() {
    stopAnalyticsAutoRefresh();
    if(!staffApiConnected||!staffIsAuthority||staffUserId!=="1101690741694144693")return;
    loadSiteAnalytics(false);
    analyticsAutoRefreshTimer=window.setInterval(function(){
      var active=byId("page-authority-analytics");
      if(active&&active.classList.contains("active")&&document.visibilityState==="visible")loadSiteAnalytics(true);
    },15000);
  }
  document.addEventListener("visibilitychange",function(){
    var active=byId("page-authority-analytics");
    if(document.visibilityState==="visible"&&active&&active.classList.contains("active"))loadSiteAnalytics(true);
  });
  function initializeAnalyticsControls() {
    all("[data-analytics-period]").forEach(function(button){
      button.addEventListener("click",function(){
        var period=button.getAttribute("data-analytics-period");
        if(["daily","weekly","monthly","annual","general"].indexOf(period)<0||period===analyticsPeriod)return;
        analyticsPeriod=period;
        var chart=byId("analyticsDailyChart");
        if(chart){chart.replaceChildren();chart.classList.add("is-message");var loading=document.createElement("p");loading.textContent="Atualizando período...";chart.appendChild(loading);}
        loadSiteAnalytics();
      });
    });
    var refresh=byId("analyticsRefresh");
    if(refresh)refresh.addEventListener("click",function(){loadSiteAnalytics(false);});
  }
  initializeAnalyticsControls();

  function openPage(page, updateHash) {
    if (!pageNames[page]) page = "inicio";
    if (staffApiConnected && page.indexOf("admin-") === 0 && !staffIsAdmin) page = "inicio";
    if (staffApiConnected && page.indexOf("authority-") === 0 && !staffIsAuthority) page = "inicio";
    if (staffApiConnected && page === "authority-analytics" && staffUserId !== "1101690741694144693") page = "inicio";
    if (page !== "inicio" && page !== "perfil") recordFrequentPage(page);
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
    if(page==="authority-runtime"&&staffApiConnected)startRuntimePolling();
    else stopRuntimePolling();
    if (page === "equipe" && staffApiConnected) loadTeamDirectory(false);
    if (page === "rankings" && staffApiConnected) loadGlobalRanking(false);
    if (page === "auditoria" && staffApiConnected) loadAudit();
    if (page === "comunicados" && staffApiConnected) loadAnnouncements(false);
    if (page === "novidades") startSiteNewsAutoRefresh();
    else stopSiteNewsAutoRefresh();
    if (page === "sugestoes" && staffApiConnected && staffIsAdmin) loadSuggestions();
    if (page.indexOf("admin-") === 0 && staffApiConnected && staffIsAdmin) loadControlDashboard(page);
    if (page.indexOf("authority-") === 0 && page !== "authority-analytics" && staffApiConnected && staffIsAuthority) loadControlDashboard(page);
    if (page === "authority-analytics" && staffApiConnected && staffIsAuthority && staffUserId === "1101690741694144693") startAnalyticsAutoRefresh();
    else stopAnalyticsAutoRefresh();
    trackSiteVisit(page);
    if (page === "tickets") {
      if (staffApiConnected) loadTicketRanking(false);
      window.requestAnimationFrame(function () {
        drawLineChart(activeLinePeriod);
        drawDonut(activeDonutPeriod);
      });
      if (staffApiConnected) prefetchTicketSummaryPeriods();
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


  var frequentPageLabels = {
    tickets: "Central de Tickets", auditoria: "Auditoria", rankings: "Rankings",
    conquistas: "Conquistas", equipe: "Equipe", comunicados: "Comunicados",
    sugestoes: "Sugestões para o bot", "admin-tickets": "Gerenciamento de tickets",
    "admin-sessions": "Revogar sessões", "admin-ids": "Gerenciamento de IDs",
    "admin-whitelist": "Reprocessamento de whitelist", "admin-announcements": "Comunicados",
    "authority-watch": "Modo Vigia", "authority-diagnostics": "Diagnóstico operacional",
    "authority-runtime": "Processo e manutenção", "authority-modules": "Gerenciamento de módulos",
    "authority-audit": "Histórico de operações", "authority-analytics": "Acessos do site"
  };
  function frequentStorageKey() { return "sampa.frequentPages." + (currentProfileId || "local"); }
  function readFrequentPages() {
    try {
      var value = JSON.parse(window.localStorage.getItem(frequentStorageKey()) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (_) { return {}; }
  }
  function renderFrequentPages() {
    var list = byId("frequentPagesList");
    if (!list) return;
    var counts = readFrequentPages();
    var entries = Object.keys(counts).filter(function (key) {
      return key !== "inicio" && key !== "perfil" && pageNames[key] && Number(counts[key]) > 0;
    }).sort(function (a,b) { return Number(counts[b]) - Number(counts[a]) || (frequentPageLabels[a] || pageNames[a]).localeCompare(frequentPageLabels[b] || pageNames[b]); }).slice(0,3);
    list.replaceChildren();
    if (!entries.length) {
      var empty = document.createElement("div"); empty.className = "frequent-pages-empty";
      empty.textContent = "Suas páginas acessadas aparecerão aqui."; list.appendChild(empty); return;
    }
    entries.forEach(function (page, index) {
      var button = document.createElement("button"); button.type = "button"; button.className = "frequent-page-item";
      var rank = document.createElement("span"); rank.className = "frequent-page-rank"; rank.textContent = String(index + 1).padStart(2,"0");
      var name = document.createElement("strong"); name.textContent = frequentPageLabels[page] || pageNames[page];
      var arrow = document.createElement("span"); arrow.className = "frequent-page-arrow"; arrow.textContent = "↗";
      button.append(rank,name,arrow); button.addEventListener("click",function(){ closeFrequentPages(); openPage(page); }); list.appendChild(button);
    });
  }
  function recordFrequentPage(page) {
    if (!pageNames[page]) return;
    try {
      var counts = readFrequentPages(); counts[page] = Math.min(1000000, Number(counts[page] || 0) + 1);
      window.localStorage.setItem(frequentStorageKey(), JSON.stringify(counts));
      renderFrequentPages();
    } catch (_) {}
  }
  function closeFrequentPages() {
    var pop = byId("frequentPagesPopover"), toggle = byId("frequentPagesToggle");
    if (pop) pop.hidden = true;
    if (toggle) toggle.setAttribute("aria-expanded","false");
  }
  var frequentToggle = byId("frequentPagesToggle");
  var frequentPopover = byId("frequentPagesPopover");
  if (frequentToggle && frequentPopover) {
    frequentToggle.addEventListener("click", function(event) {
      event.stopPropagation(); frequentPopover.hidden = !frequentPopover.hidden;
      frequentToggle.setAttribute("aria-expanded", String(!frequentPopover.hidden));
      if (!frequentPopover.hidden) renderFrequentPages();
    });
    document.addEventListener("click", function(event) {
      if (!event.target.closest(".frequent-pages-wrap")) closeFrequentPages();
    });
  }
  var copyDiscordIdButton = byId("copyDiscordIdButton");
  if (copyDiscordIdButton) copyDiscordIdButton.addEventListener("click", async function() {
    var id = currentProfileId || (byId("profileDetailId") ? byId("profileDetailId").textContent.trim() : "");
    if (!id || id === "--") { showActionToast("ID Discord indisponível.", true); return; }
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(id);
      else {
        var field = document.createElement("textarea"); field.value = id; field.style.position = "fixed"; field.style.opacity = "0";
        document.body.appendChild(field); field.select(); var copied = document.execCommand("copy"); field.remove();
        if (!copied) throw new Error("copy failed");
      }
      showActionToast("ID Discord copiado.");
    } catch (_) { showActionToast("Não foi possível copiar o ID.", true); }
  });
  all("[data-page-link]").forEach(function(button) {
    button.addEventListener("click", function() { openPage(button.getAttribute("data-page-link")); });
    button.addEventListener("keydown", function(event) {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openPage(button.getAttribute("data-page-link")); }
    });
  });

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
      if (!notificationPopover.hidden && staffApiConnected) loadAnnouncements(false);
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
      closeFrequentPages();
      if (notificationToggle) notificationToggle.setAttribute("aria-expanded", "false");
      var openChartModals = all(".chart-modal-card:not(.is-closing)");
      if (openChartModals.length) closeChartModal(openChartModals[openChartModals.length - 1]);
      closeMobileMenu();
    }
  });

  window.addEventListener("hashchange", function () {
    openPage(window.location.hash.slice(1), false);
  });

  var API_BASE_URL = String(window.SAMPA_CONFIG && window.SAMPA_CONFIG.apiBaseUrl || "").replace(/\/$/, "");
  var staffSessionToken = localStorage.getItem("sampaStaffSession");
  var staffApiConnected = false;
  var staffUserId = null;
  var staffIsAdmin = false;
  var staffIsAuthority = false;
  var staffIsBotCreator = false;
  var staffIsSampaCreator = false;
  var ticketSummaryCache = {};
  var teamDirectoryCache = null;

  var lineData = {
    daily: { labels: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"], values: [0, 0, 0, 0, 0, 0, 0] },
    weekly: { labels: ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5"], values: [0, 0, 0, 0, 0] },
    monthly: { labels: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"], values: Array(12).fill(0) }
  };

  var chartModalLayer = null;
  var chartModalSequence = 0;
  var chartModalOpenCount = 0;

  function ensureChartModalLayer() {
    if (chartModalLayer && chartModalLayer.isConnected) return chartModalLayer;
    chartModalLayer = document.createElement("div");
    chartModalLayer.className = "chart-modal-layer";
    chartModalLayer.setAttribute("aria-live", "polite");
    document.body.appendChild(chartModalLayer);
    return chartModalLayer;
  }

  function closeChartModal(modal) {
    if (!modal || !modal.isConnected || modal.dataset.closing === "true") return;
    modal.dataset.closing = "true";
    modal.classList.remove("is-visible");
    modal.classList.add("is-closing");
    window.setTimeout(function () {
      if (modal.parentNode) modal.parentNode.removeChild(modal);
      chartModalOpenCount = Math.max(0, chartModalOpenCount - 1);
      if (chartModalLayer && !chartModalLayer.querySelector(".chart-modal-card")) {
        chartModalLayer.remove();
        chartModalLayer = null;
      }
    }, 180);
  }

  function showChartDetails(title, subtitle, rows, accent) {
    var layer = ensureChartModalLayer();
    var modal = document.createElement("section");
    var sequence = ++chartModalSequence;
    modal.className = "chart-modal-card";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-label", "Detalhes: " + title);
    modal.style.zIndex = String(100 + sequence);
    modal.innerHTML =
      '<div class="chart-modal-head" data-drag-handle>' +
        '<span class="chart-modal-kicker">DETALHES DO GRÁFICO</span>' +
        '<h2></h2><p class="chart-modal-subtitle"></p>' +
      '</div>' +
      '<button class="chart-modal-close" type="button" aria-label="Fechar">×</button>' +
      '<div class="chart-modal-content"></div>';

    modal.querySelector("h2").textContent = title;
    modal.querySelector(".chart-modal-subtitle").textContent = subtitle;
    modal.querySelector(".chart-modal-kicker").style.color = accent || "#ed3348";

    var content = modal.querySelector(".chart-modal-content");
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

    var closeButton = modal.querySelector(".chart-modal-close");
    closeButton.addEventListener("click", function () { closeChartModal(modal); });
    modal.addEventListener("pointerdown", function () {
      modal.style.zIndex = String(++chartModalSequence + 100);
    });

    var dragHandle = modal.querySelector("[data-drag-handle]");
    var dragging = null;
    dragHandle.addEventListener("pointerdown", function (event) {
      if (event.target.closest("button")) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      var rect = modal.getBoundingClientRect();
      dragging = {
        pointerId: event.pointerId,
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top
      };
      modal.classList.add("is-dragging");
      dragHandle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    dragHandle.addEventListener("pointermove", function (event) {
      if (!dragging || event.pointerId !== dragging.pointerId) return;
      var maxLeft = Math.max(8, window.innerWidth - modal.offsetWidth - 8);
      var maxTop = Math.max(8, window.innerHeight - modal.offsetHeight - 8);
      var left = Math.min(maxLeft, Math.max(8, event.clientX - dragging.offsetX));
      var top = Math.min(maxTop, Math.max(8, event.clientY - dragging.offsetY));
      modal.style.left = left + "px";
      modal.style.top = top + "px";
      modal.style.transform = "none";
    });
    function stopDragging(event) {
      if (!dragging || (event && event.pointerId !== dragging.pointerId)) return;
      dragging = null;
      modal.classList.remove("is-dragging");
    }
    dragHandle.addEventListener("pointerup", stopDragging);
    dragHandle.addEventListener("pointercancel", stopDragging);
    window.addEventListener("resize", function keepModalVisible() {
      if (!modal.isConnected) {
        window.removeEventListener("resize", keepModalVisible);
        return;
      }
      var rect = modal.getBoundingClientRect();
      modal.style.left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - rect.width - 8)) + "px";
      modal.style.top = Math.min(Math.max(8, rect.top), Math.max(8, window.innerHeight - rect.height - 8)) + "px";
      modal.style.transform = "none";
    });

    layer.appendChild(modal);
    chartModalOpenCount += 1;
    var width = Math.min(modal.offsetWidth || 360, window.innerWidth - 24);
    var height = modal.offsetHeight || 280;
    var cascade = (chartModalOpenCount - 1) % 5;
    var left = Math.max(12, Math.min(window.innerWidth - width - 12, (window.innerWidth - width) / 2 + cascade * 18));
    var top = Math.max(12, Math.min(window.innerHeight - height - 12, (window.innerHeight - height) / 2 + cascade * 18));
    modal.style.left = left + "px";
    modal.style.top = top + "px";
    window.requestAnimationFrame(function () {
      if (modal.isConnected) modal.classList.add("is-visible");
    });
  }

  var activeLinePeriod = "daily";
  var lineAnimationFrame = null;
  var lineCurrentPoints = null;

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
    var max = Math.max(1, Math.max.apply(null, data.values)) * 1.18;
    var points = data.values.map(function (value, index) {
      var ratio = data.values.length === 1 ? 0 : index / (data.values.length - 1);
      return {
        x: left + (right - left) * ratio,
        y: bottom - (value / max) * (bottom - top),
        value: value,
        label: data.labels[index],
        dateLabel: data.dateLabels && data.dateLabels[index] ? data.dateLabels[index] : data.labels[index]
      };
    });

    var linePath = points.map(function (point, index) {
      return (index === 0 ? "M " : "L ") + point.x.toFixed(2) + " " + point.y.toFixed(2);
    }).join(" ");
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", "#ed3348");
    line.setAttribute("stroke-width", "3");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("stroke-linejoin", "round");
    area.setAttribute("fill", "url(#areaFill)");

    if (lineAnimationFrame) window.cancelAnimationFrame(lineAnimationFrame);
    var previousPoints = lineCurrentPoints;
    var canAnimate = previousPoints && previousPoints.length && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) && !document.documentElement.classList.contains("reduce-motion");
    function renderLine(progress) {
      var pathPoints = points.map(function (point, index) {
        var from = canAnimate ? previousPoints[Math.min(previousPoints.length - 1, Math.round(index / Math.max(points.length - 1, 1) * (previousPoints.length - 1)))] : point;
        return {
          x: from.x + (point.x - from.x) * progress,
          y: from.y + (point.y - from.y) * progress
        };
      });
      var animatedPath = pathPoints.map(function (point, index) {
        return (index === 0 ? "M " : "L ") + point.x.toFixed(2) + " " + point.y.toFixed(2);
      }).join(" ");
      line.setAttribute("d", animatedPath);
      area.setAttribute("d", animatedPath + " L " + right + " " + bottom + " L " + left + " " + bottom + " Z");
    }
    if (!canAnimate) {
      renderLine(1);
      lineAnimationFrame = null;
    } else {
      var animationStartedAt = null;
      function animateLine(timestamp) {
        if (animationStartedAt === null) animationStartedAt = timestamp;
        var progress = Math.min((timestamp - animationStartedAt) / 380, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        renderLine(eased);
        if (progress < 1) lineAnimationFrame = window.requestAnimationFrame(animateLine);
        else lineAnimationFrame = null;
      }
      renderLine(0);
      lineAnimationFrame = window.requestAnimationFrame(animateLine);
    }
    lineCurrentPoints = points.map(function (point) { return { x: point.x, y: point.y }; });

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
        var periodLabel = period === "daily" ? "Visão diária" : period === "weekly" ? "Visão semanal" : "Visão mensal";
        showChartDetails("Tickets abertos", periodLabel, [
          { label: "Período", value: point.dateLabel },
          { label: "Tickets abertos", value: String(point.value) }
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
      { name: "Denúncia cidadão", value: 0, color: "#ed3348" },
      { name: "Denúncia staff", value: 0, color: "#9270db" },
      { name: "Pagamentos", value: 0, color: "#f59e45" },
      { name: "Suporte", value: 0, color: "#36b9d6" },
      { name: "Parcerias", value: 0, color: "#42c6a0" },
      { name: "Outros", value: 0, color: "#737781" }
    ],
    weekly: [
      { name: "Denúncia cidadão", value: 0, color: "#ed3348" },
      { name: "Denúncia staff", value: 0, color: "#9270db" },
      { name: "Pagamentos", value: 0, color: "#f59e45" },
      { name: "Suporte", value: 0, color: "#36b9d6" },
      { name: "Parcerias", value: 0, color: "#42c6a0" },
      { name: "Outros", value: 0, color: "#737781" }
    ],
    monthly: [
      { name: "Denúncia cidadão", value: 0, color: "#ed3348" },
      { name: "Denúncia staff", value: 0, color: "#9270db" },
      { name: "Pagamentos", value: 0, color: "#f59e45" },
      { name: "Suporte", value: 0, color: "#36b9d6" },
      { name: "Parcerias", value: 0, color: "#42c6a0" },
      { name: "Outros", value: 0, color: "#737781" }
    ]
  };
  var selectedCategory = null;

  function openCategoryDetails(item, categories, period) {
    var total = categories.reduce(function (sum, entry) { return sum + entry.value; }, 0);
    var share = total ? (item.value / total * 100).toFixed(1).replace(".", ",") : "0";
    var periodLabel = period === "daily" ? "Diário" : period === "weekly" ? "Semanal" : "Mensal";
    showChartDetails(item.name, "Distribuição " + periodLabel.toLocaleLowerCase("pt-BR") + " de tickets", [
      { label: "Tickets da categoria", value: String(item.value) },
      { label: "Participação no total", value: share + "%" },
      { label: "Total no período", value: String(total) },
      { label: "Período", value: periodLabel },
    ], item.color);
  }

  function setPortalConnectionState(connected, username, userProfile) {
    staffApiConnected = connected;
    var button = byId("discordLoginButton");
    var displayName = username || "Discord";
    var sidebarName = byId("sidebarProfileName");
    var sidebarStatus = byId("sidebarProfileStatus");
    var avatar = byId("sidebarAvatar");
    var accountName = byId("accountMenuName");
    if (sidebarName) sidebarName.textContent = connected ? (userProfile && userProfile.displayName || displayName) : "Visitante";
    if (sidebarStatus) sidebarStatus.textContent = connected ? (userProfile && userProfile.team || (staffIsAuthority ? "Autoridade máxima" : (staffIsAdmin ? "Equipe Administrativa" : "Equipe Staff"))) : "Acesso à Central";
    if (avatar) {
      avatar.replaceChildren();
      if (connected && userProfile && userProfile.avatar) {
        var avatarImage = document.createElement("img");
        avatarImage.src = userProfile.avatar;
        avatarImage.alt = "Avatar de " + displayName;
        avatarImage.referrerPolicy = "no-referrer";
        avatar.appendChild(avatarImage);
      } else {
        avatar.textContent = connected ? displayName.trim().charAt(0).toUpperCase() : "";
      }
    }
    if (accountName) accountName.textContent = displayName;
    var connectionTitle = byId("connectionTitle");
    var connectionDescription = byId("connectionDescription");
    if (connectionTitle) connectionTitle.textContent = "Versão beta";
    if (connectionDescription) connectionDescription.textContent = connected ? "Conectado ao Assistente" : "Recursos em implantação";
    if (!button) return;
    button.disabled = !API_BASE_URL;
    button.textContent = connected ? displayName : (API_BASE_URL ? "Entrar com Discord" : "API indisponível");
    button.title = connected ? "Abrir opções da conta" : (API_BASE_URL ? "Entrar usando sua conta Discord" : "Aguardando a URL pública da API do Assistente");
    button.classList.toggle("connected", connected);
    button.setAttribute("aria-expanded", "false");
  }

  async function staffApiRequestWithTimeout(path, options, timeoutMs) {
    var controller = new AbortController();
    var timeout = window.setTimeout(function () { controller.abort(); }, timeoutMs || 15000);
    try {
      var requestOptions = Object.assign({}, options || {}, { signal: controller.signal });
      return await staffApiRequest(path, requestOptions);
    } catch (error) {
      if (error && error.name === "AbortError") {
        var timeoutError = new Error("A API não respondeu dentro de 15 segundos. A tentativa foi interrompida para evitar que a tela fique carregando indefinidamente.");
        timeoutError.code = "AUTH_REQUEST_TIMEOUT";
        throw timeoutError;
      }
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async function staffApiRequest(path, options) {
    if (!API_BASE_URL) throw new Error("API_NOT_CONFIGURED");
    var requestOptions = Object.assign({ method: "GET" }, options || {});
    requestOptions.headers = Object.assign({ Accept: "application/json" }, options && options.headers ? options.headers : {});
    var method = String(requestOptions.method || "GET").toUpperCase();
    var autoProcess = method !== "GET" && !window.__sampaProcessActive && !/\/auth\/(exchange|logout)/.test(path);
    var processUi = autoProcess ? openProcessModal("Processando ação", "A Central está executando sua solicitação.", ["Validando solicitação", "Executando ação", "Confirmando resultado"]) : null;
    if (staffSessionToken) requestOptions.headers.Authorization = "Bearer " + staffSessionToken;
    if (requestOptions.body && typeof requestOptions.body !== "string") {
      requestOptions.headers["Content-Type"] = "application/json";
      requestOptions.body = JSON.stringify(requestOptions.body);
    }
    var internalController = requestOptions.signal ? null : new AbortController();
    var requestTimeout = internalController ? window.setTimeout(function(){internalController.abort();},20000) : null;
    if (internalController) requestOptions.signal = internalController.signal;
    try {
      if (processUi) processUi.update(0);
      requestOptions.credentials = "omit";
      if (method === "GET" && !Object.prototype.hasOwnProperty.call(requestOptions, "cache")) requestOptions.cache = "no-store";
      var response = await fetch(API_BASE_URL.replace(/\/$/, "") + (String(path).startsWith("/") ? path : "/" + path), requestOptions);
      if (processUi) processUi.update(1);
      var payload = await response.json().catch(function () { return {}; });
      if (!response.ok || payload.success === false || payload.ok === false || payload.error) {
        if (response.status === 401 && staffSessionToken) {
          localStorage.removeItem("sampaStaffSession");
          staffSessionToken = null;
          staffApiConnected = false;
          staffIsAdmin = false;
          staffIsAuthority = false;
          staffIsBotCreator = false;
          staffIsSampaCreator = false;
          var shell = document.querySelector(".app-shell");
          var gate = byId("accessGate");
          if (shell) shell.hidden = true;
          if (gate) gate.hidden = false;
          var gateTitle = byId("accessGateTitle");
          var gateMessage = byId("accessGateMessage");
          var gateLogin = byId("accessGateLogin");
          var gateLoading = byId("accessGateLoading");
          if (gateTitle) gateTitle.textContent = "Acesso não autorizado";
          if (gateMessage) gateMessage.textContent = "Sua sessão expirou ou sua conta não possui mais o cargo necessário.";
          if (gateLogin) { gateLogin.hidden = false; gateLogin.disabled = !API_BASE_URL; }
          if (gateLoading) gateLoading.hidden = true;
        }
        var error = new Error(payload.message || payload.error || payload.reason || "A API não confirmou a conclusão da operação.");
        error.status = response.status;
        throw error;
      }
      if (processUi) processUi.update(2);
      if (processUi) {
        if (response.status === 202) {
          processUi.pending(payload.message || "A solicitação foi aceita, mas a execução ainda não foi confirmada.");
        } else {
          processUi.finish("Ação concluída com sucesso.");
        }
      }
      return payload;
    } catch (error) {
      if (error && error.name === "AbortError" && internalController) {
        var timeoutError = new Error("A solicitação excedeu o tempo limite de 20 segundos. Tente novamente.");
        timeoutError.code = "API_REQUEST_TIMEOUT";
        if (processUi) processUi.fail(timeoutError.message);
        throw timeoutError;
      }
      if (processUi) processUi.fail(error.message);
      throw error;
    } finally {
      if (requestTimeout) window.clearTimeout(requestTimeout);
    }
  }

  var auditCache = null;
  var announcementCache = null;
  function formatAuditDate(value) {
    if (!value) return "Data indisponível";
    var date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "Data inválida";
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(date);
  }
  var auditRequestSequence = 0;
  var auditCurrentPage = 1;
  function renderAudit(data) {
    var summary = data.summary || {};
    [["auditTotal",summary.total],["auditToday",summary.today],["auditFailures",summary.failures]].forEach(function(pair){var node=byId(pair[0]);if(node)node.textContent=String(pair[1]||0);});
    auditCurrentPage = Math.max(1, Number(data.page) || 1);
    var total = Math.max(0, Number(data.filteredTotal) || 0);
    var pageSize = Math.max(1, Number(data.pageSize) || 50);
    var totalPages = Math.max(1, Number(data.totalPages) || Math.ceil(total / pageSize));
    var returned = Array.isArray(data.events) ? data.events.length : 0;
    var first = total ? (auditCurrentPage - 1) * pageSize + 1 : 0;
    var last = total ? first + returned - 1 : 0;
    var note=byId("auditResultsNote");
    if(note)note.textContent=total
      ? "Exibindo "+first.toLocaleString("pt-BR")+"–"+last.toLocaleString("pt-BR")+" de "+total.toLocaleString("pt-BR")+" registros encontrados. Os indicadores acima consideram o histórico completo."
      : "Nenhum registro corresponde aos filtros atuais. Os indicadores acima consideram o histórico completo.";
    var pageLabel=byId("auditPageLabel");if(pageLabel)pageLabel.textContent="Página "+auditCurrentPage.toLocaleString("pt-BR")+" de "+totalPages.toLocaleString("pt-BR");
    var pagination=byId("auditPagination");if(pagination)pagination.hidden=totalPages<=1;
    [["auditFirstPage",auditCurrentPage<=1],["auditPreviousPage",auditCurrentPage<=1],["auditNextPage",auditCurrentPage>=totalPages],["auditLastPage",auditCurrentPage>=totalPages]].forEach(function(pair){var button=byId(pair[0]);if(button)button.disabled=pair[1];});
    var body=byId("auditTableBody");if(!body)return;body.replaceChildren();
    if(!data.events||!data.events.length){var row=document.createElement("tr"),cell=document.createElement("td");cell.colSpan=5;cell.className="table-empty";cell.textContent="Nenhum registro encontrado para esses filtros.";row.appendChild(cell);body.appendChild(row);return;}
    data.events.forEach(function(event){
      var row=document.createElement("tr");
      var dateCell=document.createElement("td");dateCell.textContent=formatAuditDate(event.at);row.appendChild(dateCell);
      var userCell=document.createElement("td");userCell.className="audit-user-cell";
      var userContent=document.createElement("div");userContent.className="audit-user-content";
      var user=event.user||{};
      if(user.avatar&&/^https:\/\//i.test(user.avatar)){
        var avatar=document.createElement("img");avatar.className="audit-user-avatar";avatar.src=user.avatar;avatar.alt="";avatar.loading="lazy";avatar.referrerPolicy="no-referrer";
        avatar.onerror=function(){var fallback=document.createElement("span");fallback.className="audit-user-avatar audit-user-avatar-fallback";fallback.textContent=String(user.nickname||"?").trim().charAt(0).toLocaleUpperCase("pt-BR")||"?";avatar.replaceWith(fallback);};
        userContent.appendChild(avatar);
      } else {
        var fallback=document.createElement("span");fallback.className="audit-user-avatar audit-user-avatar-fallback";fallback.textContent=String(user.nickname||"S").trim().charAt(0).toLocaleUpperCase("pt-BR")||"S";userContent.appendChild(fallback);
      }
      var userDetails=document.createElement("span");userDetails.className="audit-user-details";
      var identity=document.createElement("span");identity.className="audit-user-name";identity.textContent=user.nickname||"Sistema";userDetails.appendChild(identity);
      if(user.id){var userId=document.createElement("small");userId.className="audit-user-id";userId.textContent=String(user.id);userDetails.appendChild(userId);}
      userContent.appendChild(userDetails);userCell.title=user.id?"ID Discord: "+user.id:(event.actorId||event.targetId||"Sistema");userCell.appendChild(userContent);row.appendChild(userCell);
      var systemCell=document.createElement("td");var systemTag=document.createElement("span");systemTag.className="audit-system-pill";systemTag.textContent=String(event.system||"Sistema");systemCell.appendChild(systemTag);row.appendChild(systemCell);
      var actionCell=document.createElement("td");actionCell.className="audit-action-cell";var actionTitle=document.createElement("strong");actionTitle.textContent=String(event.action||"Ação não identificada");actionCell.appendChild(actionTitle);if(event.details){var detail=document.createElement("small");detail.textContent=String(event.details);actionCell.appendChild(detail);}row.appendChild(actionCell);
      var resultCell=document.createElement("td");var resultTag=document.createElement("span");var failed=/falha|negad|reprovad|erro/i.test(String(event.result||""));resultTag.className="audit-result-pill"+(failed?" is-failed":"");resultTag.textContent=String(event.result||"Sem resultado");resultCell.appendChild(resultTag);row.appendChild(resultCell);
      body.appendChild(row);
    });
  }
  async function loadAudit(silent, requestedPage) {
    if(!staffApiConnected)return;
    if(Number.isInteger(requestedPage)&&requestedPage>0)auditCurrentPage=requestedPage;
    var requestId=++auditRequestSequence;
    var body=byId("auditTableBody");if(body&&!silent&&!auditCache)body.textContent="Carregando registros...";
    try{
      var params=new URLSearchParams({system:(byId("auditSystem")||{}).value||"all",result:(byId("auditResult")||{}).value||"all",q:(byId("auditSearch")||{}).value||"",date:(byId("auditDate")||{}).value||"",page:String(auditCurrentPage)});
      var response=await staffApiRequest("/api/v1/audit?"+params.toString());
      if(requestId!==auditRequestSequence)return;
      auditCache=response;renderAudit(response);
    }catch(error){if(requestId!==auditRequestSequence)return;console.error("[Central da Staff] Falha ao carregar auditoria:",error.message);if(body)body.textContent="Não foi possível carregar a auditoria agora.";}
  }
  ["auditSystem","auditResult","auditDate"].forEach(function(id){var node=byId(id);if(node)node.addEventListener("change",function(){loadAudit(false,1);});});
  var auditTodayButton=byId("auditTodayButton");if(auditTodayButton)auditTodayButton.addEventListener("click",function(){byId("auditDate").value=brazilDateKey(new Date());loadAudit(false,1);});
  var auditClearFilters=byId("auditClearFilters");if(auditClearFilters)auditClearFilters.addEventListener("click",function(){byId("auditDate").value="";byId("auditSearch").value="";byId("auditSystem").value="all";byId("auditResult").value="all";loadAudit(false,1);});
  var auditSearch=byId("auditSearch"),auditSearchTimer=null;if(auditSearch)auditSearch.addEventListener("input",function(){window.clearTimeout(auditSearchTimer);auditSearchTimer=window.setTimeout(function(){loadAudit(false,1);},300);});
  [["auditFirstPage",function(){return 1;}],["auditPreviousPage",function(){return Math.max(1,auditCurrentPage-1);}],["auditNextPage",function(){return auditCurrentPage+1;}],["auditLastPage",function(){return Number(auditCache&&auditCache.totalPages)||1;}]].forEach(function(pair){var button=byId(pair[0]);if(button)button.addEventListener("click",function(){loadAudit(false,pair[1]());});});

  function safeHttpsUrl(value) {
    try {
      var parsed = new URL(String(value || ""));
      return parsed.protocol === "https:" ? parsed.toString() : "";
    } catch (error) {
      return "";
    }
  }
  function appendAnnouncementContent(container, content) {
    // Compatibilidade com mensagens antigas que chegaram com "\\n" literal.
    var normalized = String(content || "")
      .replace(/\\r\\n/g, "\n")
      .replace(/\\n/g, "\n")
      .replace(/\r\n?/g, "\n");
    var lines = normalized.split("\n");
    var list = null;
    lines.forEach(function (line) {
      var value = line.trim();
      if (!value) {
        list = null;
        var spacer = document.createElement("div");
        spacer.className = "announcement-line-break";
        spacer.setAttribute("aria-hidden", "true");
        container.appendChild(spacer);
        return;
      }
      if (value.startsWith("-# ")) {
        list = null;
        var small = document.createElement("small");
        small.className = "announcement-small-text";
        appendAnnouncementInline(small, value.slice(3));
        container.appendChild(small);
        return;
      }
      if (value.startsWith(">")) {
        list = null;
        var quote = document.createElement("blockquote");
        var quoteText = value.replace(/^>\s?/, "");
        if (quoteText.startsWith("-# ")) {
          var quoteSmall = document.createElement("small");
          quoteSmall.className = "announcement-small-text";
          appendAnnouncementInline(quoteSmall, quoteText.slice(3));
          quote.appendChild(quoteSmall);
        } else {
          appendAnnouncementInline(quote, quoteText);
        }
        container.appendChild(quote);
        return;
      }
      var headingMatch = /^(#{1,3})\s+(.+)$/.exec(value);
      if (headingMatch) {
        list = null;
        var heading = document.createElement("h" + headingMatch[1].length);
        appendAnnouncementInline(heading, headingMatch[2]);
        container.appendChild(heading);
        return;
      }
      if (/^[-*]\s+/.test(value)) {
        if (!list || list.tagName !== "UL") {
          list = document.createElement("ul");
          container.appendChild(list);
        }
        var li = document.createElement("li");
        appendAnnouncementInline(li, value.replace(/^[-*]\s+/, ""));
        list.appendChild(li);
        return;
      }
      list = null;
      var paragraph = document.createElement("p");
      appendAnnouncementInline(paragraph, value);
      container.appendChild(paragraph);
    });
  }
  function appendAnnouncementInline(parent, value) {
    var pattern = /(\*\*\*.+?\*\*\*|\*\*.+?\*\*|\*[^*]+\*|__[^_]+__|~~[^~]+~~|\x60[^\x60]+\x60)/g;
    var source = String(value);
    var cursor = 0;
    source.replace(pattern, function (token, offset) {
      if (offset > cursor) parent.appendChild(document.createTextNode(source.slice(cursor, offset)));
      var node;
      if (token.startsWith("***")) {
        node = document.createElement("strong");
        var emphasis = document.createElement("em");
        emphasis.textContent = token.slice(3, -3);
        node.appendChild(emphasis);
      } else if (token.startsWith("**")) {
        node = document.createElement("strong");
        node.textContent = token.slice(2, -2);
      } else if (token.startsWith("*")) {
        node = document.createElement("em");
        node.textContent = token.slice(1, -1);
      } else if (token.startsWith("__")) {
        node = document.createElement("u");
        node.textContent = token.slice(2, -2);
      } else if (token.startsWith("~~")) {
        node = document.createElement("del");
        node.textContent = token.slice(2, -2);
      } else {
        node = document.createElement("code");
        node.textContent = token.slice(1, -1);
      }
      parent.appendChild(node);
      cursor = offset + token.length;
      return token;
    });
    if (cursor < source.length) parent.appendChild(document.createTextNode(source.slice(cursor)));
  }
  function brazilDateKey(value) {
    var date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
      var map = {}; parts.forEach(function (part) { map[part.type] = part.value; });
      return map.year + "-" + map.month + "-" + map.day;
    } catch (error) {
      return "";
    }
  }
  function readAnnouncementIds() {
    try { return new Set(JSON.parse(localStorage.getItem("sampaReadAnnouncements:" + (staffUserId || "unknown")) || "[]")); }
    catch (error) { return new Set(); }
  }
  function announcementExcerpt(content, maxLength) {
    var value = String(content || "").replace(/\r/g, "");
    value = value.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/<https?:\/\/[^>]+>/g, "").replace(/^#{1,3}\s+/gm, "").replace(/^>\s?/gm, "").replace(/^[-*]\s+/gm, "").replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim();
    if (!value) return "Novo comunicado publicado."; 
    var limit = Number(maxLength) || 180;
    return value.length > limit ? value.slice(0, limit).replace(/\s+\S*$/, "") + "…" : value;
  }
  function createAnnouncementCard(item, compact) {
    var card = document.createElement("article");
    card.className = compact ? "announcement-card announcement-card-compact" : "panel-card announcement-card";
    var top = document.createElement("div");
    top.className = "announcement-meta";
    var identity = document.createElement("div");
    identity.className = "announcement-author";
    var avatar = document.createElement("img");
    avatar.className = "announcement-avatar";
    avatar.src = safeHttpsUrl(item.avatar) || "";
    avatar.alt = "";
    avatar.loading = "lazy";
    avatar.referrerPolicy = "no-referrer";
    avatar.onerror = function () { avatar.hidden = true; };
    var author = document.createElement("strong");
    author.textContent = item.author || "Membro da equipe";
    author.title = item.username ? "@" + item.username : "";
    identity.appendChild(avatar);
    identity.appendChild(author);
    var date = document.createElement("time");
    date.textContent = formatAuditDate(item.createdAt);
    top.appendChild(identity);
    top.appendChild(date);
    var summary = document.createElement("div");
    summary.className = "announcement-rich-content";
    appendAnnouncementContent(summary, item.content || "Sem conteúdo textual.");
    var details = document.createElement("div");
    details.className = "announcement-details";
    var mode = document.createElement("small");
    mode.className = "announcement-mode";
    mode.textContent = "Aviso oficial";
    var tokens = document.createElement("small");
    tokens.className = "announcement-token-count";
    tokens.textContent = Number.isInteger(item.tokensUsed) && item.tokensUsed > 0
      ? new Intl.NumberFormat("pt-BR").format(item.tokensUsed)
      : "N/D";
    tokens.title = "Tokens consumidos pela IA neste resumo";
    details.appendChild(mode);
    details.appendChild(tokens);
    var link = document.createElement("a");
    link.className = "announcement-link";
    var messageUrl = safeHttpsUrl(item.url);
    if (messageUrl) { link.href = messageUrl; link.target = "_blank"; link.rel = "noopener noreferrer"; }
    else { link.setAttribute("aria-disabled", "true"); link.classList.add("is-disabled"); }
    link.textContent = "Abrir mensagem no Discord";
    card.appendChild(top);
    card.appendChild(summary);
    card.appendChild(details);
    var mediaUrls = (item.attachments || []).map(function (file) { return {url:safeHttpsUrl(file.url), image:String(file.contentType || "").startsWith("image/")}; }).concat((item.embedImages || []).map(function (url) { return {url:safeHttpsUrl(url),image:true}; })).filter(function(file){return Boolean(file.url);});
    if (mediaUrls.length) {
      var media = document.createElement("div"); media.className = "announcement-attachments";
      mediaUrls.forEach(function (file) {
        if (file.image) { var image = document.createElement("img"); image.src = file.url; image.alt = "Imagem anexada ao comunicado"; image.loading = "lazy"; media.appendChild(image); }
        else { var fileLink = document.createElement("a"); fileLink.href = file.url; fileLink.target = "_blank"; fileLink.rel = "noopener noreferrer"; fileLink.textContent = "Abrir anexo"; media.appendChild(fileLink); }
      });
      card.appendChild(media);
    }

    card.appendChild(link);
    return card;
  }

  function renderAnnouncements(data) {
    var items = Array.isArray(data.items) ? data.items : [];
    var container = byId("announcementFeed");
    if (container) {
      container.replaceChildren();
      if (!items.length) {
        var empty = document.createElement("div");
        empty.className = "panel-card empty-state";
        empty.textContent = "Nenhum comunicado encontrado no canal autorizado.";
        container.appendChild(empty);
      } else items.forEach(function (item) { container.appendChild(createAnnouncementCard(item, false)); });
    }
    var dashboard = byId("dashboardAnnouncementFeed");
    if (dashboard) {
      dashboard.replaceChildren();
      if (!items.length) {
        var noItems = document.createElement("div");
        noItems.className = "empty-state compact";
        noItems.textContent = "Nenhum comunicado recente no canal oficial.";
        dashboard.appendChild(noItems);
      } else items.slice(0, 3).forEach(function (item) { dashboard.appendChild(createAnnouncementCard(item, true)); });
    }
    var readIds = readAnnouncementIds();
    var todayKey = brazilDateKey(new Date());
    var unreadToday = items.filter(function (item) { return brazilDateKey(item.createdAt) === todayKey && !readIds.has(item.id); });
    var notifications = byId("notificationFeed");
    if (notifications) {
      notifications.replaceChildren();
      if (!unreadToday.length) {
        var none = document.createElement("div"); none.className = "notification-empty"; none.textContent = "Nenhum comunicado não lido de hoje."; notifications.appendChild(none);
      } else unreadToday.forEach(function (item) {
        var entry = document.createElement("article"); entry.className = "notification-item";
        var identity = document.createElement("div"); identity.className = "announcement-author";
        var avatar = document.createElement("img"); avatar.className = "announcement-avatar announcement-avatar-small"; avatar.src = safeHttpsUrl(item.avatar) || ""; avatar.alt = ""; avatar.loading = "lazy"; avatar.onerror = function () { avatar.hidden = true; };
        var title = document.createElement("strong"); title.textContent = item.author || "Equipe Staff"; identity.appendChild(avatar); identity.appendChild(title);
        var date = document.createElement("time"); date.textContent = formatAuditDate(item.createdAt);
        var content = document.createElement("p"); content.className = "notification-excerpt"; content.textContent = announcementExcerpt(item.content, 180);
        var link = document.createElement("a"); var messageUrl = safeHttpsUrl(item.url); if(messageUrl){link.href=messageUrl;link.target="_blank";link.rel="noopener noreferrer";}else{link.setAttribute("aria-disabled","true");link.classList.add("is-disabled");} link.textContent = "Abrir no Discord";
        var markRead = document.createElement("button"); markRead.type = "button"; markRead.className = "mark-read-button"; markRead.textContent = "Marcar como lido";
        markRead.addEventListener("click", function () { readIds.add(item.id); try{localStorage.setItem("sampaReadAnnouncements:" + (staffUserId || "unknown"), JSON.stringify(Array.from(readIds).slice(-300)));}catch(error){console.warn("[Central da Staff] Não foi possível salvar o estado de leitura:",error.message);} renderAnnouncements(data); });
        entry.appendChild(identity); entry.appendChild(date); entry.appendChild(content); entry.appendChild(link); entry.appendChild(markRead); notifications.appendChild(entry);
      });
    }
    var count = byId("announcementCount");
    if (count) count.textContent = String(data.total || items.length || 0);
    var notificationCount = byId("notificationCount");
    if (notificationCount) notificationCount.textContent = String(unreadToday.length) + " não lidos";
    var notificationDot = document.querySelector("#notificationToggle i");
    if (notificationDot) notificationDot.hidden = unreadToday.length === 0;
  }
  var announcementRequestSequence = 0;
  async function loadAnnouncements(force){
    if(!staffApiConnected)return;
    var requestId=++announcementRequestSequence;
    var container=byId("announcementFeed");if(container&&!announcementCache)container.textContent="Carregando comunicados...";
    try{
      var response=await staffApiRequest("/api/v1/announcements"+(force?"?refresh=1":""));
      if(requestId!==announcementRequestSequence)return;
      announcementCache=response;renderAnnouncements(response);
    }catch(error){
      if(requestId!==announcementRequestSequence)return;
      console.error("[Central da Staff] Falha ao carregar comunicados:",error.message);
      if(container)container.textContent="Não foi possível carregar os comunicados. Verifique a conexão e tente novamente.";
    }
  }

  function renderEvaluations(data) {
    var container = byId("evaluationList");
    var title = byId("evaluationListTitle");
    if (title) title.textContent = staffIsAdmin ? "Histórico da equipe" : "Meu histórico";
    if (!container) return;
    container.replaceChildren();
    var rows = Array.isArray(data.evaluations) ? data.evaluations : [];
    if (!rows.length) {
      var empty = document.createElement("div");
      empty.className = "panel-card empty-state";
      empty.textContent = "Ainda não há avaliações registradas.";
      container.appendChild(empty);
      return;
    }
    rows.forEach(function (row) {
      var card = document.createElement("article");
      card.className = "panel-card record-card";
      var heading = document.createElement("div");
      heading.className = "record-heading";
      var member = document.createElement("strong");
      member.textContent = staffIsAdmin ? (row.targetUsername || row.targetUserId) : "Feedback administrativo";
      var date = document.createElement("time");
      date.textContent = formatAuditDate(row.createdAt);
      heading.appendChild(member);
      heading.appendChild(date);
      var evaluator = document.createElement("small");
      evaluator.className = "record-subtitle";
      evaluator.textContent = "Registrado por " + (row.evaluatorUsername || "Administração");
      var feedback = document.createElement("p");
      feedback.className = "record-body";
      feedback.textContent = row.feedback;
      card.appendChild(heading);
      card.appendChild(evaluator);
      card.appendChild(feedback);
      if (staffIsAdmin && row.privateNote) {
        var note = document.createElement("div");
        note.className = "private-note";
        var noteLabel = document.createElement("strong");
        noteLabel.textContent = "Observação privada";
        var noteText = document.createElement("p");
        noteText.textContent = row.privateNote;
        note.appendChild(noteLabel);
        note.appendChild(noteText);
        card.appendChild(note);
      }
      container.appendChild(card);
    });
  }

  async function loadEvaluations() {
    if (!staffApiConnected) return;
    var container = byId("evaluationList");
    if (container) container.textContent = "Carregando avaliações...";
    try {
      var data = await staffApiRequest("/api/v1/evaluations");
      renderEvaluations(data);
    } catch (error) {
      if (container) container.textContent = "Não foi possível carregar as avaliações.";
      console.error("[Central da Staff] Falha ao carregar avaliações:", error.message);
    }
  }

  function renderSuggestions(data) {
    var container = byId("suggestionList");
    if (!container) return;
    container.replaceChildren();
    var rows = Array.isArray(data.suggestions) ? data.suggestions : [];
    if (!rows.length) {
      var empty = document.createElement("div");
      empty.className = "empty-state compact";
      empty.textContent = "Nenhuma sugestão recebida até agora.";
      container.appendChild(empty);
      return;
    }
    rows.forEach(function (row) {
      var card = document.createElement("article");
      card.className = "record-card suggestion-record";
      var heading = document.createElement("div");
      heading.className = "record-heading";
      var title = document.createElement("strong");
      title.textContent = row.title;
      var date = document.createElement("time");
      date.textContent = formatAuditDate(row.createdAt);
      heading.append(title, date);
      var author = document.createElement("small");
      author.className = "record-subtitle";
      author.textContent = "Enviada por " + (row.authorUsername || row.authorUserId);
      var description = document.createElement("p");
      description.className = "record-body";
      description.textContent = row.description;
      var delivery = document.createElement("small");
      delivery.className = "record-subtitle";
      delivery.textContent = row.ownerNotified ? "DM encaminhada ao proprietário" : "Registrada; encaminhamento por DM não confirmado";
      card.append(heading, author, description, delivery);
      if (staffIsAuthority) {
        var actions = document.createElement("div");
        actions.className = "suggestion-record-actions";
        var deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "period-button suggestion-delete-button";
        deleteButton.textContent = "Apagar sugestão";
        deleteButton.addEventListener("click", async function () {
          var confirmed = await confirmActionModal(
            "Apagar sugestão?",
            "A sugestão “" + row.title + "” será excluída permanentemente do histórico. Esta ação não poderá ser desfeita.",
            "Apagar definitivamente"
          );
          if (!confirmed) return;
          deleteButton.disabled = true;
          deleteButton.textContent = "Apagando...";
          try {
            await staffApiRequest("/api/v1/suggestions/" + encodeURIComponent(row.id), { method: "DELETE" });
            card.remove();
            if (!container.querySelector(".suggestion-record")) {
              var empty = document.createElement("div");
              empty.className = "empty-state compact";
              empty.textContent = "Nenhuma sugestão recebida até agora.";
              container.appendChild(empty);
            }
            showActionToast("Sugestão apagada com sucesso.");
          } catch (error) {
            deleteButton.disabled = false;
            deleteButton.textContent = "Apagar sugestão";
            showActionToast(error.message === "AUTHORITY_REQUIRED"
              ? "Apenas a autoridade máxima pode apagar sugestões."
              : "Não foi possível apagar a sugestão.", true);
          }
        });
        actions.appendChild(deleteButton);
        card.appendChild(actions);
      }
      container.appendChild(card);
    });
  }

  async function loadSuggestions() {
    if (!staffApiConnected || !staffIsAdmin) return;
    var container = byId("suggestionList");
    if (container) container.textContent = "Carregando sugestões...";
    try {
      renderSuggestions(await staffApiRequest("/api/v1/suggestions"));
    } catch (error) {
      if (container) container.textContent = "Não foi possível carregar as sugestões.";
      console.error("[Central da Staff] Falha ao carregar sugestões:", error.message);
    }
  }

  var evaluationAdminPanel = byId("evaluationAdminPanel");
  if (evaluationAdminPanel) evaluationAdminPanel.hidden = !staffIsAdmin;
  var suggestionAdminPanel = byId("suggestionAdminPanel");
  if (suggestionAdminPanel) suggestionAdminPanel.hidden = !staffIsAdmin;
  var evaluationForm = byId("evaluationForm");
  if (evaluationForm) evaluationForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    var button = byId("evaluationSubmitButton");
    var status = byId("evaluationFormStatus");
    if (button) button.disabled = true;
    if (status) status.textContent = "Salvando...";
    try {
      await staffApiRequest("/api/v1/evaluations", {
        method: "POST",
        body: {
          targetUserId: byId("evaluationTargetId").value.trim(),
          feedback: byId("evaluationFeedback").value.trim(),
          privateNote: byId("evaluationPrivateNote").value.trim()
        }
      });
      evaluationForm.reset();
      if (status) status.textContent = "Avaliação registrada.";
      await loadEvaluations();
    } catch (error) {
      if (status) status.textContent = error.message === "STAFF_MEMBER_NOT_FOUND"
        ? "Membro não encontrado ou sem cargo Staff."
        : "Não foi possível salvar. Verifique os dados e tente novamente.";
    } finally {
      if (button) button.disabled = false;
    }
  });

  var suggestionForm = byId("suggestionForm");
  if (suggestionForm) suggestionForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    var button = byId("suggestionSubmitButton");
    var status = byId("suggestionFormStatus");
    if (button) button.disabled = true;
    if (status) status.textContent = "Enviando...";
    try {
      var result = await staffApiRequest("/api/v1/suggestions", {
        method: "POST",
        body: {
          title: byId("suggestionTitle").value.trim(),
          description: byId("suggestionDescription").value.trim()
        }
      });
      suggestionForm.reset();
      if (status) status.textContent = result.ownerNotified
        ? "Sugestão registrada e encaminhada por DM."
        : "Sugestão registrada. O encaminhamento por DM não foi confirmado.";
      if (staffIsAdmin) await loadSuggestions();
    } catch (error) {
      if (status) status.textContent = "Não foi possível enviar a sugestão. Tente novamente.";
    } finally {
      if (button) button.disabled = false;
    }
  });

  var notificationAllLink=byId("notificationAllLink");if(notificationAllLink)notificationAllLink.addEventListener("click",function(event){event.preventDefault();openPage("comunicados");});

  function renderTeamDirectory(data) {
    var container = byId("teamDirectory");
    var count = byId("teamMemberCount");
    if (count) count.textContent = String(data.total || 0);
    if (!container) return;
    container.replaceChildren();
    if (!data.members || !data.members.length) {
      var empty = document.createElement("div");
      empty.className = "ranking-empty";
      empty.textContent = "Nenhum membro com cargo autorizado foi encontrado.";
      container.appendChild(empty);
      return;
    }
    data.members.forEach(function (member) {
      var card = document.createElement("article");
      card.className = "team-member-card";
      var avatar = document.createElement("img");
      avatar.className = "team-member-avatar";
      avatar.src = member.avatar;
      avatar.alt = "";
      avatar.loading = "lazy";
      var details = document.createElement("div");
      details.className = "team-member-details";
      var name = document.createElement("strong");
      name.textContent = member.displayName;
      var username = document.createElement("small");
      username.textContent = "@" + member.username;
      details.appendChild(name);
      details.appendChild(username);
      var role = document.createElement("span");
      role.className = member.role === "Administração" ? "team-role team-role-admin" : "team-role";
      role.textContent = member.role;
      card.appendChild(avatar);
      card.appendChild(details);
      card.appendChild(role);
      container.appendChild(card);
    });
  }

  async function loadTeamDirectory(force) {
    if (!staffApiConnected) return;
    if (!force && teamDirectoryCache) {
      renderTeamDirectory(teamDirectoryCache);
      return;
    }
    var container = byId("teamDirectory");
    if (container) container.textContent = "Carregando diretório...";
    try {
      var data = await staffApiRequest("/api/v1/team");
      teamDirectoryCache = data;
      renderTeamDirectory(data);
    } catch (error) {
      console.error("[Central da Staff] Falha ao carregar equipe:", error.message);
      if (container) container.textContent = error.status === 401
        ? "Sua sessão expirou. Entre novamente."
        : "Não foi possível carregar o diretório agora.";
    }
  }

  var refreshTeamButton = byId("refreshTeamButton");
  if (refreshTeamButton) refreshTeamButton.addEventListener("click", function () {
    teamDirectoryCache = null;
    loadTeamDirectory(true);
  });

  function renderTicketRanking(ranking) {
    ["ticketRankingList", "fullRankingList"].forEach(function (containerId) {
      var container = byId(containerId);
      if (!container) return;
      container.replaceChildren();
      if (!Array.isArray(ranking) || !ranking.length) {
        var empty = document.createElement("div");
        empty.className = "ranking-empty";
        empty.textContent = "Ainda não há atendimentos concluídos neste período.";
        container.appendChild(empty);
        return;
      }
      ranking.forEach(function (entry) {
        var row = document.createElement("div");
        row.className = "ranking-row rank-position-" + Math.min(Number(entry.position) || 10, 10);
        var identity = document.createElement("div");
        identity.className = "ranking-identity";
        var position = document.createElement("span");
        position.className = "ranking-position";
        position.textContent = "#" + entry.position;
        var avatar = document.createElement("img");
        avatar.className = "ranking-list-avatar";
        avatar.alt = "";
        avatar.loading = "eager";
        avatar.decoding = "async";
        avatar.referrerPolicy = "no-referrer";
        if(entry.avatar && /^https:\/\//i.test(entry.avatar)) {
          avatar.src = entry.avatar;
          avatar.onerror = function() {
            var fallback = document.createElement("span");
            fallback.className = "ranking-list-avatar ranking-avatar-fallback";
            fallback.textContent = String(entry.username || "?").trim().charAt(0).toLocaleUpperCase("pt-BR") || "?";
            avatar.replaceWith(fallback);
          };
        } else {
          var fallback = document.createElement("span");
          fallback.className = "ranking-list-avatar ranking-avatar-fallback";
          fallback.textContent = String(entry.username || "?").trim().charAt(0).toLocaleUpperCase("pt-BR") || "?";
          avatar.replaceWith(fallback);
        }
        var name = document.createElement("strong");
        name.textContent = String(entry.username || "Membro da equipe");
        identity.appendChild(position);
        identity.appendChild(avatar);
        identity.appendChild(name);
        var stats = document.createElement("div");
        stats.className = "ranking-stats";
        var attended = document.createElement("span");
        attended.className = "ranking-attended";
        attended.textContent = (entry.attendedTickets || 0) + " atendimentos";
        stats.appendChild(attended);
        if (Number(entry.participations) > 0) {
          var participations = document.createElement("span");
          participations.className = "ranking-participations";
          participations.textContent = Number(entry.participations) + " participações";
          stats.appendChild(participations);
        }
        row.appendChild(identity);
        row.appendChild(stats);
        container.appendChild(row);
      });
    });
  }
  var ticketRankingPeriod = "weekly";
  var ticketRankingRequestId = 0;
  var ticketRankingCache = {};
  var ticketRankingInflight = {};
  function requestTicketRanking(period, force) {
    if (!force && ticketRankingCache[period]) return Promise.resolve(ticketRankingCache[period]);
    if (ticketRankingInflight[period]) return ticketRankingInflight[period];
    var request = staffApiRequest("/api/v1/rankings?period=" + encodeURIComponent(period))
      .then(function(data) {
        if (!data || !Array.isArray(data.ranking)) throw new Error("Ranking inválido.");
        var normalized = data.ranking.map(function(entry) {
          return {
            position:entry.position,
            username:entry.username,
            avatar:entry.avatar || null,
            attendedTickets:entry.attendedTickets,
            participations:entry.participations
          };
        });
        ticketRankingCache[period] = normalized;
        return normalized;
      })
      .finally(function(){ delete ticketRankingInflight[period]; });
    ticketRankingInflight[period] = request;
    return request;
  }
  function prefetchTicketRankingPeriods() {
    ["daily","weekly","monthly","all"].forEach(function(period) {
      if (!ticketRankingCache[period] && !ticketRankingInflight[period]) {
        requestTicketRanking(period, false).catch(function(error) {
          console.warn("[Central da Staff] Não foi possível antecipar o ranking " + period + ":", error.message);
        });
      }
    });
  }
  async function loadTicketRanking(force) {
    if (!staffApiConnected) return;
    var period = ticketRankingPeriod;
    var requestId = ++ticketRankingRequestId;
    if (!force && ticketRankingCache[period]) {
      renderTicketRanking(ticketRankingCache[period]);
      return;
    }
    try {
      var ranking = await requestTicketRanking(period, Boolean(force));
      if (requestId !== ticketRankingRequestId || period !== ticketRankingPeriod) return;
      renderTicketRanking(ranking);
      prefetchTicketRankingPeriods();
    } catch (error) {
      if (requestId !== ticketRankingRequestId) return;
      console.error("[Central da Staff] Falha ao carregar ranking de tickets:", error.message);
      var box = byId("ticketRankingList");
      if (box && !box.children.length) box.textContent = "Não foi possível carregar o ranking de atendimentos.";
    }
  }
  all("[data-ticket-ranking-period]").forEach(function(button) {
    button.addEventListener("click", function() {
      ticketRankingPeriod = button.getAttribute("data-ticket-ranking-period") || "weekly";
      all("[data-ticket-ranking-period]").forEach(function(item) {
        var active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      loadTicketRanking(false);
    });
  });

  var ticketSummaryRequestIds = { line: 0, donut: 0, all: 0 };
  var ticketSummaryInflight = {};
  var ticketSummaryPrefetchPromise = null;
  function requestTicketSummary(period, force) {
    if (!force && ticketSummaryCache[period]) return Promise.resolve(ticketSummaryCache[period]);
    if (ticketSummaryInflight[period]) return ticketSummaryInflight[period];
    var request = staffApiRequest("/api/v1/tickets/summary?period=" + encodeURIComponent(period))
      .then(function (data) {
        if (!data || !data.period) throw new Error("A API retornou um resumo sem período.");
        ticketSummaryCache[period] = data;
        return data;
      })
      .finally(function () { delete ticketSummaryInflight[period]; });
    ticketSummaryInflight[period] = request;
    return request;
  }
  function prefetchTicketSummaryPeriods() {
    if (!staffApiConnected) return Promise.resolve();
    if (ticketSummaryPrefetchPromise) return ticketSummaryPrefetchPromise;
    ticketSummaryPrefetchPromise = Promise.all(["daily", "weekly", "monthly"].map(function (period) {
      return requestTicketSummary(period, false).catch(function (error) {
        console.warn("[Central da Staff] Não foi possível antecipar o período " + period + ":", error.message);
        return null;
      });
    })).finally(function () { ticketSummaryPrefetchPromise = null; });
    return ticketSummaryPrefetchPromise;
  }
  async function loadTicketSummary(period, force, chart) {
    if (!staffApiConnected) return;
    var requestKey = chart === "line" || chart === "donut" ? chart : "all";
    var requestId = ++ticketSummaryRequestIds[requestKey];
    try {
      var data = await requestTicketSummary(period, Boolean(force));
      if (requestId !== ticketSummaryRequestIds[requestKey]) return;
      applyTicketSummary(data, chart, period);
    } catch (error) {
      if (requestId !== ticketSummaryRequestIds[requestKey]) return;
      console.error("[Central da Staff] Falha ao carregar estatísticas de tickets:", error.message);
      if (error.status === 401) {
        localStorage.removeItem("sampaStaffSession");
        staffSessionToken = null;
        setPortalConnectionState(false);
      }
    }
  }

  function applyTicketSummary(data, chart, requestedPeriod) {
    if (!data || !data.period) return;
    var targetPeriod = ["daily", "weekly", "monthly"].includes(requestedPeriod) ? requestedPeriod : data.period;
    var summary = data.summary && typeof data.summary === "object" ? data.summary : {};
    var personal = data.personal && typeof data.personal === "object" ? data.personal : {};
    var ticketRankUpdated = byId("ticketRankingUpdatedAt");
    if(ticketRankUpdated){var ticketRankDate=data.generatedAt?new Date(data.generatedAt):null;ticketRankUpdated.textContent=ticketRankDate&&!Number.isNaN(ticketRankDate.getTime())?"Atualizado em "+ticketRankDate.toLocaleString("pt-BR"):"Aguardando sincronização.";}
    function safeCount(value) {
      var number = Number(value);
      return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
    }
    function setMetric(id, value) {
      var node = byId(id);
      if (node) node.textContent = String(value);
    }
    setMetric("ticketOpenCount", safeCount(summary.currentlyOpen));
    setMetric("ticketPendingCount", safeCount(summary.pending));
    setMetric("ticketClosedCount", safeCount(summary.closed));
    setMetric("ticketInProgressCount", safeCount(summary.inProgress));
    setMetric("ticketInactiveCount", safeCount(summary.inactive));
    setMetric("ticketTotalCount", safeCount(summary.totalRegistered));

    var timeline = Array.isArray(data.timeline) ? data.timeline.filter(function (item) {
      return item && typeof item === "object";
    }) : [];
    if (!chart || chart === "line") {
      lineData[targetPeriod] = {
        labels: timeline.map(function (item, index) { return String(item.label || "Período " + (index + 1)); }),
        dateLabels: timeline.map(function (item, index) { return String(item.dateLabel || item.label || "Período " + (index + 1)); }),
        values: timeline.map(function (item) { return safeCount(item.opened); })
      };
      drawLineChart(targetPeriod);
      var lineNote = byId("lineChartFootnote");
      if (lineNote) lineNote.textContent = timeline.length
        ? "Dados reais sincronizados com o Assistente."
        : "Não há dados de evolução disponíveis para este período.";
    }
    var colors = {
      "denuncia-cidadao": "#ed3348",
      "denuncia-staff": "#9270db",
      pagamentos: "#f59e45",
      suporte: "#36b9d6",
      parcerias: "#42c6a0",
      outros: "#737781"
    };
    var categories = Array.isArray(data.categories) ? data.categories.filter(function (item) {
      return item && typeof item === "object";
    }) : [];
    if (!chart || chart === "donut") {
      categoryData[targetPeriod] = categories.map(function (item) {
        return {
          name: String(item.name || "Categoria sem nome"),
          value: safeCount(item.value),
          color: colors[String(item.key || "")] || "#737781"
        };
      });
      drawDonut(targetPeriod);
      var donutNote = byId("donutChartFootnote");
      if (donutNote) donutNote.textContent = categories.length
        ? "Toque em uma categoria para consultar os detalhes."
        : "Não há distribuição por categoria disponível para este período.";
    }
    renderTicketRanking(Array.isArray(data.ranking) ? data.ranking.filter(function (entry) {
      return entry && typeof entry === "object";
    }) : []);
  }



  var globalRankingPeriod = "weekly";
  var globalRankingCache = {};
  var globalRankingInflight = {};
  var globalRankingRequestId = 0;
  function requestGlobalRanking(period, force) {
    if (!force && globalRankingCache[period]) return Promise.resolve(globalRankingCache[period]);
    if (globalRankingInflight[period]) return globalRankingInflight[period];
    var request = staffApiRequest("/api/v1/rankings?period=" + encodeURIComponent(period))
      .then(function(data) {
        if (!data || !Array.isArray(data.ranking)) throw new Error("A API retornou um ranking inválido.");
        globalRankingCache[period] = data;
        return data;
      })
      .finally(function(){ delete globalRankingInflight[period]; });
    globalRankingInflight[period] = request;
    return request;
  }
  function prefetchGlobalRankingPeriods() {
    ["daily","weekly","monthly","all"].forEach(function(period) {
      if (!globalRankingCache[period] && !globalRankingInflight[period]) {
        requestGlobalRanking(period, false).catch(function(error) {
          console.warn("[Central da Staff] Não foi possível antecipar o ranking " + period + ":", error.message);
        });
      }
    });
  }
  async function loadGlobalRanking(force) {
    if (!staffApiConnected) return;
    var period = globalRankingPeriod;
    var requestId = ++globalRankingRequestId;
    if (!force && globalRankingCache[period]) {
      renderGlobalRanking(globalRankingCache[period]);
      renderRankingInsights(globalRankingCache[period]);
      return;
    }
    var podium = byId("rankingPodium");
    try {
      var data = await requestGlobalRanking(period, Boolean(force));
      if (requestId !== globalRankingRequestId || period !== globalRankingPeriod) return;
      var updatedNode=byId("globalRankingUpdatedAt");
      if(updatedNode){var updatedDate=data.generatedAt?new Date(data.generatedAt):null;updatedNode.textContent=updatedDate&&!Number.isNaN(updatedDate.getTime())?"Atualizado em "+updatedDate.toLocaleString("pt-BR"):"Aguardando sincronização.";}
      renderGlobalRanking(data);
      renderRankingInsights(data);
      prefetchGlobalRankingPeriods();
    } catch (error) {
      if (requestId !== globalRankingRequestId) return;
      console.error("[Central da Staff] Falha ao carregar ranking geral:", error.message);
      if (podium && !podium.children.length) podium.textContent = "Não foi possível carregar o ranking agora. Tente novamente em instantes.";
    }
  }
  function renderGlobalRanking(data) {
    var podium = byId("rankingPodium");
    var list = byId("globalRankingList");
    if (!podium || !list) return;
    podium.replaceChildren();
    list.replaceChildren();
    var ranking = Array.isArray(data.ranking) ? data.ranking : [];
    if (!ranking.length) {
      var empty = document.createElement("div");
      empty.className = "ranking-empty";
      empty.textContent = "Ainda não há atendimentos concluídos neste período.";
      podium.appendChild(empty);
      return;
    }
    var podiumEntries = ranking.slice(0, 3);
    if (podiumEntries.length === 3) podiumEntries = [podiumEntries[1], podiumEntries[0], podiumEntries[2]];
    podiumEntries.forEach(function (entry) {
      var card = document.createElement("article");
      card.className = "ranking-podium-card podium-place-" + entry.position;
      var avatar = document.createElement("img");
      avatar.className = "ranking-podium-avatar";
      avatar.alt = "";
      avatar.loading = "lazy";
      if (entry.avatar && /^https:\/\//i.test(entry.avatar)) avatar.src = entry.avatar;
      else avatar.hidden = true;
      var medal = document.createElement("span");
      medal.className = "ranking-podium-medal";
      medal.textContent = entry.position + "º lugar";
      var award = document.createElement("span");
      award.className = "ranking-podium-award";
      award.setAttribute("aria-hidden", "true");
      award.textContent = ({1:"🏆",2:"🥈",3:"🥉"})[Number(entry.position)] || "🏅";
      var name = document.createElement("strong");
      name.textContent = String(entry.username || "Membro da equipe");
      var count = document.createElement("b");
      count.textContent = String(Number(entry.attendedTickets) || 0) + " atendimentos";
      var ratings = document.createElement("small");
      ratings.textContent = String(Number(entry.positiveRatings) || 0) + " avaliações positivas";
      card.append(avatar, medal, name, count, ratings, award);
      podium.appendChild(card);
    });
    ranking.slice(3).forEach(function (entry) {
      var row = document.createElement("div");
      row.className = "ranking-row";
      var identity = document.createElement("div");
      identity.className = "ranking-identity";
      var position = document.createElement("span");
      position.className = "ranking-position";
      position.textContent = "#" + entry.position;
      var avatar = document.createElement("img");
      avatar.className = "ranking-list-avatar";
      avatar.alt = "";
      avatar.loading = "lazy";
      if (entry.avatar && /^https:\/\//i.test(entry.avatar)) avatar.src = entry.avatar;
      else avatar.hidden = true;
      var name = document.createElement("strong");
      name.textContent = String(entry.username || "Membro da equipe");
      identity.append(position, avatar, name);
      var stats = document.createElement("div");
      stats.className = "ranking-stats";
      var attended = document.createElement("span");
      attended.className = "ranking-attended";
      attended.textContent = String(Number(entry.attendedTickets) || 0) + " atendimentos";
      var ratings = document.createElement("span");
      ratings.className = "ranking-participations";
      ratings.textContent = String(Number(entry.positiveRatings) || 0) + " avaliações positivas";
      stats.append(attended, ratings);
      row.append(identity, stats);
      list.appendChild(row);
    });
  }
  all("[data-ranking-period]").forEach(function (button) {
    button.addEventListener("click", function () {
      globalRankingPeriod = button.getAttribute("data-ranking-period") || "weekly";
      all("[data-ranking-period]").forEach(function (item) {
        var active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      loadGlobalRanking(false);
    });
  });

  var realtimeSyncTimer = null;
  var realtimeSyncRunning = false;
  async function syncLiveModules() {
    if (!staffApiConnected || realtimeSyncRunning || document.visibilityState === "hidden") return;
    realtimeSyncRunning = true;
    try {
      var active = document.querySelector(".page.active");
      var page = active ? active.id.replace("page-", "") : "inicio";
      var requests = [];
      if (staffIsAdmin) requests.push(refreshWhitelistPendingDot());
      if (page === "inicio" || page === "comunicados") requests.push(loadAnnouncements(false));
      if (page === "inicio") requests.push(loadPersonalActivity());
      if (page === "inicio" || page === "tickets") requests.push(loadTicketSummary(activeLinePeriod, true));
      if (page === "tickets" && activeDonutPeriod !== activeLinePeriod) requests.push(loadTicketSummary(activeDonutPeriod, true, "donut"));
      if (page === "auditoria") requests.push(loadAudit(true));
      if (page === "rankings") requests.push(loadGlobalRanking(true));
      if (page === "admin-tickets" && staffIsAdmin) requests.push(loadControlDashboard("admin-tickets"));
      await Promise.allSettled(requests);
    } finally {
      realtimeSyncRunning = false;
    }
  }
  function startRealtimeSync() {
    if (realtimeSyncTimer) window.clearInterval(realtimeSyncTimer);
    realtimeSyncTimer = window.setInterval(syncLiveModules, 60000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        syncLiveModules();
        if((document.querySelector(".page.active")?.id||"")==="page-authority-runtime")pollRuntimeIndicators(true);
      }
    });
  }

  async function initializeStaffPortal() {
    var loginButton = byId("discordLoginButton");
    var accessGate = byId("accessGate");
    var accessGateTitle = byId("accessGateTitle");
    var accessGateMessage = byId("accessGateMessage");
    var accessGateLogin = byId("accessGateLogin");
    var appShell = document.querySelector(".app-shell");
    function showAccessGate(title, message) {
      if (appShell) appShell.hidden = true;
      if (accessGate) accessGate.hidden = false;
      if (accessGateTitle && title) accessGateTitle.textContent = title;
      if (accessGateMessage && message) accessGateMessage.textContent = message;
    }
    setPortalConnectionState(false);
    showAccessGate("Verificando sessão", "Aguarde enquanto confirmamos seu acesso à Central da Staff.");
    if (accessGateLogin) accessGateLogin.hidden = true;
    if (byId("accessGateLoading")) byId("accessGateLoading").hidden = false;
    if (accessGateLogin) accessGateLogin.onclick = function () {
      if (!API_BASE_URL) return;
      if (staffSessionToken) {
        accessGateLogin.disabled = true;
        accessGateLogin.textContent = "Verificando...";
        initializeStaffPortal();
      } else {
        window.location.href = API_BASE_URL + "/auth/discord";
      }
    };
    if (!API_BASE_URL) {
      showAccessGate("Serviço indisponível", "A autenticação não pode ser iniciada porque a API não está configurada.");
      if (accessGateLogin) { accessGateLogin.hidden = false; accessGateLogin.disabled = true; }
      if (byId("accessGateLoading")) byId("accessGateLoading").hidden = true;
      return;
    }

    var fragment = new URLSearchParams(window.location.hash.slice(1));
    if (fragment.get("auth") === "exchange" && fragment.get("code")) {
      try {
        var exchange = await staffApiRequestWithTimeout("/api/v1/auth/exchange", {
          method: "POST",
          body: { code: fragment.get("code") }
        });
        staffSessionToken = exchange.accessToken;
        localStorage.setItem("sampaStaffSession", staffSessionToken);
        history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (error) {
        console.error("[Central da Staff] Falha ao concluir login:", error.message);
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    } else if (fragment.get("auth")) {
      var authState = fragment.get("auth");
      history.replaceState(null, "", window.location.pathname + window.location.search);
      if (loginButton) loginButton.textContent = authState === "not_staff" ? "Acesso restrito" : "Falha no login";
      showAccessGate(authState === "not_staff" ? "Acesso não autorizado" : "Falha na autenticação", authState === "not_staff" ? "Sua conta não possui o cargo exigido na equipe da Sampa." : "Não foi possível concluir a autenticação. Tente novamente.");
      return;
    }

    if (!staffSessionToken) {
      try {
        var publicStatus = await staffApiRequestWithTimeout("/api/v1/public/status", {}, 10000);
        if (publicStatus.maintenance) {
          showAccessGate("Site em manutenção", "A Central da Staff está passando por uma manutenção programada para melhorias e ajustes. Tente novamente mais tarde.");
          if (accessGateLogin) accessGateLogin.hidden = true;
          if (byId("accessGateLoading")) byId("accessGateLoading").hidden = true;
          return;
        }
      } catch (statusError) {
        console.warn("[Central da Staff] Não foi possível consultar o estado público:", statusError.message);
      }
      showAccessGate("Acesso restrito", "Entre com sua conta Discord para confirmar se você possui o cargo Equipe Staff.");
      if (accessGateLogin) accessGateLogin.hidden = false;
      if (byId("accessGateLoading")) byId("accessGateLoading").hidden = true;
      return;
    }
    try {
      var profile = await staffApiRequestWithTimeout("/api/v1/auth/me", {}, 15000);
      staffUserId = profile.user && profile.user.id ? profile.user.id : null;
      staffIsAdmin = Boolean(profile.permissions && profile.permissions.admin);
      staffIsAuthority = Boolean(profile.permissions && profile.permissions.authority);
      staffIsBotCreator = Boolean(profile.permissions && profile.permissions.botCreator);
      staffIsSampaCreator = Boolean(profile.permissions && profile.permissions.sampaCreator);
      if (profile.maintenance && !staffIsAuthority) {
        if (appShell) appShell.hidden = true;
        if (accessGate) accessGate.hidden = false;
        if (accessGateTitle) accessGateTitle.textContent = "Site em manutenção";
        if (accessGateMessage) accessGateMessage.textContent = "A Central da Staff está passando por uma manutenção programada para melhorias e ajustes. Tente novamente mais tarde.";
        if (byId("accessGateLoading")) byId("accessGateLoading").hidden = true;
        if (accessGateLogin) accessGateLogin.hidden = true;
        setPortalConnectionState(false);
        return;
      }
      if (evaluationAdminPanel) evaluationAdminPanel.hidden = !staffIsAdmin;
      if (suggestionAdminPanel) suggestionAdminPanel.hidden = !staffIsAdmin;
      var controlNavLink = byId("controlNavLink");
      var adminControlSection = byId("adminControlSection");
      var creatorControlSection = byId("creatorControlSection");
      if (controlNavLink) controlNavLink.hidden = !staffIsAdmin;
      if (adminControlSection) adminControlSection.hidden = !staffIsAdmin;
      if (creatorControlSection) creatorControlSection.hidden = !staffIsAuthority;
      all(".admin-nav-link").forEach(function (link) { link.hidden = !staffIsAdmin; });
      if (byId("adminNavCaption")) byId("adminNavCaption").hidden = !staffIsAdmin;
      all(".authority-nav-link").forEach(function (link) { link.hidden = !staffIsAuthority; });
      var analyticsNav = document.querySelector('[data-page="authority-analytics"]');
      if (analyticsNav) analyticsNav.hidden = staffUserId !== "1101690741694144693";
      if (byId("authorityNavCaption")) byId("authorityNavCaption").hidden = !staffIsAuthority;
      setPortalConnectionState(true, profile.user && profile.user.username, profile.user);
      if (accessGate) accessGate.hidden = true;
      if (byId("accessGateLoading")) byId("accessGateLoading").hidden = true;
      if (appShell) appShell.hidden = false;
      if (window.location.hash === "#authority-analytics" && staffUserId !== "1101690741694144693") {
        openPage("inicio", true);
      }
      // Antecipar os três períodos após autenticação, compartilhando requisições em andamento.
      prefetchTicketSummaryPeriods();
      await Promise.allSettled([loadTicketSummary("daily", false), loadAnnouncements(false), loadPersonalActivity(), staffIsAdmin ? refreshWhitelistPendingDot() : Promise.resolve()]);
      var activePage = window.location.hash.slice(1);
      if ((activePage.indexOf("admin-") === 0 && !staffIsAdmin) || (activePage.indexOf("authority-") === 0 && !staffIsAuthority)) {
        openPage("inicio");
        activePage = "inicio";
      }
      if (activePage === "auditoria") await loadAudit();
      if (activePage === "rankings") await loadGlobalRanking(true);
      if (activePage === "sugestoes" && staffIsAdmin) await loadSuggestions();
      if (activePage.indexOf("admin-") === 0 && staffIsAdmin) await loadControlDashboard(activePage);
      if (activePage.indexOf("authority-") === 0 && staffIsAuthority) await loadControlDashboard(activePage);
      startRealtimeSync();
      if((document.querySelector(".page.active")?.id||"")==="page-authority-runtime")startRuntimePolling();
    } catch (error) {
      var sessionRejected = error.status === 401;
      if (sessionRejected) {
        localStorage.removeItem("sampaStaffSession");
        staffSessionToken = null;
      }
      staffIsAdmin = false;
      staffIsAuthority = false;
      staffIsBotCreator = false;
      staffIsSampaCreator = false;
      setPortalConnectionState(false);
      showAccessGate(
        sessionRejected ? "Acesso não autorizado" : (error.code === "AUTH_REQUEST_TIMEOUT" ? "API temporariamente indisponível" : "Não foi possível validar o acesso"),
        sessionRejected
          ? "Sua sessão expirou ou sua conta não possui mais o cargo necessário. Entre novamente com o Discord."
          : "Sua sessão foi preservada. A hospedagem pode estar reiniciando ou a API pode estar temporariamente indisponível. Tente verificar novamente sem fazer login outra vez."
      );
      var retryLogin = byId("accessGateLogin");
      var retryLoading = byId("accessGateLoading");
      if (retryLogin) {
        retryLogin.hidden = false;
        retryLogin.disabled = !API_BASE_URL;
        retryLogin.textContent = sessionRejected ? "Entrar com Discord" : "Tentar novamente";
      }
      if (retryLoading) retryLoading.hidden = true;
      console.error("[Central da Staff] Sessão não validada:", error.message);
    }
  }

  var accountPopover = byId("accountPopover");
  var accountButton = byId("discordLoginButton");
  if (accountButton) {
    accountButton.addEventListener("click", function () {
      if (!API_BASE_URL) return;
      if (!staffSessionToken) {
        window.location.href = API_BASE_URL + "/auth/discord";
        return;
      }
      var open = accountPopover && accountPopover.hidden;
      if (accountPopover) accountPopover.hidden = !open;
      accountButton.setAttribute("aria-expanded", String(Boolean(open)));
    });
  }
  var logoutButton = byId("logoutButton");
  if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
      logoutButton.disabled = true;
      logoutButton.textContent = "Encerrando...";
      try { await staffApiRequest("/api/v1/auth/logout", { method: "POST" }); } catch (error) {}
      localStorage.removeItem("sampaStaffSession");
      staffSessionToken = null;
      staffApiConnected = false;
      ticketSummaryCache = {};
      window.location.reload();
    });
  }
  document.addEventListener("click", function (event) {
    if (accountPopover && !event.target.closest(".account-menu-wrap")) {
      accountPopover.hidden = true;
      if (accountButton) accountButton.setAttribute("aria-expanded", "false");
    }
  });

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
    if (total === 0) {
      var emptyTrack = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      emptyTrack.setAttribute("cx", "90");
      emptyTrack.setAttribute("cy", "90");
      emptyTrack.setAttribute("r", "76");
      emptyTrack.setAttribute("fill", "none");
      emptyTrack.setAttribute("stroke", getComputedStyle(chart).getPropertyValue("--border").trim() || "#3b3d45");
      emptyTrack.setAttribute("stroke-width", "22");
      ring.appendChild(emptyTrack);
    }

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

    chart.setAttribute("tabindex", total > 0 ? "0" : "-1");
    chart.setAttribute("role", total > 0 ? "button" : "img");
    chart.setAttribute("aria-label", total > 0
      ? "Gráfico de rosca clicável. Toque em uma fatia para ver detalhes."
      : "Sem tickets registrados neste período.");
    chart.onclick = total > 0 ? function (event) {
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
    } : null;
    chart.onkeydown = total > 0 ? function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openCategoryDetails(categories[0], categories, period);
      }
    } : null;

    totalNode.textContent = String(oldTotal);
    labelNode.textContent = "tickets";
    legend.replaceChildren();
    categories.forEach(function (item, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.disabled = total === 0;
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
    var fastSpinDuration = 0;
    var brakeDuration = 0;
    var revealDuration = reduceMotion ? 0 : 160;
    var fastTurns = 0;
    var brakeTurns = 0;
    var totalRotation = 0;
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
      if (chart === "line") {
        activeLinePeriod = period;
        if (staffApiConnected) loadTicketSummary(period, false, "line");
        else drawLineChart(period);
      }
      if (chart === "donut") {
        activeDonutPeriod = period;
        if (staffApiConnected) loadTicketSummary(period, false, "donut");
        else drawDonut(period);
      }
    });
  });

  var welcomeCard = document.querySelector("#page-inicio .welcome-card");
  if (welcomeCard) window.setTimeout(function () {
    welcomeCard.classList.add("welcome-dismissed");
    window.setTimeout(function () { welcomeCard.hidden = true; }, 950);
  }, 10000);

  var dateNode = byId("todayDate");
  if (dateNode) {
    var date = new Intl.DateTimeFormat("pt-BR", {
      weekday: "long", day: "2-digit", month: "long", year: "numeric"
    }).format(new Date());
    dateNode.textContent = date.charAt(0).toUpperCase() + date.slice(1);
  }

  function controlFeedback(message, isError) {
    var node=byId("controlFeedback") || document.querySelector(".page.active .control-feedback");
    if (node) { node.textContent=message||""; node.classList.toggle("is-error",Boolean(isError)); }
    if (message) showActionToast(message, Boolean(isError));
  }
  function controlRow(title,subtitle,actions) {
    var row=document.createElement("div"); row.className="control-row";
    var info=document.createElement("div"); info.className="control-row-info";
    var strong=document.createElement("strong"); strong.textContent=title;
    var small=document.createElement("small"); small.textContent=subtitle||"";
    info.append(strong,small); row.appendChild(info);
    (actions||[]).forEach(function(action){
      var button=document.createElement("button");button.type="button";button.className="period-button";
      button.textContent=action.label;button.disabled=Boolean(action.disabled);
      button.addEventListener("click",action.onClick);row.appendChild(button);
    });
    return row;
  }
  function renderPersonalEvaluations(data) {
    var countNode = byId("personalEvaluationCount");
    var feed = byId("personalEvaluationFeed");
    if (!countNode && !feed) return;
    var rows = data && Array.isArray(data.evaluations) ? data.evaluations : [];
    if (countNode) countNode.textContent = data && Number.isFinite(Number(data.total)) ? String(Math.max(0, Number(data.total))) : "--";
    if (!feed) return;
    feed.replaceChildren();
    if (!data) {
      var unavailable = document.createElement("div");
      unavailable.className = "empty-state compact";
      unavailable.textContent = "Não foi possível carregar as avaliações agora.";
      feed.appendChild(unavailable);
      return;
    }
    if (!rows.length) {
      var empty = document.createElement("div");
      empty.className = "empty-state compact";
      var title = document.createElement("strong");
      title.textContent = "Nenhuma avaliação recebida ainda";
      var description = document.createElement("p");
      description.textContent = "Quando a administração registrar um feedback sobre seu trabalho, ele aparecerá aqui.";
      empty.append(title, description);
      feed.appendChild(empty);
      return;
    }
    rows.slice(0, 4).forEach(function (evaluation) {
      var item = document.createElement("article");
      item.className = "personal-evaluation-item";
      var heading = document.createElement("div");
      heading.className = "personal-evaluation-heading";
      var author = document.createElement("strong");
      author.textContent = String(evaluation.evaluatorUsername || "Administração");
      var date = document.createElement("time");
      var parsed = evaluation.createdAt ? new Date(evaluation.createdAt) : null;
      date.textContent = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toLocaleDateString("pt-BR") : "Data não informada";
      heading.append(author, date);
      var feedback = document.createElement("p");
      feedback.textContent = String(evaluation.feedback || "Feedback sem texto.");
      item.append(heading, feedback);
      feed.appendChild(item);
    });
    if (Number(data.total) > rows.length) {
      var more = document.createElement("p");
      more.className = "personal-evaluation-more";
      more.textContent = "Mostrando as avaliações mais recentes.";
      feed.appendChild(more);
    }
  }

  async function loadPersonalActivity() {
    var activityBox = byId("personalActivityFeed");
    if (!staffApiConnected) return;
    try {
      var data = await staffApiRequest("/api/v1/me/dashboard");
      var profile = data.profile && typeof data.profile === "object" ? data.profile : {};
      var evaluationData = await staffApiRequest("/api/v1/evaluations?targetUserId=" + encodeURIComponent(String(profile.id || ""))).catch(function(error){console.warn("[Central da Staff] Não foi possível carregar avaliações recebidas:",error.message);return null;});
      renderPersonalEvaluations(evaluationData);
      currentProfileData = profile;
      currentProfileId = String(profile.id || "");
      var metrics = data.metrics && typeof data.metrics === "object" ? data.metrics : {};
      var avatar = byId("personalAvatar");
      var displayName = byId("personalDisplayName");
      var role = byId("personalRoleLabel");
      var joined = byId("personalJoinedAt");
      var userIdLabel = byId("personalUserId");
      if (userIdLabel) userIdLabel.textContent = "Cargo da equipe: " + String(profile.role || "Equipe Staff");
      if (displayName) displayName.textContent = String(profile.displayName || profile.username || "Integrante da equipe");
      if (role) role.textContent = String(profile.team || "Equipe Staff");
      if (avatar) {
        if (profile.avatar && /^https:\/\//i.test(profile.avatar)) {
          avatar.src = profile.avatar;
          avatar.alt = "Avatar de " + String(profile.displayName || profile.username || "integrante");
          avatar.hidden = false;
        } else {
          avatar.removeAttribute("src");
          avatar.hidden = true;
        }
      }

      var profileNameText = String(profile.displayName || profile.username || "Integrante da equipe");
      var profileRoleText = String(profile.role || "Equipe Sampa");
      var profileAvatarUrl = profile.avatar && /^https:\/\//i.test(profile.avatar) ? profile.avatar : "";
      var detailName = byId("profileDetailName");
      var detailRole = byId("profileDetailRole");
      var detailRoleValue = byId("profileDetailRoleValue");
      var detailAvatar = byId("profileDetailAvatar");
      var detailId = byId("profileDetailId");
      var detailJoined = byId("profileDetailJoined");
      var detailPermission = byId("profileDetailPermission");
      if (detailName) detailName.textContent = profileNameText;
      if (detailRole) detailRole.textContent = profileRoleText;
      if (detailRoleValue) detailRoleValue.textContent = profileRoleText;
      if (detailAvatar) {
        if (profileAvatarUrl) { detailAvatar.src = profileAvatarUrl; detailAvatar.hidden = false; }
        else { detailAvatar.removeAttribute("src"); detailAvatar.hidden = true; }
      }
      if (detailId) detailId.textContent = String(profile.id || "--");
      if (detailJoined) {
        var detailDate = profile.staffSince ? new Date(profile.staffSince) : null;
        detailJoined.textContent = detailDate && !Number.isNaN(detailDate.getTime()) ? detailDate.toLocaleDateString("pt-BR") : "Indisponível";
      }
      if (detailPermission) detailPermission.textContent = staffIsAuthority ? "Autoridade máxima" : (staffIsAdmin ? "Administração" : "Equipe Staff");
      renderFrequentPages();

      if (joined) {
        var joinedDate = profile.staffSince ? new Date(profile.staffSince) : null;
        joined.textContent = joinedDate && !Number.isNaN(joinedDate.getTime())
          ? "Na equipe desde " + joinedDate.toLocaleDateString("pt-BR")
          : "Data de entrada na equipe não registrada";
      }
      function count(value) {
        var number = Number(value);
        return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
      }
      function setText(id, value) {
        var node = byId(id);
        if (node) node.textContent = String(value);
      }
      var total = count(metrics.closedTotal);
      var recent = count(metrics.closedLast30Days);
      var previous = count(metrics.closedPrevious30Days);
      setText("personalClosedCount", total);
      setText("personalRecentCount", recent);
      setText("personalPendingCount", count(metrics.pendingCount));
      setText("personalPendingBadge", count(metrics.pendingCount));
      var position = Number(metrics.rankPosition);
      setText("personalRankPosition", Number.isInteger(position) && position > 0 ? "#" + position : "Sem posição");
      setText("personalRankCaption", metrics.rankTotal ? "Entre " + count(metrics.rankTotal) + " colaboradores nos atendimentos" : "Ranking de atendimentos");
      var previousRank = Number(metrics.rankPreviousPosition);
      var rankEvolution = byId("personalRankEvolution");
      if (rankEvolution) {
        rankEvolution.textContent = "";
        rankEvolution.hidden = true;
      }
      var difference = recent - previous;
      var trend = byId("personalPerformanceTrend");
      var bar = byId("personalPerformanceBar");
      var note = byId("personalPerformanceNote");
      var percent = previous > 0 ? Math.round((difference / previous) * 100) : (recent > 0 ? 100 : 0);
      if (trend) trend.textContent = previous > 0
        ? (difference > 0 ? "+" : "") + percent + "% em relação aos 30 dias anteriores"
        : (recent > 0 ? "Atividade registrada neste período" : "Sem atendimentos no período");
      setText("personalPerformanceValue", recent);
      if (bar) bar.style.width = Math.max(0, Math.min(100, previous > 0 ? recent / Math.max(previous, recent, 1) * 100 : (recent > 0 ? 100 : 0))) + "%";
      if (note) note.textContent = previous > 0
        ? (difference > 0 ? "Você concluiu mais atendimentos que no período anterior." : difference < 0 ? "O volume ficou abaixo dos 30 dias anteriores." : "Seu volume permaneceu estável em relação ao período anterior.")
        : "A comparação será mais representativa quando houver dados dos dois períodos.";
      
      var pendingBox = byId("personalPendingTickets");
      if (pendingBox) {
        pendingBox.replaceChildren();
        var pending = Array.isArray(data.pendingTickets) ? data.pendingTickets : [];
        if (!pending.length) {
          var emptyPending = document.createElement("div");
          emptyPending.className = "empty-state compact";
          var emptyTitle = document.createElement("strong"); emptyTitle.textContent = "Nenhuma pendência atribuída";
          var emptyDesc = document.createElement("p"); emptyDesc.textContent = "Quando um ticket estiver sob sua responsabilidade, ele aparecerá aqui.";
          emptyPending.append(emptyTitle, emptyDesc); pendingBox.appendChild(emptyPending);
        } else {
          pending.forEach(function(ticket) {
            var item = document.createElement("article"); item.className = "personal-pending-item";
            var info = document.createElement("div"); info.className = "personal-pending-info";
            var title = document.createElement("strong"); title.textContent = "Ticket #" + count(ticket.ticketNumber) + " · " + String(ticket.category || "Atendimento");
            var detail = document.createElement("small"); detail.textContent = String(ticket.status || "Em andamento").replace(/_/g, " ") + " · Gravidade " + String(ticket.severity || "Não classificada");
            info.append(title, detail);
            var time = document.createElement("time");
            var date = ticket.lastActivityAt || ticket.openedAt;
            var parsed = date ? new Date(date) : null;
            time.textContent = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toLocaleDateString("pt-BR") : "";
            item.append(info, time); pendingBox.appendChild(item);
          });
        }
      }

      if (activityBox) {
        activityBox.replaceChildren();
        var activities = Array.isArray(data.activities) ? data.activities : [];
        if (!activities.length) {
          var emptyActivity = document.createElement("div"); emptyActivity.className = "empty-state compact";
          var activityTitle = document.createElement("strong"); activityTitle.textContent = "Seu histórico está começando";
          var activityDesc = document.createElement("p"); activityDesc.textContent = "Atendimentos e participações aparecerão aqui quando forem registrados.";
          emptyActivity.append(activityTitle, activityDesc); activityBox.appendChild(emptyActivity);
        } else {
          activities.forEach(function(activity) {
            var item = document.createElement("article"); item.className = "personal-activity-item";
            var main = document.createElement("div"); main.className = "personal-activity-main";
            var title = document.createElement("strong"); title.textContent = "Ticket #" + count(activity.ticketNumber) + " · " + String(activity.category || "Atendimento");
            var detail = document.createElement("small"); detail.textContent = String(activity.role || "Participação") + " · " + String(activity.status || "").replace(/_/g, " ");
            main.append(title, detail);
            var time = document.createElement("time");
            var parsed = activity.updatedAt ? new Date(activity.updatedAt) : null;
            time.textContent = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toLocaleDateString("pt-BR") : "";
            item.append(main, time); activityBox.appendChild(item);
          });
        }
      }

      var achievementsBox = byId("personalAchievements");
      if (achievementsBox) {
        achievementsBox.replaceChildren();
        var achievements = Array.isArray(data.achievements) ? data.achievements : [];
        var unlocked = achievements.filter(function(item) { return item && item.unlocked; }).length;
        if (!achievements.length) {
          var emptyAchievements = document.createElement("div");
          emptyAchievements.className = "empty-state compact";
          var emptyTitle = document.createElement("strong"); emptyTitle.textContent = "Nenhuma conquista cadastrada";
          var emptyDescription = document.createElement("p"); emptyDescription.textContent = "Novas conquistas aparecerão aqui depois de serem aprovadas.";
          emptyAchievements.append(emptyTitle, emptyDescription);
          achievementsBox.appendChild(emptyAchievements);
        } else {
          achievements.forEach(function(achievement) {
            var item = document.createElement("article");
            item.className = "personal-achievement" + (achievement.unlocked ? " is-unlocked" : " is-locked");
            var icon = document.createElement("span"); icon.className = "personal-achievement-icon";
            icon.textContent = achievement.unlocked ? "✓" : "·";
            var copy = document.createElement("div");
            var title = document.createElement("strong"); title.textContent = String(achievement.title || "Conquista");
            var description = document.createElement("small"); description.textContent = String(achievement.description || "");
            copy.append(title, description); item.append(icon, copy); achievementsBox.appendChild(item);
          });
          var summary = document.createElement("p"); summary.className = "personal-achievement-summary";
          summary.textContent = unlocked + " de " + achievements.length + " marcos conquistados";
          achievementsBox.appendChild(summary);
        }
      }
    } catch (error) {
      if (activityBox) activityBox.textContent = "Não foi possível carregar seu painel pessoal agora.";
      console.error("[Central da Staff] Falha ao carregar Meu Painel 2.0:", error.message);
    }
  }

  async function loadControlDashboard(page) {
    page = page || (document.querySelector(".page.active")?.id || "").replace("page-", "");
    if (page.indexOf("admin-") === 0 && !staffIsAdmin) return;
    if (page.indexOf("authority-") === 0 && !staffIsAuthority) return;
    var requestId=(controlDashboardRequestIds[page]||0)+1;controlDashboardRequestIds[page]=requestId;
    var jobs = [];
    if (page === "admin-tickets") jobs.push(staffApiRequest("/api/v1/control/tickets").then(function (d) { if(controlDashboardRequestIds[page]===requestId)renderControlTickets(d.tickets || [],d.summary||{}); }));
    if (page === "admin-sessions") jobs.push(staffApiRequest("/api/v1/control/sessions").then(function (d) { renderControlSessions(d.sessions || []); }));
    if (page === "admin-whitelist") jobs.push(staffApiRequest("/api/v1/control/whitelists").then(function (d) { renderControlWhitelists(d.whitelists || []);var dot=byId("whitelistPendingDot");if(dot)dot.hidden=!(d.whitelists||[]).length; }));
    if (page === "authority-audit") jobs.push(staffApiRequest("/api/v1/control/audit").then(function (d) { renderControlAudit(d.events || []); }));
    if (page === "admin-announcements") jobs.push(staffApiRequest("/api/v1/control/announcements").then(function (d) { renderAnnouncementAdminStates(d); }));
    // Modo Vigia permanece desativado até a nova versão ser implementada.
    if (["authority-diagnostics", "authority-runtime", "authority-modules"].includes(page)) jobs.push(staffApiRequest("/api/v1/control/runtime").then(renderRuntimeControl));
    if (page === "authority-modules") jobs.push(staffApiRequest("/api/v1/control/commands").then(renderControlCommands));
    if (!jobs.length) return;
    try { await Promise.all(jobs); } catch (error) { if(page==="admin-tickets"&&controlDashboardRequestIds[page]!==requestId)return; controlFeedback("Não foi possível carregar esta área. Tente atualizar novamente.", true); console.error("[Central da Staff] Falha ao carregar " + page + ":", error.message); }
  }
  function renderControlTickets(rows, summary){
    var box=byId("controlTickets");if(!box)return;box.replaceChildren();
    rows=Array.isArray(rows)?rows.filter(function(ticket){return ticket&&typeof ticket==="object";}):[];
    var active=rows.filter(function(ticket){return ["waiting","attending","inactive","waiting_user","closing"].includes(ticket.status)&&ticket.channelId;});
    summary=summary&&typeof summary==="object"?summary:{};
    [["controlTicketOpenCount",summary.open],["controlTicketPendingCount",summary.pending],["controlTicketInactiveCount",summary.inactive],["controlTicketClosedCount",summary.closed],["controlTicketDisplayedCount",summary.displayed]].forEach(function(pair){var node=byId(pair[0]);if(node&&pair[1]!==undefined)node.textContent=String(Math.max(0,Number(pair[1])||0));});
    var caption=byId("controlTicketListCaption");if(caption)caption.textContent=summary.truncated?"Exibindo "+active.length+" tickets com canal disponível. O total de abertos também inclui registros sem canal disponível.":"A lista é atualizada automaticamente enquanto esta página estiver aberta.";
    if(!active.length){var empty=document.createElement("div");empty.className="empty-state compact";var title=document.createElement("strong");title.textContent="Nenhum ticket ativo";var detail=document.createElement("p");detail.textContent="Quando houver novos atendimentos, eles aparecerão nesta fila.";empty.append(title,detail);box.appendChild(empty);return;}
    var statusLabels={waiting:"Aguardando atendente",attending:"Em atendimento",inactive:"Inativo",waiting_user:"Aguardando solicitante",closing:"Encerrando"};
    active.forEach(function(ticket){
      var label="#"+ticket.ticketNumber+" · "+ticket.username;
      var detail=(ticket.categoryLabel||"Sem categoria")+" · Última atividade: "+formatAuditDate(ticket.lastActivityAt||ticket.updatedAt);
      var actions=[];
      if(ticket.assignedTo)actions.push({label:ticket.presenceRequest&&ticket.presenceRequest.status==="pending"?"Presença solicitada":"Mencionar atendente",disabled:ticket.presenceRequest&&ticket.presenceRequest.status==="pending",onClick:async function(){
        try{await staffApiRequest("/api/v1/control/tickets/action",{method:"POST",body:{ticketId:String(ticket._id),action:"presence"}});controlFeedback("Solicitação de presença enviada ao atendente.",false);loadControlDashboard("admin-tickets");}
        catch(error){controlFeedback("Não foi possível solicitar presença: "+error.message,true);}
      }});
      if(!ticket.assignedTo)actions.push({label:"Assumir",onClick:async function(){
        try{
          await runProcess("Assumindo ticket #"+ticket.ticketNumber,["Verificando disponibilidade","Registrando responsável","Atualizando permissões do canal","Enviando confirmação no Discord"],function(){
            return staffApiRequest("/api/v1/control/tickets/action",{method:"POST",body:{ticketId:String(ticket._id),action:"assume"}});
          },"Ticket assumido com sucesso.",function(data){
            var item=data&&data.result||{};
            return item.guildId&&item.channelId?"https://discord.com/channels/"+item.guildId+"/"+item.channelId:null;
          });
          loadControlDashboard("admin-tickets");
        }catch(error){console.error("[Central da Staff] Falha ao assumir ticket:",error.message);}
      }});
      actions.push({label:"Fechar",onClick:async function(){
        var reason=await requestReasonModal("Fechar ticket #"+ticket.ticketNumber,"Informe o motivo do fechamento administrativo.");
        if(!reason)return;
        try{
          await runProcess("Fechando ticket #"+ticket.ticketNumber,["Validando ticket aberto","Gerando e salvando transcrição","Arquivando o canal","Finalizando o registro"],function(){
            return staffApiRequest("/api/v1/control/tickets/action",{method:"POST",body:{ticketId:String(ticket._id),action:"close",reason:reason}});
          },"Ticket fechado e transcrição preservada.");
          window.setTimeout(function(){closeProcessModal();},1800);
          loadControlDashboard("admin-tickets");
        }catch(error){console.error("[Central da Staff] Falha ao fechar ticket:",error.message);}
      }});
      var row=controlRow(label,detail,actions);
      row.classList.add("control-ticket-row");
      var info=row.querySelector(".control-row-info");
      if(info){
        var identity=document.createElement("div");identity.className="control-ticket-assignee";
        if(ticket.assignedTo){
          if(ticket.assignedToAvatar&&/^https:\/\//i.test(ticket.assignedToAvatar)){
            var avatar=document.createElement("img");avatar.src=ticket.assignedToAvatar;avatar.alt="";avatar.loading="lazy";avatar.referrerPolicy="no-referrer";identity.appendChild(avatar);
          }else{var fallback=document.createElement("span");fallback.className="control-ticket-avatar-fallback";fallback.textContent=String(ticket.assignedToName||"A").trim().charAt(0).toUpperCase();identity.appendChild(fallback);}
        }else{
          var unassigned=document.createElement("span");unassigned.className="control-ticket-avatar-fallback";unassigned.textContent="?";identity.appendChild(unassigned);
        }
        var assigneeName=document.createElement("span");assigneeName.textContent=ticket.assignedTo?"Atendente: "+String(ticket.assignedToName||"Responsável não localizado"):"Sem atendente atribuído";identity.appendChild(assigneeName);info.appendChild(identity);
        var tags=document.createElement("div");tags.className="control-ticket-tags";
        var severity=document.createElement("span");var severityKey=String(ticket.severity||"Não classificada").toLocaleLowerCase("pt-BR");severity.className="ticket-severity-tag severity-"+({"baixa":"low","moderada":"moderate","alta":"high","crítica":"critical","não classificada":"unknown"}[severityKey]||"unknown");severity.textContent="Gravidade: "+String(ticket.severity||"Não classificada");
        var status=document.createElement("span");status.className="ticket-status-tag status-"+String(ticket.status||"unknown").replace(/[^a-z_]/gi,"");status.textContent=statusLabels[ticket.status]||"Status não identificado";
        tags.append(severity,status);info.appendChild(tags);
      }
      box.appendChild(row);
    });
  }
  var controlDashboardRequestIds = Object.create(null);
  function renderControlSessions(rows){
    var box=byId("controlSessions");if(!box)return;box.replaceChildren();
    rows=Array.isArray(rows)?rows.filter(function(session){return session&&typeof session==="object";}):[];
    if(!rows.length){box.textContent="Nenhuma sessão ativa.";return;}
    rows.forEach(function(session){
      box.appendChild(controlRow(session.username||session.userId, "Discord: "+session.userId+" · Expira: "+formatAuditDate(session.expiresAt),[{
        label:"Revogar",onClick:async function(){
          if(!await confirmActionModal("Revogar sessão","Todas as sessões ativas de "+(session.username||session.userId)+" serão encerradas.","Revogar"))return;
          try{await staffApiRequest("/api/v1/control/sessions/revoke",{method:"POST",body:{userId:session.userId,reason:"Revogação pelo Controle do Bot"}});loadControlDashboard();}
          catch(error){controlFeedback("Falha ao revogar sessão: "+error.message,true);}
        }
      }]));
    });
  }
  async function refreshWhitelistPendingDot() {
    var dot=byId("whitelistPendingDot");
    if(!dot||!staffApiConnected||!staffIsAdmin)return;
    try {
      var data=await staffApiRequest("/api/v1/control/whitelists");
      dot.hidden=!(Array.isArray(data.whitelists)&&data.whitelists.length>0);
      dot.title=data.whitelists&&data.whitelists.length?data.whitelists.length+" whitelist(s) aguardando avaliação humana":"Nenhuma whitelist aguardando avaliação humana";
    } catch(error) {
      console.warn("[Central da Staff] Não foi possível atualizar o indicador de whitelist:",error.message);
    }
  }

  function renderControlWhitelists(rows){
    var box=byId("controlWhitelists");if(!box)return;box.replaceChildren();
    rows=Array.isArray(rows)?rows.filter(function(item){return item&&typeof item==="object";}):[];
    if(!rows.length){box.textContent="Nenhuma whitelist aguardando avaliação humana.";return;}
    rows.forEach(function(item){
      box.appendChild(controlRow(item.username||item.userId,item.reviewReason||"Aguardando revisão humana",[{
        label:item.reprocessInProgress?"Processando...":"Forçar reenvio para IA",disabled:item.reprocessInProgress,
        onClick:async function(){
          try{
            var result=await runProcess("Reprocessando whitelist",["Recuperando whitelist","Buscando respostas discursivas","Reenviando para a IA","Aguardando resposta","Processando resultado"],function(){
              return staffApiRequest("/api/v1/control/whitelists/reprocess",{method:"POST",body:{attemptId:item.id}});
            },"Reprocessamento concluído.");
            var outcome=result.result.needsHumanReview?"A IA solicitou nova avaliação humana.":"Resultado: "+result.result.status+".";
            byId("processModalDescription").textContent=outcome;
            window.setTimeout(function(){closeProcessModal();},2200);
            loadControlDashboard("admin-whitelist");
          }catch(error){console.error("[Central da Staff] Falha no reprocessamento:",error.message);}
        }
      }]));
    });
  }
  function renderControlCommands(data){
    var box=byId("runtimeCommands");if(!box)return;box.replaceChildren();
    var commands=Array.isArray(data.commands)?data.commands:[];
    if(!commands.length){box.textContent="Nenhum comando carregado.";return;}
    commands.forEach(function(command){
      var state=command.disabled?"Desativado":"Ativo";
      var action={label:command.disabled?"Reativar":"Desativar",onClick:async function(){
        var disabling=!command.disabled;
        if(!await confirmActionModal(disabling?"Desativar comando /"+command.name:"Reativar comando /"+command.name,disabling?"Quem tentar usar este comando receberá o aviso de desativação.":"O comando voltará a funcionar normalmente.",disabling?"Desativar":"Reativar"))return;
        try{
          await staffApiRequest("/api/v1/control/commands",{method:"POST",body:{commandName:command.name,disabled:disabling}});
          controlFeedback(disabling?"Comando /"+command.name+" desativado.":"Comando /"+command.name+" reativado.",false);
          loadControlDashboard("authority-modules");
        }catch(error){controlFeedback("Não foi possível alterar o comando: "+error.message,true);}
      }};
      box.appendChild(controlRow("/"+command.name,(command.description||"Sem descrição")+" · "+state,[action]));
    });
  }
  function renderControlAudit(rows){
    var box=byId("controlAudit");if(!box)return;box.replaceChildren();
    rows=Array.isArray(rows)?rows.filter(function(item){return item&&typeof item==="object";}):[];
    if(!rows.length){box.textContent="Nenhuma operação registrada.";return;}
    rows.slice(0,60).forEach(function(item){
      var details=item.details&&typeof item.details==="object"?Object.entries(item.details).filter(function(pair){return pair[1]!==null&&pair[1]!==undefined&&typeof pair[1]!=="object";}).map(function(pair){var labels={count:"Quantidade",ticketNumber:"Ticket",previousAssignee:"Atendente anterior",commandName:"Comando",module:"Módulo",enabled:"Ativo",provider:"Serviço"};return (labels[pair[0]]||pair[0])+": "+String(pair[1]);}).join(" · "):"";
      var statusLabels={success:"Concluída",failed:"Falhou",error:"Erro",pending:"Pendente"};
      box.appendChild(controlRow(item.action||"Operação",formatAuditDate(item.createdAt)+" · "+(item.actorName||item.actorId||"Sistema")+" · "+(statusLabels[item.status]||item.status||"Sem status")+(details?" · "+details:"")));
    });
  }
  function renderWatchMode(state){
    var status=byId("watchModeStatus"),button=byId("watchModeToggle"),channel=byId("watchModeChannel");
    if(status)status.textContent=state.enabled?"ATIVADO":"DESATIVADO";
    if(button)button.textContent=state.enabled?"Desativar Modo Vigia":"Ativar Modo Vigia";
    if(channel)channel.textContent=state.channelId?"Canal: "+state.channelId:"";
    if(button)button.onclick=async function(){
      var enabled=!state.enabled;
      var prompt=enabled?"Ativar a proteção global e criar/usar o canal Anti-Cheat?":"Desativar o Modo Vigia?";
      if(!await confirmActionModal(enabled?"Ativar Modo Vigia":"Desativar Modo Vigia",prompt,enabled?"Ativar proteção":"Desativar"))return;
      try{
        var result=await staffApiRequest("/api/v1/control/watch",{method:"POST",body:{enabled}});
        renderWatchMode(result);controlFeedback(enabled?"Modo Vigia ativado.":"Modo Vigia desativado.",false);
      }catch(error){controlFeedback("Não foi possível alterar o Modo Vigia: "+error.message,true);}
    };
  }
  function renderAnnouncementAdminStates(data){
    var box=byId("announcementAdminStates");if(!box)return;box.replaceChildren();
    var states=Array.isArray(data.states)?data.states:[];
    var items=Array.isArray(data.items)?data.items:[];
    var stateById=new Map(states.map(function(item){return [String(item.messageId),item];}));
    if(!items.length){box.textContent="Nenhum comunicado disponível para administrar.";return;}
    items.forEach(function(item){
      var state=stateById.get(String(item.id));
      var hidden=state&&state.status==="hidden";
      var card=document.createElement("article");card.className="announcement-admin-item";
      var head=document.createElement("div");head.className="announcement-admin-head";
      var author=document.createElement("strong");author.textContent=item.author||"Autor desconhecido";
      var status=document.createElement("span");status.className="announcement-admin-status"+(hidden?" is-hidden":"");status.textContent=hidden?"Oculto na Central":"Visível na Central";
      head.append(author,status);
      var body=document.createElement("p");body.className="announcement-admin-content";body.textContent=(item.content||"").slice(0,360)||"Publicação com anexo ou mídia.";
      var meta=document.createElement("small");meta.textContent=formatAuditDate(item.createdAt);
      var action=document.createElement("button");action.type="button";action.className=hidden?"period-button":"period-button danger-action";action.textContent=hidden?"Restaurar":"Ocultar";
      action.addEventListener("click",async function(){
        var reason=await requestReasonModal(hidden?"Restaurar comunicado":"Ocultar comunicado",hidden?"Informe por que esta publicação deve voltar a aparecer.":"Informe por que esta publicação deve ser ocultada da Central.");
        if(!reason)return;
        action.disabled=true;
        try{
          await staffApiRequest("/api/v1/control/announcements",{method:"POST",body:{action:hidden?"restore":"hide",messageId:String(item.id),reason:reason.trim()}});
          controlFeedback(hidden?"Comunicado restaurado na Central.":"Comunicado ocultado da Central.",false);
          loadControlDashboard("admin-announcements");
        }catch(error){action.disabled=false;controlFeedback("Falha ao alterar comunicado: "+error.message,true);}
      });
      card.append(head,body,meta,action);box.appendChild(card);
    });
  }
  var latestRuntimeControl = null;
  var runtimePollTimer = null;
  var runtimePollBusy = false;
  var runtimeStatusLastUpdated = 0;
  var runtimeRestartStartedAt = 0;
  function setRuntimeBotStatus(label,className){
    var status=byId("runtimeBotStatus");
    if(!status)return;
    status.textContent=label;
    status.className="runtime-status-value "+(className||"is-unknown");
  }
  function updateRuntimeIndicators(data,updateStatus){
    var runtime=data&&data.runtime&&typeof data.runtime==="object"?data.runtime:{};
    var latency=byId("runtimeLatencyValue");
    var ping=Number(runtime.discordPing);
    if(latency)latency.textContent=runtime.discordReady&&Number.isFinite(ping)&&ping>=0?Math.round(ping)+" ms":"-- ms";
    var configNotice=byId("runtimeHostingConfigNotice");
    if(configNotice)configNotice.hidden=runtime.hostingConfigured!==false;
    if(updateStatus){
      runtimeStatusLastUpdated=Date.now();
      if(runtime.discordReady){
        runtimeRestartStartedAt=0;
        setRuntimeBotStatus("Online","is-online");
      }else if(runtimeRestartStartedAt&&Date.now()-runtimeRestartStartedAt<45000){
        setRuntimeBotStatus("Reiniciando","is-restarting");
      }else{
        runtimeRestartStartedAt=0;
        setRuntimeBotStatus("Off-line","is-offline");
      }
    }
  }
  async function pollRuntimeIndicators(forceStatus){
    if(runtimePollBusy||!staffApiConnected||document.visibilityState==="hidden")return;
    runtimePollBusy=true;
    var updateStatus=Boolean(forceStatus)||!runtimeStatusLastUpdated||Date.now()-runtimeStatusLastUpdated>=15000;
    try{
      var data=await staffApiRequest("/api/v1/control/runtime");
      updateRuntimeIndicators(data,updateStatus);
    }catch(error){
      var latency=byId("runtimeLatencyValue");
      if(latency)latency.textContent="Indisponível";
      if(updateStatus){
        if(runtimeRestartStartedAt&&Date.now()-runtimeRestartStartedAt<45000)setRuntimeBotStatus("Reiniciando","is-restarting");
        else{runtimeRestartStartedAt=0;setRuntimeBotStatus("Off-line","is-offline");}
      }
    }finally{runtimePollBusy=false;}
  }
  function startRuntimePolling(){
    stopRuntimePolling();
    pollRuntimeIndicators(true);
    runtimePollTimer=window.setInterval(function(){pollRuntimeIndicators(false);},5000);
  }
  function stopRuntimePolling(){
    if(runtimePollTimer)window.clearInterval(runtimePollTimer);
    runtimePollTimer=null;
    runtimePollBusy=false;
  }
  function renderRuntimeControl(data){
    latestRuntimeControl=data;
    var runtime=data.runtime||{},state=data.control||{};
    var box=byId("controlDiagnostics");
    if(box){
      box.replaceChildren();
      [
        ["Processo",Math.floor(runtime.uptimeSeconds||0)+" segundos ativo"],
        ["Node.js",runtime.nodeVersion||"Indisponível"],
        ["Memória",runtime.memory?Math.round(runtime.memory.rss/1048576)+" MB RSS":"Indisponível"],
        ["Discord",runtime.discordReady?"Conectado":"Desconectado"],
        ["Latência",Number.isFinite(runtime.discordPing)?runtime.discordPing+" ms":"Indisponível"],
        ["MongoDB",runtime.databaseConnected?"Conectado":"Desconectado"],
        ["API da hospedagem",runtime.hostingConfigured?"Configurada":"Pendente de configuração"],
        ["Manutenção",state.maintenance?"Ativada":"Desativada"]
      ].forEach(function(item){box.appendChild(controlRow(item[0],item[1]));});
    }
    var maintenance=byId("maintenanceToggle");
    var maintenanceLabel=byId("maintenanceToggleLabel");
    if(maintenance){
      if(maintenanceLabel)maintenanceLabel.textContent=state.maintenance?"Desativar modo manutenção":"Ativar modo manutenção";
      maintenance.onclick=async function(){
        try{
          await staffApiRequest("/api/v1/control/runtime",{method:"POST",body:{action:"maintenance",enabled:!state.maintenance}});
          controlFeedback("Estado de manutenção atualizado.",false);
          loadControlDashboard("authority-runtime");
        }catch(error){controlFeedback("Falha ao alterar manutenção: "+error.message,true);}
      };
    }
    var modules=byId("runtimeModules");
    if(modules){
      modules.replaceChildren();
      Object.keys(state.modules||{}).forEach(function(name){
        var label=({tickets:"Tickets",whitelist:"Whitelist",presence:"Presença do bot",staffPortalApi:"API do site"})[name]||name;
        var enabled=state.modules[name]!==false;
        var actions=[];
        if(name!=="staffPortalApi")actions.push({label:enabled?"Desativar":"Ativar",onClick:async function(){
          try{await staffApiRequest("/api/v1/control/runtime",{method:"POST",body:{action:"module",module:name,enabled:!enabled}});controlFeedback("Módulo atualizado.",false);loadControlDashboard();}
          catch(error){controlFeedback("Falha ao alterar módulo: "+error.message,true);}
        }});
        actions.push({label:"Reiniciar",onClick:async function(){
          if(!await confirmActionModal("Reiniciar módulo","Deseja reiniciar o módulo "+label+"?","Reiniciar"))return;
          try{await staffApiRequest("/api/v1/control/runtime",{method:"POST",body:{action:"restart-module",module:name}});controlFeedback("Reinicialização solicitada para "+label+".",false);}
          catch(error){controlFeedback("Falha ao reiniciar módulo: "+error.message,true);}
        }});
        modules.appendChild(controlRow(label,enabled?"Ativo":"Desativado",actions));
      });
    }
  }
  async function waitForRuntimeRecovery(ui, baselineProcessStartedAt, baselineUptime){
    var startedAt=Date.now();
    var observedInterruption=false;
    if(ui)ui.pending("Reinicialização solicitada. Aguardando o bot voltar e confirmar conexão com o Discord.");
    while(Date.now()-startedAt<90000){
      await new Promise(function(resolve){window.setTimeout(resolve,2000);});
      try{
        var state=await staffApiRequest("/api/v1/control/runtime");
        var runtime=state&&state.runtime&&typeof state.runtime==="object"?state.runtime:{};
        if(!runtime.discordReady){
          observedInterruption=true;
          runtimeRestartStartedAt=Date.now();
          setRuntimeBotStatus("Reiniciando","is-restarting");
          continue;
        }
        var processStartedAt=Number(runtime.processStartedAt);
        var uptime=Number(runtime.uptimeSeconds);
        var hasStartMarkers=Number.isFinite(baselineProcessStartedAt)&&Number.isFinite(processStartedAt);
        var processRestarted=hasStartMarkers
          ? processStartedAt!==baselineProcessStartedAt
          : Number.isFinite(baselineUptime)&&Number.isFinite(uptime)&&uptime<baselineUptime;
        if(observedInterruption||processRestarted){
          runtimeRestartStartedAt=0;
          updateRuntimeIndicators(state,true);
          if(ui)ui.finish("Reinicialização concluída. O bot voltou a ficar online no Discord.");
          else showActionToast("O bot voltou a ficar online.",false);
          return true;
        }
      }catch(error){
        observedInterruption=true;
        runtimeRestartStartedAt=Date.now();
        setRuntimeBotStatus("Reiniciando","is-restarting");
      }
    }
    if(ui)ui.pending("A hospedagem aceitou a solicitação, mas ainda não foi possível confirmar o retorno do bot. Atualize o painel e confira o status.");
    return false;
  }
  async function waitForShutdownDisconnect(ui){
    var startedAt=Date.now();
    var observedDisconnect=false;
    if(ui)ui.pending("A hospedagem recebeu o comando. Aguardando a API ficar indisponível como esperado no desligamento.");
    while(Date.now()-startedAt<45000){
      await new Promise(function(resolve){window.setTimeout(resolve,2000);});
      try{
        var response=await fetch(API_BASE_URL+"/api/v1/control/runtime",{
          method:"GET",
          headers:staffSessionToken?{Authorization:"Bearer "+staffSessionToken}:{},
          cache:"no-store"
        });
        if(!response.ok){
          if(response.status>=500)observedDisconnect=true;
        }
      }catch(error){
        observedDisconnect=true;
      }
      if(observedDisconnect){
        if(ui)ui.finish("A Bot-Hosting aceitou o desligamento e a API ficou indisponível, conforme esperado. Para ligar novamente, use o painel da hospedagem.");
        else showActionToast("A solicitação de desligamento foi aceita e a API ficou indisponível.",false);
        return true;
      }
    }
    if(ui)ui.pending("A solicitação foi aceita pela API, mas a indisponibilidade ainda não foi observada. O bot não será religado automaticamente; confira o estado no painel da hospedagem.");
    return false;
  }
  async function requestProcessAction(action){
    var isShutdown=action==="shutdown";
    var reason=await requestReasonModal(
      isShutdown?"Desligar bot":"Reiniciar bot",
      isShutdown
        ?"Desligar o bot deixará o site fora do ar. O bot só poderá ser religado pelo painel da hospedagem. Informe uma justificativa para continuar."
        :"Reiniciar o bot deixará o site temporariamente fora do ar. Aguarde de 15 a 30 segundos e recarregue a página. Informe uma justificativa para continuar."
    );
    if(!reason)return;
    var ui=openProcessModal(isShutdown?"Desligando bot":"Reiniciando bot","Aguardando a confirmação da hospedagem.",[
      "Validando autorização",
      "Enviando solicitação à Bot-Hosting",
      "Aguardando confirmação do estado"
    ]);
    var baselineUptime=null;
    var baselineProcessStartedAt=null;
    try{
      if(ui)ui.update(0);
      if(action==="restart"){
        var before=await staffApiRequest("/api/v1/control/runtime");
        baselineUptime=Number(before&&before.runtime&&before.runtime.uptimeSeconds);
        baselineProcessStartedAt=Number(before&&before.runtime&&before.runtime.processStartedAt);
      }
      window.__sampaProcessActive=true;
      if(ui)ui.update(1);
      var result=await staffApiRequest("/api/v1/control/runtime",{method:"POST",body:{action,reason}});
      window.__sampaProcessActive=false;
      if(ui)ui.update(2);
      var hosting=result&&result.hosting&&typeof result.hosting==="object"?result.hosting:{};
      if(action==="shutdown"&&result&&result.ok===true){
        await waitForShutdownDisconnect(ui);
        return;
      }
      if(action==="restart"&&result&&result.ok===true){
        runtimeRestartStartedAt=Date.now();
        setRuntimeBotStatus("Reiniciando","is-restarting");
        if(hosting.confirmed!==true){
          await waitForRuntimeRecovery(ui,baselineProcessStartedAt,baselineUptime);
          return;
        }
      }
      var state=hosting.state||"não informado";
      var details=[hosting.reason,hosting.hint].filter(Boolean).join(" · ");
      var message=(result&&result.message)||(hosting.confirmed?"Estado final confirmado pela hospedagem.":"Solicitação aceita, mas o estado final ainda não foi confirmado.");
      message+=" Estado: "+state+"."+(details?" "+details:"");
      if(hosting.confirmed===true){
        if(ui)ui.finish(message);
        else showActionToast(message,false);
      }else if(ui){
        ui.pending(message);
      }
    }catch(error){
      window.__sampaProcessActive=false;
      if(action==="restart"&&(!error.status||error.status>=500||error.status===429)&&!/BOT_HOSTING_NOT_CONFIGURED|Configure BOT_HOSTING_API_KEY/i.test(error.message||"")){
        runtimeRestartStartedAt=Date.now();
        setRuntimeBotStatus("Reiniciando","is-restarting");
        var recovered=await waitForRuntimeRecovery(ui,baselineProcessStartedAt,baselineUptime);
        if(recovered)return;
        return;
      }
      if(action==="restart"){
        runtimeRestartStartedAt=0;
        pollRuntimeIndicators(true);
      }
      var failureMessage=error.message||"A hospedagem não confirmou a operação.";
      if(/BOT_HOSTING_NOT_CONFIGURED|Configure BOT_HOSTING_API_KEY/i.test(failureMessage)){
        failureMessage="Integração não configurada: cadastre BOT_HOSTING_API_KEY e BOT_HOSTING_DEPLOYMENT_ID nas variáveis do ambiente da API na hospedagem. Nenhum reinício foi executado.";
        var notice=byId("runtimeHostingConfigNotice");
        if(notice)notice.hidden=false;
      }
      if(ui)ui.fail(failureMessage);
      else showActionToast(failureMessage,true);
      console.error("[Central da Staff] Falha na ação da hospedagem:",error.message);
    }
  }
  var restartBotButton=byId("restartBotButton");
  var shutdownBotButton=byId("shutdownBotButton");
  if(restartBotButton)restartBotButton.addEventListener("click",function(){requestProcessAction("restart");});
  if(shutdownBotButton)shutdownBotButton.addEventListener("click",function(){requestProcessAction("shutdown");});
  var refreshControlButton=byId("refreshControlButton");
  if(refreshControlButton)refreshControlButton.addEventListener("click",function(){loadControlDashboard("admin-tickets");});
  var controlIdSearchButton=byId("controlIdSearchButton");
  if(controlIdSearchButton)controlIdSearchButton.addEventListener("click",async function(){
    var q=byId("controlIdSearch")?.value||"";
    var box=byId("controlIds");if(!box)return;box.textContent="Pesquisando...";
    try{
      var data=await staffApiRequest("/api/v1/control/ids?q="+encodeURIComponent(q));box.replaceChildren();
      if(!Array.isArray(data.records) || !data.records.length){box.textContent="Nenhum cadastro encontrado.";return;}
      data.records.filter(function(record){return record&&typeof record==="object";}).forEach(function(record){
        var linkedAccountIds=Array.isArray(record.linkedAccountIds)?record.linkedAccountIds:[];
        var primaryDiscordId=record.primaryDiscordId||record.discordId||"";
        box.appendChild(controlRow(record.displayName||record.username||record.discordId||"Cadastro sem nome","ID "+(record.playerId||"não informado")+" · Discord "+(record.discordId||"não informado")+" · Contas vinculadas: "+linkedAccountIds.length,[{
          label:"Alterar ID",onClick:async function(){
            var playerId=await requestTextModal("Alterar ID","Informe o novo ID numérico do cadastro.","Novo ID numérico",record.playerId,"numeric");if(!playerId)return;
            var reason=await requestReasonModal("Justificativa obrigatória","Explique o motivo desta alteração de cadastro.");if(!reason)return;
            if(!await confirmActionModal("Confirmar alteração de ID","Salvar o ID "+playerId+" para a conta Discord "+record.discordId+"?","Salvar alteração"))return;
            try{
              await staffApiRequest("/api/v1/control/ids/manage",{method:"POST",body:{targetDiscordId:record.discordId,playerId,reason:reason.trim()}});
              controlFeedback("Cadastro de ID atualizado.",false);controlIdSearchButton.click();
            }catch(error){controlFeedback("Falha ao alterar ID: "+error.message,true);}
          }
        },{
          label:"Excluir cadastro",onClick:async function(){
            var reason=await requestReasonModal("Excluir cadastro","Informe por que este cadastro deve ser excluído e o ID liberado.");if(!reason)return;
            if(!await confirmActionModal("Excluir cadastro definitivamente","O registro de ID "+record.playerId+" da conta "+record.discordId+" será excluído. Esta ação não pode ser desfeita.","Excluir cadastro"))return;
            try{
              await staffApiRequest("/api/v1/control/ids/delete",{method:"POST",body:{targetDiscordId:record.discordId,reason:reason.trim()}});
              controlFeedback("Cadastro excluído e ID liberado.",false);controlIdSearchButton.click();
            }catch(error){controlFeedback("Falha ao excluir cadastro: "+error.message,true);}
          }
        },{
          label:"Vincular conta",onClick:async function(){
            var altId=await requestTextModal("Vincular conta alternativa","Informe o ID Discord da conta que será vinculada.","ID Discord da conta alternativa","","numeric");if(!altId)return;
            var reason=await requestReasonModal("Justificativa obrigatória","Explique o motivo desta alteração de cadastro.");if(!reason)return;
            if(!await confirmActionModal("Confirmar vínculo","Vincular a conta "+altId+" ao grupo de "+primaryDiscordId+"?","Vincular conta"))return;
            try{
              await staffApiRequest("/api/v1/control/ids/link",{method:"POST",body:{action:"alt_link",primaryDiscordId:primaryDiscordId,alternateDiscordIds:[altId],reason:reason.trim()}});
              controlFeedback("Conta vinculada. Consulte o histórico para conferir a operação.",false);controlIdSearchButton.click();
            }catch(error){controlFeedback("Falha ao vincular conta: "+error.message,true);}
          }
        },{
          label:"Desvincular conta",disabled:linkedAccountIds.length<2,onClick:async function(){
            var altId=await requestTextModal("Desvincular conta alternativa","Informe o ID Discord da conta que será removida do grupo.","ID Discord da conta alternativa","","numeric");if(!altId)return;
            var reason=await requestReasonModal("Justificativa obrigatória","Explique o motivo desta alteração de cadastro.");if(!reason)return;
            if(!await confirmActionModal("Confirmar desvínculo","Desvincular a conta "+altId+" do grupo de "+primaryDiscordId+"?","Desvincular conta"))return;
            try{
              await staffApiRequest("/api/v1/control/ids/link",{method:"POST",body:{action:"alt_unlink",primaryDiscordId:primaryDiscordId,alternateDiscordIds:[altId],reason:reason.trim()}});
              controlFeedback("Conta desvinculada.",false);controlIdSearchButton.click();
            }catch(error){controlFeedback("Falha ao desvincular conta: "+error.message,true);}
          }
        }]));
      });
    }catch(error){box.textContent="Falha na pesquisa: "+error.message;}
  });


  var siteNewsCache = null, siteNewsLoading = null, siteNewsLastLoadedAt = 0, rankingCompareRequest = 0, siteNewsTimer = null;
  function loadSiteNews(force) {
    var feed=byId("siteNewsFeed"), status=byId("siteNewsStatus"), refresh=byId("refreshSiteNews");
    if(!feed)return Promise.resolve();
    if(!force&&siteNewsCache&&Date.now()-siteNewsLastLoadedAt<300000){renderSiteNews(siteNewsCache);return Promise.resolve(siteNewsCache);}
    if(siteNewsLoading)return siteNewsLoading;
    if(status)status.textContent="Buscando atualizações publicadas no GitHub...";
    if(refresh)refresh.disabled=true;
    siteNewsLoading=fetch("https://api.github.com/repos/davylucasfernandes112-ai/Sampa_site/commits?sha=Botsampa&per_page=20",{headers:{Accept:"application/vnd.github+json"},cache:"no-store",credentials:"omit"})
      .then(function(response){if(!response.ok)throw new Error("Histórico indisponível (HTTP "+response.status+").");return response.json();})
      .then(function(items){if(!Array.isArray(items))throw new Error("Formato de atualização inesperado.");siteNewsCache=items.filter(function(item){return item&&item.commit&&item.commit.message;}).slice(0,20);siteNewsLastLoadedAt=Date.now();renderSiteNews(siteNewsCache);return siteNewsCache;})
      .catch(function(error){if(status)status.textContent="Não foi possível consultar as atualizações automaticamente.";var empty=document.createElement("div");empty.className="empty-state compact";empty.textContent="Histórico temporariamente indisponível. Tente atualizar novamente.";feed.replaceChildren(empty);return null;})
      .finally(function(){siteNewsLoading=null;if(refresh)refresh.disabled=false;});
    return siteNewsLoading;
  }
  function renderSiteNews(items) {
    var feed=byId("siteNewsFeed"),status=byId("siteNewsStatus");if(!feed)return;feed.replaceChildren();
    if(status)status.textContent="Sincronizado automaticamente. Última consulta: "+new Date(siteNewsLastLoadedAt).toLocaleTimeString("pt-BR");
    if(!items||!items.length){feed.textContent="Nenhuma atualização encontrada.";return;}
    items.forEach(function(item){
      var card=document.createElement("article");card.className="announcement-card-compact site-news-item";
      var heading=document.createElement("div");heading.className="announcement-card-heading";
      var title=document.createElement("strong");var message=String(item.commit.message||"Atualização do projeto").split("\n")[0].trim();title.textContent=message.length>120?message.slice(0,117)+"...":message;
      var date=document.createElement("small");var rawDate=item.commit.author&&item.commit.author.date;var parsed=new Date(rawDate);date.textContent=Number.isNaN(parsed.getTime())?"Data indisponível":parsed.toLocaleString("pt-BR",{dateStyle:"medium",timeStyle:"short"});
      heading.append(title,date);
      var author=document.createElement("p");author.className="muted";author.textContent="Publicado por "+String(item.author&&item.author.login||item.commit.author&&item.commit.author.name||"Colaborador");
      var link=document.createElement("a");link.className="announcement-link";link.href=/^https:\/\/github\.com\//.test(item.html_url||"")?item.html_url:"https://github.com/davylucasfernandes112-ai/Sampa_site/commits/Botsampa";link.target="_blank";link.rel="noopener noreferrer";link.textContent="Ver alteração no GitHub";
      card.append(heading,author,link);feed.appendChild(card);
    });
  }
  var refreshNewsButton=byId("refreshSiteNews");if(refreshNewsButton)refreshNewsButton.addEventListener("click",function(){loadSiteNews(true).catch(function(){});});
  function startSiteNewsAutoRefresh(){if(siteNewsTimer)window.clearInterval(siteNewsTimer);loadSiteNews(false);siteNewsTimer=window.setInterval(function(){if((document.querySelector(".page.active")||{}).id==="page-novidades")loadSiteNews(true);},300000);}
  function stopSiteNewsAutoRefresh(){if(siteNewsTimer)window.clearInterval(siteNewsTimer);siteNewsTimer=null;}
  function renderRankingInsights(data) {
    var ranking=data&&Array.isArray(data.ranking)?data.ranking:[];
    var total=ranking.reduce(function(sum,e){return sum+Math.max(0,Number(e.attendedTickets)||0);},0);
    var positive=ranking.reduce(function(sum,e){return sum+Math.max(0,Number(e.positiveRatings)||0);},0);
    var active=ranking.filter(function(e){return Number(e.attendedTickets)>0;}).length;
    [["insightAttendedTotal",total],["insightPositiveTotal",positive],["insightActiveMembers",active]].forEach(function(pair){var node=byId(pair[0]);if(node)node.textContent=Number(pair[1]).toLocaleString("pt-BR");});
    loadRankingPeriodComparison();
  }
  async function loadRankingPeriodComparison() {
    var output=byId("rankingComparisonResult"),first=byId("rankingCompareA"),second=byId("rankingCompareB");if(!output||!first||!second)return;
    var a=first.value,b=second.value,id=++rankingCompareRequest;if(a===b){output.textContent="Escolha dois períodos diferentes para comparar.";return;}
    output.textContent="Calculando comparação...";
    try{
      var results=await Promise.all([requestGlobalRanking(a,false),requestGlobalRanking(b,false)]);if(id!==rankingCompareRequest)return;
      function sum(data,key){return data.ranking.reduce(function(total,row){return total+Math.max(0,Number(row[key])||0);},0);}
      var names={daily:"Diário",weekly:"Semanal",monthly:"Mensal",all:"Geral"},wrap=document.createElement("div");wrap.className="ranking-comparison-grid";
      [[names[a],sum(results[0],"attendedTickets"),sum(results[0],"positiveRatings")],[names[b],sum(results[1],"attendedTickets"),sum(results[1],"positiveRatings")]].forEach(function(row){
        var card=document.createElement("div");card.className="ranking-comparison-card";var title=document.createElement("strong");title.textContent=row[0];var count=document.createElement("span");count.textContent=row[1].toLocaleString("pt-BR")+" atendimentos";var ratings=document.createElement("small");ratings.textContent=row[2].toLocaleString("pt-BR")+" avaliações positivas";card.append(title,count,ratings);wrap.appendChild(card);
      });
      output.replaceChildren(wrap);var note=document.createElement("small");note.className="ranking-comparison-caveat";note.textContent="Os períodos têm durações diferentes. Compare os números como recortes independentes, não como variação percentual equivalente.";output.appendChild(note);
    }catch(error){if(id===rankingCompareRequest)output.textContent="Não foi possível carregar os períodos para comparação.";}
  }
  ["rankingCompareA","rankingCompareB"].forEach(function(id){var node=byId(id);if(node)node.addEventListener("change",loadRankingPeriodComparison);});
  var contextualHelp={
    inicio:["Meu Painel","Aqui ficam seus indicadores pessoais, ações rápidas e atividades recentes. Os números dependem dos registros sincronizados pelo bot."],
    tickets:["Central de Tickets","Consulte atendimentos, acompanhe os gráficos e veja a classificação de tickets. Os dados dependem dos registros sincronizados pelo bot."],
    auditoria:["Auditoria","Use os filtros disponíveis para localizar operações registradas. A auditoria mostra eventos persistidos, não ações que não chegaram a ser registradas."],
    rankings:["Rankings e indicadores","A visão consolidada soma os registros do ranking selecionado. A comparação mostra recortes de durações diferentes, então não deve ser interpretada como crescimento percentual equivalente."],
    equipe:["Equipe","O diretório apresenta membros reconhecidos pelos cargos atuais do Discord. Informações indisponíveis não devem ser interpretadas como ausência de atividade."],
    comunicados:["Comunicados","Consulte avisos publicados no canal autorizado. Respostas casuais e reações não devem ser tratadas como comunicados oficiais."],
    novidades:["Novidades","Esta página consulta automaticamente os commits públicos da branch Botsampa do repositório Sampa_site. Uma alteração técnica pode não representar uma mudança visível para a equipe."],
    "authority-diagnostics":["Diagnóstico operacional","Os indicadores refletem o último retorno da API de runtime. Se a API não responder, o estado será indicado como indisponível."],
    "authority-runtime":["Processo e manutenção","As ações desta página afetam o bot e a Central. Confira o estado apresentado e use os controles somente quando necessário."]
  };
  function openContextualHelp(){
    var active=document.querySelector(".page.active"),page=active?active.id.replace("page-",""):"inicio",details=contextualHelp[page]||[pageNames[page]||"Ajuda da Central","Consulte as informações e ações disponíveis nesta página. Se algo não estiver disponível, verifique seu nível de acesso e a conexão com a API."];
    var modal=byId("contextHelpModal"),title=byId("contextHelpTitle"),body=byId("contextHelpBody");if(!modal||!title||!body)return;
    title.textContent=details[0];body.replaceChildren();var p=document.createElement("p");p.textContent=details[1];body.appendChild(p);
    var heading=document.createElement("h3");heading.textContent="Atalhos de teclado";body.appendChild(heading);var list=document.createElement("ul");
    [["Alt + 1","Meu Painel"],["Alt + 2","Tickets"],["Alt + 3","Auditoria"],["Alt + 4","Rankings"],["Alt + 5","Equipe"],["Alt + 6","Comunicados"],["Alt + 7","Sugestões"],["Alt + H","Abrir ajuda"],["Esc","Fechar janelas"]].forEach(function(pair){var li=document.createElement("li");li.textContent=pair[0]+" · "+pair[1];list.appendChild(li);});body.appendChild(list);modal.hidden=false;var close=byId("contextHelpClose");if(close)close.focus();
  }
  function closeContextualHelp(){var modal=byId("contextHelpModal");if(modal)modal.hidden=true;var button=byId("contextHelpButton");if(button)button.focus();}
  var helpButton=byId("contextHelpButton");if(helpButton)helpButton.addEventListener("click",openContextualHelp);
  var helpClose=byId("contextHelpClose");if(helpClose)helpClose.addEventListener("click",closeContextualHelp);
  var helpModal=byId("contextHelpModal");if(helpModal)helpModal.addEventListener("click",function(event){if(event.target===helpModal)closeContextualHelp();});
  document.addEventListener("keydown",function(event){
    if(event.altKey&&!event.ctrlKey&&!event.metaKey){
      var map={"1":"inicio","2":"tickets","3":"auditoria","4":"rankings","5":"equipe","6":"comunicados","7":"sugestoes"};
      if(map[event.key]){event.preventDefault();openPage(map[event.key]);return;}
      if(event.key.toLowerCase()==="h"){event.preventDefault();openContextualHelp();return;}
    }
    if(event.key==="Escape"&&helpModal&&!helpModal.hidden)closeContextualHelp();
  });
  function initializeCardOrdering(){
    [".personal-stats-grid",".quick-actions-grid"].forEach(function(selector){
      var container=document.querySelector(selector);if(!container)return;var storageKey="sampaCardOrder:"+selector;
      Array.prototype.forEach.call(container.children,function(item,index){if(!item.dataset.orderKey)item.dataset.orderKey=selector.replace(/[^a-z]/gi,"")+"-"+index;});
      try{var saved=JSON.parse(localStorage.getItem(storageKey)||"[]");saved.forEach(function(key){var item=Array.prototype.find.call(container.children,function(child){return child.dataset.orderKey===key;});if(item)container.appendChild(item);});}catch(_){}
      Array.prototype.forEach.call(container.children,function(item,index){
        if(!item.dataset.orderKey)item.dataset.orderKey=selector.replace(/[^a-z]/gi,"")+"-"+index;
        var controls=null;
        if(selector!==".quick-actions-grid"){controls=document.createElement("div");controls.className="card-order-controls";controls.setAttribute("aria-label","Reordenar card");}
        (selector!==".quick-actions-grid"?[["↑",-1,"Mover para cima"],["↓",1,"Mover para baixo"]]:[]).forEach(function(def){
          var button=document.createElement("button");button.type="button";button.textContent=def[0];button.title=def[2];button.setAttribute("aria-label",def[2]);
          button.addEventListener("click",function(){var next=item.nextElementSibling,previous=item.previousElementSibling;if(def[1]<0&&previous)container.insertBefore(item,previous);else if(def[1]>0&&next)container.insertBefore(next,item);save();});controls.appendChild(button);
        });
        if(controls)item.appendChild(controls);item.draggable=true;
        item.addEventListener("dragstart",function(event){event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",item.dataset.orderKey);item.classList.add("is-reordering");});
        item.addEventListener("dragend",function(){item.classList.remove("is-reordering");save();});
        item.addEventListener("dragover",function(event){event.preventDefault();});
        item.addEventListener("drop",function(event){event.preventDefault();var key=event.dataTransfer.getData("text/plain"),dragged=Array.prototype.find.call(container.children,function(child){return child.dataset.orderKey===key;});if(dragged&&dragged!==item){var rect=item.getBoundingClientRect();container.insertBefore(dragged,event.clientY<rect.top+rect.height/2?item:item.nextElementSibling);save();}});
      });
      function save(){try{localStorage.setItem(storageKey,JSON.stringify(Array.prototype.map.call(container.children,function(item){return item.dataset.orderKey;})));}catch(_){}}
    });
  }
  initializeCardOrdering();

  drawLineChart("daily");
  drawDonut("daily");
  var initialPage = window.location.hash.slice(1);
  openPage(pageNames[initialPage] ? initialPage : "inicio", false);
  document.documentElement.classList.add("app-js-ready");
  initializeStaffPortal();
})();
