/* Renowize field app — Advisory works (v1)
   A card on every job for advice to the customer (further works recommended, with a priority and an optional
   estimated cost). "Show customer" opens a clean full-screen view to hand over the phone, and anything recorded
   here is printed on the completion report under "Advisory works". Saved in the kv table as advisory:<job ref>. */
(function () {
  var PRI = ["Urgent", "Recommended", "Optional"];
  var PRI_STYLE = {
    Urgent: "background:#FBE3E0;color:#B3261E",
    Recommended: "background:#FFF1D6;color:#8A5A00",
    Optional: "background:#E6EEF6;color:#2E4D73",
  };
  // uses the app's own signed-in database connection (the kv table is only open to the logged-in team)
  function db() {
    if (!window.__rnwSB) throw new Error("App not ready — reopen the job.");
    return window.__rnwSB.from("kv");
  }
  function load(ref) {
    return Promise.resolve().then(function () {
      return db().select("value").eq("key", "advisory:" + ref).maybeSingle();
    }).then(function (r) {
      if (r.error) throw new Error("Couldn't load advisory works.");
      var v = r.data && r.data.value;
      return v && v.items ? v : { items: [] };
    });
  }
  function store(ref, data) {
    return Promise.resolve().then(function () {
      return db().upsert({ key: "advisory:" + ref, value: data, updated_at: new Date().toISOString() });
    }).then(function (r) {
      if (r.error) throw new Error("Couldn't save — check your signal and try again.");
    });
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function money(n) {
    var v = Number(n);
    return v > 0 ? "£" + v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
  }
  function sorted(items) {
    return items.slice().sort(function (a, b) { return PRI.indexOf(a.priority) - PRI.indexOf(b.priority); });
  }
  function pill(p) { return '<span class="adv-pill" style="' + (PRI_STYLE[p] || PRI_STYLE.Optional) + '">' + esc(p) + "</span>"; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var css =
    ".adv-ov,.adv-ov input,.adv-ov select,.adv-ov textarea,.adv-ov button,.adv-show{font-family:'Instrument Sans',system-ui,sans-serif}" +
    ".adv-ov h3,.adv-ov .btn,.adv-show h2{font-family:'Archivo',sans-serif}.adv-ov .overlaycard{color:#1E3A5C}" +
    ".adv-pill{font-size:.66rem;font-weight:700;letter-spacing:.03em;padding:4px 10px;border-radius:999px;white-space:nowrap;display:inline-block}" +
    ".rz-advisory .adv-item{display:flex;gap:10px;align-items:flex-start;padding:11px 0;border-top:1px solid #E7E1D5;cursor:pointer}" +
    ".rz-advisory .adv-item:first-of-type{border-top:0}" +
    ".rz-advisory .adv-txt{flex:1;font-size:.9rem;color:#1E3A5C;white-space:pre-wrap;line-height:1.4}" +
    ".rz-advisory .adv-cost{font-size:.82rem;color:#5C6E81;margin-top:3px}" +
    ".rz-advisory .adv-list{margin-top:6px}" +
    ".adv-err{color:#C0392B;font-size:.85rem;margin-top:10px}" +
    ".adv-btns{display:flex;gap:10px;margin-top:16px}.adv-btns .btn{flex:1}" +
    ".adv-del{border:0;background:none;color:#B3261E;font-weight:600;font-size:.85rem;padding:12px 0 0;cursor:pointer}" +
    ".adv-prirow{display:flex;gap:8px}.adv-prirow button{flex:1;border:1.5px solid #C9D3DE;background:#fff;border-radius:10px;padding:10px 4px;font-weight:600;font-size:.82rem;color:#1E3A5C;cursor:pointer}" +
    ".adv-prirow button.on{border-color:#1E3A5C;background:#1E3A5C;color:#fff}" +
    ".adv-show{position:fixed;inset:0;z-index:75;background:#F5F1E9;overflow:auto;color:#1E3A5C;" +
    "padding:calc(18px + env(safe-area-inset-top,0px)) 18px calc(24px + env(safe-area-inset-bottom,0px))}" +
    ".adv-show .adv-in{max-width:620px;margin:0 auto}" +
    ".adv-show .adv-brand{font-family:'IBM Plex Mono',monospace;font-size:.68rem;letter-spacing:.16em;text-transform:uppercase;color:#5C6E81}" +
    ".adv-show h2{font-size:1.6rem;margin:6px 0 4px}.adv-show .adv-meta{color:#5C6E81;font-size:.9rem;margin-bottom:16px}" +
    ".adv-show .adv-card{background:#fff;border-radius:14px;padding:16px;margin-top:12px;box-shadow:0 1px 2px rgba(20,40,62,.06),0 2px 8px rgba(20,40,62,.05)}" +
    ".adv-show .adv-card p{font-size:1.02rem;line-height:1.5;margin-top:8px;white-space:pre-wrap}" +
    ".adv-show .adv-card .adv-cost{color:#5C6E81;font-size:.92rem;margin-top:6px}" +
    ".adv-show .adv-note{font-size:.85rem;color:#5C6E81;margin-top:18px;line-height:1.5}" +
    ".adv-show .adv-close{margin-top:20px;width:100%}" +
    ".rz-rp-advisory .rp-adv{border-left:3px solid #C9D3DE;padding:2px 0 2px 12px;margin-top:12px}" +
    ".rz-rp-advisory .rp-adv .adv-pill{margin-bottom:4px}" +
    ".rz-rp-advisory .rp-adv p{white-space:pre-wrap}" +
    "@media print{.rz-rp-advisory .rp-adv{break-inside:avoid}.adv-pill{-webkit-print-color-adjust:exact;print-color-adjust:exact}}";

  function addCss() {
    if (document.getElementById("rz-adv-css")) return;
    var st = document.createElement("style"); st.id = "rz-adv-css"; st.textContent = css; document.head.appendChild(st);
  }

  // ---------- the card on the job ----------
  function fill(card) {
    card.setAttribute("data-ready", "1");
    var ref = card.getAttribute("data-ref");
    card.innerHTML = '<h3>Advisory works</h3><p class="hint">Loading…</p>';
    load(ref).then(function (data) { render(card, data); }).catch(function (e) {
      card.innerHTML = '<h3>Advisory works</h3><p class="hint">' + esc(e.message || "No connection.") +
        '</p><div class="btnrow"><button class="btn ghost small adv-retry">Try again</button></div>';
      card.querySelector(".adv-retry").onclick = function () { fill(card); };
    });
  }

  function render(card, data) {
    var items = sorted(data.items || []);
    var html = '<h3>Advisory works</h3>';
    if (!items.length) {
      html += '<p class="hint">Spotted something else that needs doing? Note it here to show the customer — it’s also added to their completion report.</p>';
    } else {
      html += '<div class="adv-list">' + items.map(function (it) {
        return '<div class="adv-item" data-id="' + esc(it.id) + '"><div style="flex:1"><div>' + pill(it.priority) + '</div>' +
          '<div class="adv-txt" style="margin-top:5px">' + esc(it.text) + '</div>' +
          (money(it.cost) ? '<div class="adv-cost">Estimated ' + money(it.cost) + '</div>' : "") + '</div></div>';
      }).join("") + '</div><p class="hint" style="margin-top:4px">Tap an item to edit it. These appear on the completion report.</p>';
    }
    html += '<div class="btnrow" style="margin-top:10px"><button class="btn ghost adv-add">+ Add advice</button>' +
      (items.length ? '<button class="btn primary adv-show-btn">Show customer</button>' : "") + '</div>';
    card.innerHTML = html;

    card.querySelector(".adv-add").onclick = function () { openEditor(card, data, null); };
    var sb = card.querySelector(".adv-show-btn");
    if (sb) sb.onclick = function () { showCustomer(card, items); };
    Array.prototype.forEach.call(card.querySelectorAll(".adv-item"), function (row) {
      row.onclick = function () {
        var id = row.getAttribute("data-id");
        openEditor(card, data, (data.items || []).filter(function (x) { return x.id === id; })[0] || null);
      };
    });
  }

  function openEditor(card, data, item) {
    var ref = card.getAttribute("data-ref");
    var pri = item ? item.priority : "Recommended";
    var ov = document.createElement("div");
    ov.className = "overlay adv-ov";
    ov.innerHTML =
      '<div class="overlaycard">' +
      '<h3 style="margin-top:0">' + (item ? "Edit advice" : "Add advice") + '</h3>' +
      '<label>What do you advise?</label><textarea class="adv-text" rows="4" data-wiz="advisory" data-ref="' + esc(ref) + '" placeholder="e.g. Guttering at the rear is cracked and leaking onto the brickwork — recommend replacing the 4m run.">' +
      esc(item ? item.text : "") + '</textarea>' +
      '<label>Priority</label><div class="adv-prirow">' + PRI.map(function (p) {
        return '<button type="button" data-p="' + p + '"' + (p === pri ? ' class="on"' : "") + '>' + p + '</button>';
      }).join("") + '</div>' +
      '<label>Estimated cost (optional, £)</label><input class="adv-cost-in" inputmode="decimal" placeholder="e.g. 350" value="' +
      esc(item && Number(item.cost) > 0 ? item.cost : "") + '">' +
      '<div class="adv-err" hidden></div>' +
      '<div class="adv-btns"><button type="button" class="btn ghost adv-cancel">Cancel</button>' +
      '<button type="button" class="btn primary adv-save">Save</button></div>' +
      (item ? '<button type="button" class="adv-del">Delete this advice</button>' : "") +
      '</div>';
    document.body.appendChild(ov);
    var prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    var txt = ov.querySelector(".adv-text"), costIn = ov.querySelector(".adv-cost-in"), err = ov.querySelector(".adv-err");
    var save = ov.querySelector(".adv-save");
    if (!item) setTimeout(function () { txt.focus(); }, 50);

    Array.prototype.forEach.call(ov.querySelectorAll(".adv-prirow button"), function (b) {
      b.onclick = function () {
        pri = b.getAttribute("data-p");
        Array.prototype.forEach.call(ov.querySelectorAll(".adv-prirow button"), function (x) { x.classList.toggle("on", x === b); });
      };
    });
    function close() { ov.remove(); document.body.style.overflow = prevOverflow; }
    ov.querySelector(".adv-cancel").onclick = close;

    function commit(nextItems, btn, busyLabel) {
      var label = btn.textContent; btn.disabled = true; btn.textContent = busyLabel; err.hidden = true;
      var next = { items: nextItems, updatedAt: new Date().toISOString(), by: card.getAttribute("data-by") || "" };
      store(ref, next).then(function () { close(); render(card, next); }).catch(function (e) {
        err.textContent = e.message; err.hidden = false; btn.disabled = false; btn.textContent = label;
      });
    }
    save.onclick = function () {
      var text = txt.value.trim();
      if (!text) { err.textContent = "Please describe the advice."; err.hidden = false; return; }
      var cost = parseFloat(String(costIn.value).replace(/[£,\s]/g, ""));
      var rec = { id: item ? item.id : uid(), text: text.slice(0, 2000), priority: pri, cost: cost > 0 ? Math.round(cost * 100) / 100 : null,
        by: item ? item.by : (card.getAttribute("data-by") || ""), at: item ? item.at : new Date().toISOString() };
      var list = (data.items || []).filter(function (x) { return !item || x.id !== item.id; });
      list.push(rec);
      commit(list, save, "Saving…");
    };
    var del = ov.querySelector(".adv-del");
    if (del) del.onclick = function () {
      if (!confirm("Delete this advice?")) return;
      commit((data.items || []).filter(function (x) { return x.id !== item.id; }), del, "Deleting…");
    };
  }

  // ---------- full-screen view to show the customer ----------
  function showCustomer(card, items) {
    var title = card.getAttribute("data-title") || "", client = card.getAttribute("data-client") || "";
    var v = document.createElement("div");
    v.className = "adv-show";
    v.innerHTML =
      '<div class="adv-in"><div class="adv-brand">Renowize Property Services</div>' +
      '<h2>Advisory works</h2>' +
      '<div class="adv-meta">' + esc([client, card.getAttribute("data-ref"), title].filter(Boolean).join(" · ")) + '</div>' +
      items.map(function (it) {
        return '<div class="adv-card">' + pill(it.priority) + '<p>' + esc(it.text) + '</p>' +
          (money(it.cost) ? '<div class="adv-cost">Estimated cost ' + money(it.cost) + '</div>' : "") + '</div>';
      }).join("") +
      '<p class="adv-note">These are recommendations from our visit and are not included in the current works. ' +
      'We’re happy to provide a full quote for any of them.</p>' +
      '<button class="btn ghost adv-close">Close</button></div>';
    document.body.appendChild(v);
    var prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    v.querySelector(".adv-close").onclick = function () { v.remove(); document.body.style.overflow = prevOverflow; };
  }

  // ---------- the section on the completion report ----------
  function fillReport(el) {
    el.setAttribute("data-ready", "1");
    el.style.display = "none";
    load(el.getAttribute("data-ref")).then(function (data) {
      var items = sorted(data.items || []);
      if (!items.length) return;
      el.innerHTML =
        '<div class="rp-label">Advisory works</div>' +
        '<p class="rp-text">During our visit we noted the following recommendations. They are not part of the completed works — we’d be happy to quote for any of them.</p>' +
        items.map(function (it) {
          return '<div class="rp-adv">' + pill(it.priority) + '<p class="rp-text">' + esc(it.text) + '</p>' +
            (money(it.cost) ? '<p class="rp-text" style="color:#5C6E81">Estimated cost ' + money(it.cost) + '</p>' : "") + '</div>';
        }).join("");
      el.style.display = "";
    }).catch(function () {
      el.innerHTML = '<div class="rp-label">Advisory works</div><p class="rp-text noprint">Couldn’t load advisory works — check your connection and reopen the report.</p>';
      el.style.display = "";
    });
  }

  function scan() {
    var cards = document.querySelectorAll(".rz-advisory:not([data-ready])");
    for (var i = 0; i < cards.length; i++) fill(cards[i]);
    var reps = document.querySelectorAll(".rz-rp-advisory:not([data-ready])");
    for (var j = 0; j < reps.length; j++) fillReport(reps[j]);
  }
  addCss();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
