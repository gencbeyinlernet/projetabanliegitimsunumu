(function () {
  "use strict";
  var TOOLS = window.TOOLS, MAP = window.SLIDE_TOOLS, SECTIONS = window.SECTIONS, N = window.TOTAL_SLIDES;
  var $ = function (id) { return document.getElementById(id); };
  var img = $("slideImg"), cur = 1;

  function src(n) { return "slides/" + n + ".jpg?v=5"; }
  function host(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }
  function favicon(url) { return "https://www.google.com/s2/favicons?sz=64&domain=" + host(url); }
  function sectionOf(n) { for (var i = 0; i < SECTIONS.length; i++) if (n >= SECTIONS[i].from && n <= SECTIONS[i].to) return SECTIONS[i]; return SECTIONS[0]; }
  function favHtml(url, name) {
    return '<img loading="lazy" alt="" src="' + favicon(url) + '" onerror="this.outerHTML=\'<span class=&quot;fav&quot;>' + esc(name.charAt(0)) + '</span>\'">';
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function toolLink(key) {
    var t = TOOLS[key]; if (!t) return null;
    var a = el("a", "chip");
    a.href = t[1]; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = t[0] + " – " + t[1];
    a.innerHTML = favHtml(t[1], t[0]) + esc(t[0]) + '<span class="ext">↗</span>';
    return a;
  }

  // ---- Sayfa gösterimi ----
  function show(n, push) {
    n = Math.max(1, Math.min(N, n | 0));
    cur = n;
    var loader = $("loader");
    img.classList.add("fade");
    var pre = new Image();
    var t = setTimeout(function () { loader.classList.add("on"); }, 150);
    pre.onload = pre.onerror = function () {
      clearTimeout(t); loader.classList.remove("on");
      img.src = pre.src; img.alt = "Sunum sayfası " + n;
      requestAnimationFrame(function () { img.classList.remove("fade"); });
    };
    pre.src = src(n);
    [n + 1, n + 2, n - 1].forEach(function (k) { if (k >= 1 && k <= N) new Image().src = src(k); });

    $("cur").textContent = n;
    $("progress").style.width = (n / N * 100) + "%";
    $("prev").disabled = n === 1; $("next").disabled = n === N;
    $("sectionName").textContent = sectionOf(n).name;
    document.title = n + "/" + N + " · Proje Tabanlı Yapay Zeka Eğitimi";

    var chips = $("chips"); chips.innerHTML = "";
    var keys = (MAP[n] || []).filter(function (k, i, a) { return TOOLS[k] && a.indexOf(k) === i; });
    $("toolbar").classList.toggle("has-tools", keys.length > 0);
    $("toolsTitle").textContent = keys.length ? "Bu sayfadaki araçlar (" + keys.length + ")" : "Bu sayfadaki araçlar";
    if (keys.length) keys.forEach(function (k) { chips.appendChild(toolLink(k)); });
    else chips.appendChild(el("span", "empty", "Bu sayfada bağlantı verilecek bir araç yok. Tüm araçlar için “Araçlar” düğmesini kullanın."));
    chips.scrollLeft = 0;

    syncStrip();
    if (push !== false && location.hash !== "#" + n) history.replaceState(null, "", "#" + n);
  }

  // ---- Galeri ----
  var gridBuilt = false, filter = -1;
  function thumbBtn(n, cls) {
    var b = el("button", cls);
    b.innerHTML = '<img loading="lazy" alt="Sayfa ' + n + '" src="thumbs/' + n + '.jpg?v=5"><span class="no">' + n + "</span>";
    b.dataset.n = n;
    b.onclick = function () { close(); show(+this.dataset.n); };
    return b;
  }
  function renderGrid() {
    var g = $("grid"); g.innerHTML = "";
    SECTIONS.forEach(function (sec, i) {
      if (filter >= 0 && filter !== i) return;
      var parts = sec.name.split(" · ");
      g.appendChild(el("h3", "day-title", esc(parts[0]) + (parts[1] ? ' <span>' + esc(parts[1]) + "</span>" : "") +
        ' <small>Sayfa ' + sec.from + "–" + sec.to + " · " + (sec.to - sec.from + 1) + " sayfa</small>"));
      for (var n = sec.from; n <= sec.to; n++) {
        var t = thumbBtn(n, "thumb"); if (n === cur) t.classList.add("current"); g.appendChild(t);
      }
    });
    document.querySelectorAll("#secTabs button").forEach(function (b, i) { b.classList.toggle("on", i - 1 === filter); });
  }
  function buildGrid() {
    var tabs = $("secTabs");
    [{ name: "Tümü", from: 1, to: N }].concat(SECTIONS).forEach(function (s, i) {
      var b = el("button", null, esc(s.name.split(" · ")[0]) + ' <small>' + (s.to - s.from + 1) + "</small>");
      b.title = s.name + " (sayfa " + s.from + "–" + s.to + ")";
      b.onclick = function () { filter = i - 1; renderGrid(); $("grid").scrollTop = 0; };
      tabs.appendChild(b);
    });
    gridBuilt = true;
  }
  function openGrid() {
    if (!gridBuilt) buildGrid();
    filter = SECTIONS.indexOf(sectionOf(cur));
    renderGrid(); open("gridModal");
    var c = document.querySelector(".thumb.current"); if (c) c.scrollIntoView({ block: "center" });
  }

  // ---- Alt şerit (film şeridi) ----
  var strip = $("filmstrip");
  for (var i = 1; i <= N; i++) strip.appendChild(thumbBtn(i, "frame-thumb"));
  function syncStrip() {
    var prevOn = strip.querySelector(".on"); if (prevOn) prevOn.classList.remove("on");
    var on = strip.children[cur - 1]; if (!on) return;
    on.classList.add("on");
    strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2, behavior: "smooth" });
  }

  // ---- Araç dizini ----
  var usage = {};
  Object.keys(MAP).forEach(function (n) { MAP[n].forEach(function (k) { (usage[k] = usage[k] || []).indexOf(+n) < 0 && usage[k].push(+n); }); });
  var usedKeys = Object.keys(TOOLS).filter(function (k) { return usage[k]; });
  $("toolCount").textContent = "(" + usedKeys.length + ")";

  function renderTools(q) {
    q = (q || "").toLocaleLowerCase("tr").trim();
    var box = $("toolIndex"); box.innerHTML = "";
    var cats = {};
    usedKeys.forEach(function (k) {
      var t = TOOLS[k];
      var hay = (t[0] + " " + t[2] + " " + host(t[1])).toLocaleLowerCase("tr");
      if (q && hay.indexOf(q) < 0) return;
      (cats[t[2]] = cats[t[2]] || []).push(k);
    });
    var names = Object.keys(cats);
    if (!names.length) { box.appendChild(el("div", "no-result", "Sonuç bulunamadı.")); return; }
    names.forEach(function (c) {
      var sec = el("div", "cat"); sec.appendChild(el("h3", null, esc(c) + " · " + cats[c].length));
      var list = el("div", "cat-list");
      cats[c].sort(function (a, b) { return TOOLS[a][0].localeCompare(TOOLS[b][0], "tr"); }).forEach(function (k) {
        var t = TOOLS[k], card = el("div", "tool-card");
        card.innerHTML = favHtml(t[1], t[0]) + '<div><a class="name" target="_blank" rel="noopener noreferrer" href="' + esc(t[1]) + '">' + esc(t[0]) + ' ↗</a><div class="pages"></div></div>';
        var pg = card.querySelector(".pages");
        usage[k].sort(function (a, b) { return a - b; }).forEach(function (n) {
          var b = el("button", null, "s." + n); b.title = n + ". sayfaya git";
          b.onclick = function () { close(); show(n); }; pg.appendChild(b);
        });
        list.appendChild(card);
      });
      sec.appendChild(list); box.appendChild(sec);
    });
  }
  function openTools() { renderTools($("toolSearch").value); open("toolsModal"); setTimeout(function () { $("toolSearch").focus(); }, 50); }
  $("toolSearch").addEventListener("input", function () { renderTools(this.value); });

  // ---- Modal yardımcıları ----
  function open(id) { close(); $(id).hidden = false; }
  function close() { document.querySelectorAll(".modal").forEach(function (m) { m.hidden = true; }); }
  function anyOpen() { return !!document.querySelector(".modal:not([hidden])"); }
  document.querySelectorAll(".modal").forEach(function (m) {
    m.addEventListener("click", function (e) { if (e.target === m || e.target.hasAttribute("data-close")) close(); });
  });

  // ---- Kontroller ----
  $("prev").onclick = function () { show(cur - 1); };
  $("next").onclick = function () { show(cur + 1); };
  $("btnGrid").onclick = openGrid;
  $("btnTools").onclick = openTools;
  function toggleFull() {
    if (!document.fullscreenElement) (document.documentElement.requestFullscreen || function () {}).call(document.documentElement);
    else document.exitFullscreen();
  }
  $("btnFull").onclick = toggleFull;
  img.addEventListener("click", function (e) {
    var r = img.getBoundingClientRect();
    show(e.clientX - r.left < r.width * 0.3 ? cur - 1 : cur + 1);
  });

  document.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT") { if (e.key === "Escape") close(); return; }
    if (e.key === "Escape") { close(); return; }
    if (anyOpen()) return;
    switch (e.key) {
      case "ArrowRight": case "PageDown": case " ": e.preventDefault(); show(cur + 1); break;
      case "ArrowLeft": case "PageUp": e.preventDefault(); show(cur - 1); break;
      case "Home": show(1); break;
      case "End": show(N); break;
      case "g": case "G": openGrid(); break;
      case "t": case "T": e.preventDefault(); openTools(); break;
      case "f": case "F": toggleFull(); break;
    }
  });

  var sx = 0, sy = 0;
  $("frame").addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  $("frame").addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(dx < 0 ? cur + 1 : cur - 1);
  }, { passive: true });

  window.addEventListener("hashchange", function () { var n = parseInt(location.hash.slice(1), 10); if (n && n !== cur) show(n, false); });

  $("total").textContent = N;
  show(parseInt(location.hash.slice(1), 10) || 1, false);
})();
