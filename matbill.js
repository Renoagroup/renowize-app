/* Renowize field app — materials billing (v2)
   Each material on a job is either "our cost" (we absorb it) or "bill customer" (recharged on a materials invoice).
   Cagkan and Muzaffer classify the lines, then "Generate invoice" creates a materials-only invoice in QuickBooks
   for the bill-customer lines that are not on an invoice yet. Each invoiced line is stamped with its invoice
   number on the server ("matbill" function), so when more materials are added later, pressing Generate again
   only invoices the new ones. Shows as a card under "Materials markup" on the job (owners only).
   v2: tidier — long lists show the first few lines with "See all" underneath (this card, the markup card and the
   job's materials list), and the pop-ups use the app's own header, rows and totals. */
(function () {
  var KEEP = 3; // lines shown before "See all"
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function gbp(n) { return "£" + (Number(n) || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function sum(arr, k) { return Math.round(arr.reduce(function (s, x) { return s + (Number(x[k]) || 0); }, 0) * 100) / 100; }
  function day(ms) { return ms ? new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }

  var css =
    ".mb-sum{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--rz-line2,#E7E1D5);font-size:.9rem}" +
    ".mb-sum:first-of-type{border-top:0}.mb-sum .r{text-align:right;white-space:nowrap;font-weight:600;color:var(--rz-navy,#1E3A5C)}" +
    ".mb-pill{display:inline-block;margin-left:6px;font-size:.69rem;font-weight:700;border-radius:999px;padding:4px 10px;line-height:1.2;white-space:nowrap}" +
    ".mb-pill.need{color:#8A5A00;background:#F6EDD9}.mb-pill.due{color:#1E3A5C;background:#DCE6F1}.mb-pill.done{color:#1F6B3A;background:#DDF0E3}" +
    ".mb-sub{margin:16px 0 2px;font:700 .72rem 'Instrument Sans',system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--rz-muted,#5C6E81)}" +
    ".mb-inv{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 0;border-top:1px solid var(--rz-line2,#E7E1D5);font-size:.9rem}" +
    ".mb-inv:first-child{border-top:0}.mb-inv .acts{display:flex;gap:6px;flex-shrink:0}.mb-inv .btn.small{min-height:34px;padding:6px 12px;flex:0 0 auto}" +
    ".mb-row{padding:12px 0;border-top:1px solid var(--rz-line2,#E7E1D5)}.mb-row:first-child{border-top:0}" +
    ".mb-name{font-weight:600;color:var(--rz-navy,#1E3A5C)}.mb-meta{font-size:.82rem;color:var(--rz-muted,#5C6E81);margin-top:2px}" +
    ".mb-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}" +
    ".mb-seg button{min-height:40px;padding:8px 6px;border-radius:12px;border:1.5px solid #C9D3DE;background:#fff;color:var(--rz-navy,#1E3A5C);font:600 .84rem 'Instrument Sans',system-ui,sans-serif;cursor:pointer}" +
    ".mb-seg button.on{background:var(--rz-navy,#1E3A5C);border-color:var(--rz-navy,#1E3A5C);color:#fff}" +
    ".mb-line{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--rz-line2,#E7E1D5);font-size:.9rem}" +
    ".mb-line:first-child{border-top:0}.mb-line .r{white-space:nowrap;font-weight:600}" +
    ".mb-more{display:block;width:100%;border:0;background:none;padding:10px 0 2px;text-align:center;cursor:pointer;color:var(--rz-navy,#1E3A5C);font:600 .84rem 'Instrument Sans',system-ui,sans-serif}" +
    ".mb-hide{display:none !important}" +
    ".mb-err{color:#B3261E;font-size:.84rem;margin-top:8px}" +
    ".mb-done{text-align:center;padding:6px 0 2px}.mb-tick{width:52px;height:52px;border-radius:50%;background:#DDF0E3;color:#1F6B3A;display:flex;align-items:center;justify-content:center;margin:4px auto 12px}" +
    ".mb-done h3{margin:0 0 4px}.mb-done p{margin:0}" +
    ".mb-ov .overlaycard{max-height:88vh;overflow-y:auto}.mb-ov .row-top{margin-bottom:6px}.mb-ov .row-top h3{margin:0}" +
    /* the job's own materials list: first few lines, the rest behind "See all" */
    '[data-mbclip="1"]>.pline.mat~.pline.mat~.pline.mat~.pline.mat{display:none}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var TICK = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';

  function call(uid, body) {
    var token = window.__rzToken && window.__rzToken(uid);
    if (!token) return Promise.reject(new Error("relogin"));
    body.token = token;
    return window.__rzInvoke("matbill", body).then(function (r) {
      if (!r || !r.success) {
        var e = new Error((r && r.relogin) ? "relogin" : (r && r.error) || "Couldn't load materials billing.");
        if (r && r.forbidden) e.forbidden = true;
        throw e;
      }
      return r;
    });
  }
  function msg(e) { return e && e.message === "relogin" ? "Sign out and back in with your PIN, then try again." : (e && e.message) || "Something went wrong."; }
  function refreshJob(ref) {
    if (window.__rzOpenJob && document.querySelector('.jobhero[data-ref="' + ref + '"]')) window.__rzOpenJob(ref);
  }
  function head(title) {
    return '<div class="row-top"><h3>' + title + '</h3><button class="ph-x inline mb-x" aria-label="Close">×</button></div>';
  }
  function overlay(html) {
    var ov = document.createElement("div"); ov.className = "overlay mb-ov";
    ov.innerHTML = '<div class="overlaycard">' + html + "</div>";
    document.body.appendChild(ov);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    ov.close = function () { ov.remove(); document.body.style.overflow = prev; };
    ov.onclose = ov.close;
    ov.onclick = function (e) { if (e.target === ov || (e.target.closest && e.target.closest(".mb-x"))) ov.onclose(); };
    ov.card = ov.querySelector(".overlaycard");
    return ov;
  }
  // Show the first `keep` rows of a list; the rest sit behind a "See all N …" button underneath.
  function clip(box, rowSel, keep, noun) {
    var rows = box.querySelectorAll(rowSel);
    if (rows.length <= keep + 1 || box.querySelector(":scope > .mb-more")) return;
    var open = false, b = document.createElement("button");
    b.type = "button"; b.className = "mb-more";
    function paint() {
      for (var i = keep; i < rows.length; i++) rows[i].classList.toggle("mb-hide", !open);
      b.textContent = open ? "Show fewer" : "See all " + rows.length + " " + noun;
    }
    b.onclick = function () { open = !open; paint(); };
    rows[rows.length - 1].parentNode.insertBefore(b, rows[rows.length - 1].nextSibling);
    paint();
  }
  function pdf(btn, inv) {
    var label = btn.textContent; btn.disabled = true; btn.textContent = "…";
    window.__rzInvoke("qb", { action: "pdf", kind: "invoice", id: inv.id }).then(function (r) {
      if (!r || !r.success) throw new Error((r && r.error) || "Couldn't get the PDF.");
      var bin = atob(r.pdfBase64), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      var name = "Invoice_" + (inv.docNumber || inv.id) + ".pdf";
      var file = new File([u8], name, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: "Invoice " + (inv.docNumber || "") }).catch(function () {});
      var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    }).catch(function (e) { console.error(e); btn.title = msg(e); })
      .then(function () { btn.disabled = false; btn.textContent = label; });
  }

  // ---------- classify editor ----------
  function editor(ref, uid, data) {
    var mats = data.materials || [];
    var state = {}; mats.forEach(function (m) { state[m.id] = m.billing || ""; });
    var locked = mats.filter(function (m) { return m.invoiced; });
    var open = mats.filter(function (m) { return !m.invoiced; })
      .sort(function (a, b) { return (a.billing ? 1 : 0) - (b.billing ? 1 : 0); }); // unclassified first
    var todo = open.filter(function (m) { return !m.billing; }).length;
    var ov = overlay(head("Classify materials") +
      '<p class="hint" style="margin-top:0">Choose who pays for each material. “Bill customer” lines go on the next materials invoice' + (data.client ? " to " + esc(data.client) : "") + '.</p>' +
      (todo > 1 ? '<label>Set the ' + todo + ' unclassified lines to</label><div class="mb-seg" style="margin:0 0 6px"><button data-all="cost">Our cost</button><button data-all="recharge">Bill customer</button></div>' : "") +
      '<div class="mb-rows">' + open.map(function (m) {
        return '<div class="mb-row" data-id="' + esc(m.id) + '"><div class="mb-name">' + esc(m.item) + '</div>' +
          '<div class="mb-meta">' + m.qty + ' × ' + gbp(m.sell) + ' · ' + gbp(m.sellTotal) + (m.markup ? ' · cost ' + gbp(m.costTotal) : '') + '</div>' +
          '<div class="mb-seg"><button data-v="cost">Our cost</button><button data-v="recharge">Bill customer</button></div></div>';
      }).join("") + '</div>' +
      (!open.length ? '<p class="hint">Every material on this job is already on an invoice.</p>' : "") +
      (locked.length && open.length ? '<p class="hint">' + plural(locked.length, "line") + ' already invoiced — not shown.</p>' : "") +
      '<div class="mb-err" hidden></div>' +
      '<div class="btnrow"><button class="btn ghost mb-close">Cancel</button><button class="btn primary mb-save">Save</button></div>');
    var card = ov.card;
    function paint() {
      card.querySelectorAll(".mb-row").forEach(function (row) {
        var v = state[row.getAttribute("data-id")];
        row.querySelectorAll(".mb-seg button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-v") === v); });
      });
    }
    card.querySelectorAll(".mb-row").forEach(function (row) {
      var id = row.getAttribute("data-id");
      row.querySelectorAll(".mb-seg button").forEach(function (b) {
        b.onclick = function () { var v = b.getAttribute("data-v"); state[id] = state[id] === v ? "" : v; paint(); };
      });
    });
    card.querySelectorAll("[data-all]").forEach(function (b) {
      b.onclick = function () { open.forEach(function (m) { if (!state[m.id]) state[m.id] = b.getAttribute("data-all"); }); paint(); };
    });
    card.querySelector(".mb-close").onclick = ov.close;
    card.querySelector(".mb-save").onclick = function () {
      var b = this, g = card.querySelector(".mb-err");
      var changes = open.filter(function (m) { return (m.billing || "") !== state[m.id]; }).map(function (m) { return { id: m.id, billing: state[m.id] }; });
      if (!changes.length) { ov.close(); return; }
      b.disabled = true; g.hidden = true;
      call(uid, { action: "classify", ref: ref, changes: changes })
        .then(function () { ov.close(); refreshJob(ref); })
        .catch(function (e) { g.textContent = msg(e); g.hidden = false; b.disabled = false; });
    };
    paint();
  }

  // ---------- generate invoice ----------
  function generate(ref, uid, data) {
    var due = (data.materials || []).filter(function (m) { return m.billing === "recharge" && !m.invoiced; });
    if (!due.length) return;
    var net = sum(due, "sellTotal"), vat = data.vat ? Math.round(net * 20) / 100 : 0;
    var ov = overlay(head("Materials invoice") +
      '<p class="hint" style="margin-top:0">A new invoice in QuickBooks for <b>' + esc(data.client || "the job’s client") + '</b>. Materials already invoiced are left out.</p>' +
      '<div class="mb-lines">' + due.map(function (m) {
        return '<div class="mb-line"><span>' + esc(m.item) + '<span class="meta block">' + m.qty + ' × ' + gbp(m.sell) + '</span></span><span class="r">' + gbp(m.sellTotal) + '</span></div>';
      }).join("") + '</div>' +
      '<div class="totals"><div><span>Subtotal · ' + plural(due.length, "line") + '</span><span>' + gbp(net) + '</span></div>' +
      (data.vat ? '<div><span>VAT (20%)</span><span>' + gbp(vat) + '</span></div>' : '<div><span>VAT</span><span>None on this job</span></div>') +
      '<div class="grand"><span>Total</span><span>' + gbp(net + vat) + '</span></div></div>' +
      '<div class="mb-err" hidden></div>' +
      '<div class="btnrow"><button class="btn ghost mb-close">Cancel</button><button class="btn primary mb-go">Create invoice</button></div>');
    var card = ov.card;
    clip(card.querySelector(".mb-lines"), ".mb-line", KEEP, "lines");
    card.querySelector(".mb-close").onclick = ov.close;
    card.querySelector(".mb-go").onclick = function () {
      var b = this, g = card.querySelector(".mb-err");
      b.disabled = true; b.textContent = "Creating…"; g.hidden = true;
      call(uid, { action: "invoice", ref: ref, ids: due.map(function (m) { return m.id; }) })
        .then(function (r) {
          var inv = r.invoice || {};
          var done = function () { ov.close(); refreshJob(ref); };
          ov.onclose = done;
          card.innerHTML = '<div class="mb-done"><div class="mb-tick">' + TICK + '</div><h3>Invoice ' + esc(inv.docNumber || "") + ' created</h3>' +
            '<p class="hint">' + plural(inv.count || 0, "material line") + ' · ' + gbp(inv.total) + (data.vat ? " + VAT" : "") + ' · now in QuickBooks</p></div>' +
            '<p class="hint" style="text-align:center">These lines are marked as invoiced and won’t be picked up next time.</p>' +
            '<div class="btnrow"><button class="btn ghost mb-pdf">Share PDF</button><button class="btn primary mb-ok">Done</button></div>';
          card.querySelector(".mb-pdf").onclick = function () { pdf(this, inv); };
          card.querySelector(".mb-ok").onclick = done;
        })
        .catch(function (e) { g.textContent = msg(e); g.hidden = false; b.disabled = false; b.textContent = "Create invoice"; });
    };
  }

  // ---------- undo an invoice mark (only if the invoice was deleted in QuickBooks) ----------
  function unmark(ref, uid, inv) {
    var ov = overlay(head("Undo invoice " + esc(inv.docNumber || "")) +
      '<p class="hint" style="margin-top:0">Only do this if you deleted or voided this invoice in QuickBooks. Its ' + plural((inv.lines || []).length, "material line") + ' will go back to “to invoice”. The invoice itself is not deleted.</p>' +
      '<div class="mb-err" hidden></div>' +
      '<div class="btnrow"><button class="btn ghost mb-close">Cancel</button><button class="btn primary mb-go">Undo</button></div>');
    ov.card.querySelector(".mb-close").onclick = ov.close;
    ov.card.querySelector(".mb-go").onclick = function () {
      var b = this, g = ov.card.querySelector(".mb-err"); b.disabled = true; g.hidden = true;
      call(uid, { action: "unmark", ref: ref, invoiceId: inv.id })
        .then(function () { ov.close(); refreshJob(ref); })
        .catch(function (e) { g.textContent = msg(e); g.hidden = false; b.disabled = false; });
    };
  }

  // ---------- the card on the job ----------
  function render(el, ref, uid, data) {
    var mats = data.materials || [];
    if (!mats.length) { el.style.display = "none"; return; }
    var need = mats.filter(function (m) { return !m.billing && !m.invoiced; });
    var due = mats.filter(function (m) { return m.billing === "recharge" && !m.invoiced; });
    var ours = mats.filter(function (m) { return m.billing === "cost" && !m.invoiced; });
    var done = mats.filter(function (m) { return m.invoiced; });
    var invs = (data.invoices || []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var invoicedTotal = invs.length ? sum(invs, "total") : sum(done, "sellTotal");
    function row(label, n, amount) {
      return '<div class="mb-sum"><span>' + label + '<span class="meta block">' + plural(n, "line") + '</span></span><span class="r">' + gbp(amount) + '</span></div>';
    }
    el.style.display = "";
    el.innerHTML = '<div class="row-top"><h3>Materials billing</h3><span>' +
      (need.length ? '<span class="mb-pill need">' + need.length + ' to classify</span>' : "") +
      (due.length ? '<span class="mb-pill due">' + due.length + ' to invoice</span>' : (!need.length && done.length ? '<span class="mb-pill done">All invoiced</span>' : "")) + '</span></div>' +
      row("To invoice", due.length, sum(due, "sellTotal")) +
      row("Invoiced", done.length, invoicedTotal) +
      (ours.length ? row("Our cost", ours.length, sum(ours, "costTotal")) : "") +
      (need.length ? row("Not classified", need.length, sum(need, "costTotal")) : "") +
      (invs.length ? '<div class="mb-sub">Materials invoices</div><div class="mb-invs">' + invs.map(function (v, i) {
        return '<div class="mb-inv"><span>' + esc(v.docNumber || v.id) + '<span class="meta block">' + day(v.at) + ' · ' + gbp(v.total) + (v.vat ? " + VAT" : "") + '</span></span>' +
          '<span class="acts"><button class="btn ghost small" data-pdf="' + i + '">PDF</button><button class="btn ghost small" data-undo="' + i + '">Undo</button></span></div>';
      }).join("") + '</div>' : "") +
      '<div class="btnrow"><button class="btn ghost small mb-edit">Classify</button>' +
      '<button class="btn primary small mb-gen"' + (due.length ? "" : " disabled") + '>' + (due.length ? "Generate invoice" : "Nothing to invoice") + '</button></div>';
    var box = el.querySelector(".mb-invs"); if (box) clip(box, ".mb-inv", 2, "invoices");
    el.querySelector(".mb-edit").onclick = function () { editor(ref, uid, data); };
    el.querySelector(".mb-gen").onclick = function () { generate(ref, uid, data); };
    el.querySelectorAll("[data-pdf]").forEach(function (b) { b.onclick = function () { pdf(b, invs[Number(b.getAttribute("data-pdf"))]); }; });
    el.querySelectorAll("[data-undo]").forEach(function (b) { b.onclick = function () { unmark(ref, uid, invs[Number(b.getAttribute("data-undo"))]); }; });
  }

  function mount(anchor) {
    var ref = anchor.getAttribute("data-ref"), uid = anchor.getAttribute("data-uid");
    if (!ref || !uid) return;
    var el = document.createElement("div"); el.className = "card rz-matbill"; el.style.display = "none";
    el.__anchor = anchor;
    anchor.parentNode.insertBefore(el, anchor.nextSibling);
    call(uid, { action: "get", ref: ref }).then(function (r) { render(el, ref, uid, r); }).catch(function () { el.style.display = "none"; });
  }

  // The job's own materials list (drawn by the app): keep the first few lines, the rest behind "See all".
  function tidyMaterials() {
    var btns = document.querySelectorAll(".mb-more-app");
    for (var k = 0; k < btns.length; k++) {
      var p0 = btns[k].parentNode;
      if (!p0 || p0.querySelectorAll(":scope > .pline.mat").length <= KEEP + 1) { if (p0) p0.removeAttribute("data-mbclip"); btns[k].remove(); }
    }
    var rows = document.querySelectorAll(".pline.mat"), parents = [];
    for (var i = 0; i < rows.length; i++) if (parents.indexOf(rows[i].parentNode) < 0) parents.push(rows[i].parentNode);
    parents.forEach(function (p) {
      var mine = p.querySelectorAll(":scope > .pline.mat");
      if (mine.length <= KEEP + 1) return;
      var b = p.querySelector(":scope > .mb-more-app");
      if (!b) {
        b = document.createElement("button"); b.type = "button"; b.className = "mb-more mb-more-app";
        b.onclick = function () { p.setAttribute("data-mbclip", p.getAttribute("data-mbclip") === "1" ? "0" : "1"); tidyMaterials(); };
        p.setAttribute("data-mbclip", "1");
      }
      var last = mine[mine.length - 1];
      if (last.nextSibling !== b) p.insertBefore(b, last.nextSibling);
      var label = p.getAttribute("data-mbclip") === "1" ? "See all " + mine.length + " materials" : "Show fewer";
      if (b.textContent !== label) b.textContent = label;
    });
  }

  // The app renders a ".rz-markup" placeholder on the job for owners; this card sits right under it.
  function scan() {
    try {
      var cards = document.querySelectorAll(".rz-matbill");
      for (var j = 0; j < cards.length; j++) { if (!cards[j].__anchor || !document.contains(cards[j].__anchor)) cards[j].remove(); }
      var els = document.querySelectorAll(".rz-markup:not([data-mb])");
      for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-mb", "1"); mount(els[i]); }
      // the markup card lists every material — same "first few, see all" treatment
      var mk = document.querySelectorAll(".rz-markup");
      for (var m = 0; m < mk.length; m++) clip(mk[m], ":scope > .mk-sum", KEEP, "materials");
      tidyMaterials();
    } catch (e) { console.error("matbill:", e); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
