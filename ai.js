/* Renowize field app — Wiz, the AI assistant (v6: up to 4 photos per message — camera or gallery — and Wiz keeps looking at them in follow-ups; v5: talk to Wiz out loud — mic beside Send; v4: New chat + saved chat history)
   Claude-style: a calm start screen with suggestions, plain-text answers beside a small mark, your messages in soft
   bubbles, one rounded composer (photo, pick a job, send). Owners get a Team tab with every question the team asked.
   Engineers get fault finding / methods / materials; owners also get quoting, pricing and client messages. Price
   questions search Screwfix, Toolstation, Wickes, B&Q and Builder's Depot (on the server). */
(function () {
  var INK = "#1F2A36", MUTED = "#5A6573", LINE = "#E3DED3", GROUND = "#F7F5F0", ACCENT = "#1E3A5C";
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  // small, safe markdown: headings, bold, code, links (https only), bullet and numbered lists, paragraphs
  function inline(l) {
    return l.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  function md(text) {
    var lines = esc(text).split(/\r?\n/), out = "", list = null;
    function close() { if (list) { out += "</" + list + ">"; list = null; } }
    lines.forEach(function (ln) {
      var l = inline(ln), m;
      if ((m = /^\s*#{1,4}\s+(.*)$/.exec(l))) { close(); out += "<p><strong>" + m[1] + "</strong></p>"; }
      else if ((m = /^\s*[-*•]\s+(.*)$/.exec(l))) { if (list !== "ul") { close(); out += "<ul>"; list = "ul"; } out += "<li>" + m[1] + "</li>"; }
      else if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(l))) { if (list !== "ol") { close(); out += "<ol>"; list = "ol"; } out += "<li>" + m[1] + "</li>"; }
      else if (/^\s*\|/.test(l)) {
        close();
        var cells = l.replace(/^\s*\||\|\s*$/g, "").split("|").map(function (c) { return c.trim(); }).filter(function (c) { return c && !/^:?-+:?$/.test(c); });
        if (cells.length) out += "<p class=\"ai-tbl\">" + cells.join(" · ") + "</p>";
      }
      else if (!l.trim()) { close(); }
      else { close(); out += "<p>" + l + "</p>"; }
    });
    close();
    return out;
  }
  var SPARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"></path></svg>';
  var I = {
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"></path><circle cx="12" cy="13" r="3.5"></circle></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"></path></svg>',
    house: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6v10H3z"></path></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"></path></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"></path></svg>',
  };

  var css =
    ".rz-aiw{--ink:" + INK + ";--muted:" + MUTED + ";--line:" + LINE + ";--ground:" + GROUND + ";--accent:" + ACCENT + ";color:var(--ink);font-family:'Instrument Sans',system-ui,sans-serif}" +
    ".rz-aiw svg{width:18px;height:18px;display:block}" +
    ".rz-aiw .a-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 6px}" +
    ".rz-aiw .a-brand{display:flex;align-items:center;gap:10px;font-family:'Archivo',sans-serif;font-weight:600;font-size:17px}" +
    ".rz-aiw .a-mark{width:30px;height:30px;border-radius:9px;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;flex:0 0 30px}" +
    ".rz-aiw .a-mark svg{width:16px;height:16px}" +
    ".rz-aiw .a-seg{display:flex;gap:4px;background:#ECE8DF;border-radius:999px;padding:4px}" +
    ".rz-aiw .a-seg button{border:0;background:transparent;border-radius:999px;padding:8px 14px;font:500 13px 'Instrument Sans',sans-serif;color:var(--muted);cursor:pointer}" +
    ".rz-aiw .a-seg button.on{background:#fff;color:var(--ink);font-weight:600;box-shadow:0 1px 2px rgba(31,42,54,.08)}" +
    ".rz-aiw .a-chat{display:flex;flex-direction:column;min-height:0}" +
    ".rz-aiw.a-fit .a-chat{overflow:hidden}" +
    ".rz-aiw.a-fit .a-msgs{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}" +
    ".rz-aiw.a-fit .a-compose{position:static;background:none;padding-bottom:0}" +
    ".rz-aiw.a-full .a-chat{min-height:0;flex:1}" +
    ".rz-aiw .a-msgs{flex:1;display:flex;flex-direction:column;gap:18px;padding:8px 2px 12px}" +
    ".rz-aiw .a-empty{flex:1;display:flex;flex-direction:column;justify-content:center;gap:26px;padding:16px 4px}" +
    ".rz-aiw .a-empty h1{margin:0;font-family:'Archivo',sans-serif;font-weight:600;font-size:28px;line-height:1.15;letter-spacing:-.01em}" +
    ".rz-aiw .a-empty p{margin:8px 0 0;font-size:15px;line-height:1.5;color:var(--muted)}" +
    ".rz-aiw .a-sugg{display:flex;flex-direction:column;gap:8px}" +
    ".rz-aiw .a-sugg button{text-align:left;border:1px solid var(--line);background:#fff;border-radius:14px;padding:14px 16px;font:500 14.5px 'Instrument Sans',sans-serif;color:var(--ink);display:flex;justify-content:space-between;align-items:center;gap:12px;cursor:pointer}" +
    ".rz-aiw .a-sugg svg{color:#8A939E;flex:0 0 16px;width:16px}" +
    ".rz-aiw .a-u{align-self:flex-end;max-width:82%;display:flex;flex-direction:column;align-items:flex-end;gap:6px}" +
    ".rz-aiw .a-u .b{background:#ECE8DF;border-radius:18px 18px 6px 18px;padding:11px 14px;font-size:15px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}" +
    ".rz-aiw .a-u img{max-width:170px;border-radius:14px;display:block}" +
    ".rz-aiw .a-u .a-imgs{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;max-width:100%}.rz-aiw .a-u .a-imgs img{width:84px;height:84px;object-fit:cover;max-width:none}.rz-aiw .a-u .a-imgs.one img{width:auto;height:auto;max-width:170px}" +
    ".rz-aiw .a-a{display:flex;gap:10px;align-items:flex-start}" +
    ".rz-aiw .a-a .a-mark{width:26px;height:26px;flex:0 0 26px;border-radius:8px;margin-top:2px}.rz-aiw .a-a .a-mark svg{width:14px;height:14px}" +
    ".rz-aiw .a-a .t{flex:1;min-width:0;font-size:15px;line-height:1.55;word-wrap:break-word}" +
    ".rz-aiw .a-a .t p{margin:0 0 10px}.rz-aiw .a-a .t p:last-child{margin-bottom:0}" +
    ".rz-aiw .a-a .t ul,.rz-aiw .a-a .t ol{margin:0 0 10px;padding-left:20px}.rz-aiw .a-a .t li{margin:3px 0}" +
    ".rz-aiw .a-a .t code{background:rgba(0,0,0,.06);padding:1px 5px;border-radius:5px;font-size:.9em}" +
    ".rz-aiw .a-a .t a{color:var(--accent);text-decoration:underline;text-underline-offset:2px}" +
    ".rz-aiw .a-a .t .ai-tbl{margin:0 0 4px;padding:8px 10px;background:#fff;border:1px solid var(--line);border-radius:10px;font-size:14px}" +
    ".rz-aiw .a-acts{display:flex;gap:4px;margin-top:8px}" +
    ".rz-aiw .a-acts button{height:32px;min-width:32px;border-radius:9px;border:0;background:transparent;color:#6B7480;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;font:500 12.5px 'Instrument Sans',sans-serif;cursor:pointer}" +
    ".rz-aiw .a-acts button:active{background:#ECE8DF}.rz-aiw .a-acts svg{width:16px;height:16px}" +
    ".rz-aiw .a-think{display:flex;gap:10px;align-items:center;color:#6B7480;font-size:13.5px}" +
    ".rz-aiw .a-think i{width:26px;height:26px;border-radius:8px;background:#E3DED3;animation:aiPulse 1.2s ease-in-out infinite}" +
    "@keyframes aiPulse{50%{opacity:.45}}" +
    ".rz-aiw .a-err{align-self:center;color:#B3261E;font-size:13.5px;text-align:center;max-width:90%}" +
    ".rz-aiw .a-setup{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px 16px;font-size:14px;line-height:1.5}" +
    ".rz-aiw .a-setup ol{margin:6px 0 0;padding-left:20px}" +
    ".rz-aiw .a-compose{position:sticky;bottom:calc(74px + env(safe-area-inset-bottom,0px));padding:8px 0 4px;background:linear-gradient(180deg,rgba(245,241,233,0),#F5F1E9 30%)}" +
    ".rz-aiw.a-full .a-compose{position:static;background:none;padding-bottom:0}" +
    ".rz-aiw .a-box{background:#fff;border:1px solid var(--line);border-radius:22px;box-shadow:0 4px 18px rgba(31,42,54,.06);padding:10px 10px 8px 14px;display:flex;flex-direction:column;gap:8px}" +
    ".rz-aiw .a-box textarea{border:0 !important;outline:none;box-shadow:none !important;resize:none;background:transparent;padding:4px 0 !important;min-height:26px;max-height:140px;font:400 16px 'Instrument Sans',sans-serif;color:var(--ink);width:100%}" +
    ".rz-aiw .a-row{display:flex;justify-content:space-between;align-items:center;gap:8px}" +
    ".rz-aiw .a-tools{display:flex;gap:6px;min-width:0}" +
    ".rz-aiw .a-tool{height:36px;min-width:36px;border-radius:10px;border:1px solid var(--line);background:#fff;color:#3B4754;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 10px;font:500 13px 'Instrument Sans',sans-serif;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px}" +
    ".rz-aiw .a-tool.on{border-color:var(--accent);color:var(--accent);background:#EEF2F6}" +
    ".rz-aiw .a-right{display:flex;gap:6px;align-items:center;flex:0 0 auto}.a-right .wv-mic{width:36px;height:36px;flex:0 0 36px;background:#fff;color:var(--accent);border:1px solid var(--line)}.a-send{width:36px;height:36px;flex:0 0 36px;border-radius:999px;border:0;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}" +
    ".rz-aiw .a-send:disabled{opacity:.4}.rz-aiw .a-send svg{width:16px;height:16px}" +
    ".rz-aiw .a-att{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--muted);flex-wrap:wrap;padding-top:2px}" +
    ".rz-aiw .a-att .ph{position:relative;width:56px;height:56px;flex:0 0 56px}" +
    ".rz-aiw .a-att .ph img{width:56px;height:56px;object-fit:cover;border-radius:12px;display:block}" +
    ".rz-aiw .a-att .ph button{position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:999px;border:2px solid #fff;background:#1F2A36;color:#fff;font:700 13px/1 sans-serif;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center}" +
    ".rz-aiw .a-att .add{width:56px;height:56px;border-radius:12px;border:1.5px dashed var(--line);background:#fff;color:var(--muted);font:500 22px/1 sans-serif;cursor:pointer}" +
    ".rz-aiw .a-att .n{flex:1 0 100%;font-size:12px}" +
    ".rz-aiw .a-cam .cnt{font:600 12px 'Instrument Sans',sans-serif}" +
    ".a-pick button.j .pi{display:inline-block;vertical-align:-4px;margin-right:10px;width:20px;height:20px}.a-pick button.j .pi svg{width:20px;height:20px}" +
    ".rz-aiw .a-foot{margin:8px 0 0;text-align:center;font-size:12px;color:#6B7480}" +
    ".rz-aiw .a-follow{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}" +
    ".rz-aiw .a-follow button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:8px 12px;font:500 13px 'Instrument Sans',sans-serif;color:#3B4754;cursor:pointer}" +
    ".rz-aiw .a-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:2px 0 6px;flex:0 0 auto}" +
    ".rz-aiw .a-bar[hidden]{display:none}" +
    ".rz-aiw .a-hbtn{height:34px;border:1px solid var(--line);background:#fff;border-radius:999px;padding:0 12px;display:flex;align-items:center;gap:6px;font:500 13px 'Instrument Sans',sans-serif;color:#3B4754;cursor:pointer}" +
    ".rz-aiw .a-hbtn svg{width:16px;height:16px}" +
    ".rz-aiw .a-hv{display:flex;flex-direction:column;gap:8px;padding:4px 0 12px}" +
    ".rz-aiw .a-hv-h{display:flex;align-items:center;gap:12px;margin-bottom:4px;font-family:'Archivo',sans-serif;font-size:16px}" +
    ".rz-aiw .a-hrow{display:flex;align-items:stretch;background:#fff;border:1px solid #E8E3D9;border-radius:14px;overflow:hidden}" +
    ".rz-aiw .a-hrow.cur{border-color:var(--accent)}" +
    ".rz-aiw .a-hopen{flex:1;min-width:0;text-align:left;border:0;background:none;padding:12px 14px;cursor:pointer;display:flex;flex-direction:column;gap:3px;font-family:'Instrument Sans',sans-serif}" +
    ".rz-aiw .a-hopen .t{font-size:15px;font-weight:500;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".rz-aiw .a-hopen .s{font-size:12.5px;color:var(--muted)}" +
    ".rz-aiw .a-hdel{flex:0 0 44px;border:0;border-left:1px solid #EFEBE3;background:none;color:#8A939E;font-size:20px;cursor:pointer}" +
    ".rz-aiw .a-hnone{color:var(--muted);font-size:14px;line-height:1.5}" +
    ".rz-aiw .a-compose[hidden]{display:none}" +
    // team view
    ".rz-aiw .a-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:6px 0 12px}" +
    ".rz-aiw .a-stat{background:#fff;border:1px solid #E8E3D9;border-radius:14px;padding:12px}" +
    ".rz-aiw .a-stat .k{font-size:11.5px;color:var(--muted);font-weight:600}.rz-aiw .a-stat .v{font-family:'Archivo',sans-serif;font-size:20px;font-weight:600;margin-top:2px}" +
    ".rz-aiw .a-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}" +
    ".rz-aiw .a-chips button{border:1px solid var(--line);background:#fff;color:#3B4754;border-radius:999px;padding:8px 14px;font:500 13px 'Instrument Sans',sans-serif;cursor:pointer}" +
    ".rz-aiw .a-chips button.on{border-color:var(--ink);background:var(--ink);color:#fff;font-weight:600}" +
    ".rz-aiw .a-day{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:14px 0 8px}" +
    ".rz-aiw .a-q{background:#fff;border:1px solid #E8E3D9;border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:8px;margin-bottom:10px}" +
    ".rz-aiw .a-q .m{display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted)}.rz-aiw .a-q .m strong{color:var(--ink)}" +
    ".rz-aiw .a-q .qq{font-size:15px;font-weight:500;line-height:1.4}" +
    ".rz-aiw .a-q .ans{font-size:14px;line-height:1.5;color:#3B4754;background:var(--ground);border-radius:12px;padding:10px 12px}" +
    ".rz-aiw .a-q .ans p{margin:0 0 6px}.rz-aiw .a-q .ans ul,.rz-aiw .a-q .ans ol{margin:0 0 6px;padding-left:18px}" +
    ".rz-aiw .a-q .more{align-self:flex-start;border:0;background:none;padding:0;color:var(--accent);font:600 13px 'Instrument Sans',sans-serif;cursor:pointer}" +
    // full-screen (from a job)
    ".rz-ai-ov{position:fixed;inset:0;z-index:72;background:" + GROUND + ";display:flex;flex-direction:column}" +
    ".rz-ai-ov .o-head{display:flex;align-items:center;gap:10px;padding:calc(12px + env(safe-area-inset-top,0px)) 14px 10px;border-bottom:1px solid #E8E3D9}" +
    ".rz-ai-ov .o-head .n{flex:1;min-width:0}.rz-ai-ov .o-head .n div:first-child{font-family:'Archivo',sans-serif;font-weight:600;font-size:16px;color:" + INK + "}" +
    ".rz-ai-ov .o-head .n div:last-child{font-size:12.5px;color:" + MUTED + ";white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".rz-ai-ov .o-btn{width:40px;height:40px;border-radius:12px;border:1px solid " + LINE + ";background:#fff;color:" + INK + ";display:flex;align-items:center;justify-content:center;cursor:pointer}" +
    ".rz-ai-ov .o-btn.plain{border:0;background:transparent}.rz-ai-ov .o-btn svg{width:20px;height:20px}" +
    ".rz-ai-ov .o-body{flex:1;min-height:0;display:flex;flex-direction:column;padding:0 16px calc(12px + env(safe-area-inset-bottom,0px))}" +
    ".rz-ai-ov .rz-aiw{flex:1;min-height:0;display:flex;flex-direction:column}" +
    ".rz-ai-ov .a-msgs{overflow-y:auto;padding-top:16px}" +
    // job card entry
    ".rz-ai-job.card{padding:0;background:none;box-shadow:none;border:0}" +
    ".rz-ai-job .j-btn{width:100%;text-align:left;border:1px solid " + LINE + ";background:#fff;border-radius:18px;padding:16px;display:flex;align-items:center;gap:14px;box-shadow:0 2px 10px rgba(31,42,54,.04);cursor:pointer;font-family:'Instrument Sans',sans-serif}" +
    ".rz-ai-job .j-btn .a-mark{width:42px;height:42px;flex:0 0 42px;border-radius:12px;background:" + ACCENT + ";color:#fff;display:flex;align-items:center;justify-content:center}" +
    ".rz-ai-job .j-btn .a-mark svg{width:20px;height:20px}" +
    ".rz-ai-job .j-t{font-family:'Archivo',sans-serif;font-weight:600;font-size:16px;color:" + INK + ";display:block}" +
    ".rz-ai-job .j-s{font-size:13.5px;color:" + MUTED + ";line-height:1.4;display:block;margin-top:3px}" +
    ".rz-ai-job .j-btn > svg{width:18px;height:18px;color:#8A939E;flex:0 0 18px}" +
    // job picker sheet
    ".a-pick{position:fixed;inset:0;z-index:85;background:rgba(20,40,62,.5);display:flex;align-items:flex-end;justify-content:center}" +
    ".a-pick .in{background:#fff;width:100%;max-width:520px;max-height:75vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));font-family:'Instrument Sans',sans-serif;color:" + INK + "}" +
    ".a-pick h3{margin:0 0 10px;font-family:'Archivo',sans-serif}" +
    ".a-pick button.j{display:block;width:100%;text-align:left;border:0;border-top:1px solid #EFEBE3;background:none;padding:13px 2px;font:500 15px 'Instrument Sans',sans-serif;color:" + INK + ";cursor:pointer}" +
    ".a-pick button.j span{display:block;font-size:12.5px;color:" + MUTED + ";font-weight:400;margin-top:2px}";

  function addCss() {
    if (document.getElementById("rz-ai-css")) return;
    var st = document.createElement("style"); st.id = "rz-ai-css"; st.textContent = css; document.head.appendChild(st);
  }

  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = rej;
      fr.onload = function () {
        var img = new Image();
        img.onerror = rej;
        img.onload = function () {
          var s = Math.min(1, 1280 / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL("image/jpeg", 0.8));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function greeting(name) {
    var h = new Date().getHours();
    return (h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening") + (name ? ", " + String(name).split(" ")[0] : "") + ".";
  }
  function jobsFor(uid, owner) {
    if (!window.__rnwSB) return Promise.resolve([]);
    return window.__rnwSB.from("kv").select("value").eq("key", "jobs-index").maybeSingle().then(function (r) {
      return ((r && r.data && r.data.value && r.data.value.jobs) || []).filter(function (j) {
        return !/cancel|lost|declin/i.test(j.status || "") && (owner || (j.assigned || []).indexOf(uid) >= 0);
      }).sort(function (a, b) { return String(b.updated || "").localeCompare(String(a.updated || "")); }).slice(0, 60);
    }).catch(function () { return []; });
  }

  var SUGG = {
    contractor: ["Trip switch keeps going — how do I find the fault?", "Price up materials for a basin and tap swap", "Best way to fix a weeping compression joint?"],
    owner: ["Estimate labour and materials for a bathroom refit", "Write a polite chaser for an overdue invoice", "Price check: 10 sheets of 12.5mm plasterboard"],
  };
  var FOLLOW = {
    contractor: ["What tools will I need?", "Price the parts"],
    owner: ["Turn this into a quote", "Price the materials"],
  };

  // ---------- saved conversations: kept on this phone and synced to the company database ----------
  var HIST_MAX = 60, MSG_MAX = 40, pushT = {};
  function hKey(uid) { return "rz-ai-hist:" + uid; }
  function hDead(uid) { try { return JSON.parse(localStorage.getItem("rz-ai-dead:" + uid) || "[]"); } catch (e) { return []; } }
  function hDeadSave(uid, d) { try { localStorage.setItem("rz-ai-dead:" + uid, JSON.stringify(d.slice(-300))); } catch (e) {} }
  function hLoad(uid) {
    var list = null;
    try { list = JSON.parse(localStorage.getItem(hKey(uid)) || "null"); } catch (e) { list = null; }
    if (!list) {
      list = [];
      // bring over the single running chats from the previous version
      try {
        var pre = "rz-ai:" + uid + ":";
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(pre) === 0) {
            var m = JSON.parse(localStorage.getItem(k) || "[]"), ref = k.slice(pre.length);
            var first = m.filter(function (x) { return x.role === "user"; })[0];
            if (m.length) list.push({ id: "old-" + ref, title: first ? String(first.content).slice(0, 80) : "Chat", jobRef: ref === "general" ? "" : ref, jobTitle: "", updated: Date.now() - 60000 - i, msgs: m });
          }
        }
      } catch (e) {}
      hStore(uid, list, true);
    }
    return list;
  }
  function hStore(uid, list, localOnly) {
    list.sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
    if (list.length > HIST_MAX) list.length = HIST_MAX;
    try { localStorage.setItem(hKey(uid), JSON.stringify(list)); } catch (e) {}
    if (!localOnly) hPush(uid);
  }
  function hPush(uid) {
    clearTimeout(pushT[uid]);
    pushT[uid] = setTimeout(function () {
      if (!window.__rnwSB) return;
      try {
        window.__rnwSB.from("kv").upsert({ key: "wiz-chats:" + uid, value: { chats: hLoad(uid), deleted: hDead(uid) }, updated_at: new Date().toISOString() })
          .then(function () {}, function () {});
      } catch (e) {}
    }, 800);
  }
  function hPull(uid) {
    if (!window.__rnwSB) return Promise.resolve(false);
    return Promise.resolve(window.__rnwSB.from("kv").select("value").eq("key", "wiz-chats:" + uid).maybeSingle()).then(function (r) {
      var v = r && r.data && r.data.value;
      if (!v) { if (hLoad(uid).length) hPush(uid); return false; }
      var dead = hDead(uid);
      (v.deleted || []).forEach(function (id) { if (dead.indexOf(id) < 0) dead.push(id); });
      hDeadSave(uid, dead);
      var mine = hLoad(uid), byId = {}, changed = false;
      mine.forEach(function (c) { byId[c.id] = c; });
      (v.chats || []).forEach(function (c) { var m = byId[c.id]; if (!m || (c.updated || 0) > (m.updated || 0)) { byId[c.id] = c; changed = true; } });
      var out = Object.keys(byId).map(function (k) { return byId[k]; }).filter(function (c) { return dead.indexOf(c.id) < 0; });
      if (out.length !== mine.length) changed = true;
      hStore(uid, out, true);
      hPush(uid);
      return changed;
    }).catch(function () { return false; });
  }
  function when(t) {
    var d = new Date(t), now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    var y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }

  // ---------- one conversation ----------
  function chat(host, opts) {
    var owner = opts.role === "owner", uid = opts.uid;
    var job = opts.jobRef ? { ref: opts.jobRef, title: opts.jobTitle || "" } : null;
    var conv = null, msgs = [], photos = [], busy = false, viewing = false, PHOTO_MAX = 4;
    function fresh() {
      conv = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: "", jobRef: job ? job.ref : "", jobTitle: job ? job.title : "", updated: 0, msgs: [] };
      msgs = []; host.__conv = null;
    }
    function use(c) {
      conv = { id: c.id, title: c.title || "", jobRef: c.jobRef || "", jobTitle: c.jobTitle || "", updated: c.updated || 0, msgs: [] };
      msgs = (c.msgs || []).map(function (m) { return { role: m.role, content: m.content }; });
      if (!opts.lockJob) job = c.jobRef ? { ref: c.jobRef, title: c.jobTitle || "" } : null;
      host.__conv = c.id;
    }
    function save() {
      if (!msgs.length) return;
      conv.msgs = msgs.slice(-MSG_MAX).map(function (m) { return { role: m.role, content: m.content }; });
      conv.updated = Date.now(); conv.jobRef = job ? job.ref : ""; conv.jobTitle = job ? job.title : "";
      if (!conv.title) { var f = msgs.filter(function (m) { return m.role === "user"; })[0]; conv.title = f ? String(f.content).slice(0, 80) : "Chat"; }
      var list = hLoad(uid).filter(function (c) { return c.id !== conv.id; });
      list.push(JSON.parse(JSON.stringify(conv)));
      hStore(uid, list);
      host.__conv = conv.id;
    }
    // where to start: the chat you were in (switching tabs), the latest chat on this job, or a fresh one
    var all = hLoad(uid), startAt = null;
    if (opts.resume) startAt = all.filter(function (c) { return c.id === opts.resume; })[0];
    if (!startAt && opts.lockJob && job) startAt = all.filter(function (c) { return c.jobRef === job.ref; })[0];
    if (startAt) use(startAt); else fresh();

    var uidRef = opts.uid + (job ? "-" + job.ref : "");
    host.innerHTML = '<div class="a-chat"><div class="a-bar"><button class="a-hbtn a-hist">' + I.clock + '<span>History</span></button>' +
      '<button class="a-hbtn a-newc">' + I.plus + '<span>New chat</span></button></div>' +
      '<div class="a-msgs"></div><div class="a-compose">' +
      '<div class="a-follow" hidden></div>' +
      '<div class="a-box"><div class="a-att" hidden></div>' +
      '<label for="aiq-' + uidRef + '" style="position:absolute;left:-9999px">Ask Wiz</label>' +
      '<textarea id="aiq-' + uidRef + '" rows="1" placeholder="' + (msgs.length ? "Reply…" : "Ask Wiz anything…") + '"></textarea>' +
      '<div class="a-row"><div class="a-tools"><button class="a-tool a-cam" aria-label="Add a photo">' + I.cam + '</button>' +
      (opts.lockJob ? "" : '<button class="a-tool a-job">' + I.house + '<span>Pick a job</span></button>') + '</div>' +
      '<button class="a-send" aria-label="Send">' + I.send + '</button></div></div>' +
      '<p class="a-foot">Answers can be wrong — double-check anything safety-critical.' + (owner ? "" : " Owners can see questions asked here.") + '</p>' +
      '<input type="file" class="a-f-cam" accept="image/*" capture="environment" hidden>' +
      '<input type="file" class="a-f-gal" accept="image/*" multiple hidden></div></div>';
    var list = host.querySelector(".a-msgs"), ta = host.querySelector("textarea"), send = host.querySelector(".a-send");
    var att = host.querySelector(".a-att"), fCam = host.querySelector(".a-f-cam"), fGal = host.querySelector(".a-f-gal"), follow = host.querySelector(".a-follow");
    var jb = host.querySelector(".a-job"), compose = host.querySelector(".a-compose"), bar = host.querySelector(".a-bar");

    function setJobBtn() {
      if (!jb) return;
      jb.classList.toggle("on", !!job);
      jb.querySelector("span").textContent = job ? job.ref + (job.title ? " · " + job.title : "") : "Pick a job";
    }
    function paint(extra) {
      if (viewing) return;
      if (!msgs.length && !extra) {
        list.innerHTML = '<div class="a-empty"><div><h1>' + esc(greeting(opts.name)) + '<br>What are we working on?</h1>' +
          '<p>' + (owner ? "Fault finding, methods, quotes, pricing and client messages." : "Fault finding, methods, materials and prices.") +
          (job ? " I can see " + esc(job.ref) + "’s details." : "") + '</p></div>' +
          '<div class="a-sugg">' + (SUGG[opts.role] || SUGG.contractor).map(function (s) { return '<button>' + esc(s) + I.chev + '</button>'; }).join("") + '</div></div>';
        Array.prototype.forEach.call(list.querySelectorAll(".a-sugg button"), function (b) { b.onclick = function () { ta.value = b.textContent; go(); }; });
        follow.hidden = true;
        return;
      }
      list.innerHTML = msgs.map(function (m, i) {
        if (m.role === "user") return '<div class="a-u">' + ((m.imgs && m.imgs.length) ? '<div class="a-imgs' + (m.imgs.length === 1 ? " one" : "") + '">' + m.imgs.map(function (s) { return '<img src="' + esc(s) + '" alt="Attached photo">'; }).join("") + '</div>' : "") + '<div class="b">' + esc(m.content) + '</div></div>';
        return '<div class="a-a"><div class="a-mark">' + SPARK + '</div><div class="t">' + md(m.content) +
          '<div class="a-acts"><button data-copy="' + i + '" aria-label="Copy">' + I.copy + '</button>' +
          (navigator.share ? '<button data-share="' + i + '" aria-label="Share">' + I.share + '</button>' : "") + '</div></div></div>';
      }).join("") + (extra || "");
      Array.prototype.forEach.call(list.querySelectorAll("[data-copy]"), function (b) {
        b.onclick = function () {
          var t = msgs[+b.getAttribute("data-copy")].content;
          (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.innerHTML = "Copied"; setTimeout(function () { b.innerHTML = I.copy; }, 1500); }).catch(function () {});
        };
      });
      Array.prototype.forEach.call(list.querySelectorAll("[data-share]"), function (b) {
        b.onclick = function () { navigator.share({ text: msgs[+b.getAttribute("data-share")].content }).catch(function () {}); };
      });
      var last = msgs[msgs.length - 1];
      follow.hidden = !(last && last.role === "assistant" && !extra);
      follow.innerHTML = (FOLLOW[opts.role] || FOLLOW.contractor).map(function (f) { return '<button>' + esc(f) + '</button>'; }).join("");
      Array.prototype.forEach.call(follow.querySelectorAll("button"), function (b) { b.onclick = function () { ta.value = b.textContent; go(); }; });
      list.scrollTop = list.scrollHeight;
    }
    // ----- photos for Wiz to look at (up to 4 per message) -----
    var camBtn = host.querySelector(".a-cam");
    function paintPhotos() {
      att.hidden = !photos.length;
      att.innerHTML = photos.map(function (p, i) { return '<span class="ph"><img src="' + p + '" alt="Photo ' + (i + 1) + '"><button data-rm="' + i + '" aria-label="Remove photo">×</button></span>'; }).join("") +
        (photos.length && photos.length < PHOTO_MAX ? '<button class="add" aria-label="Add another photo">+</button>' : "") +
        (photos.length ? '<span class="n">' + photos.length + (photos.length === 1 ? " photo" : " photos") + ' for Wiz to look at' + (photos.length >= PHOTO_MAX ? " (max " + PHOTO_MAX + ")" : "") + '</span>' : "");
      Array.prototype.forEach.call(att.querySelectorAll("[data-rm]"), function (b) { b.onclick = function () { photos.splice(+b.getAttribute("data-rm"), 1); paintPhotos(); }; });
      var add = att.querySelector(".add"); if (add) add.onclick = pickPhoto;
      camBtn.classList.toggle("on", !!photos.length);
      camBtn.innerHTML = I.cam + (photos.length ? '<span class="cnt">' + photos.length + '</span>' : "");
    }
    function setPhoto(p) { photos = []; if (p) photos.push(p); paintPhotos(); }
    function addFiles(files) {
      var room = PHOTO_MAX - photos.length, list = Array.prototype.slice.call(files || [], 0, Math.max(0, room));
      if (files && files.length > list.length) paint('<div class="a-err">Up to ' + PHOTO_MAX + ' photos per message — the extra ones were left off.</div>');
      list.reduce(function (pr, f) { return pr.then(function () { return shrink(f).then(function (d) { if (photos.length < PHOTO_MAX) photos.push(d); paintPhotos(); }); }); }, Promise.resolve())
        .catch(function () { paint('<div class="a-err">Couldn’t read that photo.</div>'); });
    }
    function pickPhoto() {
      if (photos.length >= PHOTO_MAX) { paint('<div class="a-err">That’s the most for one message — send these first.</div>'); return; }
      var sh = document.createElement("div"); sh.className = "a-pick";
      sh.innerHTML = '<div class="in"><h3>Show Wiz a photo</h3>' +
        '<button class="j" data-w="cam"><span class="pi">' + I.cam + '</span>Take a photo<span>Use the camera now</span></button>' +
        '<button class="j" data-w="gal"><span class="pi">' + I.plus + '</span>Choose from photos<span>Pick up to ' + (PHOTO_MAX - photos.length) + ' from your gallery</span></button></div>';
      document.body.appendChild(sh);
      sh.onclick = function (e) { if (e.target === sh) sh.remove(); };
      Array.prototype.forEach.call(sh.querySelectorAll("button.j"), function (b) {
        b.onclick = function () { sh.remove(); (b.getAttribute("data-w") === "cam" ? fCam : fGal).click(); };
      });
    }

    // ----- history -----
    function closeHistory() { viewing = false; compose.hidden = false; bar.hidden = false; }
    function showHistory() {
      viewing = true; compose.hidden = true; bar.hidden = true;
      var chats = hLoad(uid).filter(function (c) { return (c.msgs || []).length && (!opts.lockJob || c.jobRef === (job ? job.ref : "")); });
      list.innerHTML = '<div class="a-hv"><div class="a-hv-h"><button class="a-hbtn a-hback">' + I.back + '<span>Back</span></button>' +
        '<strong>' + (opts.lockJob && job ? "Chats on " + esc(job.ref) : "Past chats") + '</strong></div>' +
        (chats.length ? chats.map(function (c) {
          var n = (c.msgs || []).filter(function (m) { return m.role === "user"; }).length;
          return '<div class="a-hrow' + (conv && c.id === conv.id ? " cur" : "") + '"><button class="a-hopen" data-id="' + esc(c.id) + '">' +
            '<span class="t">' + esc(c.title || "Chat") + '</span>' +
            '<span class="s">' + esc((c.jobRef && !opts.lockJob ? c.jobRef + " · " : "") + when(c.updated) + " · " + n + (n === 1 ? " question" : " questions")) + '</span></button>' +
            '<button class="a-hdel" data-del="' + esc(c.id) + '" aria-label="Delete chat">×</button></div>';
        }).join("") : '<p class="a-hnone">No saved chats yet — your conversations with Wiz will appear here.</p>') + '</div>';
      list.scrollTop = 0;
      list.querySelector(".a-hback").onclick = function () { closeHistory(); paint(); fitSoon(); };
      Array.prototype.forEach.call(list.querySelectorAll(".a-hopen"), function (b) {
        b.onclick = function () {
          var c = hLoad(uid).filter(function (x) { return x.id === b.getAttribute("data-id"); })[0];
          if (!c) return;
          use(c); setPhoto(null); ta.value = ""; ta.placeholder = msgs.length ? "Reply…" : "Ask Wiz anything…";
          setJobBtn(); closeHistory(); paint(); fitSoon();
        };
      });
      Array.prototype.forEach.call(list.querySelectorAll(".a-hdel"), function (b) {
        b.onclick = function () {
          if (!confirm("Delete this chat? It will be removed from every device.")) return;
          var id = b.getAttribute("data-del"), dead = hDead(uid);
          dead.push(id); hDeadSave(uid, dead);
          hStore(uid, hLoad(uid).filter(function (c) { return c.id !== id; }));
          if (conv && conv.id === id) fresh();
          showHistory();
        };
      });
    }
    function newChat() {
      if (busy) return;
      fresh(); setPhoto(null); ta.value = ""; ta.style.height = "auto"; ta.placeholder = "Ask Wiz anything…";
      if (viewing) closeHistory();
      paint(); fitSoon(); ta.focus();
    }
    host.querySelector(".a-hist").onclick = function () { if (!busy) { showHistory(); hPull(uid).then(function (ch) { if (ch && viewing) showHistory(); }); } };
    host.querySelector(".a-newc").onclick = newChat;
    host.newChat = newChat;

    camBtn.onclick = pickPhoto;
    fCam.onchange = function () { var f = fCam.files; addFiles(f); fCam.value = ""; };
    fGal.onchange = function () { var f = Array.prototype.slice.call(fGal.files || []); fGal.value = ""; addFiles(f); };
    if (jb) jb.onclick = function () {
      jobsFor(opts.uid, owner).then(function (jobs) {
        var sh = document.createElement("div"); sh.className = "a-pick";
        sh.innerHTML = '<div class="in"><h3>Ask about a job</h3>' +
          '<button class="j" data-r="">No job <span>General question</span></button>' +
          (jobs.length ? jobs.map(function (j) { return '<button class="j" data-r="' + esc(j.ref) + '" data-t="' + esc(j.title || "") + '">' + esc(j.ref) + '<span>' + esc(j.title || "") + (j.status ? " · " + esc(j.status) : "") + '</span></button>'; }).join("")
            : '<p style="color:' + MUTED + '">No jobs assigned to you right now.</p>') + '</div>';
        document.body.appendChild(sh);
        sh.onclick = function (e) { if (e.target === sh) sh.remove(); };
        Array.prototype.forEach.call(sh.querySelectorAll("button.j"), function (b) {
          b.onclick = function () {
            var r = b.getAttribute("data-r");
            var changed = (job ? job.ref : "") !== r;
            job = r ? { ref: r, title: b.getAttribute("data-t") } : null;
            sh.remove(); setJobBtn();
            if (changed && msgs.length) newChat(); else paint(); // a different job starts its own chat
          };
        });
      });
    };
    // ----- talk to Wiz out loud (wiz-voice.js + the "wiz-voice" server function) -----
    if (window.WizVoice) {
      var voiceCfg = {
        invoke: function (body) { return window.__rzInvoke("wiz-voice", body); },
        extra: function () { return { app: "field", token: window.__rzToken && window.__rzToken(opts.uid), jobRef: job ? job.ref : "" }; },
        getHistory: function () { return msgs.map(function (m) { return { role: m.role, content: m.content }; }); },
        onTurn: function (you, said) {
          if (viewing) closeHistory();
          msgs.push({ role: "user", content: you }, { role: "assistant", content: said });
          ta.placeholder = "Reply…"; save(); paint();
        },
        onSignIn: function () { paint('<div class="a-err">Sign out and back in with your PIN once to use the assistant on this phone.</div>'); },
      };
      var mic = WizVoice.micButton(), right = document.createElement("div");
      mic.onclick = function () {
        if (busy) return;
        if (!(window.__rzToken && window.__rzToken(opts.uid))) { paint('<div class="a-err">Sign out and back in with your PIN once to use the assistant on this phone.</div>'); return; }
        WizVoice.init(voiceCfg); WizVoice.open();
      };
      right.className = "a-right";
      send.parentNode.insertBefore(right, send);
      right.appendChild(mic); right.appendChild(send);
    }
    ta.oninput = function () { ta.style.height = "auto"; ta.style.height = Math.min(140, ta.scrollHeight) + "px"; };
    ta.onkeydown = function (e) { if (e.key === "Enter" && !e.shiftKey && window.matchMedia && window.matchMedia("(pointer:fine)").matches) { e.preventDefault(); go(); } };
    send.onclick = go;

    function go() {
      var q = ta.value.trim();
      if (busy || (!q && !photos.length)) return;
      var token = window.__rzToken && window.__rzToken(opts.uid);
      if (!token) { paint('<div class="a-err">Sign out and back in with your PIN once to use the assistant on this phone.</div>'); return; }
      // "switch to Bulgarian / Turkish / English" changes the app language straight away
      var lq = q.toLowerCase(), code = null;
      if (/(switch|change|set|use|put|на |dil|язык|език|türkçe|български|in )/.test(lq) || lq.length < 25) {
        if (/bulgar|българ/.test(lq)) code = "bg"; else if (/turk|türk/.test(lq)) code = "tr"; else if (/english|английск|ingilizce|англий/.test(lq)) code = "en";
      }
      if (code && /(language|lang|bulgar|българ|turk|türk|english|ingilizce|английск|dil|език)/.test(lq) && window.__rzSetLang && q.length < 80) {
        var names = { en: "English", bg: "Български", tr: "Türkçe" };
        msgs.push({ role: "user", content: q });
        msgs.push({ role: "assistant", content: "Switching the app to **" + names[code] + "** now…" });
        save(); ta.value = ""; paint();
        window.__rzSetLang(code).catch(function (e) { msgs.push({ role: "assistant", content: e.message }); paint(); });
        return;
      }
      // Wiz keeps seeing the photos from the last two photo messages in this chat, so follow-ups work
      var keep = 2, history = msgs.slice().reverse().map(function (m) {
        var h = { role: m.role, content: m.content };
        if (m.imgs && m.imgs.length && keep > 0) { h.images = m.imgs; keep--; }
        return h;
      }).reverse();
      var imgs = photos.slice();
      msgs.push({ role: "user", content: q || (imgs.length > 1 ? "(photos)" : "(photo)"), imgs: imgs });
      ta.value = ""; ta.style.height = "auto"; ta.placeholder = "Reply…"; setPhoto(null);
      busy = true; send.disabled = true;
      var priceQ = /pric|cost|how much|buy|screwfix|toolstation|wickes|b&q|builders? depot|materials? list|quote/i.test(q);
      paint('<div class="a-think"><i></i>' + (priceQ ? "Checking prices…" : "Thinking…") + '</div>');
      window.__rzInvoke("team", { action: "ask", token: token, question: q, images: imgs, image: imgs[0] || "", jobRef: job ? job.ref : "", history: history })
        .then(function (res) {
          if (res && res.success) { msgs.push({ role: "assistant", content: res.answer || "(no answer)" }); save(); paint(); return; }
          msgs.pop(); ta.value = q;
          paint('<div class="a-err">' + esc((res && res.error) || "Something went wrong.") + '</div>' +
            (res && res.setup && owner ? '<div class="a-setup"><strong>To switch it on</strong><ol>' +
              '<li>Create an API key at platform.claude.com → Settings → API keys.</li>' +
              '<li>In Supabase open Edge Functions → Secrets and add <code>ANTHROPIC_API_KEY</code>.</li>' +
              '<li>Ask again here — no app update needed.</li></ol></div>' : ""));
        })
        .catch(function (e) { msgs.pop(); ta.value = q; paint('<div class="a-err">' + esc(e.message || "No connection.") + '</div>'); })
        .then(function () { busy = false; send.disabled = false; });
    }
    setJobBtn();
    paint();
    hPull(uid);
  }

  // ---------- owners: what the team has been asking ----------
  function teamLog(host, uid) {
    var token = window.__rzToken && window.__rzToken(uid);
    if (!token) { window.__rzRelogin(host, "Team questions"); return; }
    var filter = "", data = null, open = {};
    host.innerHTML = '<p style="color:' + MUTED + '">Loading…</p>';
    window.__rzInvoke("team", { action: "ai-log", token: token, limit: 200 }).then(function (res) {
      if (!res || !res.success) throw new Error((res && res.error) || "Couldn't load.");
      data = res; draw();
    }).catch(function (e) { host.innerHTML = '<p style="color:' + MUTED + '">' + esc(e.message) + '</p>'; });
    function dayLabel(d) {
      var x = new Date(d), t = new Date(); t.setHours(0, 0, 0, 0);
      var diff = Math.round((t - new Date(x.getFullYear(), x.getMonth(), x.getDate())) / 86400000);
      return diff === 0 ? "Today" : diff === 1 ? "Yesterday" : x.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
    }
    function draw() {
      var people = {};
      data.rows.forEach(function (r) { people[r.user_id] = r.user_name || "Unknown"; });
      var rows = data.rows.filter(function (r) { return !filter || r.user_id === filter; });
      var u = data.last30, cost = (u.inputTokens * 2 + u.outputTokens * 10) / 1e6 + (u.searches || 0) * 0.01;
      var photos = data.rows.filter(function (r) { return r.had_photo; }).length;
      var html = '<div class="a-stats"><div class="a-stat"><div class="k">Questions</div><div class="v">' + u.questions + '</div></div>' +
        '<div class="a-stat"><div class="k">With photo</div><div class="v">' + photos + '</div></div>' +
        '<div class="a-stat"><div class="k">Cost, 30 days</div><div class="v">$' + cost.toFixed(2) + '</div></div></div>' +
        '<div class="a-chips"><button class="' + (!filter ? "on" : "") + '" data-u="">Everyone</button>' +
        Object.keys(people).map(function (id) { return '<button class="' + (filter === id ? "on" : "") + '" data-u="' + esc(id) + '">' + esc(people[id]) + '</button>'; }).join("") + '</div>';
      var lastDay = "";
      if (!rows.length) html += '<p style="color:' + MUTED + '">No questions yet.</p>';
      rows.forEach(function (r) {
        var dl = dayLabel(r.at);
        if (dl !== lastDay) { html += '<div class="a-day">' + esc(dl) + '</div>'; lastDay = dl; }
        html += '<div class="a-q"><div class="m"><span><strong>' + esc(r.user_name || "") + '</strong>' + (r.job_ref ? " · " + esc(r.job_ref) : " · No job") + (r.had_photo ? " · photo" : "") + '</span>' +
          '<span>' + new Date(r.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + '</span></div>' +
          '<div class="qq">' + esc(r.question) + '</div>' +
          (open[r.id] ? '<div class="ans">' + md(r.answer || "") + '</div>' : "") +
          '<button class="more" data-id="' + r.id + '">' + (open[r.id] ? "Hide answer" : "Show answer") + '</button></div>';
      });
      host.innerHTML = html;
      Array.prototype.forEach.call(host.querySelectorAll("[data-u]"), function (b) { b.onclick = function () { filter = b.getAttribute("data-u"); draw(); }; });
      Array.prototype.forEach.call(host.querySelectorAll(".more"), function (b) { b.onclick = function () { var i = b.getAttribute("data-id"); open[i] = !open[i]; draw(); }; });
    }
  }

  // ---------- the Assistant tab ----------
  function fillScreen(el) {
    var uid = el.getAttribute("data-uid"), role = el.getAttribute("data-role"), name = el.getAttribute("data-name");
    el.classList.add("rz-aiw");
    if (!(window.__rzToken && window.__rzToken(uid))) { window.__rzRelogin(el, "Wiz"); return; }
    el.innerHTML = '<div class="a-top"><div class="a-brand"><div class="a-mark">' + SPARK + '</div>Assistant</div>' +
      (role === "owner" ? '<div class="a-seg" role="tablist"><button class="on" data-t="ask">Ask</button><button data-t="log">Team</button></div>'
        : "") + '</div><div class="a-body"></div>';
    var body = el.querySelector(".a-body");
    function show(t) {
      Array.prototype.forEach.call(el.querySelectorAll(".a-seg button"), function (b) { b.classList.toggle("on", b.getAttribute("data-t") === t); });
      if (t === "log") teamLog(body, uid); else chat(body, { uid: uid, role: role, name: name, resume: body.__conv });
    }
    Array.prototype.forEach.call(el.querySelectorAll(".a-seg button"), function (b) { b.onclick = function () { show(b.getAttribute("data-t")); }; });
    show("ask");
  }

  // ---------- the entry card on a job ----------
  function fillJobCard(el) {
    var ref = el.getAttribute("data-ref"), title = el.getAttribute("data-title");
    var uid = el.getAttribute("data-uid"), role = el.getAttribute("data-role"), name = el.getAttribute("data-name");
    el.innerHTML = '<button class="j-btn"><span class="a-mark">' + SPARK + '</span><span style="flex:1"><span class="j-t">Ask about this job</span>' +
      '<span class="j-s">Fault finding, methods, materials — add a photo</span></span>' + I.chev + '</button>';
    el.querySelector(".j-btn").onclick = function () {
      var ov = document.createElement("div");
      ov.className = "rz-ai-ov";
      ov.innerHTML = '<div class="o-head"><button class="o-btn plain o-back" aria-label="Back">' + I.back + '</button>' +
        '<div class="n"><div>Wiz</div><div>' + esc(ref + (title ? " · " + title : "")) + '</div></div>' +
        '</div><div class="o-body"><div class="rz-aiw a-full"></div></div>';
      document.body.appendChild(ov);
      var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
      ov.querySelector(".o-back").onclick = function () { ov.remove(); document.body.style.overflow = prev; };
      var host = ov.querySelector(".rz-aiw");
      if (!(window.__rzToken && window.__rzToken(uid))) { window.__rzRelogin(host, "Wiz"); return; }
      chat(host, { uid: uid, role: role, name: name, jobRef: ref, jobTitle: title, lockJob: true, full: true });
    };
  }


  // ---------- the Ask view fills the screen exactly: header fixed, bottom bar fixed, only the conversation scrolls ----------
  function fitChat() {
    var scr = document.querySelector(".rz-ai.rz-aiw");
    var chat = scr && scr.querySelector(".a-body > .a-chat");
    if (!chat) { document.body.classList.remove("rz-noscroll"); if (scr) scr.classList.remove("a-fit"); return; }
    scr.classList.add("a-fit");
    document.body.classList.add("rz-noscroll");
    if (window.scrollY) window.scrollTo(0, 0);
    var nav = document.querySelector(".nav");
    var vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    var navH = nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect().height : 0;
    var kb = window.visualViewport && window.innerHeight - window.visualViewport.height > 120; // keyboard open: the bar is hidden behind it
    var h = Math.max(240, Math.floor(vh - chat.getBoundingClientRect().top - (kb ? 8 : navH + 8)));
    chat.style.height = h + "px";
    var list = chat.querySelector(".a-msgs"); if (list) list.scrollTop = list.scrollHeight;
  }
  var fitT = null;
  function fitSoon() { clearTimeout(fitT); fitT = setTimeout(fitChat, 30); }
  window.addEventListener("resize", fitSoon);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", fitSoon);

  function scan() {
    var a = document.querySelectorAll(".rz-ai:not([data-ready])");
    for (var i = 0; i < a.length; i++) { a[i].setAttribute("data-ready", "1"); fillScreen(a[i]); }
    var b = document.querySelectorAll(".rz-ai-job:not([data-ready])");
    for (var j = 0; j < b.length; j++) { b[j].setAttribute("data-ready", "1"); fillJobCard(b[j]); }
    fitSoon();
  }
  addCss();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
