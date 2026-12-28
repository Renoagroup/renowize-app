/* Renowize field app — Marketing (owners). Each week's social posts (images and short videos) with their captions,
   platforms and dates: approve a week in one go, or open a post to edit, skip or download it. A filming brief sits
   under each week for when someone can film real content. Approved posts go out once the social accounts are
   connected. Server: the "leads" function (mk-* actions). */
(function () {
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var css =
    ".rz-marketing .l-top{display:flex;align-items:center;justify-content:space-between;gap:10px}.rz-marketing .l-top h2{margin:0}.rz-marketing .l-sub{font-size:.86rem;color:var(--rz-muted,#5A6573);margin:2px 0 0}" +
    ".rz-marketing .l-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:14px 0 4px}" +
    ".rz-marketing .l-stat{background:#fff;border-radius:18px;padding:12px 14px;box-shadow:var(--rz-shadow,0 1px 2px rgba(20,33,61,.06),0 4px 14px rgba(20,33,61,.05))}.rz-marketing .l-stat b{display:block;font:700 1.5rem 'Archivo',sans-serif;color:var(--rz-navy,#1E3A5C);line-height:1.1}.rz-marketing .l-stat span{font-size:.76rem;color:var(--rz-muted,#5A6573)}" +
    ".rz-marketing .l-stat.hero{background:var(--rz-navy,#1E3A5C)}.rz-marketing .l-stat.hero b{color:#fff}.rz-marketing .l-stat.hero span{color:#B7C8DA}" +
    ".rz-marketing .l-banner{background:#FFF6E5;border-radius:14px;padding:12px 14px;font-size:.86rem;color:#6B4A00;margin:10px 0;line-height:1.45}.rz-marketing .l-meta{font-size:.8rem;color:var(--rz-muted,#5A6573);margin:8px 0 2px;line-height:1.5}" +
    ".rz-marketing h3.l-h{margin:18px 0 8px;font-size:1rem;display:flex;align-items:center;justify-content:space-between;gap:8px}" +
    ".rz-marketing .l-card{background:#fff;border-radius:18px;padding:14px;margin-bottom:10px;box-shadow:var(--rz-shadow,0 1px 2px rgba(20,33,61,.06),0 4px 14px rgba(20,33,61,.05))}" +
    ".rz-marketing .l-kv{font-size:.84rem;line-height:1.6}.rz-marketing .l-kv span{color:var(--rz-muted,#5A6573)}.rz-marketing .l-acts{display:flex;gap:8px;margin-top:10px}.rz-marketing .l-acts .btn{flex:1}.rz-marketing .l-empty{color:var(--rz-muted,#5A6573);font-size:.9rem}" +
    ".l-pill{display:inline-block;border-radius:999px;padding:2px 9px;font-size:.72rem;font-weight:600;margin-top:5px;background:#E7EDF4;color:#3E6FA5}.l-pill.amber{background:#F6EDD9;color:#96700F}.l-pill.green{background:#E3EFE7;color:#2E7D4F}.l-pill.grey{background:#EEF0F2;color:#5A6573}" +
    ".m-ov .l-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}" +
    ".rz-marketing .mk-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px}" +
    ".rz-marketing .mk-card{display:flex;flex-direction:column;text-align:left;background:#fff;border:0;border-radius:16px;overflow:hidden;padding:0;cursor:pointer;font:inherit;color:inherit;box-shadow:var(--rz-shadow,0 1px 2px rgba(20,33,61,.06),0 4px 14px rgba(20,33,61,.05))}" +
    ".rz-marketing .mk-img{position:relative;display:block;width:100%;aspect-ratio:4/5;background:#14283F center/cover no-repeat}" +
    ".rz-marketing .mk-play{position:absolute;right:10px;top:10px;width:30px;height:30px;border-radius:9px;background:#fff}.rz-marketing .mk-play:after{content:'';position:absolute;left:11px;top:8px;border-style:solid;border-width:7px 0 7px 11px;border-color:transparent transparent transparent #14283F}" +
    ".rz-marketing .mk-body{display:flex;flex-direction:column;gap:3px;padding:10px 12px 12px}.rz-marketing .mk-body b{font-size:.86rem;line-height:1.3}.rz-marketing .mk-plat{font-size:.74rem;color:var(--rz-muted,#5A6573)}.rz-marketing .mk-body .l-pill{align-self:flex-start}" +
    ".rz-marketing .mk-brief{margin-bottom:18px}" +
    "@media (min-width:1024px){.rz-marketing .mk-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}" +
    "@media (min-width:1024px){.rz-marketing .l-stats{grid-template-columns:repeat(4,minmax(0,1fr))}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  function overlay(html) {
    var ov = document.createElement("div"); ov.className = "overlay f-ov m-ov";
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

  function mount(slot) {
    var uid = slot.getAttribute("data-uid"), token = window.__rzToken && window.__rzToken(uid);
    if (!token) { if (window.__rzRelogin) window.__rzRelogin(slot, "Marketing"); return; }
    var S = { mk: null };
    function call(b) {
      b.token = token;
      return window.__rzInvoke("leads", b).then(function (r) {
        if (!r || !r.success) { if (r && r.relogin && window.__rzRelogin) window.__rzRelogin(slot, "Marketing"); throw new Error((r && r.error) || "Couldn't reach the server."); }
        return r;
      });
    }
    function draw() {
      var p = S.mk ? S.mk.posts : [], today = new Date().toISOString().slice(0, 10);
      var waiting = p.filter(function (x) { return x.status === "draft"; }).length, ok = p.filter(function (x) { return x.status === "approved" && x.post_date >= today; }).length;
      var vids = p.filter(function (x) { return x.media_type === "video"; }).length, briefs = S.mk ? S.mk.briefs.filter(function (b) { return b.status === "todo"; }).length : 0;
      slot.innerHTML = '<button class="back m-back">← Manage</button><div class="l-top"><div><h2>Marketing</h2><p class="l-sub">Social posts, short videos and filming briefs, a week at a time</p></div></div>' +
        '<div class="l-stats"><div class="l-stat hero"><b>' + waiting + '</b><span>Posts to approve</span></div><div class="l-stat"><b>' + ok + '</b><span>Approved and scheduled</span></div><div class="l-stat"><b>' + vids + '</b><span>Short videos</span></div><div class="l-stat"><b>' + briefs + '</b><span>Filming briefs to do</span></div></div>' +
        marketing();
      wire();
    }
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

    function wire() {
      slot.querySelector(".m-back").onclick = function () { if (window.__rzGo) window.__rzGo("manage"); };
      Array.prototype.forEach.call(slot.querySelectorAll("[data-mk]"), function (b) { b.onclick = function () { openMk(b.getAttribute("data-mk")); }; });
      Array.prototype.forEach.call(slot.querySelectorAll(".mk-okw"), function (b) {
        b.onclick = function () { var w = b.getAttribute("data-w"); var ids = S.mk.posts.filter(function (p) { return p.status === "draft" && monday(p.post_date) === w; }).map(function (p) { return p.id; });
          b.disabled = true; call({ action: "mk-status", ids: ids, status: "approved" }).then(function () { S.mk.posts.forEach(function (p) { if (ids.indexOf(p.id) >= 0) p.status = "approved"; }); draw(); }).catch(function (e) { alert(e.message); b.disabled = false; }); };
      });
      Array.prototype.forEach.call(slot.querySelectorAll(".mk-br"), function (b) {
        b.onclick = function () { var id = b.getAttribute("data-id"), s2 = b.getAttribute("data-s"); call({ action: "brief-status", id: id, status: s2 }).then(function () { S.mk.briefs.forEach(function (x) { if (x.id === id) x.status = s2; }); draw(); }).catch(function (e) { alert(e.message); }); };
      });
    }
    draw(); loadMk();
  }
  function scan() {
    var els = document.querySelectorAll(".rz-marketing:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); mount(els[i]); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
