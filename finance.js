/* Renowize field app — Finance (owners only, v1)
   Live from QuickBooks: what's been invoiced, what's outstanding and overdue, payments received, and supplier bills to pay.
   The server checks the owner's PIN sign-in before returning anything. */
(function () {
  var state = { months: 12, tab: "outstanding", data: null };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function gbp(n, dp) {
    var v = Number(n) || 0;
    return "£" + v.toLocaleString("en-GB", { minimumFractionDigits: dp === 0 ? 0 : 2, maximumFractionDigits: dp === 0 ? 0 : 2 });
  }
  function d(iso) {
    if (!iso) return "";
    var x = new Date(iso);
    return isNaN(x) ? iso : x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  var css =
    ".rz-finance .fin-click,.fin-sheet .fin-click{cursor:pointer}" +
    ".rz-finance .fin-search{margin-top:4px}" +
    ".fin-sheet{position:fixed;inset:0;z-index:72;background:#F5F1E9;overflow-y:auto;-webkit-overflow-scrolling:touch}" +
    ".fin-sheet-in{max-width:640px;margin:0 auto;padding:calc(14px + env(safe-area-inset-top,0px)) 14px calc(28px + env(safe-area-inset-bottom,0px));color:#1E3A5C}" +
    ".fin-sheet-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}.fin-sheet-head h3{margin:0;font-family:'Archivo',sans-serif}" +
    ".fin-sheet .card{margin-top:12px}.fin-sheet .fin-row{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-top:1px solid #E7E1D5}.fin-sheet .fin-row:first-of-type{border-top:0}" +
    ".fin-sheet .t{font-weight:600}.fin-sheet .m{font-size:.8rem;color:#5C6E81;margin-top:2px}.fin-sheet .a{font-weight:700;white-space:nowrap;text-align:right}" +
    ".fin-sheet .v{font-family:'Archivo',sans-serif;font-size:1.5rem;font-weight:700}" +
    ".fin-sheet .due{display:inline-block;font-size:.66rem;font-weight:700;padding:3px 8px;border-radius:999px;margin-top:6px}" +
    ".fin-sum{display:flex;justify-content:space-between;gap:12px;background:#fff;border-radius:14px;padding:16px;box-shadow:0 1px 2px rgba(20,40,62,.06),0 2px 8px rgba(20,40,62,.05)}" +
    ".fin-two{display:flex;gap:10px}.fin-two>div{flex:1}" +
    ".fin-line{padding:10px 0;border-top:1px solid #E7E1D5}.fin-line:first-child{border-top:0}" +
    ".fin-link{border:0;background:none;padding:6px 0;font-weight:600;font-size:.82rem;cursor:pointer;font-family:inherit}" +
    ".fin-danger{color:#B3261E !important}" +
    ".fin-err{color:#C0392B;font-size:.85rem;margin-top:10px}" +
    ".fin-chasebar{width:100%;margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:left;border:1px solid #F1D9A6;background:#FFF6E5;color:#6B4A00;border-radius:14px;padding:12px 14px;cursor:pointer;font-family:inherit}" +
    ".fin-chasebar .m{display:block;font-size:.78rem;color:#8A6A2A;margin-top:2px}.fin-chasebar .go{font-weight:700;color:#1E3A5C;white-space:nowrap}" +
    ".fin-sheet .c-item textarea{font-size:16px;line-height:1.45}" +
    ".fin-ov{z-index:80}.fin-ov .overlaycard{color:#1E3A5C}" +
    ".rz-finance .fin-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}" +
    ".rz-finance .fin-top h2{margin:0}" +
    ".rz-finance .fin-chips{display:flex;gap:8px;margin:12px 0 4px;flex-wrap:wrap}" +
    ".rz-finance .chip.on{background:#1E3A5C;color:#fff;border-color:#1E3A5C}" +
    ".rz-finance .fin-tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:12px}" +
    "@media(min-width:640px){.rz-finance .fin-tiles{grid-template-columns:repeat(4,1fr)}}" +
    ".rz-finance .fin-tile{background:#fff;border-radius:14px;padding:14px;box-shadow:0 1px 2px rgba(20,40,62,.06),0 2px 8px rgba(20,40,62,.05)}" +
    ".rz-finance .fin-tile .k{font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;color:#5C6E81;font-weight:600}" +
    ".rz-finance .fin-tile .v{font-family:'Archivo',sans-serif;font-size:1.35rem;font-weight:700;color:#1E3A5C;margin-top:4px}" +
    ".rz-finance .fin-tile .s{font-size:.78rem;color:#5C6E81;margin-top:2px}" +
    ".rz-finance .fin-tile.bad .v{color:#B3261E}.rz-finance .fin-tile.good .v{color:#2E7D4F}" +
    ".rz-finance .fin-chart{display:flex;align-items:flex-end;gap:6px;height:150px;margin-top:10px;overflow-x:auto;padding-bottom:22px;position:relative}" +
    ".rz-finance .fin-col{flex:1 0 34px;display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;position:relative}" +
    ".rz-finance .fin-bars{display:flex;gap:3px;align-items:flex-end;height:100%}" +
    ".rz-finance .fin-bar{width:12px;border-radius:4px 4px 0 0;min-height:2px}" +
    ".rz-finance .fin-bar.i{background:#1E3A5C}.rz-finance .fin-bar.r{background:#5FA37A}" +
    ".rz-finance .fin-col span{position:absolute;bottom:-20px;font-size:.66rem;color:#5C6E81;white-space:nowrap}" +
    ".rz-finance .fin-legend{display:flex;gap:14px;font-size:.78rem;color:#5C6E81;margin-top:8px}" +
    ".rz-finance .fin-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}" +
    ".rz-finance .fin-tabs{display:flex;gap:6px;margin:16px 0 6px}" +
    ".rz-finance .fin-tabs button{flex:1;border:1.5px solid #C9D3DE;background:#fff;border-radius:10px;padding:10px 4px;font-weight:600;font-size:.82rem;color:#1E3A5C;cursor:pointer;font-family:inherit}" +
    ".rz-finance .fin-tabs button.on{background:#1E3A5C;color:#fff;border-color:#1E3A5C}" +
    ".rz-finance .fin-row{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #E7E1D5}" +
    ".rz-finance .fin-row:first-child{border-top:0}" +
    ".rz-finance .fin-row .t{font-weight:600;color:#1E3A5C}.rz-finance .fin-row .m{font-size:.8rem;color:#5C6E81;margin-top:2px}" +
    ".rz-finance .fin-row .a{text-align:right;font-weight:700;color:#1E3A5C;white-space:nowrap}" +
    ".rz-finance .late{display:inline-block;font-size:.66rem;font-weight:700;padding:3px 8px;border-radius:999px;background:#FBE3E0;color:#B3261E;margin-top:4px}" +
    ".rz-finance .due{display:inline-block;font-size:.66rem;font-weight:700;padding:3px 8px;border-radius:999px;background:#E6EEF6;color:#2E4D73;margin-top:4px}";

  function addCss() {
    if (document.getElementById("rz-fin-css")) return;
    var st = document.createElement("style"); st.id = "rz-fin-css"; st.textContent = css; document.head.appendChild(st);
  }

  function goManage() {
    var b = Array.prototype.filter.call(document.querySelectorAll(".navbtn"), function (x) { return /Manage/.test(x.textContent); })[0];
    if (b) b.click();
  }

  function load(el) {
    state.uid = el.getAttribute("data-uid");
    var token = window.__rzToken && window.__rzToken(state.uid);
    if (!token) { window.__rzRelogin(el, "Finance"); return; }
    el.innerHTML = '<div class="fin-top"><h2>Finance</h2></div><p class="hint">Loading from QuickBooks…</p>';
    window.__rzInvoke("qb", { action: "finance", token: token, months: state.months }).then(function (res) {
      if (res && res.relogin) { window.__rzRelogin(el, "Finance"); return; }
      if (!res || !res.success) throw new Error((res && res.error) || "Couldn't load finances.");
      state.data = res;
      render(el);
    }).catch(function (e) {
      el.innerHTML = '<div class="card"><h2 style="margin-top:0">Finance</h2><p class="hint">' + esc(e.message) +
        '</p><div class="btnrow"><button class="btn ghost small fin-retry">Try again</button></div></div>';
      el.querySelector(".fin-retry").onclick = function () { load(el); };
    });
  }

  function tile(k, v, s, cls) {
    return '<div class="fin-tile ' + (cls || "") + '"><div class="k">' + k + '</div><div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : "") + '</div>';
  }

  function render(el) {
    var D = state.data, T = D.totals;
    var max = Math.max.apply(null, D.months.map(function (m) { return Math.max(m.invoiced, m.received); }).concat([1]));
    var html =
      '<div class="fin-top"><h2>Finance</h2><span><button class="btn ghost small fin-banks">Bank accounts</button> ' +
      '<button class="btn ghost small fin-refresh">Refresh</button></span></div>' +
      '<p class="hint" style="margin-top:6px">' + esc(D.company) + ' · live from QuickBooks · updated ' +
      new Date(D.asOf).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + '</p>' +
      '<div class="fin-chase">' + chaseBanner() + '</div>' +
      '<div class="fin-chips">' + [3, 6, 12].map(function (n) {
        return '<button class="chip' + (state.months === n ? " on" : "") + '" data-m="' + n + '">' + n + ' months</button>';
      }).join("") + '</div>' +
      '<div class="fin-tiles">' +
      tile("Outstanding", gbp(T.outstanding, 0), T.outstandingCount + " unpaid invoice" + (T.outstandingCount === 1 ? "" : "s")) +
      tile("Overdue", gbp(T.overdue, 0), T.overdueCount + " past due", T.overdue > 0 ? "bad" : "") +
      tile("Received", gbp(T.receivedPeriod, 0), gbp(T.receivedThisMonth, 0) + " this month", "good") +
      tile("Invoiced", gbp(T.invoicedPeriod, 0), gbp(T.invoicedThisMonth, 0) + " this month") +
      tile("Bills to pay", gbp(T.toPay, 0), T.toPayCount + " bill" + (T.toPayCount === 1 ? "" : "s") +
        (T.toPayOverdue > 0 ? " · " + gbp(T.toPayOverdue, 0) + " overdue" : ""), T.toPayOverdue > 0 ? "bad" : "") +
      tile("Net position", gbp(T.outstanding - T.toPay, 0), "owed to you minus bills") +
      '</div>' +
      '<div class="card" style="margin-top:12px"><h3 style="margin:0">Invoiced vs received</h3><div class="fin-chart">' +
      D.months.map(function (m) {
        return '<div class="fin-col" title="' + esc(m.label) + ': invoiced ' + gbp(m.invoiced) + ', received ' + gbp(m.received) + '">' +
          '<div class="fin-bars"><div class="fin-bar i" style="height:' + (m.invoiced / max * 100) + '%"></div>' +
          '<div class="fin-bar r" style="height:' + (m.received / max * 100) + '%"></div></div><span>' + esc(m.label) + '</span></div>';
      }).join("") + '</div><div class="fin-legend"><span><i style="background:#1E3A5C"></i>Invoiced</span><span><i style="background:#5FA37A"></i>Received</span></div></div>' +
      '<div class="fin-tabs">' +
      [["outstanding", "Unpaid (" + D.outstanding.length + ")"], ["all", "All invoices"], ["jobs", "Jobs"], ["received", "Received"], ["topay", "To pay (" + D.toPay.length + ")"]].map(function (t) {
        return '<button data-t="' + t[0] + '"' + (state.tab === t[0] ? ' class="on"' : "") + '>' + t[1] + '</button>';
      }).join("") + '</div><div class="card fin-list">' + list() + '</div>' +
      '<p class="hint">Amounts include VAT, as recorded in QuickBooks. Bills only show if you record supplier bills in QuickBooks.</p>';
    el.innerHTML = html;
    el.querySelector(".fin-banks").onclick = function () { banks(el); };
    wireChase(el);
    if (!state.chase && !state.chaseLoading) loadChase(el);
    el.querySelector(".fin-refresh").onclick = function () { load(el); };
    Array.prototype.forEach.call(el.querySelectorAll(".fin-chips .chip"), function (b) {
      b.onclick = function () { state.months = Number(b.getAttribute("data-m")); load(el); };
    });
    Array.prototype.forEach.call(el.querySelectorAll(".fin-tabs button"), function (b) {
      b.onclick = function () { state.tab = b.getAttribute("data-t"); render(el); };
    });
    Array.prototype.forEach.call(el.querySelectorAll("[data-inv]"), function (r) {
      r.onclick = function () { openInvoice(el, r.getAttribute("data-inv")); };
    });
    Array.prototype.forEach.call(el.querySelectorAll("[data-f]"), function (b) {
      b.onclick = function () { state.filter = b.getAttribute("data-f"); render(el); };
    });
    var srch = el.querySelector(".fin-search");
    if (srch) {
      srch.oninput = function () { state.search = srch.value; state.focusSearch = true; render(el); };
      if (state.focusSearch) { srch.focus(); srch.setSelectionRange(srch.value.length, srch.value.length); state.focusSearch = false; }
    }
    if (state.tab === "all" && !state.all && !state.allLoading) loadAll(el);
    if (state.tab === "jobs" && !state.jobsHtml && !state.jobsLoading && window.__rzProfitList) {
      state.jobsLoading = true;
      window.__rzProfitList(state.uid).then(function (h) { state.jobsHtml = h || '<p class="hint">No jobs with figures yet.</p>'; })
        .catch(function (e) { state.jobsHtml = '<p class="hint">' + esc(e.message === "relogin" ? "Sign out and back in with your PIN." : e.message) + '</p>'; })
        .then(function () { state.jobsLoading = false; if (state.tab === "jobs") render(el); });
    }
  }
  function render2(el) {
    Array.prototype.forEach.call(el.querySelectorAll("[data-inv]"), function (r) {
      r.onclick = function () { openInvoice(el, r.getAttribute("data-inv")); };
    });
  }

  function list() {
    var D = state.data;
    if (state.tab === "outstanding") {
      if (!D.outstanding.length) return '<p class="hint">Nothing outstanding — every invoice is paid.</p>';
      return D.outstanding.map(function (x) {
        return '<div class="fin-row fin-click" data-inv="' + esc(x.id) + '"><div><div class="t">' + esc(x.customer) + '</div><div class="m">Invoice ' + esc(x.number) +
          ' · issued ' + d(x.date) + (x.memo ? ' · ' + esc(x.memo) : "") + '</div>' +
          (x.daysLate > 0 ? '<span class="late">' + x.daysLate + ' day' + (x.daysLate === 1 ? "" : "s") + ' overdue</span>' : '<span class="due">Due ' + d(x.due) + '</span>') +
          '</div><div class="a">' + gbp(x.balance) + (x.balance !== x.total ? '<div class="m">of ' + gbp(x.total) + '</div>' : "") + '</div></div>';
      }).join("");
    }
    if (state.tab === "jobs") {
      if (state.jobsHtml) return state.jobsHtml;
      return '<p class="hint">Working out each job’s profit…</p>';
    }
    if (state.tab === "all") {
      if (state.allError) return '<p class="hint">' + esc(state.allError) + '</p>';
      if (!state.all) return '<p class="hint">Loading every invoice…</p>';
      var s = (state.search || "").toLowerCase().trim();
      var inv = state.all.filter(function (x) {
        if (state.filter && state.filter !== "all" && x.status !== state.filter && !(state.filter === "unpaid" && (x.status === "overdue" || x.status === "part-paid"))) return false;
        return !s || (x.customer + " " + x.number + " " + x.memo).toLowerCase().indexOf(s) >= 0;
      });
      return '<input class="fin-search" placeholder="Search customer, number or job…" value="' + esc(state.search || "") + '">' +
        '<div class="fin-chips" style="margin:10px 0 0">' + [["all", "All"], ["unpaid", "Unpaid"], ["overdue", "Overdue"], ["paid", "Paid"], ["void", "Void"]].map(function (c) {
          return '<button class="chip' + ((state.filter || "all") === c[0] ? " on" : "") + '" data-f="' + c[0] + '">' + c[1] + '</button>';
        }).join("") + '</div>' +
        (inv.length ? inv.slice(0, 300).map(function (x) {
          return '<div class="fin-row fin-click" data-inv="' + esc(x.id) + '"><div><div class="t">' + esc(x.customer) + '</div><div class="m">Invoice ' + esc(x.number) +
            ' · ' + d(x.date) + (x.memo ? ' · ' + esc(x.memo) : "") + '</div>' + spill(x) + '</div><div class="a">' + gbp(x.total) +
            (x.balance > 0 && x.balance !== x.total ? '<div class="m">' + gbp(x.balance) + ' due</div>' : "") + '</div></div>';
        }).join("") : '<p class="hint">No invoices match.</p>');
    }
    if (state.tab === "received") {
      if (!D.received.length) return '<p class="hint">No payments recorded in this period.</p>';
      return D.received.map(function (x) {
        return '<div class="fin-row"><div><div class="t">' + esc(x.customer) + '</div><div class="m">' + d(x.date) +
          (x.ref ? ' · ref ' + esc(x.ref) : "") + (x.unapplied > 0 ? ' · ' + gbp(x.unapplied) + ' not matched to an invoice' : "") +
          '</div></div><div class="a" style="color:#2E7D4F">' + gbp(x.amount) + '</div></div>';
      }).join("");
    }
    if (!D.toPay.length) return '<p class="hint">No unpaid supplier bills in QuickBooks.</p>';
    return D.toPay.map(function (x) {
      return '<div class="fin-row"><div><div class="t">' + esc(x.supplier) + '</div><div class="m">' + (x.number ? "Bill " + esc(x.number) + " · " : "") +
        'dated ' + d(x.date) + '</div>' +
        (x.daysLate > 0 ? '<span class="late">' + x.daysLate + ' day' + (x.daysLate === 1 ? "" : "s") + ' overdue</span>' : '<span class="due">Due ' + d(x.due) + '</span>') +
        '</div><div class="a">' + gbp(x.balance) + '</div></div>';
    }).join("");
  }


  // ---------- every invoice, editing, payments, bank accounts (owners; server: "qbadmin") ----------
  var SP = { paid: ["Paid", "#E3F1E8", "#24603D"], unpaid: ["Unpaid", "#E6EEF6", "#2E4D73"], "part-paid": ["Part paid", "#FFF1D6", "#8A5A00"],
    overdue: ["Overdue", "#FBE3E0", "#B3261E"], void: ["Void", "#ECECEC", "#555"] };
  function spill(x) { var s = SP[x.status] || SP.unpaid; return '<span class="due" style="background:' + s[1] + ';color:' + s[2] + '">' + s[0] + (x.daysLate ? " · " + x.daysLate + "d" : "") + '</span>'; }
  function admin(body) {
    var token = window.__rzToken && window.__rzToken(state.uid);
    if (!token) return Promise.reject(new Error("Sign out and back in with your PIN."));
    body.token = token;
    return window.__rzInvoke("qbadmin", body).then(function (r) {
      if (!r || !r.success) throw new Error((r && r.error) || "QuickBooks didn't accept that.");
      return r;
    });
  }
  function loadAll(el) {
    state.allLoading = true; state.allError = null;
    admin({ action: "invoices", months: 24 }).then(function (r) { state.all = r.invoices; })
      .catch(function (e) { state.allError = e.message; })
      .then(function () { state.allLoading = false; if (state.tab === "all") { render(el); } });
  }
  function sheet(title) {
    var ov = document.createElement("div");
    ov.className = "fin-sheet";
    ov.innerHTML = '<div class="fin-sheet-in"><div class="fin-sheet-head"><h3>' + esc(title) + '</h3><button class="btn ghost small fin-x">Close</button></div><div class="fin-sheet-body"><p class="hint">Loading…</p></div></div>';
    document.body.appendChild(ov);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    ov.close = function () { ov.remove(); document.body.style.overflow = prev; };
    ov.querySelector(".fin-x").onclick = ov.close;
    ov.body = ov.querySelector(".fin-sheet-body");
    return ov;
  }
  function opts(list, sel, blank) {
    return (blank ? '<option value="">' + esc(blank) + '</option>' : "") + list.map(function (o) {
      return '<option value="' + esc(o.id) + '"' + (String(o.id) === String(sel || "") ? " selected" : "") + '>' + esc(o.name + (o.number ? " ··" + o.number : "")) + '</option>';
    }).join("");
  }
  function today() { var x = new Date(); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }

  // ---------- invoice screens (approved design): view · edit · record / change a payment ----------
  var IV = {
    css:
      ".iv{position:fixed;inset:0;z-index:72;background:#F7F5F0;display:flex;flex-direction:column;color:#1F2A36;font-family:'Instrument Sans',system-ui,sans-serif}" +
      ".iv *{box-sizing:border-box}.iv .num{font-variant-numeric:tabular-nums}" +
      ".iv-top{display:flex;align-items:center;gap:10px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 10px;border-bottom:1px solid #E8E3D9;background:#F7F5F0;flex:0 0 auto}" +
      ".iv-top .t{flex:1;font-family:'Archivo',sans-serif;font-weight:600;font-size:17px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".iv-top .c{flex:1;text-align:center;display:flex;flex-direction:column;gap:1px;min-width:0}.iv-top .c b{font-family:'Archivo',sans-serif;font-weight:600;font-size:17px}" +
      ".iv-top .c span{font-size:12px;color:#5A6573;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".iv-ib{width:40px;height:40px;border-radius:12px;border:0;background:transparent;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#1F2A36;flex:0 0 40px}" +
      ".iv-pill{height:38px;border-radius:999px;border:1px solid #E3DED3;background:#fff;padding:0 13px;font:600 13px 'Instrument Sans',sans-serif;color:#3B4754;cursor:pointer}" +
      ".iv-link{height:40px;border:0;background:none;color:#1E3A5C;font:600 15px 'Instrument Sans',sans-serif;padding:0 4px;cursor:pointer}" +
      ".iv-body{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:16px 16px calc(24px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:12px}" +
      ".iv-card{background:#fff;border:1px solid #E8E3D9;border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:12px}" +
      ".iv-lab{font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#5A6573}" +
      ".iv-row{display:flex;justify-content:space-between;align-items:center;gap:10px}" +
      ".iv-st{display:inline-block;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;white-space:nowrap}" +
      ".iv-big{font-family:'Archivo',sans-serif;font-weight:700;font-size:34px;letter-spacing:-.01em;line-height:1.1}" +
      ".iv-sub{font-size:13px;color:#5A6573}" +
      ".iv-bar{height:8px;border-radius:999px;background:#EFEBE3;overflow:hidden}.iv-bar span{display:block;height:100%;background:#2E7D4F;border-radius:999px}" +
      ".iv-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}" +
      ".iv-btn{height:46px;border-radius:12px;border:0;background:#1E3A5C;color:#fff;font:700 14px 'Instrument Sans',sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0 16px}" +
      ".iv-btn.gh{background:#fff;border:1px solid #C9D3DE;color:#1E3A5C}.iv-btn:disabled{opacity:.5}" +
      ".iv-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}" +
      ".iv-tile{background:#fff;border:1px solid #E8E3D9;border-radius:14px;padding:10px 12px;min-width:0}" +
      ".iv-tile .k{font-size:11px;color:#5A6573;font-weight:700;letter-spacing:.05em;text-transform:uppercase}.iv-tile .v{font-weight:600;font-size:14px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".iv-desc{margin:0;font-size:14px;line-height:1.55;color:#3B4754;white-space:pre-wrap}" +
      ".iv-line{display:flex;justify-content:space-between;gap:14px;padding:12px 0;border-top:1px solid #F0ECE4}" +
      ".iv-line .d{display:flex;flex-direction:column;gap:3px;min-width:0}.iv-line .d span:first-child{font-size:14.5px;line-height:1.4}.iv-line .d span+span{font-size:12.5px;color:#5A6573}" +
      ".iv-line .a{font-weight:600;white-space:nowrap}" +
      ".iv-tot{border-top:1px solid #E8E3D9;padding-top:8px}.iv-tot>div{display:flex;justify-content:space-between;padding:4px 0;font-size:14px;color:#5A6573}" +
      ".iv-tot>div.g{color:#1F2A36;font-weight:700;font-size:16px;padding-top:10px}.iv-tot>div.p span+span{color:#2E7D4F}" +
      ".iv-due{display:flex;justify-content:space-between;margin-top:8px;padding:12px 14px;background:#F7F5F0;border-radius:12px;font-weight:700;font-size:16px}" +
      ".iv-pay{width:100%;text-align:left;border:0;background:none;padding:6px 0;display:flex;gap:12px;align-items:center;font:inherit;color:#1F2A36;cursor:pointer}" +
      ".iv-pay .ok{width:36px;height:36px;border-radius:10px;background:#E3F1E8;display:flex;align-items:center;justify-content:center;flex:0 0 36px}" +
      ".iv-pay .m{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.iv-pay .m span+span{font-size:12.5px;color:#5A6573}" +
      ".iv-danger{display:flex;justify-content:center;gap:24px;padding:6px 0 4px}.iv-danger button{border:0;background:none;color:#B3261E;font:600 13px 'Instrument Sans',sans-serif;cursor:pointer;min-height:40px}" +
      ".iv-err{color:#B3261E;font-size:13.5px;text-align:center}" +
      // edit
      ".iv-hero{background:#1E3A5C;border-radius:20px;padding:16px 18px;color:#fff;display:flex;justify-content:space-between;align-items:flex-end;gap:10px}" +
      ".iv-hero .k{font-size:12px;color:#B7C8DA;font-weight:600}.iv-hero .v{font-family:'Archivo',sans-serif;font-weight:700;font-size:30px;letter-spacing:-.01em}" +
      ".iv-hero .r{text-align:right;font-size:12.5px;color:#DCE6F0;line-height:1.6}.iv-hero .r span{color:#B7C8DA}" +
      ".iv-f{display:flex;flex-direction:column;gap:6px;flex:1;min-width:0}.iv-f label{font-size:12px;font-weight:600;color:#5A6573;margin:0}" +
      ".iv-f input{height:46px;min-height:46px;border-radius:12px;border:1px solid transparent !important;background:#F3F0E9 !important;padding:0 12px;font:500 15.5px 'Instrument Sans',sans-serif !important;color:#1F2A36;width:100%}" +
      ".iv-f input:focus{border-color:#1E3A5C !important;background:#fff !important;box-shadow:none}" +
      ".iv-ln{border-radius:16px;background:#F7F5F0;border:1px solid #EDE8DE;padding:12px;display:flex;flex-direction:column;gap:10px}" +
      ".iv-ln .h{display:flex;align-items:center;gap:10px}" +
      ".iv-ln .n{width:26px;height:26px;flex:0 0 26px;border-radius:8px;background:#fff;border:1px solid #E3DED3;display:flex;align-items:center;justify-content:center;font-family:'Archivo',sans-serif;font-weight:700;font-size:12.5px;color:#1E3A5C}" +
      ".iv-ln .lt{flex:1;font-family:'Archivo',sans-serif;font-weight:700;font-size:16px;text-align:right}" +
      ".iv-ln textarea{border-radius:12px;border:1px solid transparent !important;background:#fff !important;padding:10px 12px;font:500 15px 'Instrument Sans',sans-serif !important;line-height:1.45;resize:none;width:100%;min-height:64px}" +
      ".iv-ln .q{display:flex;gap:8px;align-items:center}" +
      ".iv-step{display:flex;align-items:center;height:44px;border-radius:12px;background:#fff;flex:0 0 132px;overflow:hidden}" +
      ".iv-step button{width:40px;height:44px;border:0;background:transparent;color:#1E3A5C;font-size:20px;font-weight:600;cursor:pointer}" +
      ".iv-step input,.iv-money input{flex:1;min-width:0;min-height:0 !important;height:44px;border:0 !important;background:transparent !important;font:600 15.5px 'Instrument Sans',sans-serif !important;color:#1F2A36;padding:0 !important;box-shadow:none !important}" +
      ".iv-step input{text-align:center}" +
      ".iv-money{flex:1;display:flex;align-items:center;gap:4px;height:44px;border-radius:12px;background:#fff;padding:0 12px}.iv-money span{color:#5A6573;font-weight:600}" +
      ".iv-add{height:46px;border-radius:14px;border:1.5px dashed #C9D3DE;background:transparent;color:#1E3A5C;font:700 14px 'Instrument Sans',sans-serif;cursor:pointer}" +
      ".iv-foot{background:#fff;border-top:1px solid #E8E3D9;padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));display:flex;gap:10px;align-items:center;flex:0 0 auto}" +
      ".iv-foot .k{font-size:12px;color:#5A6573}.iv-foot .v{font-family:'Archivo',sans-serif;font-weight:700;font-size:18px}" +
      ".iv-foot .iv-btn{height:50px;border-radius:14px;padding:0 22px;font-size:15px}" +
      // payment sheet
      ".iv-sh{position:fixed;inset:0;z-index:80;background:rgba(20,40,62,.45);display:flex;align-items:flex-end;justify-content:center}" +
      ".iv-sh .in{width:100%;max-width:560px;max-height:92vh;overflow-y:auto;background:#fff;border-radius:24px 24px 0 0;padding:10px 18px calc(22px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:14px;font-family:'Instrument Sans',sans-serif;color:#1F2A36;animation:ivUp .22s ease-out}" +
      "@keyframes ivUp{from{transform:translateY(100%)}to{transform:none}}" +
      ".iv-sh .grab{width:40px;height:4px;border-radius:999px;background:#D8D0BE;align-self:center}" +
      ".iv-sh .hd{display:flex;justify-content:space-between;align-items:center}.iv-sh .hd b{font-family:'Archivo',sans-serif;font-weight:600;font-size:19px}.iv-sh .hd span{font-size:13px;color:#5A6573}" +
      ".iv-sh .lb{font-size:12px;font-weight:600;color:#5A6573;margin:0}" +
      ".iv-amt{display:flex;align-items:center;gap:6px;height:64px;border-radius:16px;border:1px solid #E3DED3;padding:0 16px;font-family:'Archivo',sans-serif;font-size:28px;font-weight:700}" +
      ".iv-amt span{color:#5A6573}.iv-amt input{border:0 !important;outline:none;flex:1;min-width:0;min-height:0 !important;font:inherit !important;color:#1F2A36;background:transparent !important;padding:0 !important;box-shadow:none !important}" +
      ".iv-seg{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px}" +
      ".iv-seg button{min-height:44px;border-radius:12px;border:1px solid #C9D3DE;background:#fff;color:#1E3A5C;font:600 13.5px 'Instrument Sans',sans-serif;cursor:pointer;padding:0 8px}" +
      ".iv-seg button.on{border-color:#1E3A5C;background:#1E3A5C;color:#fff}" +
      ".iv-acc{width:100%;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;border:1px solid #E3DED3;background:#fff;font:inherit;color:#1F2A36;cursor:pointer}" +
      ".iv-acc.on{border:2px solid #1E3A5C;padding:11px 13px}" +
      ".iv-acc .rd{width:20px;height:20px;flex:0 0 20px;border-radius:50%;border:2px solid #B9C3CF;display:flex;align-items:center;justify-content:center}" +
      ".iv-acc.on .rd{border-color:#1E3A5C}.iv-acc.on .rd:after{content:'';width:10px;height:10px;border-radius:50%;background:#1E3A5C}" +
      ".iv-acc .m{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.iv-acc .m span+span{font-size:12.5px;color:#5A6573}" +
      ".iv-acc .b{font-size:13px;color:#5A6573}" +
      ".iv-sh .two{display:flex;gap:8px}" +
      ".iv-sh .two input{height:46px;min-height:46px;border-radius:12px;border:1px solid #E3DED3;padding:0 12px;font:400 16px 'Instrument Sans',sans-serif;width:100%}" +
      ".iv-sh .go{height:50px;border-radius:14px;border:0;background:#1E3A5C;color:#fff;font:700 15px 'Instrument Sans',sans-serif;cursor:pointer}" +
      ".iv-sh .go:disabled{opacity:.5}" +
      ".iv-sh .cx{border:0;background:none;color:#5A6573;font:600 14px 'Instrument Sans',sans-serif;padding:6px;cursor:pointer}" +
      ".iv-sh .del{border:0;background:none;color:#B3261E;font:600 13.5px 'Instrument Sans',sans-serif;padding:6px;cursor:pointer}",
    ic: {
      back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>',
      check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2E7D4F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>',
      chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A939E" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>',
      x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A939E" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>',
    },
  };
  (function () { var s = document.createElement("style"); s.textContent = IV.css; document.head.appendChild(s); })();
  function money(n) { var v = Number(n) || 0; return (v < 0 ? "− £" : "£") + Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function longDate(s) { if (!s) return "—"; var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  function stPill(x) { var s = SP[x.status] || SP.unpaid; return '<span class="iv-st" style="background:' + s[1] + ';color:' + s[2] + '">' + s[0] + '</span>'; }
  function jobRefOf(inv) { var m = /\b(RNW|EST)-\d{3,}\b/.exec((inv.memo || "") + " " + (inv.lines || []).map(function (l) { return l.desc; }).join(" ")); return m ? m[0] : null; }

  function openInvoice(el, id) {
    var ov = document.createElement("div");
    ov.className = "iv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Invoice");
    document.body.appendChild(ov);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    var inv = null, L = null, changed = false;
    function close() { ov.remove(); document.body.style.overflow = prev; if (changed) { state.all = null; state.data = null; state.chase = null; load(el); } }
    function loading(msg) { ov.innerHTML = '<div class="iv-top"><button class="iv-ib" aria-label="Back">' + IV.ic.back + '</button><div class="t">Invoice</div></div><div class="iv-body"><p class="iv-sub" style="text-align:center;margin-top:30px">' + esc(msg || "Loading…") + '</p></div>'; ov.querySelector(".iv-ib").onclick = close; }
    function refresh(didChange) {
      if (didChange) changed = true;
      loading();
      admin({ action: "invoice-get", id: id }).then(function (r) { inv = r.invoice; L = r.lists; view(); })
        .catch(function (e) { loading(e.message); });
    }

    // ----- view -----
    function view() {
      var paid = Math.max(0, inv.total - inv.balance), pct = inv.total > 0 ? Math.min(100, paid / inv.total * 100) : 0;
      var job = jobRefOf(inv), late = inv.daysLate > 0;
      var descs = inv.lines.filter(function (l) { return l.descOnly; }), items = inv.lines.filter(function (l) { return !l.descOnly; });
      var ch = state.chase ? (state.chase.due || []).concat(state.chase.waiting || []).filter(function (c) { return c.id === inv.id; })[0] : null;
      ov.innerHTML =
        '<div class="iv-top"><button class="iv-ib v-back" aria-label="Back to Finance">' + IV.ic.back + '</button><div class="t">Invoice ' + esc(inv.number) + '</div>' +
        '<button class="iv-pill v-pdf">PDF</button></div>' +
        '<div class="iv-body">' +
        '<div class="iv-card" style="gap:14px"><div class="iv-row" style="align-items:flex-start"><div style="display:flex;flex-direction:column;gap:3px;min-width:0">' +
        '<span class="iv-sub" style="font-weight:600;font-size:12.5px">Billed to</span><span style="font-family:Archivo,sans-serif;font-weight:600;font-size:18px">' + esc(inv.customer) + '</span>' +
        (inv.email ? '<span class="iv-sub">' + esc(inv.email) + '</span>' : "") + '</div>' + stPill(inv) + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:2px"><span class="iv-sub" style="font-weight:600;font-size:12.5px">' + (inv.balance > 0 ? "Left to pay" : inv.status === "void" ? "Voided" : "Paid in full") + '</span>' +
        '<span class="iv-big num">' + money(inv.balance > 0 ? inv.balance : inv.total) + '</span>' +
        '<span class="iv-sub num">' + (inv.balance > 0 ? "of " + money(inv.total) + " · due " + longDate(inv.due).replace(/ \d{4}$/, "") + (late ? " · " + inv.daysLate + " day" + (inv.daysLate === 1 ? "" : "s") + " overdue" : "") : "Total " + money(inv.total)) + '</span></div>' +
        '<div class="iv-bar" aria-hidden="true"><span style="width:' + pct + '%"></span></div>' +
        (inv.balance > 0 && inv.status !== "void" ? '<div class="iv-2"><button class="iv-btn v-pay">Record payment</button><button class="iv-btn gh v-chase">Send chaser</button></div>' : "") + '</div>' +
        '<div class="iv-tiles"><div class="iv-tile"><div class="k">Issued</div><div class="v">' + longDate(inv.date) + '</div></div>' +
        '<div class="iv-tile"><div class="k">Due</div><div class="v"' + (late ? ' style="color:#B3261E"' : "") + '>' + longDate(inv.due) + '</div></div>' +
        '<div class="iv-tile"><div class="k">Job</div><div class="v">' + esc(job || "—") + '</div></div></div>' +
        '<div class="iv-card" style="gap:4px"><div class="iv-row"><span class="iv-lab">What it’s for</span>' + (inv.status !== "void" ? '<button class="iv-link v-edit" style="height:36px;font-size:13.5px">Edit</button>' : "") + '</div>' +
        descs.map(function (l) { return '<p class="iv-desc" style="margin:6px 0 4px">' + esc(l.desc) + '</p>'; }).join("") +
        items.map(function (l) {
          return '<div class="iv-line"><div class="d"><span>' + esc(l.desc || "Item") + '</span><span class="num">' + l.qty + ' × ' + money(l.price) + '</span></div><span class="a num">' + money(l.amount) + '</span></div>';
        }).join("") +
        '<div class="iv-tot num"><div><span>Subtotal</span><span>' + money(inv.subtotal) + '</span></div><div><span>VAT</span><span>' + money(inv.tax) + '</span></div>' +
        '<div class="g"><span>Total</span><span>' + money(inv.total) + '</span></div>' + (paid > 0 ? '<div class="p"><span>Paid</span><span>' + money(-paid) + '</span></div>' : "") +
        '<div class="iv-due"><span>Balance due</span><span>' + money(inv.balance) + '</span></div></div></div>' +
        '<div class="iv-card" style="gap:6px"><span class="iv-lab">Payments</span>' + (inv.payments.length ? inv.payments.map(function (p, i) {
          return '<button class="iv-pay" data-p="' + i + '"><span class="ok">' + IV.ic.check + '</span><span class="m"><span class="num" style="font-weight:600">' + money(p.applied) + ' · ' + esc(longDate(p.date).replace(/ \d{4}$/, "")) + '</span>' +
            '<span>' + esc((p.method || "Method not set") + " → " + (p.account || "Account not set")) + (p.ref ? " · " + esc(p.ref) : "") + '</span></span>' + IV.ic.chev + '</button>';
        }).join("") : '<span class="iv-sub">No payments recorded yet.</span>') + '</div>' +
        (ch && ch.history && ch.history.length ? '<div class="iv-card" style="gap:8px"><span class="iv-lab">Chasers</span>' + ch.history.map(function (h) {
          return '<span style="font-size:14px;color:#3B4754">' + (h.action === "sent" ? ["Friendly reminder", "Second reminder", "Final reminder"][h.stage - 1] + " sent " + esc(d(h.at)) + (h.to ? " to " + esc(h.to) : "") : "Reminder skipped " + esc(d(h.at))) + '</span>';
        }).join("") + '</div>' : "") +
        '<p class="iv-err" hidden></p>' +
        '<div class="iv-danger">' + (inv.status !== "void" ? '<button class="v-void">Void invoice</button>' : "") + '<button class="v-del">Delete</button></div></div>';
      function q(s) { return ov.querySelector(s); }
      function err(m) { var e = q(".iv-err"); e.textContent = m; e.hidden = !m; }
      q(".v-back").onclick = close;
      q(".v-pdf").onclick = function () {
        var b = this; b.disabled = true; b.textContent = "…";
        window.__rzInvoke("qb", { action: "pdf", kind: "invoice", id: inv.id }).then(function (r) {
          if (!r || !r.success) throw new Error((r && r.error) || "Couldn't get the PDF.");
          var bin = atob(r.pdfBase64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          var file = new File([u8], "Invoice-" + (inv.number || inv.id) + ".pdf", { type: "application/pdf" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: "Invoice " + inv.number }).catch(function () {});
          var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
        }).catch(function (e) { err(e.message); }).then(function () { b.disabled = false; b.textContent = "PDF"; });
      };
      var x;
      if ((x = q(".v-pay"))) x.onclick = function () { payment(null); };
      if ((x = q(".v-chase"))) x.onclick = chaser;
      if ((x = q(".v-edit"))) x.onclick = edit;
      Array.prototype.forEach.call(ov.querySelectorAll(".iv-pay"), function (b) { b.onclick = function () { payment(inv.payments[+b.getAttribute("data-p")]); }; });
      if ((x = q(".v-void"))) x.onclick = function () {
        if (!confirm("Void invoice " + inv.number + "? It stays on record at £0.")) return;
        admin({ action: "invoice-void", id: inv.id }).then(function () { refresh(true); }).catch(function (e) { err(e.message); });
      };
      q(".v-del").onclick = function () {
        if (!confirm("Delete invoice " + inv.number + " from QuickBooks completely? This can't be undone.")) return;
        admin({ action: "invoice-delete", id: inv.id }).then(function () { changed = true; close(); }).catch(function (e) { err(e.message); });
      };
    }

    // ----- send a chaser for this invoice -----
    function chaser() {
      var stage = inv.daysLate >= 30 ? 3 : inv.daysLate >= 14 ? 2 : 1;
      var first = String(inv.customer || "").split(/\s+/)[0] || "there";
      var subj = ["Reminder: invoice ", "Second reminder: invoice ", "Final reminder: invoice "][stage - 1] + inv.number;
      var body = "Hi " + first + ",\n\nA quick reminder that invoice " + inv.number + (inv.memo ? " (" + inv.memo + ")" : "") + " for " + money(inv.balance) +
        (inv.daysLate > 0 ? " was due on " + longDate(inv.due) : " is due on " + longDate(inv.due)) + ". I've attached a copy.\n\nIf you've already paid, thank you, and please ignore this email.\n\nKind regards,\nRenowize Property Services";
      var sh = document.createElement("div"); sh.className = "iv-sh";
      sh.innerHTML = '<div class="in"><span class="grab"></span><div class="hd"><b>Send a chaser</b><span>Invoice ' + esc(inv.number) + '</span></div>' +
        '<div class="two" style="flex-direction:column;gap:6px"><label class="lb" for="ch-to">To</label><input id="ch-to" type="email" value="' + esc(inv.email) + '"></div>' +
        '<div class="two" style="flex-direction:column;gap:6px"><label class="lb" for="ch-s">Subject</label><input id="ch-s" value="' + esc(subj) + '"></div>' +
        '<label class="lb" for="ch-b">Message</label><textarea id="ch-b" rows="9" style="border-radius:12px;border:1px solid #E3DED3;padding:12px;font:400 15px \'Instrument Sans\',sans-serif;line-height:1.5;width:100%">' + esc(body) + '</textarea>' +
        '<p class="iv-err" hidden></p><button class="go">Send with the invoice PDF</button><button class="cx">Cancel</button></div>';
      document.body.appendChild(sh);
      sh.onclick = function (e) { if (e.target === sh) sh.remove(); };
      sh.querySelector(".cx").onclick = function () { sh.remove(); };
      sh.querySelector(".go").onclick = function () {
        var b = this; b.disabled = true; b.textContent = "Sending…";
        admin({ action: "chase-send", invoiceId: inv.id, stage: stage, to: sh.querySelector("#ch-to").value, subject: sh.querySelector("#ch-s").value, body: sh.querySelector("#ch-b").value })
          .then(function () { sh.remove(); state.chase = null; refresh(true); })
          .catch(function (e) { var x = sh.querySelector(".iv-err"); x.textContent = e.message; x.hidden = false; b.disabled = false; b.textContent = "Send with the invoice PDF"; });
      };
    }

    // ----- edit -----
    function edit() {
      var lines = inv.lines.map(function (l) { return { desc: l.desc, qty: l.descOnly ? null : l.qty, price: l.descOnly ? null : l.price, descOnly: !!l.descOnly }; });
      var vatRate = inv.subtotal > 0 ? inv.tax / inv.subtotal : 0;
      var f = { date: inv.date, due: inv.due, email: inv.email, memo: inv.memo };
      function totals() {
        var sub = lines.reduce(function (s, l) { return s + (l.descOnly ? 0 : (Number(l.qty) || 0) * (Number(String(l.price).replace(/[£,\s]/g, "")) || 0)); }, 0);
        sub = Math.round(sub * 100) / 100; var vat = Math.round(sub * vatRate * 100) / 100;
        return { sub: sub, vat: vat, total: Math.round((sub + vat) * 100) / 100 };
      }
      function draw(focusSel) {
        var t = totals(), priced = lines.filter(function (l) { return !l.descOnly; }).length, n = 0;
        ov.innerHTML =
          '<div class="iv-top"><button class="iv-link e-cancel">Cancel</button><div class="c"><b>Edit invoice</b><span>' + esc(inv.number + " · " + inv.customer) + '</span></div><span style="width:58px"></span></div>' +
          '<div class="iv-body">' +
          '<div class="iv-hero"><div style="display:flex;flex-direction:column;gap:3px"><span class="k">New total' + (vatRate ? " inc VAT" : "") + '</span><span class="v num e-total">' + money(t.total) + '</span></div>' +
          '<div class="r num"><span class="e-break" style="color:#DCE6F0">' + money(t.sub) + (vatRate ? " + VAT " + money(t.vat) : "") + '</span><br><span>was ' + money(inv.total) + '</span></div></div>' +
          '<div class="iv-card"><span class="iv-lab">Details</span>' +
          '<div style="display:flex;gap:8px"><div class="iv-f"><label for="e-iss">Issued</label><input id="e-iss" type="date" data-f="date" value="' + esc(f.date) + '"></div>' +
          '<div class="iv-f"><label for="e-due">Due</label><input id="e-due" type="date" data-f="due" value="' + esc(f.due) + '"></div></div>' +
          '<div class="iv-f"><label for="e-em">Send to</label><input id="e-em" type="email" data-f="email" value="' + esc(f.email) + '"></div>' +
          '<div class="iv-f"><label for="e-msg">Message on the invoice</label><input id="e-msg" data-f="memo" value="' + esc(f.memo) + '"></div></div>' +
          '<div class="iv-card"><div class="iv-row"><span class="iv-lab">Lines</span><span class="iv-sub" style="font-size:12.5px">' + priced + ' line' + (priced === 1 ? "" : "s") + '</span></div>' +
          lines.map(function (l, i) {
            if (l.descOnly) return '<div class="iv-ln"><div class="h"><span class="n" aria-hidden="true">¶</span><span class="lt" style="font-family:Instrument Sans,sans-serif;font-size:12.5px;font-weight:600;color:#5A6573">Description</span>' +
              '<button class="iv-ib e-rm" data-i="' + i + '" aria-label="Remove description">' + IV.ic.x + '</button></div>' +
              '<label for="ed' + i + '" style="position:absolute;left:-9999px">Description</label><textarea id="ed' + i + '" data-i="' + i + '" data-k="desc" rows="3">' + esc(l.desc) + '</textarea></div>';
            n++;
            var amt = (Number(l.qty) || 0) * (Number(String(l.price).replace(/[£,\s]/g, "")) || 0);
            return '<div class="iv-ln"><div class="h"><span class="n">' + n + '</span><span class="lt num" data-lt="' + i + '">' + money(amt) + '</span>' +
              '<button class="iv-ib e-rm" data-i="' + i + '" aria-label="Remove line ' + n + '">' + IV.ic.x + '</button></div>' +
              '<label for="ed' + i + '" style="position:absolute;left:-9999px">Description for line ' + n + '</label><textarea id="ed' + i + '" data-i="' + i + '" data-k="desc" rows="2" placeholder="What was done or supplied">' + esc(l.desc) + '</textarea>' +
              '<div class="q"><div class="iv-step"><button class="e-dec" data-i="' + i + '" aria-label="One less">−</button><label for="eq' + i + '" style="position:absolute;left:-9999px">Quantity</label>' +
              '<input id="eq' + i + '" class="num" inputmode="decimal" data-i="' + i + '" data-k="qty" value="' + esc(l.qty) + '"><button class="e-inc" data-i="' + i + '" aria-label="One more">+</button></div>' +
              '<span class="iv-sub" style="font-size:14px">×</span><div class="iv-money"><span>£</span><label for="ep' + i + '" style="position:absolute;left:-9999px">Price each before VAT</label>' +
              '<input id="ep' + i + '" class="num" inputmode="decimal" data-i="' + i + '" data-k="price" value="' + esc(l.price) + '"></div></div></div>';
          }).join("") +
          '<button class="iv-add e-add">+ Add a line</button><p class="iv-sub" style="margin:0;font-size:12.5px;line-height:1.5">Prices are before VAT. QuickBooks works out the VAT using this invoice’s VAT code.</p></div>' +
          '<p class="iv-err" hidden></p></div>' +
          '<div class="iv-foot"><div style="flex:1;display:flex;flex-direction:column;gap:1px"><span class="k">Total</span><span class="v num e-ftotal">' + money(t.total) + '</span></div><button class="iv-btn e-save">Save to QuickBooks</button></div>';
        wireEdit();
        if (focusSel) { var fe = ov.querySelector(focusSel); if (fe) fe.focus(); }
      }
      function live() {
        var t = totals();
        ov.querySelector(".e-total").textContent = money(t.total);
        ov.querySelector(".e-ftotal").textContent = money(t.total);
        ov.querySelector(".e-break").textContent = money(t.sub) + (vatRate ? " + VAT " + money(t.vat) : "");
        lines.forEach(function (l, i) { var x = ov.querySelector('[data-lt="' + i + '"]'); if (x) x.textContent = money((Number(l.qty) || 0) * (Number(String(l.price).replace(/[£,\s]/g, "")) || 0)); });
      }
      function wireEdit() {
        ov.querySelector(".e-cancel").onclick = view;
        Array.prototype.forEach.call(ov.querySelectorAll("[data-f]"), function (x) { x.oninput = function () { f[x.getAttribute("data-f")] = x.value; }; });
        Array.prototype.forEach.call(ov.querySelectorAll("[data-k]"), function (x) { x.oninput = function () { lines[+x.getAttribute("data-i")][x.getAttribute("data-k")] = x.value; live(); }; });
        Array.prototype.forEach.call(ov.querySelectorAll(".e-inc,.e-dec"), function (b) {
          b.onclick = function () { var l = lines[+b.getAttribute("data-i")]; l.qty = Math.max(0, (Number(l.qty) || 0) + (b.classList.contains("e-inc") ? 1 : -1)); ov.querySelector("#eq" + b.getAttribute("data-i")).value = l.qty; live(); };
        });
        Array.prototype.forEach.call(ov.querySelectorAll(".e-rm"), function (b) { b.onclick = function () { var sc = ov.querySelector(".iv-body").scrollTop; lines.splice(+b.getAttribute("data-i"), 1); draw(); ov.querySelector(".iv-body").scrollTop = sc; }; });
        ov.querySelector(".e-add").onclick = function () { var sc = ov.querySelector(".iv-body").scrollTop; lines.push({ desc: "", qty: 1, price: "" }); draw("#ed" + (lines.length - 1)); ov.querySelector(".iv-body").scrollTop = sc + 200; };
        ov.querySelector(".e-save").onclick = function () {
          var b = this, e = ov.querySelector(".iv-err"); b.disabled = true; b.textContent = "Saving…"; e.hidden = true;
          admin({ action: "invoice-update", id: inv.id, date: f.date, due: f.due, email: f.email, memo: f.memo,
            lines: lines.map(function (l) { return { desc: l.desc, qty: l.qty, price: l.descOnly ? null : String(l.price).replace(/[£,\s]/g, ""), descOnly: l.descOnly }; }) })
            .then(function () { refresh(true); })
            .catch(function (x) { e.textContent = x.message; e.hidden = false; b.disabled = false; b.textContent = "Save to QuickBooks"; });
        };
      }
      draw();
    }

    // ----- record / change a payment (bottom sheet) -----
    function payment(p) {
      var method = p ? p.methodId : L.defaultMethodId, acc = p ? p.accountId : (L.defaultAccountId || (L.banks[0] && L.banks[0].id));
      var sh = document.createElement("div"); sh.className = "iv-sh";
      var many = L.methods.length > 6;
      sh.innerHTML = '<div class="in" role="dialog" aria-label="' + (p ? "Payment" : "Record a payment") + '"><span class="grab"></span>' +
        '<div class="hd"><b>' + (p ? "Payment" : "Record a payment") + '</b><span>Invoice ' + esc(inv.number) + '</span></div>' +
        (p ? '<div style="display:flex;flex-direction:column;gap:4px"><span class="lb">Amount received</span><span class="iv-big num" style="font-size:28px">' + money(p.amount) + '</span>' +
          '<span class="iv-sub" style="font-size:12.5px">To change the amount, delete this payment and record it again.' + (p.sharedWithOthers ? " It also pays other invoices." : "") + '</span></div>'
          : '<div style="display:flex;flex-direction:column;gap:6px"><label class="lb" for="p-amt">Amount received</label><div class="iv-amt num"><span>£</span><input id="p-amt" inputmode="decimal" value="' + inv.balance.toFixed(2) + '"></div>' +
          '<span class="iv-sub p-help" style="font-size:12.5px"></span></div>') +
        '<div style="display:flex;flex-direction:column;gap:6px"><span class="lb">How they paid</span>' +
        (many ? '<select class="p-msel" aria-label="Payment method" style="height:46px;border-radius:12px;border:1px solid #E3DED3;padding:0 12px;font:500 15px \'Instrument Sans\',sans-serif">' +
          '<option value="">Not set</option>' + L.methods.map(function (m) { return '<option value="' + esc(m.id) + '"' + (String(m.id) === String(method) ? " selected" : "") + '>' + esc(m.name) + '</option>'; }).join("") + '</select>'
          : '<div class="iv-seg">' + L.methods.map(function (m) { return '<button type="button" data-m="' + esc(m.id) + '"' + (String(m.id) === String(method) ? ' class="on"' : "") + '>' + esc(m.name) + '</button>'; }).join("") + '</div>') + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px"><span class="lb">Paid into</span>' + (L.banks.length ? L.banks.map(function (a) {
          return '<button type="button" class="iv-acc' + (String(a.id) === String(acc) ? " on" : "") + '" data-a="' + esc(a.id) + '"><span class="rd"></span><span class="m"><span style="font-weight:600">' + esc(a.name) + '</span>' +
            (a.number ? '<span>··' + esc(a.number) + '</span>' : "") + '</span><span class="b num">' + money(a.balance) + '</span></button>';
        }).join("") : '<span class="iv-sub">No bank accounts yet — add one under Finance → Bank accounts.</span>') + '</div>' +
        '<div class="two"><div style="flex:1;display:flex;flex-direction:column;gap:6px"><label class="lb" for="p-date">Date</label><input id="p-date" type="date" value="' + esc(p ? p.date : today()) + '"></div>' +
        '<div style="flex:1;display:flex;flex-direction:column;gap:6px"><label class="lb" for="p-ref">Reference</label><input id="p-ref" placeholder="Bank ref" value="' + esc(p ? p.ref : "") + '"></div></div>' +
        '<p class="iv-err" hidden></p><button class="go p-go"></button>' + (p ? '<button class="del p-del">Delete this payment</button>' : "") + '<button class="cx">Cancel</button></div>';
      document.body.appendChild(sh);
      function q(s) { return sh.querySelector(s); }
      function err(m) { var e = q(".iv-err"); e.textContent = m; e.hidden = !m; }
      function amt() { return p ? p.amount : parseFloat(String(q("#p-amt").value).replace(/[£,\s]/g, "")) || 0; }
      function label() {
        if (p) { q(".p-go").textContent = "Save changes"; return; }
        var a = amt(), left = Math.round((inv.balance - a) * 100) / 100;
        q(".p-help").textContent = a <= 0 ? "Enter the amount received" : left <= 0.004 ? (left < -0.004 ? "That’s more than the " + money(inv.balance) + " left to pay" : "Pays the invoice in full") : "Leaves " + money(left) + " to pay";
        q(".p-go").textContent = "Record " + money(a);
        q(".p-go").disabled = !(a > 0) || left < -0.004;
      }
      label();
      if (!p) q("#p-amt").oninput = label;
      sh.onclick = function (e) { if (e.target === sh) sh.remove(); };
      q(".cx").onclick = function () { sh.remove(); };
      Array.prototype.forEach.call(sh.querySelectorAll("[data-m]"), function (b) {
        b.onclick = function () { method = b.classList.contains("on") ? "" : b.getAttribute("data-m"); Array.prototype.forEach.call(sh.querySelectorAll("[data-m]"), function (x) { x.classList.toggle("on", x.getAttribute("data-m") === method); }); };
      });
      if (q(".p-msel")) q(".p-msel").onchange = function () { method = this.value; };
      Array.prototype.forEach.call(sh.querySelectorAll("[data-a]"), function (b) {
        b.onclick = function () { acc = b.getAttribute("data-a"); Array.prototype.forEach.call(sh.querySelectorAll("[data-a]"), function (x) { x.classList.toggle("on", x === b); }); };
      });
      q(".p-go").onclick = function () {
        var b = this; b.disabled = true; var t = b.textContent; b.textContent = "Saving…"; err("");
        var body = p ? { action: "payment-update", paymentId: p.id } : { action: "payment-record", invoiceId: inv.id, amount: amt() };
        body.date = q("#p-date").value; body.methodId = method || ""; body.accountId = acc || ""; body.ref = q("#p-ref").value;
        admin(body).then(function () { sh.remove(); refresh(true); }).catch(function (e) { err(e.message); b.disabled = false; b.textContent = t; });
      };
      if (q(".p-del")) q(".p-del").onclick = function () {
        if (!confirm(p.sharedWithOthers ? "This payment also covers other invoices — deleting it removes it from all of them. Continue?" : "Delete this payment? The invoice will show as unpaid again.")) return;
        admin({ action: "payment-delete", paymentId: p.id }).then(function () { sh.remove(); refresh(true); }).catch(function (e) { err(e.message); });
      };
    }

    refresh(false);
  }

  // ---------- invoice chasers: suggested at 7 / 14 / 30 days overdue, sent only when an owner approves ----------
  function chaseBanner() {
    var C = state.chase;
    if (!C) return "";
    if (!C.due.length) return "";
    return '<button class="fin-chasebar"><span><strong>' + C.due.length + ' invoice' + (C.due.length === 1 ? "" : "s") + ' ready to chase</strong>' +
      '<span class="m">Nothing is sent until you approve it</span></span><span class="go">Review</span></button>';
  }
  function loadChase(el) {
    state.chaseLoading = true;
    admin({ action: "chase-list" }).then(function (r) { state.chase = r; })
      .catch(function () { state.chase = null; })
      .then(function () { state.chaseLoading = false; var b = el.querySelector(".fin-chase"); if (b) { b.innerHTML = chaseBanner(); wireChase(el); } });
  }
  function wireChase(el) {
    var b = el.querySelector(".fin-chasebar");
    if (b) b.onclick = function () { chaseSheet(el); };
  }
  function chaseSheet(el) {
    var ov = sheet("Chase overdue invoices");
    function refresh() {
      ov.body.innerHTML = '<p class="hint">Loading…</p>';
      admin({ action: "chase-list" }).then(function (r) { state.chase = r; draw(); var b = el.querySelector(".fin-chase"); if (b) { b.innerHTML = chaseBanner(); wireChase(el); } })
        .catch(function (e) { ov.body.innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
    }
    function draw() {
      var C = state.chase;
      var h = "";
      if (!C.emailReady) {
        h += '<div class="card"><h3 style="margin:0 0 4px">Connect your email first</h3><p class="hint" style="margin-top:0">Chasers send from your One.com mailbox. In Supabase open Edge Functions → Secrets and add:</p>' +
          '<p class="m" style="line-height:1.7"><code>SMTP_USER</code> — the address to send from, e.g. accounts@renowize.co.uk<br><code>SMTP_PASS</code> — that mailbox’s password</p>' +
          '<p class="hint">Then come back and tap Refresh. You can review the drafts below in the meantime.</p><div class="btnrow"><button class="btn ghost small c-refresh">Refresh</button></div></div>';
      } else {
        h += '<p class="hint" style="margin-top:0">Sending from ' + esc(C.from) + ' with the invoice PDF attached. <a href="#" class="c-test">Send me a test email</a></p>';
      }
      if (!C.due.length) h += '<div class="card"><p class="hint" style="margin:0">Nothing to chase right now. Overdue invoices appear here at 7, 14 and 30 days past due.</p></div>';
      h += C.due.map(function (x, i) {
        return '<div class="card c-item" data-i="' + i + '"><div style="display:flex;justify-content:space-between;gap:10px"><div><div class="t">' + esc(x.customer) + '</div>' +
          '<div class="m">Invoice ' + esc(x.number) + ' · ' + gbp(x.balance) + ' · ' + x.daysLate + ' days overdue</div>' +
          '<span class="due" style="background:#FFF1D6;color:#8A5A00">' + esc(x.stageLabel) + '</span>' +
          (x.history.length ? '<div class="m">Previously: ' + x.history.map(function (hh) { return (hh.action === "sent" ? "sent " : "skipped ") + d(hh.at); }).join(", ") + '</div>' : "") +
          '</div></div>' +
          '<label>To</label><input type="email" class="c-to" value="' + esc(x.email) + '" placeholder="customer@example.com">' +
          '<label>Subject</label><input class="c-subj" value="' + esc(x.draft.subject) + '">' +
          '<label>Message</label><textarea class="c-body" rows="9">' + esc(x.draft.body) + '</textarea>' +
          '<label style="display:flex;align-items:center;gap:8px;margin-top:10px"><input type="checkbox" class="c-pdf" checked style="width:20px;height:20px;accent-color:#1E3A5C"> Attach the invoice PDF</label>' +
          '<div class="fin-err" hidden></div>' +
          '<div class="btnrow" style="margin-top:12px"><button class="btn primary c-send"' + (C.emailReady ? "" : " disabled") + '>Send chaser</button><button class="btn ghost c-skip">Not this time</button></div>' +
          '<button class="fin-link c-pause" style="margin-top:6px">Don’t chase ' + esc(x.customer) + ' (pause)</button></div>';
      }).join("");
      var paused = (C.waiting || []).filter(function (w) { return w.paused; });
      if (paused.length) h += '<div class="card"><h3 style="margin:0 0 6px">Paused</h3>' + paused.map(function (w) {
        return '<div class="fin-row"><div><div class="t">' + esc(w.customer) + '</div><div class="m">Invoice ' + esc(w.number) + ' · ' + w.daysLate + ' days overdue</div></div>' +
          '<button class="fin-link c-resume" data-c="' + esc(w.customerId) + '">Resume</button></div>';
      }).join("") + '</div>';
      ov.body.innerHTML = h;
      var rb = ov.body.querySelector(".c-refresh"); if (rb) rb.onclick = refresh;
      var tb = ov.body.querySelector(".c-test");
      if (tb) tb.onclick = function (e) {
        e.preventDefault(); tb.textContent = "Sending…";
        admin({ action: "smtp-test" }).then(function (r) { tb.textContent = "Test sent to " + r.to; }).catch(function (x) { tb.textContent = "Failed: " + x.message; });
      };
      Array.prototype.forEach.call(ov.body.querySelectorAll(".c-item"), function (card) {
        var x = C.due[+card.getAttribute("data-i")];
        function err(m) { var e = card.querySelector(".fin-err"); e.textContent = m; e.hidden = !m; }
        card.querySelector(".c-send").onclick = function () {
          var b = this, to = card.querySelector(".c-to").value; b.disabled = true; b.textContent = "Sending…"; err("");
          admin({ action: "chase-send", invoiceId: x.id, stage: x.stage, to: to, subject: card.querySelector(".c-subj").value,
            body: card.querySelector(".c-body").value, attach: card.querySelector(".c-pdf").checked })
            .then(function () { card.innerHTML = '<p class="hint" style="margin:0">Sent to ' + esc(card.querySelector ? x.email : "") + ' — ' + esc(x.customer) + ', invoice ' + esc(x.number) + '.</p>'; refreshSoon(); })
            .catch(function (e) { err(e.message); b.disabled = false; b.textContent = "Send chaser"; });
        };
        card.querySelector(".c-skip").onclick = function () {
          admin({ action: "chase-skip", invoiceId: x.id, stage: x.stage }).then(refresh).catch(function (e) { err(e.message); });
        };
        card.querySelector(".c-pause").onclick = function () {
          if (!confirm("Stop suggesting chasers for " + x.customer + "? You can resume them here.")) return;
          admin({ action: "chase-pause", customerId: x.customerId, paused: true }).then(refresh).catch(function (e) { err(e.message); });
        };
      });
      Array.prototype.forEach.call(ov.body.querySelectorAll(".c-resume"), function (b) {
        b.onclick = function () { admin({ action: "chase-pause", customerId: b.getAttribute("data-c"), paused: false }).then(refresh); };
      });
    }
    var t = null;
    function refreshSoon() { clearTimeout(t); t = setTimeout(refresh, 1500); }
    refresh();
  }

  function banks(el) {
    var ov = sheet("Bank accounts");
    function refresh() {
      ov.body.innerHTML = '<p class="hint">Loading…</p>';
      admin({ action: "lists" }).then(draw).catch(function (e) { ov.body.innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
    }
    function draw(L) {
      ov.body.innerHTML =
        '<div class="card"><h3 style="margin:0 0 4px">Where payments go</h3><p class="hint" style="margin-top:0">Pick the account payments go into by default when you record them in the app. You can still choose a different one each time.</p>' +
        (L.banks.length ? L.banks.map(function (a) {
          return '<label class="fin-row" style="cursor:pointer;align-items:center"><span style="display:flex;gap:10px;align-items:center"><input type="radio" name="defacc" value="' + esc(a.id) + '"' +
            (String(L.defaultAccountId) === String(a.id) ? " checked" : "") + ' style="width:20px;height:20px;accent-color:#1E3A5C">' +
            '<span><span class="t">' + esc(a.name) + '</span>' + (a.number ? '<span class="m"> ··' + esc(a.number) + '</span>' : "") + '</span></span><span class="a">' + gbp(a.balance) + '</span></label>';
        }).join("") : '<p class="hint">No bank accounts in QuickBooks yet.</p>') +
        '<label style="margin-top:14px">Default payment method</label><select class="b-method">' + opts(L.methods, L.defaultMethodId, "— None —") + '</select></div>' +
        '<div class="card"><h3 style="margin:0 0 4px">Add a bank account</h3><p class="hint" style="margin-top:0">Adds it to QuickBooks so payments can be assigned to it.</p>' +
        '<label>Name</label><input class="b-name" placeholder="e.g. Starling business account">' +
        '<label>Last 4 digits of the account number (optional)</label><input class="b-num" inputmode="numeric" maxlength="4">' +
        '<div class="fin-err" hidden></div><div class="btnrow"><button class="btn primary b-add">Add account</button></div></div>' +
        '<div class="card"><h3 style="margin:0 0 4px">Live bank feed</h3><p class="hint" style="margin:0">QuickBooks only lets you connect the bank itself (so transactions flow in automatically) from inside QuickBooks, for security. In QuickBooks go to Transactions → Bank transactions → Link account, and pick the matching account above. Once linked, payments you record here are matched against the bank feed.</p></div>';
      Array.prototype.forEach.call(ov.body.querySelectorAll("input[name=defacc]"), function (r) {
        r.onchange = function () { admin({ action: "defaults", accountId: r.value }).catch(function (e) { alert(e.message); }); };
      });
      ov.body.querySelector(".b-method").onchange = function () { admin({ action: "defaults", methodId: this.value }).catch(function (e) { alert(e.message); }); };
      ov.body.querySelector(".b-add").onclick = function () {
        var btn = this, x = ov.body.querySelector(".fin-err"); x.hidden = true; btn.disabled = true;
        admin({ action: "bank-add", name: ov.body.querySelector(".b-name").value, number: ov.body.querySelector(".b-num").value })
          .then(refresh).catch(function (e) { x.textContent = e.message; x.hidden = false; btn.disabled = false; });
      };
    }
    refresh();
  }

  function scan() {
    var els = document.querySelectorAll(".rz-finance:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); state.tab = "outstanding"; state.all = null; state.jobsHtml = null; state.chase = null; load(els[i]); }
  }
  addCss();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
