/* Renowize field app — job profitability (owners, v1)
   On each job (owners only): quoted value (ex VAT) against materials (cost price from the job's materials list)
   and labour (logged hours × each person's hourly rate), giving profit and margin.
   Finance → Jobs lists every job the same way, worst margin first. Worked out on the server ("team" function). */
(function () {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function gbp(n) { return (n < 0 ? "−£" : "£") + Math.abs(Number(n) || 0).toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 0 }); }
  function tone(m) { return m == null ? "#5C6E81" : m < 10 ? "#B3261E" : m < 25 ? "#8A5A00" : "#24603D"; }

  var css =
    ".rz-profit .pf-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}" +
    ".rz-profit .pf-k{font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;color:#5C6E81;font-weight:600}" +
    ".rz-profit .pf-v{font-family:'Archivo',sans-serif;font-size:1.15rem;font-weight:700;color:#1E3A5C;margin-top:2px}" +
    ".pf-bar{height:10px;border-radius:999px;background:#E7E1D5;overflow:hidden;display:flex;margin-top:12px}" +
    ".pf-bar span{display:block;height:100%}" +
    ".pf-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:.75rem;color:#5C6E81;margin-top:6px}" +
    ".pf-legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px;vertical-align:-1px}" +
    ".pf-row{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #E7E1D5}.pf-row:first-child{border-top:0}" +
    ".pf-row .t{font-weight:600;color:#1E3A5C}.pf-row .m{font-size:.8rem;color:#5C6E81;margin-top:2px}" +
    ".pf-row .a{text-align:right;font-weight:700;white-space:nowrap}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function call(body, uid) {
    var token = window.__rzToken && window.__rzToken(uid);
    if (!token) return Promise.reject(new Error("relogin"));
    body.token = token;
    return window.__rzInvoke("team", body).then(function (r) {
      if (!r || !r.success) throw new Error((r && r.relogin) ? "relogin" : (r && r.error) || "Couldn't work it out.");
      return r;
    });
  }

  function bar(j) {
    var base = Math.max(j.revenue, j.cost, 1);
    var mat = j.materials / base * 100, lab = j.labour / base * 100, pr = Math.max(0, j.profit) / base * 100;
    return '<div class="pf-bar"><span style="width:' + mat + '%;background:#C2693F"></span><span style="width:' + lab + '%;background:#1E3A5C"></span>' +
      '<span style="width:' + pr + '%;background:#5FA37A"></span></div>' +
      '<div class="pf-legend"><span><i style="background:#C2693F"></i>Materials</span><span><i style="background:#1E3A5C"></i>Labour</span><span><i style="background:#5FA37A"></i>Profit</span></div>';
  }

  function fillCard(el) {
    var ref = el.getAttribute("data-ref"), uid = el.getAttribute("data-uid");
    el.innerHTML = '<h3>Job profit</h3><p class="hint">Working it out…</p>';
    call({ action: "job-profit", ref: ref }, uid).then(function (r) {
      var j = r.jobs[0];
      if (!j) { el.innerHTML = '<h3>Job profit</h3><p class="hint">No figures yet.</p>'; return; }
      el.innerHTML = '<h3>Job profit</h3>' +
        '<div class="pf-grid"><div><div class="pf-k">Quoted (ex VAT)</div><div class="pf-v">' + gbp(j.revenue) + '</div></div>' +
        '<div><div class="pf-k">Profit</div><div class="pf-v" style="color:' + tone(j.margin) + '">' + gbp(j.profit) +
        (j.margin != null ? ' <span style="font-size:.85rem">(' + j.margin + '%)</span>' : "") + '</div></div>' +
        '<div><div class="pf-k">Materials</div><div class="pf-v">' + gbp(j.materials) + '</div></div>' +
        '<div><div class="pf-k">Labour · ' + j.hours + 'h</div><div class="pf-v">' + gbp(j.labour) + '</div></div></div>' +
        bar(j) +
        (j.unrated.length ? '<p class="hint" style="color:#8A5A00">No hourly rate set for ' + esc(j.unrated.join(", ")) + ' — their hours aren’t costed yet (Manage → Timesheets).</p>' : "") +
        '<p class="hint">Materials at cost from this job’s materials list; labour from logged hours × hourly rates.</p>';
    }).catch(function (e) {
      el.innerHTML = '<h3>Job profit</h3><p class="hint">' + (e.message === "relogin" ? "Sign out and back in with your PIN to see job profit." : esc(e.message)) + '</p>';
    });
  }

  // Finance → Jobs tab: finance.js asks for this list
  window.__rzProfitList = function (uid) {
    return call({ action: "job-profit" }, uid).then(function (r) {
      var jobs = r.jobs.slice().sort(function (a, b) { return (a.margin == null ? 999 : a.margin) - (b.margin == null ? 999 : b.margin); });
      var tot = jobs.reduce(function (s, j) { s.r += j.revenue; s.c += j.cost; return s; }, { r: 0, c: 0 });
      return '<div class="fin-row" style="border:0"><div><div class="t">All jobs</div><div class="m">' + jobs.length + ' jobs · ' + gbp(tot.r) + ' quoted · ' + gbp(tot.c) + ' costs</div></div>' +
        '<div class="a" style="color:' + tone(tot.r ? (tot.r - tot.c) / tot.r * 100 : null) + '">' + gbp(tot.r - tot.c) + '</div></div>' +
        jobs.map(function (j) {
          return '<div class="pf-row"><div><div class="t">' + esc(j.ref) + ' — ' + esc(j.title) + '</div><div class="m">' + esc(j.client) + (j.status ? " · " + esc(j.status) : "") +
            ' · materials ' + gbp(j.materials) + ' · labour ' + gbp(j.labour) + ' (' + j.hours + 'h)</div>' +
            (j.unrated.length ? '<div class="m" style="color:#8A5A00">Rate missing: ' + esc(j.unrated.join(", ")) + '</div>' : "") + '</div>' +
            '<div class="a" style="color:' + tone(j.margin) + '">' + gbp(j.profit) + '<div class="m">' + (j.margin != null ? j.margin + "%" : "no quote") + ' of ' + gbp(j.revenue) + '</div></div></div>';
        }).join("");
    });
  };

  function scan() {
    var els = document.querySelectorAll(".rz-profit:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); fillCard(els[i]); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
