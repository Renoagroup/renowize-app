/* Renowize field app — owners' shared to-do list (v1)
   Quick-add at the top; tap the circle to tick an item off (it moves to Completed with who/when); tap an item for notes,
   due date, a reminder time, priority, who it's for and a linked job. Grouped into Overdue / Today / Upcoming / Someday.
   A small card on Home shows what's due. Stored on the server; owners only. */
(function () {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return ymd(new Date()); }
  function nice(s) {
    if (!s) return "";
    var t = today(), tm = ymd(new Date(Date.now() + 86400000));
    if (s === t) return "Today"; if (s === tm) return "Tomorrow";
    var p = s.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  }
  function ago(iso) {
    var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    return m < 60 ? m + "m ago" : m < 1440 ? Math.round(m / 60) + "h ago" : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  var CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';
  var FLAG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M5 3h2v18H5zM8 4h10l-2.5 4L18 12H8z"></path></svg>';
  var BELL = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"></path></svg>';
  var NOTE = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"></path></svg>';

  var css =
    ".rz-todo .td-mk{margin-top:8px;min-height:34px;padding:6px 14px;border-radius:10px;border:0;background:#1E3A5C;color:#fff;font:600 .8rem 'Instrument Sans',system-ui,sans-serif;cursor:pointer}" +
    ".rz-todo{color:#1F2A36;font-family:'Instrument Sans',system-ui,sans-serif}" +
    ".rz-todo .td-top{display:flex;align-items:center;justify-content:space-between;gap:10px}.rz-todo .td-top h2{margin:0}" +
    ".rz-todo .td-count{font-size:.85rem;color:#5A6573}" +
    ".rz-todo .td-add{display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #E3DED3;border-radius:16px;padding:6px 6px 6px 14px;margin:14px 0 10px;box-shadow:0 2px 10px rgba(31,42,54,.04)}" +
    ".rz-todo .td-add input{flex:1;border:0 !important;box-shadow:none !important;padding:10px 0 !important;background:transparent;outline:none}" +
    ".rz-todo .td-add button{width:40px;height:40px;border-radius:12px;border:0;background:#1E3A5C;color:#fff;font-size:1.4rem;cursor:pointer;flex:0 0 40px}" +
    ".rz-todo .td-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}" +
    ".rz-todo .td-chips button{border:1px solid #E3DED3;background:#fff;color:#3B4754;border-radius:999px;padding:7px 13px;font:500 13px 'Instrument Sans',sans-serif;cursor:pointer}" +
    ".rz-todo .td-chips button.on{background:#1F2A36;border-color:#1F2A36;color:#fff;font-weight:600}" +
    ".rz-todo .td-h{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5A6573;margin:18px 0 8px;display:flex;justify-content:space-between}" +
    ".rz-todo .td-h.bad{color:#B3261E}" +
    ".rz-todo .td-list{background:#fff;border:1px solid #E8E3D9;border-radius:16px;overflow:hidden}" +
    ".rz-todo .td-item{display:flex;gap:12px;align-items:flex-start;padding:13px 14px;border-top:1px solid #F0ECE4;transition:opacity .25s,transform .25s}" +
    ".rz-todo .td-item:first-child{border-top:0}" +
    ".rz-todo .td-item.leaving{opacity:0;transform:translateX(12px)}" +
    ".rz-todo .td-check{width:26px;height:26px;flex:0 0 26px;border-radius:50%;border:2px solid #B9C3CF;background:#fff;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;margin-top:1px;transition:all .15s;padding:0}" +
    ".rz-todo .td-check svg{opacity:0;transition:opacity .15s}" +
    ".rz-todo .td-item.hi .td-check{border-color:#C2693F}" +
    ".rz-todo .td-check:hover svg{opacity:.35;color:#1E3A5C}" +
    ".rz-todo .td-item.done .td-check{background:#2E7D4F;border-color:#2E7D4F}.rz-todo .td-item.done .td-check svg{opacity:1;color:#fff}" +
    ".rz-todo .td-main{flex:1;min-width:0;cursor:pointer}" +
    ".rz-todo .td-title{font-size:15px;font-weight:500;line-height:1.35;word-wrap:break-word}" +
    ".rz-todo .td-item.done .td-title{text-decoration:line-through;color:#8A939E}" +
    ".rz-todo .td-meta{display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:5px;font-size:12.5px;color:#5A6573}" +
    ".rz-todo .td-meta span{display:inline-flex;align-items:center;gap:4px}" +
    ".rz-todo .td-meta .late{color:#B3261E;font-weight:600}.rz-todo .td-meta .hi{color:#C2693F;font-weight:600}" +
    ".rz-todo .td-empty{padding:18px 14px;color:#5A6573;font-size:14px}" +
    ".rz-todo .td-donebar{display:flex;justify-content:space-between;align-items:center;width:100%;border:0;background:none;padding:0;cursor:pointer;font:700 12px 'Instrument Sans',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5A6573;margin:20px 0 8px}" +
    ".rz-todo .td-allclear{text-align:center;padding:26px 10px 8px;color:#5A6573}" +
    ".rz-todo .td-allclear strong{display:block;font-family:'Archivo',sans-serif;font-size:18px;color:#1F2A36;margin-bottom:4px}" +
    ".td-ov .overlaycard{color:#1F2A36}.td-ov .td-two{display:flex;gap:10px}.td-ov .td-two>div{flex:1}" +
    ".td-ov .td-pri{display:flex;gap:8px}.td-ov .td-pri button{flex:1;border:1.5px solid #C9D3DE;background:#fff;border-radius:10px;padding:10px 4px;font-weight:600;color:#1E3A5C;cursor:pointer;font-family:inherit}" +
    ".td-ov .td-pri button.on{background:#1E3A5C;color:#fff;border-color:#1E3A5C}.td-ov .td-pri button.on.hi{background:#C2693F;border-color:#C2693F}" +
    ".td-ov .td-err{color:#C0392B;font-size:.85rem;margin-top:10px}.td-ov .td-btns{display:flex;gap:10px;margin-top:16px}.td-ov .td-btns .btn{flex:1}" +
    ".td-ov .td-del{border:0;background:none;color:#B3261E;font-weight:600;font-size:.85rem;padding:12px 0 0;cursor:pointer}" +
    ".td-ov .td-by{font-size:.78rem;color:#5A6573;margin-top:10px}" +
    // home card
    ".rz-todo-mini{margin-bottom:14px}" +
    ".rz-todo-mini .tm{width:100%;text-align:left;background:#fff;border:1px solid #E3DED3;border-radius:18px;padding:14px 16px;cursor:pointer;font-family:'Instrument Sans',sans-serif;color:#1F2A36;box-shadow:0 2px 10px rgba(31,42,54,.04)}" +
    ".rz-todo-mini .tm-h{display:flex;justify-content:space-between;align-items:center;font-family:'Archivo',sans-serif;font-weight:600;font-size:15px}" +
    ".rz-todo-mini .tm-h span{font:600 12.5px 'Instrument Sans',sans-serif;color:#1E3A5C}" +
    ".rz-todo-mini .tm-row{display:flex;gap:10px;align-items:center;margin-top:9px;font-size:14px}" +
    ".rz-todo-mini .tm-row i{width:16px;height:16px;border-radius:50%;border:2px solid #B9C3CF;flex:0 0 16px}" +
    ".rz-todo-mini .tm-row.late{color:#B3261E}.rz-todo-mini .tm-row.late i{border-color:#E8A49C}";
  var stl = document.createElement("style"); stl.textContent = css; document.head.appendChild(stl);

  function api(uid, body) {
    var token = window.__rzToken && window.__rzToken(uid);
    if (!token) return Promise.reject(new Error("relogin"));
    body.token = token;
    return window.__rzInvoke("team", body).then(function (r) { if (!r || !r.success) throw new Error((r && r.relogin) ? "relogin" : (r && r.error) || "Couldn't save."); return r; });
  }
  function bucket(t) {
    var d = t.due_date, td = today();
    if (!d) return "someday";
    if (d < td) return "overdue";
    if (d === td) return "today";
    return "upcoming";
  }

  function mount(el) {
    var uid = el.getAttribute("data-uid"), me = el.getAttribute("data-name") || "";
    var S = { rows: [], owners: [], filter: "all", showDone: false };
    el.classList.add("rz-todo");
    function load() {
      el.innerHTML = '<div class="td-top"><h2>To-do</h2></div><p class="hint">Loading…</p>';
      api(uid, { action: "todo-list" }).then(function (r) { S.rows = r.rows || []; S.owners = r.owners || []; draw(); })
        .catch(function (e) { if (e.message === "relogin") window.__rzRelogin(el, "To-do"); else el.innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
    }
    function ownerName(id) { return (S.owners.filter(function (o) { return o.id === id; })[0] || {}).name || ""; }
    function item(t) {
      var b = bucket(t), meta = [];
      if (t.due_date) meta.push('<span class="' + (!t.done && b === "overdue" ? "late" : "") + '">' + esc(nice(t.due_date)) + '</span>');
      if (t.remind_at && !t.done) meta.push('<span>' + BELL + new Date(t.remind_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + '</span>');
      if (t.priority === "high" && !t.done) meta.push('<span class="hi">' + FLAG + 'High</span>');
      if (t.assigned_to) meta.push('<span>' + esc(ownerName(t.assigned_to)) + '</span>');
      if (t.job_ref) meta.push('<span>' + esc(t.job_ref) + '</span>');
      if (t.notes) meta.push('<span>' + NOTE + 'Notes</span>');
      if (t.done) meta = ['<span>Done by ' + esc(t.done_by || "") + ' · ' + esc(ago(t.done_at)) + '</span>'];
      return '<div class="td-item' + (t.done ? " done" : "") + (t.priority === "high" ? " hi" : "") + '" data-id="' + t.id + '">' +
        '<button class="td-check" aria-label="' + (t.done ? "Mark not done" : "Mark done") + ': ' + esc(t.title) + '">' + CHECK + '</button>' +
        '<div class="td-main"><div class="td-title">' + esc(t.title) + '</div>' + (meta.length ? '<div class="td-meta">' + meta.join("") + '</div>' : "") +
        (!t.done && t.job_ref && t.created_by === "Receipt upload" ? '<button class="td-mk" data-ref="' + esc(t.job_ref) + '">Set markup</button>' : "") + '</div></div>';
    }
    function draw() {
      var open = S.rows.filter(function (t) { return !t.done; }), done = S.rows.filter(function (t) { return t.done; });
      var f = open.filter(function (t) { return S.filter === "all" || (S.filter === "mine" ? t.assigned_to === uid : t.priority === "high"); });
      var groups = { overdue: [], today: [], upcoming: [], someday: [] };
      f.forEach(function (t) { groups[bucket(t)].push(t); });
      groups.upcoming.sort(function (a, b) { return a.due_date.localeCompare(b.due_date); });
      var html = '<div class="td-top"><h2>To-do</h2><span class="td-count">' + open.length + ' open</span></div>' +
        '<div class="td-add"><label for="td-new" style="position:absolute;left:-9999px">Add a to-do</label><input id="td-new" placeholder="Add a to-do…" autocomplete="off"><button aria-label="Add">+</button></div>' +
        '<div class="td-chips">' + [["all", "All"], ["mine", "For me"], ["high", "High priority"]].map(function (c) {
          return '<button class="' + (S.filter === c[0] ? "on" : "") + '" data-f="' + c[0] + '">' + c[1] + '</button>';
        }).join("") + '</div>';
      var any = false;
      [["overdue", "Overdue"], ["today", "Today"], ["upcoming", "Upcoming"], ["someday", "No date"]].forEach(function (g) {
        if (!groups[g[0]].length) return;
        any = true;
        html += '<div class="td-h' + (g[0] === "overdue" ? " bad" : "") + '"><span>' + g[1] + '</span><span>' + groups[g[0]].length + '</span></div>' +
          '<div class="td-list">' + groups[g[0]].map(item).join("") + '</div>';
      });
      if (!any) html += '<div class="td-allclear"><strong>All clear</strong>' + (open.length ? "Nothing matches this filter." : "Nothing on the list — add something above.") + '</div>';
      if (done.length) {
        html += '<button class="td-donebar"><span>Completed · ' + done.length + '</span><span>' + (S.showDone ? "Hide" : "Show") + '</span></button>' +
          (S.showDone ? '<div class="td-list">' + done.slice(0, 50).map(item).join("") + '</div>' : "");
      }
      el.innerHTML = html;
      var inp = el.querySelector("#td-new");
      function quickAdd() {
        var v = inp.value.trim(); if (!v) return;
        inp.value = "";
        api(uid, { action: "todo-save", todo: { title: v, assigned_to: S.filter === "mine" ? uid : null, priority: S.filter === "high" ? "high" : "normal" } })
          .then(function (r) { S.rows.unshift(r.row); draw(); el.querySelector("#td-new").focus(); }).catch(function (e) { alert(e.message); });
      }
      inp.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); quickAdd(); } };
      el.querySelector(".td-add button").onclick = quickAdd;
      Array.prototype.forEach.call(el.querySelectorAll("[data-f]"), function (b) { b.onclick = function () { S.filter = b.getAttribute("data-f"); draw(); }; });
      var db = el.querySelector(".td-donebar"); if (db) db.onclick = function () { S.showDone = !S.showDone; draw(); };
      Array.prototype.forEach.call(el.querySelectorAll(".td-item"), function (row) {
        var t = S.rows.filter(function (x) { return x.id === row.getAttribute("data-id"); })[0];
        row.querySelector(".td-check").onclick = function () {
          var nd = !t.done;
          row.classList.toggle("done", nd);
          setTimeout(function () { row.classList.add("leaving"); }, 220);
          api(uid, { action: "todo-toggle", id: t.id, done: nd }).then(function (r) {
            Object.assign(t, r.row); setTimeout(draw, 450);
          }).catch(function (e) { row.classList.remove("done", "leaving"); alert(e.message); });
        };
        row.querySelector(".td-main").onclick = function () { editor(t); };
        var mk = row.querySelector(".td-mk");
        if (mk) mk.onclick = function (e) {
          e.stopPropagation();
          if (!window.__rzMarkup) return alert("Reload the app to use the markup editor.");
          window.__rzMarkup(t.job_ref, uid, function () { load(); });
        };
      });
    }
    function editor(t) {
      var pri = t.priority || "normal";
      var ra = t.remind_at ? new Date(t.remind_at) : null;
      var raVal = ra ? ymd(ra) + "T" + pad(ra.getHours()) + ":" + pad(ra.getMinutes()) : "";
      var ov = document.createElement("div"); ov.className = "overlay td-ov";
      ov.innerHTML = '<div class="overlaycard"><h3 style="margin-top:0">To-do</h3>' +
        '<label>What needs doing</label><input class="f-title" value="' + esc(t.title) + '">' +
        '<label>Notes</label><textarea class="f-notes" rows="4" placeholder="Any details, numbers, who to call…">' + esc(t.notes || "") + '</textarea>' +
        '<div class="td-two"><div><label>Due</label><input type="date" class="f-due" value="' + esc(t.due_date || "") + '"></div>' +
        '<div><label>Remind me</label><input type="datetime-local" class="f-rem" value="' + esc(raVal) + '"></div></div>' +
        '<label>Priority</label><div class="td-pri"><button type="button" data-p="normal"' + (pri === "normal" ? ' class="on"' : "") + '>Normal</button>' +
        '<button type="button" data-p="high" class="hi' + (pri === "high" ? " on" : "") + '">High</button></div>' +
        '<div class="td-two"><div><label>For</label><select class="f-who"><option value="">Anyone</option>' + S.owners.map(function (o) {
          return '<option value="' + esc(o.id) + '"' + (t.assigned_to === o.id ? " selected" : "") + '>' + esc(o.name) + '</option>'; }).join("") + '</select></div>' +
        '<div><label>Job (optional)</label><input class="f-job" placeholder="RNW-0018" value="' + esc(t.job_ref || "") + '"></div></div>' +
        '<p class="td-by">Added by ' + esc(t.created_by || "") + ' · ' + esc(ago(t.created_at)) + (t.done ? ' · done by ' + esc(t.done_by || "") + ' ' + esc(ago(t.done_at)) : "") + '</p>' +
        '<div class="td-err" hidden></div><div class="td-btns"><button class="btn ghost f-cancel">Cancel</button><button class="btn primary f-save">Save</button></div>' +
        '<button class="td-del">Delete</button></div>';
      document.body.appendChild(ov);
      var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
      function q(s) { return ov.querySelector(s); }
      function close() { ov.remove(); document.body.style.overflow = prev; }
      Array.prototype.forEach.call(ov.querySelectorAll(".td-pri button"), function (b) {
        b.onclick = function () { pri = b.getAttribute("data-p"); Array.prototype.forEach.call(ov.querySelectorAll(".td-pri button"), function (x) { x.classList.toggle("on", x === b); }); };
      });
      q(".f-cancel").onclick = close;
      q(".f-save").onclick = function () {
        var b = this; b.disabled = true;
        var rem = q(".f-rem").value;
        api(uid, { action: "todo-save", todo: { id: t.id, title: q(".f-title").value, notes: q(".f-notes").value, due_date: q(".f-due").value,
          remind_at: rem ? new Date(rem).toISOString() : null, priority: pri, assigned_to: q(".f-who").value, job_ref: q(".f-job").value.trim().toUpperCase() } })
          .then(function (r) { Object.assign(t, r.row); close(); draw(); })
          .catch(function (e) { q(".td-err").textContent = e.message; q(".td-err").hidden = false; b.disabled = false; });
      };
      q(".td-del").onclick = function () {
        if (!confirm("Delete this to-do?")) return;
        api(uid, { action: "todo-delete", id: t.id }).then(function () { S.rows = S.rows.filter(function (x) { return x.id !== t.id; }); close(); draw(); });
      };
    }
    load();
  }

  // small card on Home: what's due today / overdue
  function mini(el) {
    var uid = el.getAttribute("data-uid");
    api(uid, { action: "todo-list" }).then(function (r) {
      var open = (r.rows || []).filter(function (t) { return !t.done; });
      if (!open.length) { el.innerHTML = ""; return; }
      var due = open.filter(function (t) { var b = bucket(t); return b === "overdue" || b === "today"; });
      var show = (due.length ? due : open).slice(0, 3);
      el.innerHTML = '<button class="tm"><div class="tm-h">To-do<span>' + (due.length ? due.length + " due" : open.length + " open") + ' →</span></div>' +
        show.map(function (t) { return '<div class="tm-row' + (bucket(t) === "overdue" ? " late" : "") + '"><i></i>' + esc(t.title) + '</div>'; }).join("") + '</button>';
      el.querySelector(".tm").onclick = function () {
        var b = Array.prototype.filter.call(document.querySelectorAll(".navbtn"), function (x) { return /Manage/.test(x.textContent); })[0];
        if (b) { b.click(); setTimeout(function () { var r2 = Array.prototype.filter.call(document.querySelectorAll(".linkrow"), function (x) { return /To-do/.test(x.textContent); })[0]; if (r2) r2.click(); }, 60); }
      };
    }).catch(function () { el.innerHTML = ""; });
  }

  function scan() {
    var els = document.querySelectorAll(".rz-todo-full:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); mount(els[i]); }
    var m = document.querySelectorAll(".rz-todo-mini:not([data-ready])");
    for (var j = 0; j < m.length; j++) { m[j].setAttribute("data-ready", "1"); mini(m[j]); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
