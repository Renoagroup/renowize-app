/* Renowize field app — Timesheets (v1)
   Workers log each day they worked: the date, the job or site, start/finish and break (or just hours), and notes.
   Owners see everyone's hours by week or month, by person and by project, set hourly rates, approve, query or
   mark paid, and export a CSV for payroll. Everything is stored and checked on the server (workers only ever see
   and change their own days, and can't change a day once it's approved). */
(function () {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function monday(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); var w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function nice(s) { return parse(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); }
  function hrs(n) { var v = Math.round((Number(n) || 0) * 100) / 100; return (v % 1 === 0 ? v.toFixed(0) : v.toFixed(2).replace(/0$/, "")) + "h"; }
  function gbp(n) { return "£" + (Number(n) || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function calc(start, end, brk) {
    if (!/^\d\d:\d\d$/.test(start || "") || !/^\d\d:\d\d$/.test(end || "")) return null;
    var a = start.split(":"), b = end.split(":");
    var m = (+b[0] * 60 + +b[1]) - (+a[0] * 60 + +a[1]);
    if (m <= 0) m += 1440;
    m -= Number(brk) || 0;
    return m > 0 ? Math.round(m / 60 * 100) / 100 : null;
  }
  var STATUS = {
    submitted: ["Submitted", "background:#E6EEF6;color:#2E4D73"],
    approved: ["Approved", "background:#E3F1E8;color:#24603D"],
    paid: ["Paid", "background:#1E3A5C;color:#fff"],
    queried: ["Queried", "background:#FFF1D6;color:#8A5A00"],
  };
  function pill(s) { var x = STATUS[s] || STATUS.submitted; return '<span class="hr-pill" style="' + x[1] + '">' + x[0] + '</span>'; }

  var css =
    ".rz-hours .hr-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}" +
    ".rz-hours .hr-top h2{margin:0}" +
    ".rz-hours .hr-chips{display:flex;gap:8px;margin:12px 0 4px;overflow-x:auto;padding-bottom:2px}" +
    ".rz-hours .chip.on{background:#1E3A5C;color:#fff;border-color:#1E3A5C}" +
    ".rz-hours .hr-big{display:flex;gap:10px;margin-top:12px}" +
    ".rz-hours .hr-tile{flex:1;background:#fff;border-radius:14px;padding:14px;box-shadow:0 1px 2px rgba(20,40,62,.06),0 2px 8px rgba(20,40,62,.05)}" +
    ".rz-hours .hr-tile .k{font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;color:#5C6E81;font-weight:600}" +
    ".rz-hours .hr-tile .v{font-family:'Archivo',sans-serif;font-size:1.4rem;font-weight:700;color:#1E3A5C;margin-top:3px}" +
    ".rz-hours .hr-row{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid #E7E1D5}" +
    ".rz-hours .hr-row:first-child{border-top:0}" +
    ".rz-hours .hr-row .main{flex:1;min-width:0;cursor:pointer}" +
    ".rz-hours .hr-row .t{font-weight:600;color:#1E3A5C}" +
    ".rz-hours .hr-row .m{font-size:.8rem;color:#5C6E81;margin-top:2px}" +
    ".rz-hours .hr-row .h{font-family:'Archivo',sans-serif;font-weight:700;color:#1E3A5C;white-space:nowrap;text-align:right}" +
    ".rz-hours .hr-row input[type=checkbox]{width:22px;height:22px;margin-top:2px;accent-color:#1E3A5C}" +
    ".hr-pill{display:inline-block;font-size:.64rem;font-weight:700;padding:3px 8px;border-radius:999px;margin-top:5px}" +
    ".rz-hours .hr-week{font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:#5C6E81;font-weight:700;margin:16px 0 6px;display:flex;justify-content:space-between}" +
    ".rz-hours .hr-person{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #E7E1D5}" +
    ".rz-hours .hr-person:first-child{border-top:0}" +
    ".rz-hours .hr-person .n{font-weight:600;color:#1E3A5C}.rz-hours .hr-person .m{font-size:.8rem;color:#5C6E81}" +
    ".rz-hours .hr-rate{display:flex;align-items:center;gap:6px}.rz-hours .hr-rate input{width:84px;padding:8px 10px}" +
    ".rz-hours .hr-bulk{position:sticky;bottom:calc(76px + env(safe-area-inset-bottom,0px));background:#1E3A5C;color:#fff;border-radius:14px;padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px;box-shadow:0 8px 24px rgba(20,40,62,.25)}" +
    ".rz-hours .hr-bulk .btn{padding:8px 12px;font-size:.8rem}" +
    ".rz-hours .hr-bulk .btn.ghost{background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.3)}" +
    ".hr-ov .overlaycard{color:#1E3A5C}.hr-ov .hr-two{display:flex;gap:10px}.hr-ov .hr-two>div{flex:1}" +
    ".hr-ov .hr-breaks{display:flex;gap:6px;flex-wrap:wrap}.hr-ov .hr-breaks button{flex:1;min-width:52px;border:1.5px solid #C9D3DE;background:#fff;border-radius:10px;padding:10px 4px;font-weight:600;color:#1E3A5C;cursor:pointer;font-family:inherit}" +
    ".hr-ov .hr-breaks button.on{background:#1E3A5C;color:#fff;border-color:#1E3A5C}" +
    ".hr-ov .hr-total{margin-top:14px;padding:12px 14px;border-radius:12px;background:#F5F1E9;font-weight:600;display:flex;justify-content:space-between}" +
    ".hr-ov .hr-err{color:#C0392B;font-size:.85rem;margin-top:10px}" +
    ".hr-ov .hr-btns{display:flex;gap:10px;margin-top:16px}.hr-ov .hr-btns .btn{flex:1}" +
    ".hr-ov .hr-del{border:0;background:none;color:#B3261E;font-weight:600;font-size:.85rem;padding:12px 0 0;cursor:pointer}";

  function addCss() {
    if (document.getElementById("rz-hr-css")) return;
    var st = document.createElement("style"); st.id = "rz-hr-css"; st.textContent = css; document.head.appendChild(st);
  }

  function call(body) { return window.__rzInvoke("team", body); }

  // jobs this person can log against (owners: all live jobs; workers: jobs they're assigned to)
  function myJobs(uid, owner) {
    if (!window.__rnwSB) return Promise.resolve([]);
    return window.__rnwSB.from("kv").select("value").eq("key", "jobs-index").maybeSingle().then(function (r) {
      var jobs = (r && r.data && r.data.value && r.data.value.jobs) || [];
      return jobs.filter(function (j) {
        if (/cancel|lost|declin/i.test(j.status || "")) return false;
        return owner || (j.assigned || []).indexOf(uid) >= 0;
      }).sort(function (a, b) { return String(b.updated || "").localeCompare(String(a.updated || "")); });
    }).catch(function () { return []; });
  }

  var RANGES = [
    ["week", "This week", function () { var m = monday(new Date()); return [m, addDays(m, 6)]; }],
    ["last", "Last week", function () { var m = addDays(monday(new Date()), -7); return [m, addDays(m, 6)]; }],
    ["month", "This month", function () { var n = new Date(); return [new Date(n.getFullYear(), n.getMonth(), 1), new Date(n.getFullYear(), n.getMonth() + 1, 0)]; }],
    ["prev", "Last month", function () { var n = new Date(); return [new Date(n.getFullYear(), n.getMonth() - 1, 1), new Date(n.getFullYear(), n.getMonth(), 0)]; }],
  ];

  function mount(el) {
    var uid = el.getAttribute("data-uid"), owner = el.getAttribute("data-role") === "owner";
    var token = window.__rzToken && window.__rzToken(uid);
    if (!token) { window.__rzRelogin(el, owner ? "Timesheets" : "Hours"); return; }
    var st = { range: owner ? "last" : "week", person: "", tab: owner ? "people" : "mine", data: null, sel: {}, jobs: [] };
    myJobs(uid, owner).then(function (j) { st.jobs = j; });

    function load() {
      var r = RANGES.filter(function (x) { return x[0] === st.range; })[0][2]();
      el.innerHTML = '<div class="hr-top"><h2>' + (owner ? "Timesheets" : "My hours") + '</h2></div><p class="hint">Loading…</p>';
      call({ action: "ts-list", token: token, from: ymd(r[0]), to: ymd(r[1]) }).then(function (res) {
        if (res && res.relogin) { window.__rzRelogin(el, "Hours"); return; }
        if (!res || !res.success) throw new Error((res && res.error) || "Couldn't load hours.");
        st.data = res; st.sel = {};
        draw();
        if (!owner) call({ action: "ts-suggest", token: token }).then(function (s) {
          st.sugg = (s && s.success && s.suggestions) || [];
          if (st.sugg.length) draw();
        }).catch(function () {});
      }).catch(function (e) {
        el.innerHTML = '<div class="card"><h2 style="margin-top:0">Hours</h2><p class="hint">' + esc(e.message) + '</p><div class="btnrow"><button class="btn ghost small hr-retry">Try again</button></div></div>';
        el.querySelector(".hr-retry").onclick = load;
      });
    }

    function rateOf(id) { var r = (st.data.rates || []).filter(function (x) { return x.user_id === id; })[0]; return r ? Number(r.hourly_rate) : null; }

    function entryRow(e, withPerson, selectable) {
      var times = e.start_time && e.end_time ? e.start_time + "–" + e.end_time + (e.break_mins ? " · " + e.break_mins + "m break" : "") : "";
      return '<div class="hr-row">' +
        (selectable ? '<input type="checkbox" data-id="' + e.id + '"' + (st.sel[e.id] ? " checked" : "") + ' aria-label="Select">' : "") +
        '<div class="main" data-id="' + e.id + '"><div class="t">' + (withPerson ? esc(e.user_name) + " · " : "") + esc(nice(e.work_date)) + '</div>' +
        '<div class="m">' + esc([e.job_ref, e.job_title || e.site].filter(Boolean).join(" — ")) + '</div>' +
        (times ? '<div class="m">' + esc(times) + '</div>' : "") +
        (e.notes ? '<div class="m">' + esc(e.notes) + '</div>' : "") +
        (e.owner_note ? '<div class="m" style="color:#8A5A00">Owner: ' + esc(e.owner_note) + '</div>' : "") +
        pill(e.status) + '</div><div class="h">' + hrs(e.hours) + '</div></div>';
    }

    function draw() {
      var rows = st.data.rows || [];
      var total = rows.reduce(function (s, e) { return s + Number(e.hours); }, 0);
      var html = '<div class="hr-top"><h2>' + (owner ? "Timesheets" : "My hours") + '</h2>' +
        '<button class="btn primary small hr-add">+ Log a day</button></div>' +
        '<div class="hr-chips">' + RANGES.map(function (r) { return '<button class="chip' + (st.range === r[0] ? " on" : "") + '" data-r="' + r[0] + '">' + r[1] + '</button>'; }).join("") + '</div>';

      if (!owner) {
        var days = {}; rows.forEach(function (e) { days[e.work_date] = 1; });
        html += '<div class="hr-big"><div class="hr-tile"><div class="k">Hours</div><div class="v">' + hrs(total) + '</div></div>' +
          '<div class="hr-tile"><div class="k">Days</div><div class="v">' + Object.keys(days).length + '</div></div></div>';
        if (st.sugg && st.sugg.length) {
          html += '<div class="card hr-sugg" style="margin-top:12px"><h3 style="margin:0 0 2px">Ready to confirm</h3>' +
            '<p class="hint" style="margin-top:0">From your Start day / End day taps. Tap one to check the break and save it.</p>' +
            st.sugg.map(function (g, i) {
              return '<div class="hr-row"><div class="main" data-sugg="' + i + '"><div class="t">' + esc(nice(g.work_date)) + '</div>' +
                '<div class="m">' + esc([g.job_ref, g.job_title].filter(Boolean).join(" — ")) + '</div>' +
                '<div class="m">' + esc(g.start_time + "–" + g.end_time) + (g.far ? " · tapped away from site" : "") + '</div></div>' +
                '<div class="h">' + hrs(g.hours) + '</div></div>';
            }).join("") + '</div>';
        }
        if (!rows.length) html += '<div class="card" style="margin-top:12px"><p class="hint" style="margin:0">Nothing logged for this period yet. Tap “Log a day” after each day on site.</p></div>';
        else {
          var weeks = {};
          rows.forEach(function (e) { var k = ymd(monday(parse(e.work_date))); (weeks[k] = weeks[k] || []).push(e); });
          Object.keys(weeks).sort().reverse().forEach(function (k) {
            var w = weeks[k], t = w.reduce(function (s, e) { return s + Number(e.hours); }, 0);
            html += '<div class="hr-week"><span>Week of ' + esc(nice(k)) + '</span><span>' + hrs(t) + '</span></div><div class="card">' +
              w.map(function (e) { return entryRow(e, false, false); }).join("") + '</div>';
          });
        }
        el.innerHTML = html;
      } else {
        var people = {};
        (st.data.team || []).forEach(function (u) { people[u.id] = { id: u.id, name: u.name, hours: 0, entries: 0, pending: 0 }; });
        rows.forEach(function (e) {
          var p = people[e.user_id] = people[e.user_id] || { id: e.user_id, name: e.user_name, hours: 0, entries: 0, pending: 0 };
          p.hours += Number(e.hours); p.entries++; if (e.status === "submitted" || e.status === "queried") p.pending++;
        });
        var cost = 0;
        Object.keys(people).forEach(function (id) { var r = rateOf(id); if (r) cost += people[id].hours * r; });
        html += '<div class="hr-big"><div class="hr-tile"><div class="k">Team hours</div><div class="v">' + hrs(total) + '</div></div>' +
          '<div class="hr-tile"><div class="k">Labour cost</div><div class="v">' + gbp(cost) + '</div></div></div>' +
          '<div class="fin-tabs" style="display:flex;gap:6px;margin:16px 0 6px">' +
          [["people", "By person"], ["projects", "By project"], ["entries", "All days (" + rows.length + ")"]].map(function (t) {
            return '<button class="btn ' + (st.tab === t[0] ? "primary" : "ghost") + ' small" style="flex:1" data-t="' + t[0] + '">' + t[1] + '</button>';
          }).join("") + '</div>';

        if (st.tab === "people") {
          html += '<div class="card">' + Object.keys(people).map(function (id) {
            var p = people[id], r = rateOf(id);
            return '<div class="hr-person"><div style="cursor:pointer" data-person="' + esc(id) + '"><div class="n">' + esc(p.name) + '</div>' +
              '<div class="m">' + hrs(p.hours) + ' · ' + p.entries + ' day' + (p.entries === 1 ? "" : "s") + (p.pending ? ' · ' + p.pending + ' to approve' : "") +
              (r ? ' · ' + gbp(p.hours * r) : "") + '</div></div>' +
              '<label class="hr-rate"><span class="m">£/h</span><input inputmode="decimal" data-rate="' + esc(id) + '" value="' + (r != null ? r : "") + '" placeholder="Rate" aria-label="Hourly rate for ' + esc(p.name) + '"></label></div>';
          }).join("") + '</div><p class="hint">Tap a name to see their days. Rates are only visible to owners.</p>';
        } else if (st.tab === "projects") {
          var proj = {};
          rows.forEach(function (e) {
            var k = e.job_ref || ("Site: " + (e.site || "other"));
            var p = proj[k] = proj[k] || { name: e.job_ref ? e.job_ref + (e.job_title ? " — " + e.job_title : "") : (e.site || "Other site"), hours: 0, cost: 0, who: {} };
            p.hours += Number(e.hours); p.who[e.user_name] = 1; var r = rateOf(e.user_id); if (r) p.cost += Number(e.hours) * r;
          });
          var keys = Object.keys(proj).sort(function (a, b) { return proj[b].hours - proj[a].hours; });
          html += '<div class="card">' + (keys.length ? keys.map(function (k) {
            var p = proj[k];
            return '<div class="hr-person"><div><div class="n">' + esc(p.name) + '</div><div class="m">' + esc(Object.keys(p.who).join(", ")) + '</div></div>' +
              '<div style="text-align:right"><div class="n">' + hrs(p.hours) + '</div>' + (p.cost ? '<div class="m">' + gbp(p.cost) + '</div>' : "") + '</div></div>';
          }).join("") : '<p class="hint" style="margin:0">No hours logged in this period.</p>') + '</div>';
        } else {
          var list = rows.filter(function (e) { return !st.person || e.user_id === st.person; });
          if (st.person) html += '<p class="hint">Showing ' + esc((people[st.person] || {}).name || "") + ' · <a href="#" class="hr-allp">show everyone</a></p>';
          html += '<div class="card">' + (list.length ? list.map(function (e) { return entryRow(e, !st.person, true); }).join("") : '<p class="hint" style="margin:0">No hours logged in this period.</p>') + '</div>';
          var n = Object.keys(st.sel).filter(function (k) { return st.sel[k]; }).length;
          html += '<div class="hr-bulk"' + (n ? "" : " hidden") + '><strong style="flex:1">' + n + ' selected</strong>' +
            '<button class="btn ghost" data-s="queried">Query</button><button class="btn ghost" data-s="approved">Approve</button><button class="btn primary" data-s="paid" style="background:#fff;color:#1E3A5C">Mark paid</button></div>' +
            '<div class="btnrow" style="margin-top:10px"><button class="btn ghost small hr-all">Select all</button><button class="btn ghost small hr-csv">Export CSV</button></div>';
        }
        el.innerHTML = html;
      }
      wire();
    }

    function wire() {
      el.querySelector(".hr-add").onclick = function () { editor(null); };
      each(".hr-chips .chip", function (b) { b.onclick = function () { st.range = b.getAttribute("data-r"); load(); }; });
      each("[data-t]", function (b) { b.onclick = function () { st.tab = b.getAttribute("data-t"); draw(); }; });
      each(".hr-row .main", function (m) {
        m.onclick = function () { var e = find(m.getAttribute("data-id")); if (e) editor(e); };
      });
      each("[data-sugg]", function (b) {
        b.onclick = function () { var g = st.sugg[+b.getAttribute("data-sugg")]; if (g) editor(null, g); };
      });
      each("[data-person]", function (b) { b.onclick = function () { st.person = b.getAttribute("data-person"); st.tab = "entries"; draw(); }; });
      var ap = el.querySelector(".hr-allp"); if (ap) ap.onclick = function (ev) { ev.preventDefault(); st.person = ""; draw(); };
      each("input[data-rate]", function (inp) {
        inp.onchange = function () {
          var v = parseFloat(String(inp.value).replace(/[£,\s]/g, ""));
          if (!(v >= 0)) return;
          call({ action: "ts-rate", token: token, userId: inp.getAttribute("data-rate"), rate: v }).then(function (res) {
            if (!res || !res.success) throw new Error((res && res.error) || "Couldn't save the rate.");
            var r = (st.data.rates || []).filter(function (x) { return x.user_id === inp.getAttribute("data-rate"); })[0];
            if (r) r.hourly_rate = v; else (st.data.rates = st.data.rates || []).push({ user_id: inp.getAttribute("data-rate"), hourly_rate: v });
            draw();
          }).catch(function (e) { alert(e.message); });
        };
      });
      each(".hr-row input[type=checkbox]", function (c) {
        c.onchange = function () { st.sel[c.getAttribute("data-id")] = c.checked; draw(); };
      });
      var all = el.querySelector(".hr-all");
      if (all) all.onclick = function () {
        (st.data.rows || []).forEach(function (e) { if (!st.person || e.user_id === st.person) st.sel[e.id] = true; });
        draw();
      };
      each(".hr-bulk [data-s]", function (b) {
        b.onclick = function () {
          var ids = Object.keys(st.sel).filter(function (k) { return st.sel[k]; });
          var status = b.getAttribute("data-s"), note = null;
          if (status === "queried") { note = prompt("What do you want to query? (they'll see this note)"); if (note === null) return; }
          b.disabled = true;
          call({ action: "ts-status", token: token, ids: ids, status: status, note: note }).then(function (res) {
            if (!res || !res.success) throw new Error((res && res.error) || "Couldn't update.");
            (st.data.rows || []).forEach(function (e) { if (st.sel[e.id]) { e.status = status; e.owner_note = note; } });
            st.sel = {}; draw();
          }).catch(function (e) { alert(e.message); b.disabled = false; });
        };
      });
      var csv = el.querySelector(".hr-csv");
      if (csv) csv.onclick = exportCsv;
    }
    function each(sel, fn) { Array.prototype.forEach.call(el.querySelectorAll(sel), fn); }
    function find(id) { return (st.data.rows || []).filter(function (e) { return e.id === id; })[0]; }

    function exportCsv() {
      var rows = (st.data.rows || []).filter(function (e) { return !st.person || e.user_id === st.person; });
      var head = ["Date", "Name", "Job", "Job title", "Site", "Start", "Finish", "Break (mins)", "Hours", "Rate", "Amount", "Status", "Notes"];
      var lines = [head].concat(rows.slice().reverse().map(function (e) {
        var r = rateOf(e.user_id);
        return [e.work_date, e.user_name, e.job_ref || "", e.job_title || "", e.site || "", e.start_time || "", e.end_time || "", e.break_mins || 0,
          e.hours, r != null ? r : "", r != null ? (Number(e.hours) * r).toFixed(2) : "", e.status, e.notes || ""];
      })).map(function (r) { return r.map(function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); });
      var blob = new Blob([lines.join("\n")], { type: "text/csv" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "renowize-timesheets-" + st.data.from + "-to-" + st.data.to + ".csv";
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }

    function editor(e, pre) {
      var src = e || pre || null;
      var locked = e && !owner && (e.status === "approved" || e.status === "paid");
      var team = owner ? (st.data.team || []) : [];
      var brk = e ? e.break_mins || 0 : 30;
      var jobOpts = st.jobs.map(function (j) {
        return '<option value="' + esc(j.ref) + '"' + (src && src.job_ref === j.ref ? " selected" : "") + '>' + esc(j.ref + " — " + (j.title || "")) + '</option>';
      }).join("");
      var ov = document.createElement("div");
      ov.className = "overlay hr-ov";
      ov.innerHTML = '<div class="overlaycard"><h3 style="margin-top:0">' + (e ? (locked ? "Day worked" : "Edit day") : pre ? "Confirm day" : "Log a day") + '</h3>' +
        (owner && !e ? '<label>Who</label><select class="f-who">' + team.map(function (u) { return '<option value="' + esc(u.id) + '"' + (u.id === uid ? " selected" : "") + '>' + esc(u.name) + '</option>'; }).join("") + '</select>' : "") +
        '<label>Date</label><input type="date" class="f-date" max="' + ymd(new Date()) + '" value="' + esc(src ? src.work_date : ymd(new Date())) + '">' +
        '<label>Job</label><select class="f-job"><option value="">Other site (type it below)</option>' + jobOpts +
          (pre && pre.job_ref && !st.jobs.some(function (j) { return j.ref === pre.job_ref; }) ? '<option value="' + esc(pre.job_ref) + '" selected>' + esc(pre.job_ref + " — " + (pre.job_title || "")) + '</option>' : "") + '</select>' +
        '<div class="f-sitewrap"><label>Site / address</label><input class="f-site" placeholder="e.g. 12 High St, Enfield" value="' + esc(e && !e.job_ref ? e.site || "" : "") + '"></div>' +
        '<div class="hr-two"><div><label>Start</label><input type="time" class="f-start" value="' + esc(src ? src.start_time || "" : "08:00") + '"></div>' +
        '<div><label>Finish</label><input type="time" class="f-end" value="' + esc(src ? src.end_time || "" : "16:30") + '"></div></div>' +
        '<label>Break</label><div class="hr-breaks">' + [0, 15, 30, 45, 60].map(function (m) {
          return '<button type="button" data-b="' + m + '"' + (m === brk ? ' class="on"' : "") + '>' + (m ? m + "m" : "None") + '</button>';
        }).join("") + '</div>' +
        '<label>Notes (optional)</label><textarea class="f-notes" rows="2" placeholder="What you did, materials collected…">' + esc(e ? e.notes || "" : "") + '</textarea>' +
        '<div class="hr-total"><span>Hours</span><span class="f-total">–</span></div>' +
        (e && e.owner_note ? '<p class="hint" style="color:#8A5A00">Owner: ' + esc(e.owner_note) + '</p>' : "") +
        (locked ? '<p class="hint">This day has been ' + (e.status === "paid" ? "paid" : "approved") + ' — ask an owner if something needs changing.</p>' : "") +
        '<div class="hr-err" hidden></div>' +
        '<div class="hr-btns"><button type="button" class="btn ghost f-cancel">' + (locked ? "Close" : "Cancel") + '</button>' +
        (locked ? "" : '<button type="button" class="btn primary f-save">Save</button>') + '</div>' +
        (e && !locked ? '<button type="button" class="hr-del">Delete this day</button>' : "") + '</div>';
      document.body.appendChild(ov);
      var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
      function q(s) { return ov.querySelector(s); }
      function close() { ov.remove(); document.body.style.overflow = prev; }
      function upd() {
        var h = calc(q(".f-start").value, q(".f-end").value, brk);
        q(".f-total").textContent = h ? hrs(h) : "–";
        q(".f-sitewrap").style.display = q(".f-job").value ? "none" : "";
      }
      Array.prototype.forEach.call(ov.querySelectorAll(".hr-breaks button"), function (b) {
        b.onclick = function () { brk = +b.getAttribute("data-b"); Array.prototype.forEach.call(ov.querySelectorAll(".hr-breaks button"), function (x) { x.classList.toggle("on", x === b); }); upd(); };
      });
      ["f-start", "f-end", "f-job"].forEach(function (c) { q("." + c).oninput = upd; q("." + c).onchange = upd; });
      if (locked) Array.prototype.forEach.call(ov.querySelectorAll("input,select,textarea,.hr-breaks button"), function (x) { x.disabled = true; });
      q(".f-cancel").onclick = close;
      upd();
      var save = q(".f-save");
      if (save) save.onclick = function () {
        var err = q(".hr-err"); err.hidden = true;
        var job = q(".f-job").value, j = st.jobs.filter(function (x) { return x.ref === job; })[0] || (pre && pre.job_ref === job ? { title: pre.job_title } : null);
        var entry = {
          id: e ? e.id : undefined, work_date: q(".f-date").value, job_ref: job, job_title: j ? j.title : "",
          site: job ? "" : q(".f-site").value.trim(), start_time: q(".f-start").value, end_time: q(".f-end").value,
          break_mins: brk, notes: q(".f-notes").value.trim(), user_id: q(".f-who") ? q(".f-who").value : undefined,
        };
        if (!calc(entry.start_time, entry.end_time, brk)) { err.textContent = "Check the start and finish times."; err.hidden = false; return; }
        save.disabled = true; save.textContent = "Saving…";
        call({ action: "ts-save", token: token, entry: entry }).then(function (res) {
          if (!res || !res.success) throw new Error((res && res.error) || "Couldn't save.");
          close(); load();
        }).catch(function (x) { err.textContent = x.message; err.hidden = false; save.disabled = false; save.textContent = "Save"; });
      };
      var del = q(".hr-del");
      if (del) del.onclick = function () {
        if (!confirm("Delete this day?")) return;
        call({ action: "ts-delete", token: token, id: e.id }).then(function (res) {
          if (!res || !res.success) throw new Error((res && res.error) || "Couldn't delete.");
          close(); load();
        }).catch(function (x) { var err = q(".hr-err"); err.textContent = x.message; err.hidden = false; });
      };
    }

    load();
  }

  function scan() {
    var els = document.querySelectorAll(".rz-hours:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); mount(els[i]); }
  }
  addCss();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
