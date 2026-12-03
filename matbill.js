/* Renowize field app — materials billing (v1)
   Each material on a job is either "our cost" (we absorb it) or "bill customer" (recharged on a materials invoice).
   Cagkan and Muzaffer classify the lines, then "Generate materials invoice" creates a materials-only invoice in
   QuickBooks for the bill-customer lines that are not on an invoice yet. Each invoiced line is stamped with its
   invoice number on the server ("matbill" function), so when more materials are added later, pressing Generate
   again only invoices the new ones. Shows as a card under "Materials markup" on the job (owners only). */
(function () {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function gbp(n) { return "£" + (Number(n) || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function sum(arr, k) { return Math.round(arr.reduce(function (s, x) { return s + (Number(x[k]) || 0); }, 0) * 100) / 100; }
  function day(ms) { return ms ? new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; }

  var css =
    ".mb-sum{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #E7E1D5;font-size:.9rem}" +
    ".mb-sum:first-of-type{border-top:0}.mb-sum .r{text-align:right;white-space:nowrap}" +
    ".mb-chip{display:inline-block;margin-left:6px;font-size:.72rem;font-weight:600;border-radius:6px;padding:1px 6px;white-space:nowrap}" +
    ".mb-chip.need{color:#8A5A00;background:#F6EDD9}.mb-chip.due{color:#1E3A5C;background:#DCE6F1}.mb-chip.done{color:#1F6B3A;background:#DDF0E3}" +
    ".mb-inv{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #E7E1D5;font-size:.88rem}" +
    ".mb-inv .acts{display:flex;gap:6px;flex-shrink:0}" +
    ".mb-row{padding:12px 0;border-top:1px solid #E7E1D5}.mb-row:first-of-type{border-top:0}" +
    ".mb-name{font-weight:600;color:#1E3A5C}.mb-sub{font-size:.8rem;color:#5C6E81;margin-top:2px}" +
    ".mb-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}" +
    ".mb-seg button{padding:9px 6px;border-radius:10px;border:1px solid #CFC7B8;background:#fff;color:#1E3A5C;font-weight:600;font-size:.85rem}" +
    ".mb-seg button.on{background:#1E3A5C;border-color:#1E3A5C;color:#fff}" +
    ".mb-all{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 4px}" +
    ".mb-err{color:#B3261E;font-size:.82rem;margin-top:6px}.mb-ok{color:#1F6B3A;font-size:.88rem;font-weight:600;margin-top:8px}" +
    ".mb-ov .overlaycard{max-height:88vh;overflow-y:auto}.mb-list{margin:8px 0;padding-left:18px;font-size:.88rem}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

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
  function overlay(html) {
    var ov = document.createElement("div"); ov.className = "overlay mb-ov";
    ov.innerHTML = '<div class="overlaycard">' + html + "</div>";
    document.body.appendChild(ov);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    ov.close = function () { ov.remove(); document.body.style.overflow = prev; };
    ov.onclick = function (e) { if (e.target === ov) ov.close(); };
    ov.card = ov.querySelector(".overlaycard");
    return ov;
  }
  function pdf(btn, inv) {
    var label = btn.textContent; btn.disabled = true; btn.textContent = "…";
    window.__rzInvoke("qb", { action: "pdf", kind: "invoice", id: inv.id }).then(function (r) {
      if (!r || !r.success) throw new Error((r && r.error) || "Couldn't get the PDF.");
      var bin = atob(r.pdfBase64), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      var name = "Renowize-materials-invoice-" + (inv.docNumber || inv.id) + ".pdf";
      var file = new File([u8], name, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: "Invoice " + (inv.docNumber || "") }).catch(function () {});
      var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    }).catch(function (e) { console.error(e); btn.title = msg(e); })
      .then(function () { btn.disabled = false; btn.textContent = label; });
  }

  // ---------- classify editor (overlay) ----------
  function editor(ref, uid, data) {
    var mats = data.materials || [];
    var state = {}; mats.forEach(function (m) { state[m.id] = m.billing || ""; });
    var open = mats.filter(function (m) { return !m.invoiced; }), locked = mats.filter(function (m) { return m.invoiced; });
    var ov = overlay('<h3 style="margin-top:0">Materials billing · ' + esc(ref) + '</h3>' +
      '<p class="hint" style="margin-top:0">Choose who pays for each material. “Bill customer” lines go on the next materials invoice' + (data.client ? " to " + esc(data.client) : "") + '.</p>' +
      (open.length ? '<label>Set every unclassified line to</label><div class="mb-all"><button class="btn ghost small" data-all="cost">Our cost</button><button class="btn ghost small" data-all="recharge">Bill customer</button></div>' : "") +
      open.map(function (m) {
        return '<div class="mb-row" data-id="' + esc(m.id) + '"><div class="mb-name">' + esc(m.item) + '</div>' +
          '<div class="mb-sub">' + esc(m.supplier || "No supplier") + ' · ' + m.qty + ' × ' + gbp(m.sell) + ' = ' + gbp(m.sellTotal) + (m.markup ? ' (cost ' + gbp(m.costTotal) + ')' : '') + '</div>' +
          '<div class="mb-seg"><button data-v="cost">Our cost</button><button data-v="recharge">Bill customer</button></div></div>';
      }).join("") +
      (locked.length ? '<p class="hint">' + locked.length + ' line' + (locked.length === 1 ? ' is' : 's are') + ' already on an invoice and can’t be changed here.</p>' : "") +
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

  // ---------- generate invoice (confirm overlay) ----------
  function generate(ref, uid, data) {
    var due = (data.materials || []).filter(function (m) { return m.billing === "recharge" && !m.invoiced; });
    if (!due.length) return;
    var net = sum(due, "sellTotal"), vat = data.vat ? Math.round(net * 20) / 100 : 0;
    var ov = overlay('<h3 style="margin-top:0">Generate materials invoice</h3>' +
      '<p class="hint" style="margin-top:0">Creates a new invoice in QuickBooks for <b>' + esc(data.client || "the job’s client") + '</b> with these ' + due.length + ' line' + (due.length === 1 ? "" : "s") + '. Materials already invoiced are left out.</p>' +
      '<ul class="mb-list">' + due.map(function (m) { return "<li>" + esc(m.item) + " — " + m.qty + " × " + gbp(m.sell) + " = " + gbp(m.sellTotal) + "</li>"; }).join("") + '</ul>' +
      '<div class="totals"><div><span>Subtotal</span><span>' + gbp(net) + '</span></div>' +
      (data.vat ? '<div><span>VAT (20%)</span><span>' + gbp(vat) + '</span></div>' : '<div><span>VAT</span><span>None on this job</span></div>') +
      '<div class="grand"><span>Total</span><span>' + gbp(net + vat) + '</span></div></div>' +
      '<div class="mb-err" hidden></div>' +
      '<div class="btnrow"><button class="btn ghost mb-close">Cancel</button><button class="btn primary mb-go">Create invoice</button></div>');
    var card = ov.card;
    card.querySelector(".mb-close").onclick = ov.close;
    card.querySelector(".mb-go").onclick = function () {
      var b = this, g = card.querySelector(".mb-err");
      b.disabled = true; b.textContent = "Creating…"; g.hidden = true;
      call(uid, { action: "invoice", ref: ref, ids: due.map(function (m) { return m.id; }) })
        .then(function (r) {
          var inv = r.invoice || {};
          card.innerHTML = '<h3 style="margin-top:0">Invoice ' + esc(inv.docNumber || "") + ' created</h3>' +
            '<p class="mb-ok">' + inv.count + ' material line' + (inv.count === 1 ? "" : "s") + ' · ' + gbp(inv.total) + (data.vat ? " + VAT" : "") + ' — now in QuickBooks.</p>' +
            '<p class="hint">These lines are marked as invoiced, so they won’t be picked up next time.</p>' +
            '<div class="btnrow"><button class="btn ghost mb-pdf">Share PDF</button><button class="btn primary mb-done">Done</button></div>';
          card.querySelector(".mb-pdf").onclick = function () { pdf(this, inv); };
          var done = function () { ov.close(); refreshJob(ref); };
          card.querySelector(".mb-done").onclick = done;
          ov.onclick = function (e) { if (e.target === ov) done(); };
        })
        .catch(function (e) { g.textContent = msg(e); g.hidden = false; b.disabled = false; b.textContent = "Create invoice"; });
    };
  }

  // ---------- undo an invoice mark (only if the invoice was deleted in QuickBooks) ----------
  function unmark(ref, uid, inv) {
    var ov = overlay('<h3 style="margin-top:0">Undo invoice ' + esc(inv.docNumber || "") + '?</h3>' +
      '<p class="hint" style="margin-top:0">Only do this if you deleted or voided this invoice in QuickBooks. Its ' + ((inv.lines || []).length) + ' material line(s) will go back to “to invoice”. This does not delete the invoice in QuickBooks.</p>' +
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
    el.style.display = "";
    el.innerHTML = '<div class="row-top"><h3>Materials billing</h3><span>' +
      (need.length ? '<span class="mb-chip need">' + need.length + ' to classify</span>' : "") +
      (due.length ? '<span class="mb-chip due">' + due.length + ' to invoice</span>' : "") + '</span></div>' +
      '<p class="hint" style="margin-top:2px">Mark each material as our cost or bill the customer. Invoiced lines are remembered, so each invoice only picks up new ones.</p>' +
      '<div class="mb-sum"><span>Bill customer · not invoiced yet<span class="meta block">' + due.length + ' line' + (due.length === 1 ? "" : "s") + '</span></span><span class="r">' + gbp(sum(due, "sellTotal")) + '</span></div>' +
      '<div class="mb-sum"><span>Already invoiced<span class="meta block">' + done.length + ' line' + (done.length === 1 ? "" : "s") + '</span></span><span class="r">' + gbp(sum(done, "sellTotal")) + '</span></div>' +
      '<div class="mb-sum"><span>Our cost<span class="meta block">' + ours.length + ' line' + (ours.length === 1 ? "" : "s") + '</span></span><span class="r">' + gbp(sum(ours, "costTotal")) + '</span></div>' +
      (need.length ? '<div class="mb-sum"><span>Not classified yet<span class="meta block">' + need.length + ' line' + (need.length === 1 ? "" : "s") + '</span></span><span class="r">' + gbp(sum(need, "costTotal")) + '</span></div>' : "") +
      (invs.length ? '<h3 style="margin:14px 0 2px;font-size:.95rem">Materials invoices</h3>' + invs.map(function (v, i) {
        return '<div class="mb-inv"><span>Invoice ' + esc(v.docNumber || v.id) + '<span class="meta block">' + day(v.at) + ' · ' + (v.lines || []).length + ' lines · ' + gbp(v.total) + (v.vat ? " + VAT" : "") + '</span></span>' +
          '<span class="acts"><button class="btn ghost small" data-pdf="' + i + '">PDF</button><button class="btn ghost small" data-undo="' + i + '">Undo</button></span></div>';
      }).join("") : "") +
      '<div class="btnrow"><button class="btn ghost small mb-edit">Classify materials</button>' +
      '<button class="btn primary small mb-gen"' + (due.length ? "" : " disabled") + '>' + (due.length ? "Generate materials invoice (" + due.length + ")" : "Nothing new to invoice") + '</button></div>';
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

  // The app renders a ".rz-markup" placeholder on the job for owners; this card sits right under it.
  function scan() {
    var cards = document.querySelectorAll(".rz-matbill");
    for (var j = 0; j < cards.length; j++) { if (!cards[j].__anchor || !document.contains(cards[j].__anchor)) cards[j].remove(); }
    var els = document.querySelectorAll(".rz-markup:not([data-mb])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-mb", "1"); mount(els[i]); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
