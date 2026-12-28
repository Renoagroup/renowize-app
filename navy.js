/* Renowize field app — "Navy operations board" design (v1)
   Adds the parts of the new design that the main app doesn't draw itself:
   - the navy menu's name and signed-in person (computer layout)
   - a page title in the top bar (computer layout)
   - Home: a row of headline numbers, and a small job board (computer layout)
   - Jobs: a Board / List switch, with the board showing jobs in columns by status (computer layout)
   - a job: the list of jobs down the left, so you can jump between jobs (computer layout)
   - Manage: an icon on each tile
   Everything is redrawn from the app's own data whenever the screen changes. Phones get the headline numbers only. */
(function () {
  var DESK = window.matchMedia("(min-width: 1024px)");
  var STAT = [["Quote", "#3E6FA5"], ["Approved", "#2E7D4F"], ["In progress", "#B08A1A"], ["Complete", "#1E3A5C"], ["Invoiced", "#5E4B8B"]];
  var TITLES = { home: "Home", list: "Jobs", detail: "Jobs", calendar: "Calendar", finance: "Finance", manage: "Manage", fines: "Fines", hours: "Timesheets",
    team: "Team & logins", clients: "Clients", leads: "Leads", suppliers: "Suppliers", van: "Vans", todo: "To-do", ai: "Wiz", account: "Account",
    lang: "Language", qb: "QuickBooks", showcase: "Website projects", "new": "New" };
  var MANAGE = { "Manage": 1, "Clients": 1, "Leads": 1, "Suppliers": 1, "Team & logins": 1, "To-do": 1, "Language": 1, "Vans": 1, "Timesheets": 1, "Fines": 1, "QuickBooks": 1, "Website projects": 1 };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function money(n, whole) {
    n = Number(n) || 0;
    return "£" + n.toLocaleString("en-GB", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
  }
  function short(n) { return Math.abs(n) >= 10000 ? money(Math.round(n), true) : money(n); }
  function nice(s) {
    if (!s) return "";
    var p = s.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  function dates(j) {
    if (!j.start) return "Not booked";
    if (j.end && j.end !== j.start) return nice(j.start) + " → " + nice(j.end);
    return nice(j.start);
  }
  function jobs() { var i = window.__rzIdx; return (i && i.jobs) || []; }
  function screen() { return window.__rzScreen || ""; }
  function me() { return window.__rzMe || null; }
  function owner() { var m = me(); return !!(m && m.role === "owner"); }
  function svg(p, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 20) + '" height="' + (s || 20) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }

  /* ---------- menu + top bar ---------- */
  function chrome() {
    var nav = document.querySelector(".nav");
    if (nav) {
      if (!nav.querySelector(".rz-brand")) {
        var b = document.createElement("div"); b.className = "rz-brand";
        b.innerHTML = '<div class="w">RENOWIZE</div><div class="s">Property services · field app</div>';
        nav.insertBefore(b, nav.firstChild);
      }
      var m = me(), u = nav.querySelector(".rz-me");
      if (m) {
        if (!u) { u = document.createElement("div"); u.className = "rz-me"; nav.appendChild(u); }
        else if (u !== nav.lastElementChild) nav.appendChild(u);
        var role = m.role === "owner" ? "Owner" : m.role === "contractor" ? "Contractor" : "Team";
        var html = '<span class="av">' + esc((m.name || "?").charAt(0).toUpperCase()) + '</span><span class="nm"><b>' + esc(m.name || "") + "</b><i>" + role + "</i></span>";
        if (u.innerHTML !== html) u.innerHTML = html;
      }
    }
    var hdr = document.querySelector(".hdr");
    if (hdr) {
      var c = hdr.querySelector(".rz-crumb");
      if (!c) { c = document.createElement("div"); c.className = "rz-crumb"; var usr = hdr.querySelector(".hdr-user"); hdr.insertBefore(c, usr || null); }
      var t = TITLES[screen()] || "";
      if (screen() === "detail") { var r = heroRef(); if (r) t = "Jobs / " + r; }
      if (c.textContent !== t) c.textContent = t;
    }
  }
  function heroRef() {
    var h = document.querySelector(".app .body .card.jobhero");
    if (!h || h.closest(".rz-fines")) return "";
    var m = (h.textContent || "").match(/(RNW|EST)-\d{3,}/);
    return m ? m[0] : "";
  }

  /* ---------- headline numbers (Home) ---------- */
  var finesCache = null, finesBusy = false;
  function loadFines() {
    if (finesBusy || !owner() || !window.__rzInvoke || !window.__rzToken) return;
    if (finesCache && Date.now() - finesCache.at < 600000) return;
    finesBusy = true;
    var m = me();
    Promise.resolve(window.__rzToken(m.id)).then(function (token) {
      return window.__rzInvoke("fines", { action: "list", token: token });
    }).then(function (r) {
      if (r && r.success) {
        var open = (r.fines || []).filter(function (f) { return f.status !== "paid" && f.status !== "closed" && f.status !== "cancelled"; });
        var sum = open.reduce(function (a, f) { return a + (Number(f.amount_due) || 0); }, 0);
        var court = open.filter(function (f) { return /order|warrant|enforcement|bailiff|court/i.test(f.stage || ""); }).length;
        finesCache = { at: Date.now(), sum: sum, n: open.length, court: court };
      } else finesCache = { at: Date.now(), none: true };
    }).catch(function () { finesCache = { at: Date.now(), none: true }; }).then(function () { finesBusy = false; tick(); });
  }
  function kpiHtml() {
    var js = jobs(), today = ymd(new Date());
    var quotes = js.filter(function (j) { return j.status === "Quote"; });
    var qsum = quotes.reduce(function (a, j) { return a + (Number(j.total) || 0); }, 0);
    var on = js.filter(function (j) { return j.start && j.start <= today && (j.end || j.start) >= today && j.status !== "Invoiced"; });
    var attn = document.querySelector(".dashcard.attention .row-top .meta");
    var an = attn ? parseInt(attn.textContent, 10) || 0 : 0;
    var leads = window.__rzNewLeads || 0;
    var cards = [];
    cards.push('<div class="k hero"><span class="l">Quotes waiting</span><b>' + short(qsum) + '</b><span class="s">' + quotes.length + " estimate" + (quotes.length === 1 ? "" : "s") + "</span></div>");
    cards.push('<div class="k"><span class="l">On today</span><b>' + on.length + " job" + (on.length === 1 ? "" : "s") + '</b><span class="s">' + esc(on[0] ? on[0].title.split(/\s[–—-]\s/)[0] : "Nothing booked") + "</span></div>");
    cards.push('<div class="k"><span class="l">Needs attention</span><b class="' + (an ? "warn" : "") + '">' + an + '</b><span class="s">' + (an ? "jobs to sort out" : "all clear") + "</span></div>");
    if (owner() && finesCache && !finesCache.none) cards.push('<button type="button" class="k" data-go="fines"><span class="l">Fines outstanding</span><b class="' + (finesCache.sum ? "bad" : "") + '">' + short(finesCache.sum) + '</b><span class="s">' + finesCache.n + " open" + (finesCache.court ? " · " + finesCache.court + " at court / bailiff" : "") + "</span></button>");
    if (owner()) cards.push('<button type="button" class="k" data-go="leads"><span class="l">New leads</span><b class="' + (leads ? "clay" : "") + '">' + leads + '</b><span class="s">from the website</span></button>');
    return '<div class="rz-kpis n' + cards.length + '">' + cards.join("") + "</div>";
  }
  function home() {
    var greet = document.querySelector(".app .body .dash-greet");
    if (!greet) return;
    loadFines();
    var wrap = greet.parentNode, k = wrap.querySelector(":scope > .rz-kpis");
    var html = kpiHtml();
    if (!k) { var t = document.createElement("div"); t.innerHTML = html; k = t.firstChild; greet.after(k); }
    else if (k.outerHTML !== html) { var t2 = document.createElement("div"); t2.innerHTML = html; var n2 = t2.firstChild; k.replaceWith(n2); k = n2; }
    if (DESK.matches) {
      var bd = wrap.querySelector(":scope > .rz-board.mini");
      var bh = boardHtml(jobs(), true);
      if (!bd) { bd = document.createElement("div"); bd.className = "rz-board mini"; k.after(bd); }
      if (bd.getAttribute("data-h") !== String(hash(bh))) { bd.innerHTML = bh; bd.setAttribute("data-h", String(hash(bh))); }
    }
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return h; }

  /* ---------- job board ---------- */
  function boardHtml(list, mini) {
    var cols = STAT.slice();
    list.forEach(function (j) { if (!cols.some(function (c) { return c[0] === j.status; })) cols.push([j.status || "Other", "#5A6573"]); });
    var head = mini ? '<div class="bh"><h3>Job board</h3><button type="button" class="lnk" data-go="list">Open board →</button></div>' : "";
    return head + '<div class="cols">' + cols.map(function (c) {
      var js = list.filter(function (j) { return (j.status || "Other") === c[0]; })
        .sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
      var shown = mini ? js.slice(0, 4) : js;
      var cards = shown.map(function (j) {
        return '<button type="button" class="jc" data-job="' + esc(j.id || j.ref) + '"><span class="r">' + esc(j.ref || j.id) + '</span><span class="t">' + esc(j.title || "Untitled job") + "</span>" +
          (mini ? "" : '<span class="m">' + esc(j.client || "") + (j.client ? " · " : "") + esc(dates(j)) + "</span>") +
          '<span class="v">' + money(j.total, mini && Number(j.total) >= 1000) + "</span></button>";
      }).join("");
      if (!cards) cards = '<div class="none">Nothing here</div>';
      if (mini && js.length > shown.length) cards += '<button type="button" class="more" data-go="list">+ ' + (js.length - shown.length) + " more</button>";
      return '<div class="col"><div class="ch"><i style="background:' + c[1] + '"></i>' + esc(c[0]) + '<span style="background:' + c[1] + '">' + js.length + "</span></div>" + cards + "</div>";
    }).join("") + "</div>";
  }
  var view = (function () { try { return localStorage.getItem("rzJobsView") || "board"; } catch (e) { return "board"; } })();
  function jobsPage() {
    var bar = document.querySelector(".app .body .jobsbar");
    if (!bar) return;
    var wrap = bar.parentNode;
    if (!DESK.matches) { wrap.classList.remove("rz-boardmode"); return; }
    var sw = bar.querySelector(".rz-view");
    if (!sw) {
      sw = document.createElement("div"); sw.className = "rz-view"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "View");
      sw.innerHTML = '<button type="button" data-v="board">Board</button><button type="button" data-v="list">List</button>';
      bar.insertBefore(sw, bar.firstChild);
      var inp = bar.querySelector("input");
      if (inp) inp.addEventListener("input", function () { setTimeout(tick, 0); });
    }
    [].forEach.call(sw.children, function (b) { b.classList.toggle("on", b.getAttribute("data-v") === view); });
    wrap.classList.toggle("rz-boardmode", view === "board");
    var bd = wrap.querySelector(":scope > .rz-board.full");
    if (view !== "board") { if (bd) bd.remove(); return; }
    var q = ((bar.querySelector("input") || {}).value || "").trim().toLowerCase();
    var list = jobs().filter(function (j) { return !q || [j.ref, j.id, j.title, j.client, j.type].join(" ").toLowerCase().indexOf(q) >= 0; });
    var html = boardHtml(list, false);
    if (!bd) { bd = document.createElement("div"); bd.className = "rz-board full"; bar.after(bd); }
    if (bd.getAttribute("data-h") !== String(hash(html))) { bd.innerHTML = html; bd.setAttribute("data-h", String(hash(html))); }
  }

  /* ---------- a job: list of jobs down the left ---------- */
  var sideQ = "";
  function jobSide() {
    var ref = screen() === "detail" ? heroRef() : "";
    var side = document.querySelector(".rz-jobside");
    var on = DESK.matches && !!ref;
    document.documentElement.classList.toggle("rz-has-side", on);
    if (!on) { if (side) side.remove(); return; }
    if (!side) {
      side = document.createElement("aside"); side.className = "rz-jobside"; side.setAttribute("aria-label", "All jobs");
      side.innerHTML = '<div class="sh">All jobs</div><label class="sq">' + svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 16) + '<input placeholder="Find a job" aria-label="Find a job"></label><div class="sl"></div>';
      document.body.appendChild(side);
      side.querySelector("input").addEventListener("input", function (e) { sideQ = e.target.value.trim().toLowerCase(); side.removeAttribute("data-h"); tick(); });
    }
    var list = jobs().slice().sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); })
      .filter(function (j) { return !sideQ || [j.ref, j.title, j.client].join(" ").toLowerCase().indexOf(sideQ) >= 0; });
    var html = list.map(function (j) {
      var r = j.ref || j.id, st = STAT.filter(function (s) { return s[0] === j.status; })[0];
      return '<button type="button" class="si' + (r === ref ? " on" : "") + '" data-job="' + esc(j.id || r) + '"><span class="r">' + esc(r) + '<em style="color:' + (st ? st[1] : "#5A6573") + '">' + esc(j.status || "") + '</em></span><span class="t">' + esc(j.title || "") + "</span></button>";
    }).join("") || '<p class="none">No jobs match.</p>';
    if (side.getAttribute("data-h") !== String(hash(html))) {
      side.querySelector(".sl").innerHTML = html; side.setAttribute("data-h", String(hash(html)));
      var cur = side.querySelector(".si.on"); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest" });
    }
  }

  /* ---------- Manage tiles: icons ---------- */
  var ICONS = {
    "Clients": ['<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5"/>', "#E7EDF4", "#1E3A5C"],
    "Leads": ['<path d="M4 4h16v12H8l-4 4z"/>', "#FBEEE6", "#C2693F"],
    "Suppliers": ['<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>', "#F6EDD9", "#7A5A0C"],
    "Team & logins": ['<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', "#E3EFE7", "#2E7D4F"],
    "To-do": ['<path d="M4 6l2 2 4-4M4 14l2 2 4-4"/><path d="M13 7h7M13 15h7"/>', "#EBE6F2", "#5E4B8B"],
    "Language": ['<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', "#E7EDF4", "#1E3A5C"],
    "Vans": ['<path d="M2 7h11v9H2zM13 10h4l4 3v3h-8z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>', "#F6EDD9", "#7A5A0C"],
    "Timesheets": ['<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>', "#E3EFE7", "#2E7D4F"],
    "Fines": ['<path d="M7 3h10v18l-5-3-5 3z"/>', "#FBE9E7", "#A4281D"],
    "QuickBooks": ['<circle cx="12" cy="12" r="9"/><path d="M9 8v8M9 8h3a2.5 2.5 0 0 1 0 5H9M15 16v-8"/>', "#E3EFE7", "#2E7D4F"],
    "Marketing": ['<path d="M3 10v4h4l6 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', "#FBEEE6", "#C2693F"],
    "Website projects": ['<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', "#EBE6F2", "#5E4B8B"]
  };
  function manage() {
    if (screen() !== "manage") return;
    [].forEach.call(document.querySelectorAll(".app .body .row.linkrow"), function (row) {
      if (row.querySelector(".rz-tic")) return;
      var t = row.querySelector(".row-title"); if (!t) return;
      var name = (t.firstChild && t.firstChild.nodeType === 3 ? t.firstChild.nodeValue : t.textContent).trim();
      var ic = ICONS[name]; if (!ic) return;
      var s = document.createElement("span"); s.className = "rz-tic"; s.style.background = ic[1]; s.style.color = ic[2];
      s.innerHTML = svg(ic[0], 22); row.insertBefore(s, row.firstChild);
    });
  }

  /* ---------- computer menu: the main Manage sections as their own links ---------- */
  var SECTIONS = [["clients", "Clients"], ["leads", "Leads"], ["marketing", "Marketing"], ["fines", "Fines"], ["todo", "To-do"], ["hours", "Timesheets"], ["team", "Team & logins"], ["suppliers", "Suppliers"], ["van", "Vans"], ["qb", "QuickBooks"]];
  function sections() {
    var nav = document.querySelector(".nav"); if (!nav) return;
    var g = nav.querySelector(".rz-sect");
    if (!owner()) { if (g) g.remove(); return; }
    if (!g) { g = document.createElement("div"); g.className = "rz-sect"; var me2 = nav.querySelector(".rz-me"); nav.insertBefore(g, me2 || null); }
    var cur = screen(), leads = window.__rzNewLeads || 0;
    var html = '<div class="gl">Manage</div>' + SECTIONS.map(function (x) {
      var ic = ICONS[x[1]], b = x[0] === "leads" && leads ? '<span class="nb">' + (leads > 9 ? "9+" : leads) + "</span>" : "";
      var on = x[0] === "marketing" ? cur === "leads" && window.__rzLeadsTab === "marketing" : x[0] === "leads" ? cur === "leads" && window.__rzLeadsTab !== "marketing" : cur === x[0];
      return '<button type="button" class="si' + (on ? " on" : "") + '" data-go="' + x[0] + '">' + (ic ? svg(ic[0], 18) : "") + "<span>" + esc(x[1]) + "</span>" + b + "</button>";
    }).join("");
    if (g.innerHTML !== html) g.innerHTML = html;
    // the Manage button only lights up for sections that aren't listed here
    var mb = [].filter.call(nav.querySelectorAll(".navbtn"), function (n) { return /Manage/.test(n.textContent); })[0];
    if (mb) mb.classList.toggle("rz-off", SECTIONS.some(function (x) { return x[0] === cur; }));
  }

  /* ---------- clicks on our own parts ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-job],[data-go],.rz-view [data-v]");
    if (!t || !t.closest(".rz-board,.rz-kpis,.rz-jobside,.rz-view,.rz-sect")) return;
    if (t.hasAttribute("data-v")) { view = t.getAttribute("data-v"); try { localStorage.setItem("rzJobsView", view); } catch (x) {} tick(); return; }
    if (t.hasAttribute("data-job") && window.__rzOpenJob) { window.__rzOpenJob(t.getAttribute("data-job")); return; }
    if (t.hasAttribute("data-go") && window.__rzGo) {
      var go = t.getAttribute("data-go");
      if (go === "marketing" || go === "leads") { try { localStorage.setItem("rzLeadsTab", go === "marketing" ? "marketing" : "website"); } catch (x) {} window.__rzLeadsTab = go === "marketing" ? "marketing" : "website"; if (window.__rzLeadsSetTab) window.__rzLeadsSetTab(window.__rzLeadsTab); go = "leads"; }
      window.__rzGo(go); window.scrollTo(0, 0);
    }
  });

  var queued = false;
  function tick() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () {
      queued = false;
      try { chrome(); } catch (e) {}
      try { home(); } catch (e) {}
      try { jobsPage(); } catch (e) {}
      try { jobSide(); } catch (e) {}
      try { manage(); } catch (e) {}
      try { sections(); } catch (e) {}
    });
  }
  function start() {
    var app = document.getElementById("root") || document.body;
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var n = ms[i].target;
        if (n.closest && n.closest(".rz-kpis,.rz-board,.rz-jobside,.rz-crumb,.rz-me,.rz-brand,.rz-tic,.rz-sect")) continue;
        tick(); return;
      }
    }).observe(app, { childList: true, subtree: true, characterData: true });
    if (DESK.addEventListener) DESK.addEventListener("change", tick);
    tick();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
