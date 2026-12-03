/* Renowize field app — van stock (v1)
   One stock list per engineer/van. Engineers keep their own van up to date (quick − / + buttons, low-stock warnings,
   a shopping list of everything below its minimum). Owners can look at and edit every van. The assistant reads the
   engineer's van stock so it can say "you've already got that on the van" before suggesting a purchase. */
(function () {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function n(v) { var x = Number(v); return x % 1 === 0 ? String(x) : x.toFixed(2).replace(/0$/, ""); }
  function gbp(v) { return "£" + (Number(v) || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function low(r) { return r.min_qty != null && Number(r.qty) <= Number(r.min_qty); }

  var css =
    ".rz-van .v-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.rz-van .v-top h2{margin:0}" +
    ".rz-van .v-chips{display:flex;gap:8px;margin:12px 0 4px;overflow-x:auto;padding-bottom:2px}" +
    ".rz-van .chip.on{background:#1E3A5C;color:#fff;border-color:#1E3A5C}" +
    ".rz-van .v-search{margin-top:12px}" +
    ".rz-van .v-low{margin-top:12px;background:#FFF6E5;border:1px solid #F1D9A6;border-radius:14px;padding:12px 14px;color:#6B4A00;display:flex;justify-content:space-between;align-items:center;gap:10px}" +
    ".rz-van .v-row{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid #E7E1D5}.rz-van .v-row:first-child{border-top:0}" +
    ".rz-van .v-row .main{flex:1;min-width:0;cursor:pointer}" +
    ".rz-van .v-row .t{font-weight:600;color:#1E3A5C}.rz-van .v-row .m{font-size:.78rem;color:#5C6E81;margin-top:2px}" +
    ".rz-van .v-row.is-low .t{color:#8A5A00}" +
    ".rz-van .v-qty{display:flex;align-items:center;gap:6px}" +
    ".rz-van .v-qty button{width:38px;height:38px;border-radius:10px;border:1.5px solid #C9D3DE;background:#fff;color:#1E3A5C;font-size:1.2rem;font-weight:700;cursor:pointer;line-height:1}" +
    ".rz-van .v-qty span{min-width:46px;text-align:center;font-family:'Archivo',sans-serif;font-weight:700;color:#1E3A5C}" +
    ".rz-van .v-pill{display:inline-block;font-size:.62rem;font-weight:700;padding:2px 7px;border-radius:999px;background:#FBE3E0;color:#B3261E;margin-left:6px;vertical-align:1px}" +
    ".v-ov .overlaycard{color:#1E3A5C}.v-ov .v-two{display:flex;gap:10px}.v-ov .v-two>div{flex:1}" +
    ".v-ov .v-err{color:#C0392B;font-size:.85rem;margin-top:10px}.v-ov .v-btns{display:flex;gap:10px;margin-top:16px}.v-ov .v-btns .btn{flex:1}" +
    ".v-ov .v-del{border:0;background:none;color:#B3261E;font-weight:600;font-size:.85rem;padding:12px 0 0;cursor:pointer}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function mount(el) {
    var uid = el.getAttribute("data-uid"), owner = el.getAttribute("data-role") === "owner";
    var token = window.__rzToken && window.__rzToken(uid);
    if (!token) { window.__rzRelogin(el, owner ? "Vans" : "My van"); return; }
    var S = { rows: [], team: [], who: owner ? "" : uid, search: "", onlyLow: false };
    function call(b) {
      b.token = token;
      return window.__rzInvoke("team", b).then(function (r) { if (!r || !r.success) throw new Error((r && r.error) || "Couldn't save."); return r; });
    }
    function load() {
      el.innerHTML = '<div class="v-top"><h2>' + (owner ? "Vans" : "My van") + '</h2></div><p class="hint">Loading…</p>';
      call({ action: "stock-list" }).then(function (r) {
        S.rows = r.rows || []; S.team = r.team || [];
        if (owner && !S.who) {
          var withStock = S.team.filter(function (t) { return S.rows.some(function (x) { return x.user_id === t.id; }); });
          S.who = (withStock[0] || S.team.filter(function (t) { return t.role !== "owner"; })[0] || S.team[0] || {}).id || uid;
        }
        draw();
      }).catch(function (e) { el.innerHTML = '<div class="card"><h2 style="margin-top:0">Van stock</h2><p class="hint">' + esc(e.message) + '</p></div>'; });
    }
    function mine() { return S.rows.filter(function (r) { return r.user_id === S.who; }); }
    function draw() {
      var rows = mine(), lows = rows.filter(low);
      var q = S.search.toLowerCase().trim();
      var shown = rows.filter(function (r) { return (!S.onlyLow || low(r)) && (!q || (r.item + " " + (r.supplier || "")).toLowerCase().indexOf(q) >= 0); });
      var value = rows.reduce(function (s, r) { return s + (Number(r.unit_cost) || 0) * Number(r.qty); }, 0);
      var name = owner ? ((S.team.filter(function (t) { return t.id === S.who; })[0] || {}).name || "") : "";
      el.innerHTML = '<div class="v-top"><h2>' + (owner ? "Vans" : "My van") + '</h2><button class="btn primary small v-add">+ Add item</button></div>' +
        (owner ? '<div class="v-chips">' + S.team.map(function (t) {
          var c = S.rows.filter(function (x) { return x.user_id === t.id; }).length;
          return '<button class="chip' + (S.who === t.id ? " on" : "") + '" data-who="' + esc(t.id) + '">' + esc(t.name) + (c ? " · " + c : "") + '</button>';
        }).join("") + '</div>' : "") +
        '<p class="hint" style="margin:8px 0 0">' + rows.length + ' item' + (rows.length === 1 ? "" : "s") + (value ? ' · about ' + gbp(value) + ' of stock' : "") + (name ? " on " + esc(name) + "’s van" : "") + '</p>' +
        (lows.length ? '<div class="v-low"><span><strong>' + lows.length + ' running low</strong> — below the minimum you set</span><button class="btn ghost small v-shop">Shopping list</button></div>' : "") +
        '<input class="v-search" placeholder="Search the van…" value="' + esc(S.search) + '">' +
        '<div class="card" style="margin-top:10px">' + (shown.length ? shown.map(function (r) {
          return '<div class="v-row' + (low(r) ? " is-low" : "") + '"><div class="main" data-id="' + r.id + '"><div class="t">' + esc(r.item) + (low(r) ? '<span class="v-pill">Low</span>' : "") + '</div>' +
            '<div class="m">' + [r.min_qty != null ? "min " + n(r.min_qty) : "", r.unit_cost != null ? gbp(r.unit_cost) + " each" : "", r.supplier || ""].filter(Boolean).map(esc).join(" · ") + '</div></div>' +
            '<div class="v-qty"><button data-d="-1" data-id="' + r.id + '" aria-label="One less ' + esc(r.item) + '">−</button><span>' + n(r.qty) + (r.unit ? " " + esc(r.unit) : "") + '</span>' +
            '<button data-d="1" data-id="' + r.id + '" aria-label="One more ' + esc(r.item) + '">+</button></div></div>';
        }).join("") : '<p class="hint" style="margin:0">' + (rows.length ? "Nothing matches." : "Nothing on this van yet — add what you carry so the assistant knows what’s to hand.") + '</p>') + '</div>';
      el.querySelector(".v-add").onclick = function () { editor(null); };
      var sh = el.querySelector(".v-shop"); if (sh) sh.onclick = shopping;
      var s = el.querySelector(".v-search");
      s.oninput = function () { S.search = s.value; var pos = s.selectionStart; draw(); var n2 = el.querySelector(".v-search"); n2.focus(); n2.setSelectionRange(pos, pos); };
      Array.prototype.forEach.call(el.querySelectorAll("[data-who]"), function (b) { b.onclick = function () { S.who = b.getAttribute("data-who"); draw(); }; });
      Array.prototype.forEach.call(el.querySelectorAll(".v-row .main"), function (m) {
        m.onclick = function () { editor(S.rows.filter(function (r) { return r.id === m.getAttribute("data-id"); })[0]); };
      });
      Array.prototype.forEach.call(el.querySelectorAll("[data-d]"), function (b) {
        b.onclick = function () {
          var r = S.rows.filter(function (x) { return x.id === b.getAttribute("data-id"); })[0];
          var d = Number(b.getAttribute("data-d"));
          if (!r || (d < 0 && Number(r.qty) <= 0)) return;
          r.qty = Math.max(0, Number(r.qty) + d); draw(); // instant on screen
          call({ action: "stock-adjust", id: r.id, delta: d }).then(function (res) { r.qty = res.qty; }).catch(function (e) { r.qty = Number(r.qty) - d; draw(); alert(e.message); });
        };
      });
    }
    function shopping() {
      var lows = mine().filter(low);
      var text = "Van restock" + (owner ? " — " + ((S.team.filter(function (t) { return t.id === S.who; })[0] || {}).name || "") : "") + "\n" +
        lows.map(function (r) {
          var need = Math.max(1, Number(r.min_qty) * 2 - Number(r.qty));
          return "- " + r.item + ": need ~" + n(need) + (r.unit ? " " + r.unit : "") + (r.supplier ? " (" + r.supplier + ")" : "");
        }).join("\n");
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { alert("Shopping list copied."); });
      else alert(text);
    }
    function editor(r) {
      var ov = document.createElement("div");
      ov.className = "overlay v-ov";
      ov.innerHTML = '<div class="overlaycard"><h3 style="margin-top:0">' + (r ? "Edit item" : "Add to van") + '</h3>' +
        '<label>Item</label><input class="f-item" placeholder="e.g. 15mm copper elbow" value="' + esc(r ? r.item : "") + '">' +
        '<div class="v-two"><div><label>How many</label><input class="f-qty" inputmode="decimal" value="' + esc(r ? n(r.qty) : "1") + '"></div>' +
        '<div><label>Unit (optional)</label><input class="f-unit" placeholder="e.g. box, m, roll" value="' + esc(r ? r.unit || "" : "") + '"></div></div>' +
        '<div class="v-two"><div><label>Warn me below</label><input class="f-min" inputmode="decimal" placeholder="e.g. 5" value="' + esc(r && r.min_qty != null ? n(r.min_qty) : "") + '"></div>' +
        '<div><label>Cost each £ (optional)</label><input class="f-cost" inputmode="decimal" value="' + esc(r && r.unit_cost != null ? r.unit_cost : "") + '"></div></div>' +
        '<label>Usually from (optional)</label><input class="f-sup" placeholder="e.g. Screwfix" value="' + esc(r ? r.supplier || "" : "") + '">' +
        '<div class="v-err" hidden></div><div class="v-btns"><button class="btn ghost f-cancel">Cancel</button><button class="btn primary f-save">Save</button></div>' +
        (r ? '<button class="v-del">Remove from van</button>' : "") + '</div>';
      document.body.appendChild(ov);
      var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
      function q(s) { return ov.querySelector(s); }
      function close() { ov.remove(); document.body.style.overflow = prev; }
      function err(m) { q(".v-err").textContent = m; q(".v-err").hidden = !m; }
      if (!r) setTimeout(function () { q(".f-item").focus(); }, 50);
      q(".f-cancel").onclick = close;
      q(".f-save").onclick = function () {
        var b = this; b.disabled = true; err("");
        call({ action: "stock-save", item: { id: r ? r.id : undefined, user_id: S.who, item: q(".f-item").value, qty: q(".f-qty").value,
          unit: q(".f-unit").value, min_qty: q(".f-min").value, unit_cost: q(".f-cost").value.replace(/[£,\s]/g, ""), supplier: q(".f-sup").value } })
          .then(function (res) {
            if (r) S.rows = S.rows.map(function (x) { return x.id === r.id ? res.row : x; }); else S.rows.push(res.row);
            S.rows.sort(function (a, c) { return a.item.localeCompare(c.item); });
            close(); draw();
          }).catch(function (e) { err(e.message); b.disabled = false; });
      };
      var del = q(".v-del");
      if (del) del.onclick = function () {
        if (!confirm("Remove " + r.item + " from the van?")) return;
        call({ action: "stock-delete", id: r.id }).then(function () { S.rows = S.rows.filter(function (x) { return x.id !== r.id; }); close(); draw(); })
          .catch(function (e) { err(e.message); });
      };
    }
    load();
  }

  function scan() {
    var els = document.querySelectorAll(".rz-van:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); mount(els[i]); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
