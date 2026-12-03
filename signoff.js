/* Renowize field app — client sign-off (v2: signature goes on the completion report, not the invoice)
   Fills the "Client sign-off" card on a job (shown once the job is In progress, Complete or Invoiced).
   Saved through the qb edge function: one sign-off per job, locked once saved, and printed on the
   completion report. */
(function () {
  var FN = "https://jekuznpxhpkuntjyxkwh.supabase.co/functions/v1/qb";
  var KEY = "sb_publishable_QjDAu-AOsRuIrxc9iCUD8A_OmjgE5D0";
  var STATEMENT = "I confirm the work described above has been completed to my satisfaction.";

  function call(body) {
    // goes through the app's signed-in connection (the QuickBooks function no longer accepts the public key alone)
    if (window.__rzInvoke) return window.__rzInvoke("qb", body);
    return Promise.reject(new Error("App not ready — try again."));
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function when(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + " at " +
      d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }

  var css =
    ".so-ov,.so-ov input,.so-ov button{font-family:'Instrument Sans',system-ui,sans-serif}.so-ov h3,.so-ov .btn{font-family:'Archivo',sans-serif}.so-ov .overlaycard{color:#1E3A5C}" +
    ".rz-signoff .so-done{display:flex;align-items:center;gap:10px;margin-top:4px}" +
    ".rz-signoff .so-tick{width:28px;height:28px;border-radius:50%;background:#E3F1E6;color:#2E7D46;display:flex;align-items:center;justify-content:center;font-weight:700;flex:none}" +
    ".rz-signoff .so-sub{font-size:.82rem;color:#5C6E81;margin-top:2px}" +
    ".so-pad{position:relative;margin-top:6px}" +
    ".so-pad canvas{width:100%;height:190px;border:1.5px solid #C9D3DE;border-radius:12px;background:#fff;touch-action:none;display:block}" +
    ".so-pad .so-line{position:absolute;left:18px;right:18px;bottom:44px;border-top:1px dashed #C9D3DE;pointer-events:none}" +
    ".so-pad .so-x{position:absolute;left:18px;bottom:48px;color:#9AA8B6;font-size:.9rem;pointer-events:none}" +
    ".so-padrow{display:flex;justify-content:space-between;align-items:center;margin-top:6px}" +
    ".so-clear{border:0;background:none;color:#1E3A5C;font-weight:600;font-size:.82rem;padding:4px 0;cursor:pointer}" +
    ".so-works{background:#F5F1E9;border-radius:10px;padding:10px 12px;font-size:.88rem;white-space:pre-wrap;max-height:130px;overflow:auto;color:#1E3A5C}" +
    ".so-stmt{font-weight:700;color:#1E3A5C;margin:14px 0 4px;font-size:.95rem;line-height:1.35}" +
    ".so-err{color:#C0392B;font-size:.85rem;margin-top:10px}" +
    ".so-btns{display:flex;gap:10px;margin-top:16px}.so-btns .btn{flex:1}";

  function addCss() {
    if (document.getElementById("rz-so-css")) return;
    var st = document.createElement("style"); st.id = "rz-so-css"; st.textContent = css + rcss; document.head.appendChild(st);
  }

  // ---------- the card on the job ----------
  function fill(card) {
    card.setAttribute("data-ready", "1");
    var ref = card.getAttribute("data-ref");
    card.innerHTML = '<h3>Client sign-off</h3><p class="hint">Checking…</p>';
    call({ action: "signoff-get", ref: ref }).then(function (r) {
      if (!r || !r.success) throw new Error((r && r.error) || "Couldn't check the sign-off.");
      render(card, r.signoff);
    }).catch(function (e) {
      card.innerHTML = '<h3>Client sign-off</h3><p class="hint">' + esc(e.message || "No connection.") +
        '</p><div class="btnrow"><button class="btn ghost small so-retry">Try again</button></div>';
      card.querySelector(".so-retry").onclick = function () { fill(card); };
    });
  }

  function render(card, s) {
    var ref = card.getAttribute("data-ref");
    if (s) {
      card.innerHTML =
        '<h3>Client sign-off</h3>' +
        '<div class="so-done"><span class="so-tick">✓</span><div><strong>Signed by ' + esc(s.name) + '</strong>' +
        '<div class="so-sub">' + esc(when(s.signedAt)) + (s.by ? ", collected by " + esc(s.by) : "") + '</div></div></div>' +
        '<div class="btnrow"><button class="btn ghost so-pdf">Share sign-off PDF</button></div>';
      card.querySelector(".so-pdf").onclick = function (ev) { sharePdf(ref, ev.currentTarget); };
      return;
    }
    card.innerHTML =
      '<h3>Client sign-off</h3>' +
      '<p class="hint">When the work is finished, hand the phone to the client to sign. ' +
      'Their signature is printed on the completion report.</p>' +
      '<div class="btnrow"><button class="btn primary so-open">Get client signature</button></div>';
    card.querySelector(".so-open").onclick = function () {
      openPad(card, function (res) { render(card, res); });
    };
  }

  function sharePdf(ref, btn) {
    var label = btn.textContent; btn.disabled = true; btn.textContent = "Preparing…";
    call({ action: "signoff-pdf", ref: ref }).then(function (r) {
      if (!r.success) throw new Error(r.error);
      var bin = atob(r.pdfBase64), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var name = "Sign-off " + ref + ".pdf";
      var file = new File([bytes], name, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: name }).catch(function () {});
      }
      var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
    }).catch(function (e) { alert(e.message || "Couldn't create the PDF."); })
      .then(function () { btn.disabled = false; btn.textContent = label; });
  }

  // ---------- the signature screen ----------
  function openPad(card, onSaved) {
    var ref = card.getAttribute("data-ref");
    var summary = card.getAttribute("data-summary") || "";
    var ov = document.createElement("div");
    ov.className = "overlay so-ov";
    ov.innerHTML =
      '<div class="overlaycard">' +
      '<h3 style="margin-top:0">Client sign-off</h3>' +
      '<p class="meta">' + esc(ref) + (card.getAttribute("data-title") ? " · " + esc(card.getAttribute("data-title")) : "") + '</p>' +
      (summary ? '<div class="so-works">' + esc(summary) + '</div>' : "") +
      '<p class="so-stmt">' + STATEMENT + '</p>' +
      '<div class="so-pad"><canvas></canvas><span class="so-x">✕</span><span class="so-line"></span></div>' +
      '<div class="so-padrow"><span class="hint">Sign above with your finger</span><button type="button" class="so-clear">Clear</button></div>' +
      '<label>Client’s full name</label><input class="so-name" autocomplete="name" autocapitalize="words">' +
      '<div class="so-err" hidden></div>' +
      '<div class="so-btns"><button type="button" class="btn ghost so-cancel">Cancel</button>' +
      '<button type="button" class="btn primary so-save" disabled>Save sign-off</button></div>' +
      '</div>';
    document.body.appendChild(ov);
    var prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";

    var cv = ov.querySelector("canvas"), ctx = cv.getContext("2d");
    var nameIn = ov.querySelector(".so-name"), save = ov.querySelector(".so-save"), err = ov.querySelector(".so-err");
    var drawn = false, drawing = false, last = null;

    function update() { save.disabled = !(drawn && nameIn.value.trim()); }
    function size() {
      var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, r.width, r.height);
      ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#14283E";
      drawn = false; update();
    }
    function pt(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener("pointerdown", function (e) { cv.setPointerCapture(e.pointerId); drawing = true; last = pt(e); e.preventDefault(); });
    cv.addEventListener("pointermove", function (e) {
      if (!drawing) return;
      var p = pt(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p; if (!drawn) { drawn = true; update(); }
    });
    ["pointerup", "pointercancel"].forEach(function (ev) { cv.addEventListener(ev, function () { drawing = false; }); });
    ov.querySelector(".so-clear").onclick = size;
    nameIn.oninput = update;

    function close() { ov.remove(); document.body.style.overflow = prevOverflow; }
    ov.querySelector(".so-cancel").onclick = close;

    save.onclick = function () {
      save.disabled = true; save.textContent = "Saving…"; err.hidden = true;
      var max = 900, sc = Math.min(1, max / cv.width);
      var out = document.createElement("canvas");
      out.width = Math.round(cv.width * sc); out.height = Math.round(cv.height * sc);
      var o = out.getContext("2d"); o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height);
      o.drawImage(cv, 0, 0, out.width, out.height);
      call({ action: "signoff", signoff: {
        ref: ref, name: nameIn.value.trim(), summary: summary, by: card.getAttribute("data-by") || "",
        signature: out.toDataURL("image/jpeg", 0.85),
      } }).then(function (r) {
        if (!r.success) throw new Error(r.error || "Couldn't save the sign-off.");
        close();
        onSaved({ name: r.name, signedAt: r.signedAt, by: card.getAttribute("data-by") || "" });
      }).catch(function (e) {
        err.textContent = (e && e.message) || "No connection — check signal and try again."; err.hidden = false;
        save.textContent = "Save sign-off"; update();
      });
    };
    requestAnimationFrame(size);
  }


  // ---------- the signature on the completion report ----------
  var rcss =
    ".rz-rp-signoff .rp-sigbox{border:1px solid #C9D3DE;border-radius:10px;background:#fff;padding:8px;width:280px;max-width:100%;margin-top:8px}" +
    ".rz-rp-signoff .rp-sigbox img{display:block;width:100%;height:auto}" +
    ".rz-rp-signoff .rp-stmt{font-weight:600;color:#1E3A5C}" +
    ".rz-rp-signoff .rp-waiting{font-style:italic}" +
    "@media print{.rz-rp-signoff.rp-unsigned{display:none}}";
  function fillReport(el) {
    el.setAttribute("data-ready", "1");
    var ref = el.getAttribute("data-ref");
    el.classList.add("rp-unsigned");
    el.innerHTML = "";
    call({ action: "signoff-get", ref: ref, withImage: true }).then(function (r) {
      var s = r && r.success && r.signoff;
      if (!s) {
        el.innerHTML = '<div class="rp-label">Client sign-off</div><p class="rp-text rp-waiting noprint">Not signed yet — get the client’s signature on the job first and it will appear here.</p>';
        return;
      }
      el.classList.remove("rp-unsigned");
      el.innerHTML =
        '<div class="rp-label">Client sign-off</div>' +
        '<p class="rp-text rp-stmt">' + esc(s.statement || STATEMENT) + '</p>' +
        (s.signature ? '<div class="rp-sigbox"><img alt="Client signature" src="' + esc(s.signature) + '"></div>' : "") +
        '<p class="rp-text">Signed by <strong>' + esc(s.name) + '</strong> on ' + esc(when(s.signedAt)) + '</p>';
    }).catch(function () {
      el.innerHTML = '<div class="rp-label">Client sign-off</div><p class="rp-text rp-waiting noprint">Couldn’t load the signature — check your connection and reopen the report.</p>';
    });
  }

  // ---------- watch for the card appearing ----------
  function scan() {
    var cards = document.querySelectorAll(".rz-signoff:not([data-ready])");
    for (var i = 0; i < cards.length; i++) fill(cards[i]);
    var reps = document.querySelectorAll(".rz-rp-signoff:not([data-ready])");
    for (var j = 0; j < reps.length; j++) fillReport(reps[j]);
  }
  addCss();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
