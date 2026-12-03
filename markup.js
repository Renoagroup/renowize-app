/* Renowize field app — materials markup (v1)
   Materials go in at cost (0%). Cagkan and Muzaffer set the markup per line, either as a % or as the sell price each —
   change one and the other follows. Saved on the server ("markup" function), which refuses anyone else; saving ticks
   off that job's "Add markup – receipt" to-dos. Shows as a card on the job (hidden for everyone else) and opens from
   the receipt to-dos. */
(function () {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function gbp(n) { return "£" + (Number(n) || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function pct(n) { var v = Math.round((Number(n) || 0) * 100) / 100; return String(v); }
  function r2(n) { return Math.round(n * 100) / 100; }

  var css =
    ".mk-row{padding:12px 0;border-top:1px solid #E7E1D5}.mk-row:first-of-type{border-top:0}" +
    ".mk-name{font-weight:600;color:#1E3A5C}.mk-sub{font-size:.8rem;color:#5C6E81;margin-top:2px}" +
    ".mk-need{display:inline-block;margin-left:6px;font-size:.72rem;font-weight:600;color:#8A5A00;background:#F6EDD9;border-radius:6px;padding:1px 6px}" +
    ".mk-in{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}" +
    ".mk-in label{margin:0 0 4px;font-size:.78rem}.mk-in input{width:100%;box-sizing:border-box}" +
    ".mk-tot{display:flex;justify-content:space-between;font-size:.82rem;color:#5C6E81;margin-top:6px}" +
    ".mk-bad input{border-color:#B3261E !important}.mk-err{color:#B3261E;font-size:.8rem;margin-top:4px}" +
    ".mk-all{display:flex;gap:8px;align-items:flex-end;margin:6px 0 4px}.mk-all>div{flex:1}" +
    ".mk-sum{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #E7E1D5;font-size:.9rem}" +
    ".mk-sum:first-of-type{border-top:0}.mk-sum .r{text-align:right;white-space:nowrap}" +
    ".mk-ov .overlaycard{max-height:88vh;overflow-y:auto}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function call(uid, body) {
    var token = window.__rzToken && window.__rzToken(uid);
    if (!token) return Promise.reject(new Error("relogin"));
    body.token = token;
    return window.__rzInvoke("markup", body).then(function (r) {
      if (!r || !r.success) {
        var e = new Error((r && r.relogin) ? "relogin" : (r && r.error) || "Couldn't load the markup.");
        if (r && r.forbidden) e.forbidden = true;
        throw e;
      }
      return r;
    });
  }

  // ---------- the editor (overlay) ----------
  function editor(ref, uid, onSaved) {
    var ov = document.createElement("div"); ov.className = "overlay mk-ov";
    ov.innerHTML = '<div class="overlaycard"><h3 style="margin-top:0">Markup · ' + esc(ref) + '</h3><p class="hint">Loading…</p></div>';
    document.body.appendChild(ov);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    function close() { ov.remove(); document.body.style.overflow = prev; }
    ov.onclick = function (e) { if (e.target === ov) close(); };

    call(uid, { action: "get", ref: ref }).then(function (r) {
      var mats = r.materials || [];
      var card = ov.querySelector(".overlaycard");
      if (!mats.length) {
        card.innerHTML = '<h3 style="margin-top:0">Markup · ' + esc(ref) + '</h3><p class="hint">No materials on this job yet. ' +
          'If a receipt was just added, Wiz may still be reading it — try again in a moment.</p>' +
          '<div class="btnrow"><button class="btn ghost mk-close">Close</button></div>';
        card.querySelector(".mk-close").onclick = close;
        return;
      }
      var state = mats.map(function (m) { return { id: m.id, cost: m.unitCost, qty: m.qty, mk: m.markup, orig: m.markup }; });
      var anyQuoted = mats.some(function (m) { return m.quoted; });
      card.innerHTML = '<h3 style="margin-top:0">Markup · ' + esc(ref) + '</h3>' +
        '<p class="hint" style="margin-top:0">' + esc(r.title || "") + '</p>' +
        '<div class="mk-all"><div><label>Same markup on every line</label><input class="mk-allv" inputMode="decimal" placeholder="e.g. 20"></div>' +
        '<button class="btn ghost small mk-allb">Apply %</button></div>' +
        mats.map(function (m, i) {
          return '<div class="mk-row" data-i="' + i + '"><div class="mk-name">' + esc(m.item) + (m.markup ? "" : '<span class="mk-need">No markup yet</span>') + '</div>' +
            '<div class="mk-sub">' + esc(m.supplier) + ' · ' + m.qty + ' × ' + gbp(m.unitCost) + ' cost' + (m.quoted ? ' · already on the quote' : '') + '</div>' +
            '<div class="mk-in"><div><label>Markup %</label><input class="mk-p" inputMode="decimal" value="' + pct(m.markup) + '"></div>' +
            '<div><label>Sell price £ each</label><input class="mk-s" inputMode="decimal" value="' + m.sell.toFixed(2) + '"' + (m.unitCost > 0 ? "" : " disabled") + '></div></div>' +
            '<div class="mk-tot"><span>Line sell total</span><span class="mk-lt"></span></div><div class="mk-err" hidden></div></div>';
        }).join("") +
        '<div class="totals"><div><span>Cost</span><span class="mk-c"></span></div><div><span>Sell (with markup)</span><span class="mk-sv"></span></div>' +
        '<div class="grand"><span>Margin on materials</span><span class="mk-m"></span></div></div>' +
        (anyQuoted ? '<p class="hint">Lines marked “already on the quote” were added to the quote at their old price — update that quote line too if you change them.</p>' : "") +
        '<div class="mk-err mk-gerr" hidden></div>' +
        '<div class="btnrow"><button class="btn ghost mk-close">Cancel</button><button class="btn primary mk-save">Save markup</button></div>';

      function rowEl(i) { return card.querySelector('.mk-row[data-i="' + i + '"]'); }
      function totals() {
        var c = 0, s = 0;
        state.forEach(function (x, i) {
          var sell = x.cost * (1 + (Number(x.mk) || 0) / 100);
          c += x.qty * x.cost; s += x.qty * sell;
          rowEl(i).querySelector(".mk-lt").textContent = gbp(x.qty * sell);
        });
        card.querySelector(".mk-c").textContent = gbp(c);
        card.querySelector(".mk-sv").textContent = gbp(s);
        card.querySelector(".mk-m").textContent = gbp(s - c);
      }
      function bad(i, msg) {
        var row = rowEl(i), e = row.querySelector(".mk-err");
        row.classList.toggle("mk-bad", !!msg); e.hidden = !msg; e.textContent = msg || "";
        state[i].bad = !!msg;
      }
      state.forEach(function (x, i) {
        var row = rowEl(i), p = row.querySelector(".mk-p"), s = row.querySelector(".mk-s");
        p.oninput = function () {
          var v = p.value.trim() === "" ? 0 : Number(p.value);
          if (!isFinite(v) || v < 0 || v > 1000) { bad(i, "Enter a markup between 0 and 1000%."); return; }
          bad(i, ""); x.mk = v; s.value = r2(x.cost * (1 + v / 100)).toFixed(2); totals();
        };
        s.oninput = function () {
          var v = Number(s.value);
          if (!isFinite(v) || s.value.trim() === "") { bad(i, "Enter a sell price."); return; }
          if (v < x.cost) { bad(i, "Sell price is below the cost (" + gbp(x.cost) + ")."); return; }
          bad(i, ""); x.mk = Math.round((v / x.cost - 1) * 100 * 10000) / 10000; p.value = pct(x.mk); totals();
        };
      });
      card.querySelector(".mk-allb").onclick = function () {
        var v = Number(card.querySelector(".mk-allv").value);
        if (!isFinite(v) || v < 0 || v > 1000 || card.querySelector(".mk-allv").value.trim() === "") return;
        state.forEach(function (x, i) { var p = rowEl(i).querySelector(".mk-p"); p.value = pct(v); p.oninput(); });
      };
      card.querySelector(".mk-close").onclick = close;
      card.querySelector(".mk-save").onclick = function () {
        var b = this, g = card.querySelector(".mk-gerr");
        if (state.some(function (x) { return x.bad; })) { g.textContent = "Fix the lines in red first."; g.hidden = false; return; }
        b.disabled = true; g.hidden = true;
        call(uid, { action: "save", ref: ref, changes: state.map(function (x) { return { id: x.id, markup: Number(x.mk) || 0 }; }) })
          .then(function (res) {
            close();
            if (onSaved) onSaved(res);
            if (window.__rzOpenJob && document.querySelector('.jobhero[data-ref="' + ref + '"]')) window.__rzOpenJob(ref);
          })
          .catch(function (e) { g.textContent = e.message === "relogin" ? "Sign out and back in with your PIN, then try again." : e.message; g.hidden = false; b.disabled = false; });
      };
      totals();
    }).catch(function (e) {
      var card = ov.querySelector(".overlaycard");
      card.innerHTML = '<h3 style="margin-top:0">Markup</h3><p class="hint">' +
        esc(e.message === "relogin" ? "Sign out and back in with your PIN once to unlock this on this phone." : e.message) + '</p>' +
        '<div class="btnrow"><button class="btn ghost mk-close">Close</button></div>';
      card.querySelector(".mk-close").onclick = close;
    });
  }
  window.__rzMarkup = editor;

  // ---------- the card on the job (only Cagkan and Muzaffer see it) ----------
  function mount(el) {
    var ref = el.getAttribute("data-ref"), uid = el.getAttribute("data-uid");
    el.style.display = "none";
    call(uid, { action: "get", ref: ref }).then(function (r) {
      var mats = r.materials || [];
      if (!mats.length) return;
      var need = mats.filter(function (m) { return !m.markup; }).length;
      el.style.display = "";
      el.innerHTML = '<div class="row-top"><h3>Materials markup</h3>' + (need ? '<span class="mk-need">' + need + ' to price</span>' : "") + '</div>' +
        '<p class="hint" style="margin-top:2px">Only you and ' + (uid === "mug582c1ht4c" ? "Muzaffer" : "Cagkan") + ' can see and change this.</p>' +
        mats.map(function (m) {
          return '<div class="mk-sum"><span>' + esc(m.item) + '<span class="meta block">' + m.qty + ' × ' + gbp(m.unitCost) + ' cost</span></span>' +
            '<span class="r">' + (m.markup ? "+" + pct(m.markup) + "%" : '<span class="mk-need">0%</span>') + '<span class="meta block">' + gbp(m.sell) + ' each</span></span></div>';
        }).join("") +
        '<div class="btnrow"><button class="btn primary small mk-open">Edit markup</button></div>';
      el.querySelector(".mk-open").onclick = function () { editor(ref, uid); };
    }).catch(function () { el.style.display = "none"; });
  }

  function scan() {
    var els = document.querySelectorAll(".rz-markup:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); mount(els[i]); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
