/* Renowize field app — Leads (owners). One place for every way work comes in:
   Website enquiries (the existing quote-form list) · Prospects (people found in Apollo, emailed personally from
   Cagkan's mailbox after approval, with automatic follow-ups) · Tenders (public contracts for building works in
   London) · Messages (only the conversations with prospects, filtered out of the mailbox).
   Server: the "leads" function, which also runs on its own every 15 minutes. */
(function () {
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function gbp0(n) { return n ? "£" + Math.round(Number(n)).toLocaleString("en-GB") : ""; }
  function dtt(s) { if (!s) return ""; var d = new Date(s), t = new Date(); return d.toDateString() === t.toDateString() ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
  function dt(s) { return s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; }
  function daysTo(s) { return s ? Math.ceil((new Date(s) - new Date()) / 86400000) : null; }
  function nm(p) { return [p.first_name, p.last_name].filter(Boolean).join(" ") || p.email || "Unknown"; }
  function initials(p) { return ((p.first_name || "?")[0] + ((p.last_name || "")[0] || "")).toUpperCase(); }

  var STATUS = {
    draft: ["To approve", "amber"], new: ["Needs a draft", "amber"], approved: ["Approved · sending soon", "blue"], sent: ["Emailed", "blue"],
    replied: ["Replied", "clay"], interested: ["Interested", "green"], won: ["Won", "green"], not_now: ["Not now", "grey"], not_interested: ["Not interested", "grey"],
    no_reply: ["No reply", "grey"], opted_out: ["Do not email", "red"], bounced: ["Bounced", "red"], skipped: ["Skipped", "grey"]
  };
  var TSTAT = { new: "New", interested: "Interested", bidding: "Bidding", ignored: "Not for us", won: "Won", lost: "Lost" };

  var css =
    ".rz-leads[data-alt='1']>:not(.back):not(.rz-lx){display:none!important}.rz-leads[data-alt='0'] .rz-lx{margin-bottom:14px}" +
    ".rz-lx .l-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:2px}.rz-lx .l-top h2{margin:0}" +
    ".rz-lx .l-sub{font-size:.86rem;color:var(--rz-muted,#5A6573);margin:2px 0 0}" +
    ".rz-lx .l-gear{width:46px;height:46px;border-radius:12px;border:1.5px solid #C9D3DE;background:#fff;color:var(--rz-navy,#1E3A5C);display:flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 auto}" +
    ".rz-lx .l-gear svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2}" +
    ".rz-lx .l-stats{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:14px 0 4px}" +
    ".rz-lx .l-stat{background:#fff;border:0;border-radius:18px;padding:12px 14px;text-align:left;cursor:pointer;font:inherit;color:inherit;box-shadow:var(--rz-shadow,0 1px 2px rgba(20,33,61,.06),0 4px 14px rgba(20,33,61,.05))}" +
    ".rz-lx .l-stat b{display:block;font:700 1.5rem 'Archivo',sans-serif;color:var(--rz-navy,#1E3A5C);line-height:1.1}.rz-lx .l-stat span{font-size:.76rem;color:var(--rz-muted,#5A6573)}" +
    ".rz-lx .l-stat.hero{background:var(--rz-navy,#1E3A5C)}.rz-lx .l-stat.hero b{color:#fff}.rz-lx .l-stat.hero span{color:#B7C8DA}.rz-lx .l-stat.clay b{color:var(--rz-clay,#C2693F)}" +
    ".rz-lx .l-tabs{display:flex;gap:8px;margin:14px 0 6px;overflow-x:auto;padding-bottom:2px}.rz-lx .l-tabs .chip{white-space:nowrap;flex:0 0 auto}" +
    ".rz-lx .l-tabs .chip i{font-style:normal;display:inline-block;min-width:18px;padding:0 5px;margin-left:6px;border-radius:9px;background:var(--rz-clay,#C2693F);color:#fff;font-size:.72rem;line-height:18px;text-align:center}" +
    ".rz-lx .l-banner{background:#FFF6E5;border-radius:14px;padding:12px 14px;font-size:.86rem;color:#6B4A00;margin:10px 0;line-height:1.45}" +
    ".rz-lx .l-banner.ok{background:#E3EFE7;color:#2E7D4F}.rz-lx .l-meta{font-size:.8rem;color:var(--rz-muted,#5A6573);margin:8px 0 2px;line-height:1.5}" +
    ".rz-lx .l-bar{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 2px}" +
    ".rz-lx h3.l-h{margin:18px 0 8px;font-size:1rem;display:flex;align-items:center;justify-content:space-between;gap:8px}" +
    ".rz-lx .l-card{background:#fff;border-radius:18px;padding:14px;margin-bottom:10px;box-shadow:var(--rz-shadow,0 1px 2px rgba(20,33,61,.06),0 4px 14px rgba(20,33,61,.05))}" +
    ".rz-lx .l-who{display:flex;gap:10px;align-items:center;cursor:pointer}.rz-lx .l-av{width:38px;height:38px;border-radius:50%;background:#E7EDF4;color:var(--rz-navy,#1E3A5C);display:flex;align-items:center;justify-content:center;font:700 .82rem 'Archivo',sans-serif;flex:0 0 38px}" +
    ".rz-lx .l-who .t{font-weight:600;color:var(--rz-ink,#1F2A36)}.rz-lx .l-who .m{font-size:.8rem;color:var(--rz-muted,#5A6573);margin-top:1px}" +
    ".rz-lx .l-mail{margin-top:10px;background:var(--rz-ground,#F7F5F0);border-radius:12px;padding:10px 12px;font-size:.86rem;line-height:1.45;cursor:pointer}" +
    ".rz-lx .l-mail b{display:block;margin-bottom:3px}.rz-lx .l-mail span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap;color:#3A4654}" +
    ".rz-lx .l-acts{display:flex;gap:8px;margin-top:10px}.rz-lx .l-acts .btn{flex:1}" +
    ".rz-lx .l-row{display:flex;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #F0ECE4;cursor:pointer}.rz-lx .l-row:first-child{border-top:0}" +
    ".rz-lx .l-row .main{flex:1;min-width:0}.rz-lx .l-row .t{font-weight:600;color:var(--rz-ink,#1F2A36);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rz-lx .l-row.unread .t{font-weight:800}" +
    ".rz-lx .l-row .m{font-size:.8rem;color:var(--rz-muted,#5A6573);margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
    ".rz-lx .l-row .r{text-align:right;white-space:nowrap;font-size:.78rem;color:var(--rz-muted,#5A6573)}.rz-lx .l-row .r b{display:block;font:700 .95rem 'Archivo',sans-serif;color:var(--rz-ink,#1F2A36)}" +
    ".l-pill{display:inline-block;border-radius:999px;padding:2px 9px;font-size:.72rem;font-weight:600;margin-top:5px;background:#E7EDF4;color:#3E6FA5}" +
    ".l-pill.amber{background:#F6EDD9;color:#96700F}.l-pill.red{background:#FDF3F1;color:#C0392B}.l-pill.green{background:#E3EFE7;color:#2E7D4F}.l-pill.grey{background:#EEF0F2;color:#5A6573}.l-pill.clay{background:#F8E9E1;color:#AD5B35}" +
    ".rz-lx .l-more{border:0;background:none;color:var(--rz-navy,#1E3A5C);font-weight:600;font-size:.85rem;padding:10px 0 2px;cursor:pointer;font-family:inherit}" +
    ".rz-lx .l-empty{color:var(--rz-muted,#5A6573);font-size:.9rem;padding:6px 0}" +
    ".l-ov .l-thread{display:flex;flex-direction:column;gap:10px;margin-top:12px}.l-ov .l-msg{border-radius:14px;padding:10px 12px;font-size:.88rem;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto}" +
    ".l-ov .l-msg.out{background:#E7EDF4;margin-left:18px}.l-ov .l-msg.in{background:var(--rz-ground,#F7F5F0);margin-right:18px;border:1px solid #EDE8DE}.l-ov .l-msg small{display:block;color:var(--rz-muted,#5A6573);font-size:.72rem;margin-bottom:4px;white-space:normal}" +
    ".l-ov .l-kv a{color:var(--rz-navy,#1E3A5C);font-weight:600;text-decoration:none}.l-ov .l-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.l-ov .l-kv{font-size:.86rem;line-height:1.6;color:var(--rz-ink,#1F2A36)}.l-ov .l-kv span{color:var(--rz-muted,#5A6573)}" +
    ".l-ov textarea.l-body{min-height:220px;line-height:1.45}.l-ov .l-desc{white-space:pre-wrap;font-size:.88rem;line-height:1.5;background:var(--rz-ground,#F7F5F0);border-radius:14px;padding:12px;max-height:40vh;overflow:auto}" +
    ".rz-lx .mk-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px}" +
    ".rz-lx .mk-card{display:flex;flex-direction:column;text-align:left;background:#fff;border:0;border-radius:16px;overflow:hidden;padding:0;cursor:pointer;font:inherit;color:inherit;box-shadow:var(--rz-shadow,0 1px 2px rgba(20,33,61,.06),0 4px 14px rgba(20,33,61,.05))}" +
    ".rz-lx .mk-img{position:relative;display:block;width:100%;aspect-ratio:4/5;background:#14283F center/cover no-repeat}" +
    ".rz-lx .mk-play{position:absolute;right:10px;top:10px;width:30px;height:30px;border-radius:9px;background:#fff}.rz-lx .mk-play:after{content:'';position:absolute;left:11px;top:8px;border-style:solid;border-width:7px 0 7px 11px;border-color:transparent transparent transparent #14283F}" +
    ".rz-lx .mk-body{display:flex;flex-direction:column;gap:3px;padding:10px 12px 12px}.rz-lx .mk-body b{font-size:.86rem;line-height:1.3}.rz-lx .mk-plat{font-size:.74rem;color:var(--rz-muted,#5A6573)}.rz-lx .mk-body .l-pill{align-self:flex-start}" +
    ".rz-lx .mk-brief{margin-bottom:18px}" +
    "@media (min-width:1024px){.rz-lx .mk-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}" +
    "@media (min-width:1024px){.rz-lx .l-stats{grid-template-columns:repeat(4,1fr)}.rz-lx .l-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.rz-lx .l-grid .l-card{margin:0}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function overlay(html) {
    var ov = document.createElement("div"); ov.className = "overlay f-ov l-ov";
    ov.innerHTML = '<div class="overlaycard">' + html + "</div>";
    document.body.appendChild(ov);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    ov.close = function () { ov.remove(); document.body.style.overflow = prev; };
    ov.onclick = function (e) { if (e.target === ov || (e.target.closest && e.target.closest(".f-x"))) ov.close(); };
    ov.q = function (s) { return ov.querySelector(s); };
    ov.err = function (m) { var g = ov.q(".f-err"); if (g) { g.textContent = m || ""; g.hidden = !m; } };
    return ov;
  }
  function head(t) { return '<div class="row-top"><h3 style="margin:0">' + esc(t) + '</h3><button class="ph-x inline f-x" aria-label="Close">×</button></div>'; }
  var GEAR = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

  function mount(root) {
    var slot = root.querySelector(".rz-lx"); if (!slot) return;
    var me = window.__rzMe || {}; var token = window.__rzToken && window.__rzToken(me.id);
    var S = { tab: localStorage.getItem("rzLeadsTab") || "website", data: null, tf: "open", more: {} };
    function call(b) {
      b.token = token;
      return window.__rzInvoke("leads", b).then(function (r) {
        if (!r || !r.success) { if (r && r.relogin && window.__rzRelogin) window.__rzRelogin(slot, "Leads"); throw new Error((r && r.error) || "Couldn't reach the server."); }
        return r;
      });
    }
    function webCount() { return window.__rzNewLeads || 0; }
    function load() { return call({ action: "list" }).then(function (r) { S.data = r; draw(); }).catch(function (e) { S.err = e.message; draw(); }); }
    function P() { return (S.data && S.data.prospects) || []; }
    function counts() {
      var p = P(), t = (S.data && S.data.tenders) || [], m = (S.data && S.data.mail) || [];
      return {
        drafts: p.filter(function (x) { return x.status === "draft" || x.status === "new"; }).length,
        replies: p.filter(function (x) { return x.status === "replied" || x.status === "interested"; }).length,
        unread: m.filter(function (x) { return x.direction === "in" && !x.is_read; }).length,
        tnew: t.filter(function (x) { return x.status === "new"; }).length,
        tsoon: t.filter(function (x) { var d = daysTo(x.deadline); return x.status !== "ignored" && d !== null && d >= 0 && d <= 7; }).length
      };
    }
    function setTab(t) { S.tab = t; window.__rzLeadsTab = t; try { localStorage.setItem("rzLeadsTab", t); } catch (e) {} if (t === "marketing" && !S.mk) loadMk(); draw(); }
    window.__rzLeadsSetTab = setTab; window.__rzLeadsTab = S.tab;
    function loadMk() { return call({ action: "mk-list" }).then(function (r) { S.mk = r; draw(); }).catch(function (e) { S.mkErr = e.message; draw(); }); }
    function mkWaiting() { return S.mk ? S.mk.posts.filter(function (p) { return p.status === "draft"; }).length : 0; }
    var PLAT = { instagram: "Instagram", instagram_reels: "Reels", facebook: "Facebook", linkedin: "LinkedIn", google_business: "Google", tiktok: "TikTok", snapchat: "Snapchat" };
    var DAYN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    function wkLabel(d) { return "Week of " + new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" }); }
    function monday(d) { var x = new Date(d + "T12:00:00"); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); }
    function marketing() {
      if (!S.mk) return S.mkErr ? '<div class="l-banner">' + esc(S.mkErr) + "</div>" : '<p class="l-empty">Loading…</p>';
      var weeks = {}, order = [];
      S.mk.posts.forEach(function (p) { var w = monday(p.post_date); if (!weeks[w]) { weeks[w] = { posts: [], brief: null }; order.push(w); } weeks[w].posts.push(p); });
      S.mk.briefs.forEach(function (b) { var w = monday(b.week); if (!weeks[w]) { weeks[w] = { posts: [], brief: null }; order.push(w); } weeks[w].brief = b; });
      order.sort();
      var con = S.mk.connected || {};
      var h = (!con.buffer ? '<div class="l-banner">Social accounts aren\'t connected yet. Approve posts now; they\'ll go out on their dates once Buffer is connected.</div>' : "") +
        '<p class="l-meta">5 posts a week, each going to the platforms shown. Approve a whole week at once, or open a post to change its caption or skip it. A filming brief sits under each week for whenever you can film.</p>';
      order.forEach(function (w) {
        var g = weeks[w], drafts = g.posts.filter(function (p) { return p.status === "draft"; });
        h += '<h3 class="l-h">' + esc(wkLabel(w)) + (drafts.length ? '<button class="btn primary small mk-okw" data-w="' + w + '">Approve week (' + drafts.length + ")</button>" : '<span class="l-pill green">All set</span>') + "</h3>" +
          '<div class="mk-grid">' + g.posts.map(function (p) {
            var d = new Date(p.post_date + "T12:00:00"), stt = p.status === "approved" ? ["Approved", "green"] : p.status === "posted" ? ["Posted", "blue"] : p.status === "skipped" ? ["Skipped", "grey"] : ["To approve", "amber"];
            return '<button class="mk-card" data-mk="' + p.id + '"><span class="mk-img" style="background-image:url(\'' + esc(p.cover_url || p.media_url) + '\')' + (p.media_type === "video" ? ';background-position:center top' : '') + '">' + (p.media_type === "video" ? '<i class="mk-play" aria-hidden="true"></i>' : "") + '</span><span class="mk-body"><b>' + DAYN[d.getDay()] + " " + d.getDate() + " · " + esc(p.title || "") + '</b><span class="mk-plat">' + p.platforms.map(function (x) { return esc(PLAT[x] || x); }).join(" · ") + '</span><span class="l-pill ' + stt[1] + '">' + stt[0] + "</span></span></button>";
          }).join("") + "</div>" +
          (g.brief ? briefCard(g.brief) : "");
      });
      return h;
    }
    function briefCard(b) {
      var d = b.data || {}, st = b.status;
      return '<div class="l-card mk-brief"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:.95rem">Filming brief: ' + esc(b.title) + "</b>" + (st === "filmed" ? '<span class="l-pill green">Filmed</span>' : st === "skipped" ? '<span class="l-pill grey">Not this week</span>' : '<span class="l-pill amber">Optional</span>') + "</div>" +
        '<div class="l-kv" style="margin-top:6px"><span>Who</span> ' + esc(d.who || "") + " · <span>Where</span> " + esc(d.where || "") + " · <span>Length</span> " + esc(d.length || "") + "</div>" +
        '<p style="margin:8px 0 4px;font-size:.9rem"><b>Open with:</b> ' + esc(d.hook || "") + "</p>" +
        '<ol style="margin:4px 0;padding-left:20px;font-size:.88rem;line-height:1.5">' + (d.points || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" +
        '<p style="margin:4px 0;font-size:.86rem"><b>Shots:</b> ' + esc((d.shots || []).join(" · ")) + "</p>" +
        '<p style="margin:4px 0 0;font-size:.88rem"><b>End with:</b> ' + esc(d.end || "") + "</p>" +
        '<div class="l-acts"><button class="btn ghost small mk-br" data-id="' + b.id + '" data-s="skipped">Not this week</button><button class="btn primary small mk-br" data-id="' + b.id + '" data-s="filmed">We filmed it</button></div>' +
        '<p class="hint" style="margin:6px 0 0">Filmed it? Add the clip to the job in the app (or send it over) and it goes into the next week\'s posts.</p></div>';
    }
    function openMk(id) {
      var p = S.mk.posts.filter(function (x) { return x.id === id; })[0]; if (!p) return;
      var d = new Date(p.post_date + "T12:00:00");
      var ov = overlay(head(DAYN[d.getDay()] + " " + d.toLocaleDateString("en-GB", { day: "numeric", month: "long" })) +
        (p.media_type === "video" ? '<video src="' + esc(p.media_url) + '" poster="' + esc(p.cover_url || "") + '" controls playsinline style="width:100%;max-height:60vh;border-radius:14px;background:#000"></video>' : '<img src="' + esc(p.media_url) + '" alt="' + esc(p.title || "Post") + '" style="width:100%;border-radius:14px;display:block">') +
        '<div class="l-chips">' + p.platforms.map(function (x) { return '<span class="chip on" style="cursor:default">' + esc(PLAT[x] || x) + "</span>"; }).join("") + "</div>" +
        '<label>Caption</label><textarea class="m-cap" rows="8">' + esc(p.caption || "") + "</textarea>" +
        '<label>Hashtags</label><input class="m-tags" value="' + esc(p.tags || "") + '">' +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost m-skip">' + (p.status === "skipped" ? "Bring back" : "Skip") + '</button><button class="btn ghost m-save">Save</button><button class="btn primary m-ok">' + (p.status === "approved" ? "Save" : "Save & approve") + "</button></div>" +
        '<p class="hint" style="margin:8px 0 0"><a href="' + esc(p.media_url) + '" download target="_blank" rel="noopener">Download the ' + (p.media_type === "video" ? "video" : "image") + "</a></p>");
      function save() { return call({ action: "mk-save", id: p.id, caption: ov.q(".m-cap").value, tags: ov.q(".m-tags").value }).then(function () { p.caption = ov.q(".m-cap").value; p.tags = ov.q(".m-tags").value; }); }
      function setSt(s2) { return call({ action: "mk-status", id: p.id, status: s2 }).then(function () { p.status = s2; }); }
      ov.q(".m-save").onclick = function () { save().then(function () { ov.close(); draw(); }).catch(function (e) { ov.err(e.message); }); };
      ov.q(".m-ok").onclick = function () { save().then(function () { return setSt("approved"); }).then(function () { ov.close(); draw(); }).catch(function (e) { ov.err(e.message); }); };
      ov.q(".m-skip").onclick = function () { setSt(p.status === "skipped" ? "draft" : "skipped").then(function () { ov.close(); draw(); }).catch(function (e) { ov.err(e.message); }); };
    }

    function draw() {
      root.setAttribute("data-alt", S.tab === "website" ? "0" : "1");
      var c = counts();
      var h = '<div class="l-top"><div><h2>Leads</h2><p class="l-sub">Website enquiries, people we\'re emailing, and public tenders</p></div><button class="l-gear" aria-label="Lead settings">' + GEAR + "</button></div>" +
        '<div class="l-stats">' +
        '<button class="l-stat hero" data-t="prospects"><b>' + c.drafts + "</b><span>Emails to approve</span></button>" +
        '<button class="l-stat' + (c.replies ? " clay" : "") + '" data-t="messages"><b>' + c.replies + "</b><span>Replies to follow up</span></button>" +
        '<button class="l-stat' + (webCount() ? " clay" : "") + '" data-t="website"><b>' + webCount() + "</b><span>New website enquiries</span></button>" +
        '<button class="l-stat" data-t="tenders"><b>' + c.tnew + "</b><span>New tenders" + (c.tsoon ? " · " + c.tsoon + " closing this week" : "") + "</span></button></div>" +
        '<div class="l-tabs">' + [["website", "Website", webCount()], ["prospects", "Prospects", c.drafts], ["tenders", "Tenders", c.tnew], ["messages", "Messages", c.unread], ["marketing", "Marketing", mkWaiting()]].map(function (x) {
          return '<button class="chip' + (S.tab === x[0] ? " on" : "") + '" data-tab="' + x[0] + '">' + x[1] + (x[2] ? "<i>" + x[2] + "</i>" : "") + "</button>"; }).join("") + "</div>";
      if (S.err && !S.data) h += '<div class="l-banner">' + esc(S.err) + "</div>";
      else if (!S.data && S.tab !== "website") h += '<p class="l-empty">Loading…</p>';
      else if (S.tab === "prospects") h += prospects();
      else if (S.tab === "tenders") h += tenders();
      else if (S.tab === "messages") h += messages();
      else if (S.tab === "marketing") h += marketing();
      slot.innerHTML = h;
      wire();
    }

    function setupBanner() {
      var s = S.data.status || {}, miss = [];
      if (!s.apollo) miss.push("the Apollo key (<b>APOLLO_API_KEY</b>)");
      if (!s.mail) miss.push("the mailbox password for " + esc(S.data.cfg.user) + " (<b>OUTREACH_SMTP_PASS</b>)");
      return miss.length ? '<div class="l-banner">Waiting for ' + miss.join(" and ") + " in Supabase → Edge Functions → Secrets. " + (!s.apollo ? "Until then no new people are found." : "Until then emails can be drafted but not sent.") + "</div>" : "";
    }
    function card(p) {
      var stt = STATUS[p.status] || [p.status, "grey"];
      return '<div class="l-card"><div class="l-who" data-p="' + p.id + '"><span class="l-av">' + esc(initials(p)) + '</span><div style="min-width:0;flex:1"><div class="t">' + esc(nm(p)) + '</div><div class="m">' + esc([p.title, p.company].filter(Boolean).join(" · ")) + "</div></div></div>" +
        (p.corporate === "check" ? '<span class="l-pill amber">Check it\'s a company, not a sole trader</span>' : "") +
        (p.draft_body ? '<div class="l-mail" data-p="' + p.id + '"><b>' + esc(p.draft_subject || "") + "</b><span>" + esc(p.draft_body) + "</span></div>" : '<div class="l-mail" data-p="' + p.id + '"><span>' + esc(p.notes || "No draft yet — open it to write one.") + "</span></div>") +
        (p.status === "draft" || p.status === "new" ? '<div class="l-acts"><button class="btn ghost small l-skip" data-id="' + p.id + '">Skip</button><button class="btn ghost small" data-p="' + p.id + '">Edit</button><button class="btn primary small l-ok" data-id="' + p.id + '"' + (p.draft_body ? "" : " disabled") + ">Approve</button></div>" : '<span class="l-pill ' + stt[1] + '">' + esc(stt[0]) + "</span>") + "</div>";
    }
    function row(p) {
      var stt = STATUS[p.status] || [p.status, "grey"];
      var when = p.status === "sent" && p.next_at ? "Follow-up " + dtt(p.next_at) : p.last_sent_at ? "Emailed " + dtt(p.last_sent_at) : dtt(p.updated_at);
      return '<div class="l-row" data-p="' + p.id + '"><span class="l-av">' + esc(initials(p)) + '</span><div class="main"><div class="t">' + esc(nm(p)) + '</div><div class="m">' + esc([p.title, p.company].filter(Boolean).join(" · ")) + '</div><span class="l-pill ' + stt[1] + '">' + esc(stt[0]) + (p.step ? " · " + p.step + " of 3" : "") + '</span></div><div class="r">' + esc(when) + "</div></div>";
    }
    function list(key, items, fn, keep) {
      keep = keep || 4; if (!items.length) return '<p class="l-empty">None.</p>';
      var all = S.more[key], shown = all ? items : items.slice(0, keep);
      return shown.map(fn).join("") + (items.length > keep ? '<button class="l-more" data-more="' + key + '">' + (all ? "Show less" : "See all " + items.length) + "</button>" : "");
    }
    function prospects() {
      var d = S.data, s = d.status || {}, p = P();
      var drafts = p.filter(function (x) { return x.status === "draft" || x.status === "new"; });
      var hot = p.filter(function (x) { return x.status === "replied" || x.status === "interested"; });
      var live = p.filter(function (x) { return x.status === "approved" || x.status === "sent"; });
      var done = p.filter(function (x) { return ["won", "not_now", "not_interested", "no_reply", "opted_out", "bounced"].indexOf(x.status) >= 0; });
      var ab = ["A", "B"].map(function (v) { var sent = p.filter(function (x) { return x.variant === v && x.step > 0; }), rep = sent.filter(function (x) { return ["replied", "interested", "won", "not_now"].indexOf(x.status) >= 0; }); return { v: v, n: sent.length, r: rep.length }; });
      var abLine = ab[0].n + ab[1].n ? "<br><b>Email test:</b> " + ab.map(function (x) { return "version " + x.v + " " + x.r + " repl" + (x.r === 1 ? "y" : "ies") + " from " + x.n + (x.n ? " (" + Math.round(100 * x.r / x.n) + "%)" : ""); }).join(" · ") : "<br>Two email styles are tested side by side; reply rates show here once emails go out.";
      return setupBanner() +
        '<p class="l-meta">Sending from <b>' + esc(d.cfg.user) + "</b> · " + (s.sent_today || 0) + " of " + d.cfg.daily_cap + " sent today · Apollo " + (s.month_used || 0) + " of " + d.cfg.month_budget + " this month" +
        (d.cfg.paused ? ' · <b style="color:#C0392B">Paused</b>' : "") + "<br>New people are added each weekday morning; approved emails go out between 8:30 and 5pm, a few at a time." + abLine + "</p>" +
        '<div class="l-bar"><button class="btn ghost small l-find">Find more now</button><button class="btn ghost small l-contacts">Contacts list (' + p.filter(function (x) { return x.email; }).length + ')</button>' + (drafts.length > 1 ? '<button class="btn primary small l-okall">Approve all ' + drafts.filter(function (x) { return x.draft_body; }).length + "</button>" : "") + "</div>" +
        '<h3 class="l-h">To approve · ' + drafts.length + "</h3>" + (drafts.length ? '<div class="l-grid">' + drafts.map(card).join("") + "</div>" : '<p class="l-empty">Nothing waiting. New drafts appear here each weekday morning.</p>') +
        (hot.length ? '<h3 class="l-h">Replies · ' + hot.length + '</h3><div class="card">' + list("hot", hot, row, 6) + "</div>" : "") +
        '<h3 class="l-h">In progress · ' + live.length + '</h3><div class="card">' + list("live", live, row) + "</div>" +
        '<h3 class="l-h">Finished · ' + done.length + '</h3><div class="card">' + list("done", done, row, 3) + "</div>";
    }
    function tenders() {
      var t = (S.data.tenders || []).filter(function (x) {
        if (S.tf === "open") return x.status === "new" || x.status === "interested" || x.status === "bidding";
        if (S.tf === "mine") return x.status === "interested" || x.status === "bidding" || x.status === "won";
        return true; });
      var s = S.data.status || {};
      return '<p class="l-meta">Building, refurbishment and maintenance contracts in London and the South East from Contracts Finder and Find a Tender, checked every morning' + (s.tenders_day ? " (last " + esc(s.tenders_day.split("-").reverse().join("/")) + ")" : "") + ".</p>" +
        '<div class="l-bar"><button class="chip' + (S.tf === "open" ? " on" : "") + '" data-tf="open">Open</button><button class="chip' + (S.tf === "mine" ? " on" : "") + '" data-tf="mine">Shortlisted</button><button class="chip' + (S.tf === "all" ? " on" : "") + '" data-tf="all">All</button><button class="btn ghost small l-tnow" style="margin-left:auto">Check now</button></div>' +
        '<div class="card" style="margin-top:10px">' + (t.length ? list("t" + S.tf, t, function (x) {
          var d = daysTo(x.deadline), cls = d === null ? "grey" : d <= 3 ? "red" : d <= 7 ? "amber" : "blue";
          return '<div class="l-row" data-t="' + esc(x.id) + '"><div class="main"><div class="t">' + esc(x.title) + '</div><div class="m">' + esc([x.buyer, x.source].filter(Boolean).join(" · ")) + '</div><span class="l-pill ' + cls + '">' + (d === null ? "No closing date" : d < 0 ? "Closed" : d === 0 ? "Closes today" : "Closes in " + d + " day" + (d > 1 ? "s" : "")) + "</span>" + (x.status !== "new" ? ' <span class="l-pill ' + (x.status === "ignored" || x.status === "lost" ? "grey" : "green") + '">' + esc(TSTAT[x.status]) + "</span>" : "") + '</div><div class="r"><b>' + (gbp0(x.value) || "—") + "</b>" + esc(dt(x.deadline)) + "</div></div>"; }, 12) : '<p class="l-empty">No tenders here yet.</p>') + "</div>";
    }
    function messages() {
      var m = S.data.mail || [], byP = {}, order = [];
      m.forEach(function (x) { if (!x.prospect_id) return; if (!byP[x.prospect_id]) { byP[x.prospect_id] = { last: x, unread: 0, n: 0 }; order.push(x.prospect_id); } var g = byP[x.prospect_id]; g.n++; if (x.direction === "in" && !x.is_read) g.unread++; });
      var pmap = {}; P().forEach(function (p) { pmap[p.id] = p; });
      var s = S.data.status || {};
      return setupBanner() + '<p class="l-meta">Only conversations with prospects are shown here — the rest of ' + esc(S.data.cfg.user) + " stays private." + (s.checked ? " Checked " + esc(dtt(s.checked)) + "." : "") + "</p>" +
        '<div class="l-bar"><button class="btn ghost small l-chk">Check now</button></div>' +
        '<div class="card" style="margin-top:10px">' + (order.length ? list("msg", order, function (id) {
          var g = byP[id], p = pmap[id] || { first_name: g.last.from_name || g.last.to_addr }, x = g.last;
          return '<div class="l-row' + (g.unread ? " unread" : "") + '" data-p="' + id + '"><span class="l-av">' + esc(initials(p)) + '</span><div class="main"><div class="t">' + esc(nm(p)) + (p.company ? ' <span style="font-weight:400;color:#5A6573">· ' + esc(p.company) + "</span>" : "") + '</div><div class="m">' + (x.direction === "out" ? "You: " : "") + esc(x.subject || "") + "</div>" + (g.unread ? '<span class="l-pill clay">New reply</span>' : "") + '</div><div class="r">' + esc(dtt(x.sent_at)) + "<br>" + g.n + " email" + (g.n > 1 ? "s" : "") + "</div></div>"; }, 10) : '<p class="l-empty">No conversations yet. Emails you send and the replies you get will show here.</p>') + "</div>";
    }

    function wire() {
      Array.prototype.forEach.call(slot.querySelectorAll("[data-tab]"), function (b) { b.onclick = function () { setTab(b.getAttribute("data-tab")); }; });
      Array.prototype.forEach.call(slot.querySelectorAll(".l-stat[data-t]"), function (b) { b.onclick = function () { setTab(b.getAttribute("data-t")); }; });
      Array.prototype.forEach.call(slot.querySelectorAll("[data-more]"), function (b) { b.onclick = function () { var k = b.getAttribute("data-more"); S.more[k] = !S.more[k]; draw(); }; });
      Array.prototype.forEach.call(slot.querySelectorAll("[data-tf]"), function (b) { b.onclick = function () { S.tf = b.getAttribute("data-tf"); draw(); }; });
      Array.prototype.forEach.call(slot.querySelectorAll("[data-p]"), function (b) { b.onclick = function (e) { e.stopPropagation(); openP(b.getAttribute("data-p")); }; });
      Array.prototype.forEach.call(slot.querySelectorAll(".l-row[data-t]"), function (b) { b.onclick = function () { openT(b.getAttribute("data-t")); }; });
      Array.prototype.forEach.call(slot.querySelectorAll(".l-ok,.l-skip"), function (b) {
        b.onclick = function (e) { e.stopPropagation(); b.disabled = true; call({ action: b.classList.contains("l-ok") ? "approve" : "skip", id: b.getAttribute("data-id") }).then(load).catch(function (x) { alert(x.message); b.disabled = false; }); };
      });
      var g = slot.querySelector(".l-gear"); if (g) g.onclick = settings;
      var oa = slot.querySelector(".l-okall");
      if (oa) oa.onclick = function () {
        var ids = P().filter(function (x) { return x.status === "draft" && x.draft_body; }).map(function (x) { return x.id; });
        if (!confirm("Approve " + ids.length + " emails? They'll go out from " + S.data.cfg.user + " during office hours, a few at a time.")) return;
        oa.disabled = true; call({ action: "approve", ids: ids }).then(load).catch(function (x) { alert(x.message); oa.disabled = false; });
      };
      var f = slot.querySelector(".l-find");
      if (f) f.onclick = function () { f.disabled = true; f.textContent = "Finding…"; call({ action: "find-now", n: 3 }).then(function (r) { if (r.note) alert(r.note); return load(); }).catch(function (x) { alert(x.message); f.disabled = false; f.textContent = "Find more now"; }); };
      var cl = slot.querySelector(".l-contacts"); if (cl) cl.onclick = contacts;
      Array.prototype.forEach.call(slot.querySelectorAll("[data-mk]"), function (b) { b.onclick = function () { openMk(b.getAttribute("data-mk")); }; });
      Array.prototype.forEach.call(slot.querySelectorAll(".mk-okw"), function (b) {
        b.onclick = function () { var w = b.getAttribute("data-w"); var ids = S.mk.posts.filter(function (p) { return p.status === "draft" && monday(p.post_date) === w; }).map(function (p) { return p.id; });
          b.disabled = true; call({ action: "mk-status", ids: ids, status: "approved" }).then(function () { S.mk.posts.forEach(function (p) { if (ids.indexOf(p.id) >= 0) p.status = "approved"; }); draw(); }).catch(function (e) { alert(e.message); b.disabled = false; }); };
      });
      Array.prototype.forEach.call(slot.querySelectorAll(".mk-br"), function (b) {
        b.onclick = function () { var id = b.getAttribute("data-id"), s2 = b.getAttribute("data-s"); call({ action: "brief-status", id: id, status: s2 }).then(function () { S.mk.briefs.forEach(function (x) { if (x.id === id) x.status = s2; }); draw(); }).catch(function (e) { alert(e.message); }); };
      });
      var tn = slot.querySelector(".l-tnow");
      if (tn) tn.onclick = function () { tn.disabled = true; tn.textContent = "Checking…"; call({ action: "tenders-now" }).then(load).catch(function (x) { alert(x.message); tn.disabled = false; tn.textContent = "Check now"; }); };
      var ck = slot.querySelector(".l-chk");
      if (ck) ck.onclick = function () { ck.disabled = true; ck.textContent = "Checking…"; call({ action: "check-mail" }).then(load).catch(function (x) { alert(x.message); ck.disabled = false; ck.textContent = "Check now"; }); };
    }

    function openP(id) {
      var ov = overlay(head("Prospect") + '<div class="f-spin"></div>');
      call({ action: "thread", id: id }).then(function (r) {
        var p = r.prospect, msgs = r.messages || [], canEdit = p.status === "draft" || p.status === "new" || p.status === "approved";
        var stt = STATUS[p.status] || [p.status, "grey"];
        ov.q(".overlaycard").innerHTML = head(nm(p)) +
          '<div class="l-kv">' + esc(p.title || "") + (p.company ? " · <b>" + esc(p.company) + "</b>" : "") + "<br><span>" + esc(p.email || "No email") + "</span>" +
          (p.company_size ? "<br><span>About " + esc(p.company_size) + " staff" + (p.industry ? " · " + esc(p.industry) : "") + "</span>" : "") +
          (p.linkedin ? '<br><a href="' + esc(p.linkedin) + '" target="_blank" rel="noopener">LinkedIn profile</a>' : "") +
          (p.phone ? '<br><span>Direct</span> <a href="tel:' + esc(p.phone) + '">' + esc(p.phone) + "</a>" : "") + (p.company_phone ? '<br><span>Office</span> <a href="tel:' + esc(p.company_phone) + '">' + esc(p.company_phone) + "</a>" : "") + '</div><span class="l-pill ' + stt[1] + '">' + esc(stt[0]) + "</span>" +
          (!p.phone ? '<div class="f-note">' + (p.phone_status === "requested" ? "Direct number requested — it's looked up with the next morning's Apollo run." : p.phone_status === "none" ? "Apollo has no direct number for them." : p.phone_status === "no_credits" ? "Not enough Apollo credits left this month for a phone number." : 'Want to call them? <button class="btn ghost small e-ph" style="margin-top:8px;width:100%">Get their direct number (8 Apollo credits)</button>') + '<br><span style="font-size:.78rem">Before cold-calling, check the number isn\'t on the Corporate TPS register.</span></div>' : "") +
          (p.corporate === "check" ? '<div class="f-note warn">Apollo couldn\'t tell if this is a limited company. Only approve if it is (or a public body) — sole traders and ordinary partnerships need consent before a cold email.</div>' : "") +
          (canEdit ? '<label>Subject</label><input class="e-sub" value="' + esc(p.draft_subject || "") + '"><label>Email</label><textarea class="e-body l-body">' + esc(p.draft_body || "") + "</textarea>" +
            '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost e-re">Rewrite</button><button class="btn ghost e-save">Save</button>' + (p.status !== "approved" ? '<button class="btn primary e-ok">Save & approve</button>' : "") + "</div>" : "") +
          (msgs.length ? '<h3 style="margin:18px 0 0;font-size:1rem">Emails</h3><div class="l-thread">' + msgs.map(function (m) { return '<div class="l-msg ' + m.direction + '"><small>' + (m.direction === "out" ? "You" + (m.step ? " · follow-up " + m.step : "") : esc(m.from_name || m.from_addr)) + " · " + esc(dtt(m.sent_at)) + " · " + esc(m.subject || "") + "</small>" + esc(m.body || "") + "</div>"; }).join("") + "</div>" : "") +
          (p.step > 0 && p.email ? '<label>Reply</label><textarea class="e-rep" rows="5" placeholder="Write a reply from ' + esc(S.data.cfg.user) + '"></textarea><div class="f-actions"><button class="btn primary e-send">Send reply</button></div>' : "") +
          '<div class="l-chips">' + [["interested", "Interested"], ["won", "Won the work"], ["not_now", "Not now"], ["not_interested", "Not interested"], ["opted_out", "Don't email again"]].map(function (x) { return '<button class="chip' + (p.status === x[0] ? " on" : "") + '" data-s="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>" +
          (p.history && p.history.length ? '<details><summary>History</summary><div class="l-kv" style="margin-top:6px">' + p.history.slice().reverse().map(function (h) { return "<span>" + esc(dtt(h.at)) + "</span> " + esc(h.what); }).join("<br>") + "</div></details>" : "") +
          '<div class="f-err" hidden></div>';
        function saveDraft() { return call({ action: "save", id: p.id, subject: ov.q(".e-sub").value, body: ov.q(".e-body").value }); }
        var b;
        if ((b = ov.q(".e-ph"))) b.onclick = function () { var x = this; x.disabled = true; call({ action: "phone", id: p.id }).then(function () { x.outerHTML = "<b>Requested.</b> It's added with the next morning's Apollo run."; load(); }).catch(function (e) { ov.err(e.message); x.disabled = false; }); };
        if ((b = ov.q(".e-save"))) b.onclick = function () { b.disabled = true; saveDraft().then(function () { ov.close(); load(); }).catch(function (e) { ov.err(e.message); b.disabled = false; }); };
        if ((b = ov.q(".e-ok"))) b.onclick = function () { var x = this; x.disabled = true; saveDraft().then(function () { return call({ action: "approve", id: p.id }); }).then(function () { ov.close(); load(); }).catch(function (e) { ov.err(e.message); x.disabled = false; }); };
        if ((b = ov.q(".e-re"))) b.onclick = function () { var x = this; x.disabled = true; x.textContent = "Writing…"; call({ action: "redraft", id: p.id }).then(function (d) { ov.q(".e-sub").value = d.subject; ov.q(".e-body").value = d.body; }).catch(function (e) { ov.err(e.message); }).then(function () { x.disabled = false; x.textContent = "Rewrite"; }); };
        if ((b = ov.q(".e-send"))) b.onclick = function () { var x = this, t = ov.q(".e-rep").value.trim(); if (!t) return; x.disabled = true; x.textContent = "Sending…"; call({ action: "reply", id: p.id, text: t }).then(function () { ov.close(); load(); }).catch(function (e) { ov.err(e.message); x.disabled = false; x.textContent = "Send reply"; }); };
        Array.prototype.forEach.call(ov.querySelectorAll("[data-s]"), function (c) {
          c.onclick = function () { var s2 = c.getAttribute("data-s"); if (s2 === "opted_out" && !confirm("Add " + (p.email || "them") + " to the do-not-email list? They won't be contacted again.")) return; call({ action: "status", id: p.id, status: s2 }).then(function () { ov.close(); load(); }).catch(function (e) { ov.err(e.message); }); };
        });
        if (S.data) S.data.mail.forEach(function (m) { if (m.prospect_id === p.id) m.is_read = true; });
      }).catch(function (e) { ov.q(".overlaycard").innerHTML = head("Prospect") + '<p class="hint">' + esc(e.message) + "</p>"; });
    }
    function contacts() {
      var list = P().filter(function (x) { return x.email; });
      var ov = overlay(head("Contacts list") + '<p class="hint" style="margin:0 0 8px">Everyone found for outreach, with their status. Tap a name to open them or ask for a phone number.</p>' +
        '<div class="f-actions" style="margin-top:0"><button class="btn ghost c-csv">Download as spreadsheet (CSV)</button></div>' +
        '<div style="margin-top:10px">' + list.map(function (x) { var stt = STATUS[x.status] || [x.status, "grey"]; return '<div class="l-row" data-p="' + x.id + '" style="border-top:1px solid #F0ECE4;padding:10px 0;display:flex;gap:10px;cursor:pointer"><div style="flex:1;min-width:0"><div style="font-weight:600">' + esc(nm(x)) + ' <span class="l-pill ' + stt[1] + '" style="margin:0 0 0 4px">' + esc(stt[0]) + '</span></div><div style="font-size:.8rem;color:#5A6573">' + esc([x.title, x.company].filter(Boolean).join(" · ")) + "<br>" + esc(x.email) + (x.phone ? " · " + esc(x.phone) : x.company_phone ? " · office " + esc(x.company_phone) : "") + "</div></div></div>"; }).join("") + "</div>");
      Array.prototype.forEach.call(ov.querySelectorAll("[data-p]"), function (r) { r.onclick = function () { ov.close(); openP(r.getAttribute("data-p")); }; });
      ov.q(".c-csv").onclick = function () {
        var q = function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
        var rows = [["First name", "Last name", "Title", "Company", "Email", "Direct phone", "Office phone", "Status", "Last emailed", "LinkedIn"]].concat(list.map(function (x) { return [x.first_name, x.last_name, x.title, x.company, x.email, x.phone, x.company_phone, (STATUS[x.status] || [x.status])[0], x.last_sent_at ? dt(x.last_sent_at) : "", x.linkedin]; }));
        var blob = new Blob([rows.map(function (r) { return r.map(q).join(","); }).join("\n")], { type: "text/csv" });
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "Renowize_prospects.csv"; document.body.appendChild(a); a.click(); a.remove();
      };
    }
    function openT(id) {
      var t = (S.data.tenders || []).filter(function (x) { return x.id === id; })[0]; if (!t) return;
      var d = daysTo(t.deadline);
      var ov = overlay(head("Tender") + '<h3 style="margin:0 0 6px;font-size:1.05rem;line-height:1.3">' + esc(t.title) + "</h3>" +
        '<div class="l-kv"><b>' + esc(t.buyer || "") + "</b><br><span>Value</span> " + (gbp0(t.value) || "not stated") + "<br><span>Closes</span> " + (t.deadline ? esc(dt(t.deadline)) + (d !== null && d >= 0 ? " (" + d + " day" + (d === 1 ? "" : "s") + ")" : "") : "not stated") +
        "<br><span>Where</span> " + esc([t.region, t.postcode].filter(Boolean).join(" · ") || "—") + "<br><span>Type</span> " + esc(t.cpv_desc || t.cpv || "—") + "<br><span>Source</span> " + esc(t.source) + "</div>" +
        (t.description ? '<div class="l-desc" style="margin-top:10px">' + esc(t.description) + "</div>" : "") +
        '<div class="f-actions"><a class="btn primary" href="' + esc(t.url) + '" target="_blank" rel="noopener">Open the notice</a></div>' +
        '<div class="l-chips">' + Object.keys(TSTAT).map(function (k) { return '<button class="chip' + (t.status === k ? " on" : "") + '" data-s="' + k + '">' + TSTAT[k] + "</button>"; }).join("") + "</div>" +
        '<label>Notes</label><textarea class="t-n" rows="3">' + esc(t.notes || "") + '</textarea><div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost t-save">Save notes</button></div>');
      function save(stt) { return call({ action: "tender", id: t.id, status: stt, notes: ov.q(".t-n").value }).then(function () { t.status = stt; t.notes = ov.q(".t-n").value; ov.close(); draw(); }).catch(function (e) { ov.err(e.message); }); }
      Array.prototype.forEach.call(ov.querySelectorAll("[data-s]"), function (c) { c.onclick = function () { save(c.getAttribute("data-s")); }; });
      ov.q(".t-save").onclick = function () { save(t.status); };
    }
    function settings() {
      var c = S.data ? S.data.cfg : null; if (!c) return;
      var segs = S.data.segments || {};
      var ov = overlay(head("Lead settings") +
        '<div class="f-note">Emails come from <b>' + esc(c.user) + "</b> and sit in its Sent folder like any email you write.</div>" +
        '<div class="f-two"><div><label>Your name (sign-off)</label><input class="s-name" value="' + esc(c.name) + '"></div><div><label>Phone in signature</label><input class="s-phone" value="' + esc(c.phone || "") + '" placeholder="07…"></div></div>' +
        '<div class="f-two"><div><label>Emails a day (max)</label><input class="s-cap" type="number" min="0" max="60" value="' + esc(c.daily_cap) + '"></div><div><label>New people a weekday</label><input class="s-new" type="number" min="0" max="20" value="' + esc(c.new_per_day) + '"></div></div>' +
        '<label>Apollo credits to use a month</label><input class="s-bud" type="number" min="0" value="' + esc(c.month_budget) + '"><p class="hint" style="margin:4px 0 0">Free plan: 75 a month. Each new person costs 1.</p>' +
        "<label>Who to look for</label>" + Object.keys(segs).map(function (k) { return '<label class="f-opt' + (c.segments.indexOf(k) >= 0 ? " on" : "") + '"><input type="checkbox" class="s-seg" value="' + k + '"' + (c.segments.indexOf(k) >= 0 ? " checked" : "") + "><span><b>" + esc(segs[k]) + "</b></span></label>"; }).join("") +
        '<label class="f-opt' + (c.auto_approve ? " on" : "") + '"><input type="checkbox" class="s-auto"' + (c.auto_approve ? " checked" : "") + "><span><b>Send without asking me</b>Skip the daily approval for limited companies (sole-trader checks still wait for you).</span></label>" +
        '<label class="f-opt' + (c.paused ? " on" : "") + '"><input type="checkbox" class="s-pause"' + (c.paused ? " checked" : "") + "><span><b>Pause everything</b>No new searches or emails until you turn this off. Replies are still read.</span></label>" +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Cancel</button><button class="btn primary s-go">Save</button></div>');
      Array.prototype.forEach.call(ov.querySelectorAll(".f-opt input"), function (i) { i.onchange = function () { i.closest(".f-opt").classList.toggle("on", i.checked); }; });
      ov.q(".s-go").onclick = function () {
        var b = this; b.disabled = true;
        call({ action: "settings", cfg: { name: ov.q(".s-name").value, phone: ov.q(".s-phone").value, daily_cap: ov.q(".s-cap").value, new_per_day: ov.q(".s-new").value, month_budget: ov.q(".s-bud").value,
          segments: Array.prototype.filter.call(ov.querySelectorAll(".s-seg"), function (i) { return i.checked; }).map(function (i) { return i.value; }), auto_approve: ov.q(".s-auto").checked, paused: ov.q(".s-pause").checked } })
          .then(function (r) { S.data.cfg = r.cfg; ov.close(); draw(); }).catch(function (e) { ov.err(e.message); b.disabled = false; });
      };
    }
    draw(); load(); if (S.tab === "marketing") loadMk(); else setTimeout(loadMk, 1500);
    // the website list re-renders on its own; keep the counts fresh when the website number changes
    var lastWeb = webCount();
    var iv = setInterval(function () { if (!document.body.contains(root)) { clearInterval(iv); return; } if (webCount() !== lastWeb) { lastWeb = webCount(); draw(); } }, 1500);
  }
  function scan() {
    var els = document.querySelectorAll(".rz-leads:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); mount(els[i]); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
