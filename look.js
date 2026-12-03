/* Renowize field app — small touches for the approved design: initials on the sign-in people, a big PIN keypad with
   dots, and language buttons on the sign-in screen. */
(function () {
  function setVal(inp, v) {
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    set.call(inp, v); inp.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function initials(n) { return String(n || "?").trim().split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase(); }
  function scan() {
    Array.prototype.forEach.call(document.querySelectorAll(".userbtn:not([data-rz])"), function (b) {
      b.setAttribute("data-rz", "1");
      var name = b.textContent;
      b.innerHTML = '<span class="rz-init" aria-hidden="true">' + initials(name) + '</span><span></span>';
      b.lastChild.textContent = name;
    });
    var pin = document.querySelector('.authcard input[type=password]:not([data-rz])');
    if (pin) {
      pin.setAttribute("data-rz", "1");
      pin.classList.add("rz-hidden-pin");
      pin.setAttribute("aria-label", "PIN");
      pin.setAttribute("inputmode", "none"); // our keypad replaces the phone keyboard
      var dots = document.createElement("div"); dots.className = "rz-dots"; dots.setAttribute("aria-hidden", "true");
      var pad = document.createElement("div"); pad.className = "rz-keypad";
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].forEach(function (k) {
        if (!k) { pad.appendChild(document.createElement("span")); return; }
        var b = document.createElement("button"); b.type = "button";
        if (k === "del") { b.className = "k-del"; b.textContent = "⌫"; b.setAttribute("aria-label", "Delete"); }
        else b.textContent = k;
        b.onclick = function () {
          var v = pin.value;
          v = k === "del" ? v.slice(0, -1) : (v + k).slice(0, 8);
          setVal(pin, v); paint();
        };
        pad.appendChild(b);
      });
      function paint() {
        var n = Math.max(4, pin.value.length);
        dots.innerHTML = "";
        for (var i = 0; i < n; i++) { var s = document.createElement("span"); if (i < pin.value.length) s.className = "on"; dots.appendChild(s); }
      }
      pin.addEventListener("input", paint);
      pin.parentNode.insertBefore(dots, pin.nextSibling);
      dots.parentNode.insertBefore(pad, dots.nextSibling);
      paint();
    }
    var card = document.querySelector(".authcard:not([data-rzl])");
    if (card) {
      card.setAttribute("data-rzl", "1");
      var cur = "en"; try { cur = localStorage.getItem("rz-lang") || "en"; } catch (e) {}
      var L = document.createElement("div"); L.className = "rz-langs";
      [["en", "English"], ["bg", "Български"], ["tr", "Türkçe"]].forEach(function (x) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = x[1];
        if (x[0] === cur) b.className = "on";
        b.onclick = function () { try { localStorage.setItem("rz-lang", x[0]); localStorage.setItem("rz-lang-sync", "1"); } catch (e) {} location.reload(); };
        L.appendChild(b);
      });
      card.appendChild(L);
    }
  }

  // ---------- owners: delete a job (bottom of the job page) ----------
  (function () {
    var st = document.createElement("style");
    st.textContent = ".rz-deljob{display:flex;justify-content:center;margin:18px 0 6px}" +
      ".rz-deljob button{min-height:44px;border:0;background:none;color:#B3261E;font:600 14px 'Instrument Sans',system-ui,sans-serif;cursor:pointer;padding:0 12px}" +
      ".rz-djs{position:fixed;inset:0;z-index:85;background:rgba(20,40,62,.45);display:flex;align-items:flex-end;justify-content:center}" +
      ".rz-djs .in{width:100%;max-width:520px;background:#fff;border-radius:24px 24px 0 0;padding:12px 18px calc(22px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:12px;font-family:'Instrument Sans',system-ui,sans-serif;color:#1F2A36}" +
      ".rz-djs .grab{width:40px;height:4px;border-radius:999px;background:#D8D0BE;align-self:center}" +
      ".rz-djs h3{margin:0;font:600 19px 'Archivo',sans-serif;text-align:center}" +
      ".rz-djs p{margin:0;font-size:14px;line-height:1.5;color:#3B4754}.rz-djs ul{margin:0;padding-left:20px;font-size:14px;color:#3B4754;line-height:1.6}" +
      ".rz-djs .warn{background:#FFF6E5;border:1px solid #F1D9A6;color:#6B4A00;border-radius:12px;padding:10px 12px;font-size:13.5px}" +
      ".rz-djs input{height:48px;border-radius:12px;border:1px solid #E3DED3;padding:0 12px;font:600 16px 'Instrument Sans',sans-serif;text-transform:uppercase;text-align:center;letter-spacing:.04em}" +
      ".rz-djs .go{height:50px;border-radius:14px;border:0;background:#B3261E;color:#fff;font:700 15px 'Instrument Sans',sans-serif;cursor:pointer}.rz-djs .go:disabled{opacity:.4}" +
      ".rz-djs .cx{border:0;background:none;color:#5A6573;font:600 14px 'Instrument Sans',sans-serif;padding:6px;cursor:pointer}";
    document.head.appendChild(st);
    function sheet(ref, invoiced) {
      var sh = document.createElement("div"); sh.className = "rz-djs";
      sh.innerHTML = '<div class="in" role="dialog" aria-label="Delete job"><span class="grab"></span><h3>Delete ' + ref + '?</h3>' +
        '<p>This permanently removes the job from the app, including:</p><ul><li>its details, line items and materials</li><li>photos, receipts and advisory works</li><li>its entry on the website showcase, if published</li></ul>' +
        (invoiced ? '<p class="warn">This job has a QuickBooks invoice. Deleting the job doesn’t touch QuickBooks — void or delete the invoice there (or in Finance) if it’s no longer needed.</p>' : "") +
        '<p class="warn" style="background:#F3F0E9;border-color:#E3DED3;color:#3B4754">Logged hours and a client’s signed sign-off are kept for your records.</p>' +
        '<label for="dj-in" style="font-size:12.5px;font-weight:600;color:#5A6573;margin:0">Type <b>' + ref + '</b> to confirm</label><input id="dj-in" autocomplete="off" placeholder="' + ref + '">' +
        '<button class="go" disabled>Delete job</button><button class="cx">Cancel</button></div>';
      document.body.appendChild(sh);
      var inp = sh.querySelector("input"), go = sh.querySelector(".go");
      inp.oninput = function () { go.disabled = inp.value.trim().toUpperCase() !== ref.toUpperCase(); };
      sh.onclick = function (e) { if (e.target === sh) sh.remove(); };
      sh.querySelector(".cx").onclick = function () { sh.remove(); };
      go.onclick = function () {
        if (!window.__rzDeleteJob) return;
        go.disabled = true; go.textContent = "Deleting…";
        window.__rzDeleteJob(ref).then(function () { sh.remove(); });
      };
    }
    function place() {
      var hero = document.querySelector('.card.jobhero[data-owner="1"]');
      if (!hero) return;
      var host = hero.parentNode, ref = hero.getAttribute("data-ref");
      var cur = host.querySelector(":scope > .rz-deljob");
      if (cur && cur.getAttribute("data-ref") === ref && cur === host.lastElementChild) return;
      if (cur) cur.remove();
      var d = document.createElement("div"); d.className = "rz-deljob"; d.setAttribute("data-ref", ref);
      d.innerHTML = '<button type="button">Delete this job</button>';
      d.querySelector("button").onclick = function () { sheet(ref, hero.getAttribute("data-inv") === "1"); };
      host.appendChild(d);
    }
    new MutationObserver(function () { place(); }).observe(document.documentElement, { childList: true, subtree: true });
    place();
  })();

  // keep the header's real height in a CSS variable so pinned bars sit right under it
  function hdrH() {
    var h = document.querySelector(".hdr");
    if (h) document.documentElement.style.setProperty("--rz-hdr-h", Math.round(h.getBoundingClientRect().height) + "px");
  }
  function stuck() {
    var b = document.querySelector(".jobsbar"); if (!b) return;
    var top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--rz-hdr-h")) || 64;
    b.classList.toggle("stuck", window.scrollY > 4 && b.getBoundingClientRect().top <= top + 1);
  }
  window.addEventListener("resize", hdrH);
  window.addEventListener("scroll", stuck, { passive: true });
  new MutationObserver(function () { scan(); hdrH(); }).observe(document.documentElement, { childList: true, subtree: true });
  scan(); hdrH();
})();
