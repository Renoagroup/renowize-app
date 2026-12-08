/* Renowize field app — completion report as a real PDF (v1)
   The report's "Print / Save as PDF" button used to call the browser's print dialog, which does nothing when the
   app is opened from a phone's home screen. This builds the PDF inside the app instead (same branded report, A4
   pages, photos included) and hands it to the phone's Share / save sheet — the same way invoice PDFs work.
   Saved as "Completion_Report_RNW-0008.pdf". If anything goes wrong it offers the old print route. */
(function () {
  if (window.__rzReportPdf) return;
  window.__rzReportPdf = true;

  var LIBS = { html2canvas: "/html2canvas.min.js", jspdf: "/jspdf.umd.min.js" };
  var SHEET_W = 760;                 // report width in CSS px when laid out for the PDF
  var PAGE_W = 210, PAGE_H = 297, MARGIN = 12;   // A4, mm
  var CONTENT_W = PAGE_W - MARGIN * 2, CONTENT_H = PAGE_H - MARGIN * 2;
  var PAGE_PX = CONTENT_H * SHEET_W / CONTENT_W;  // one page of report, in CSS px
  var MAX_AREA = 12e6;               // keeps the drawing surface inside phone limits
  var busy = false, lastUrl = null;

  var css =
    ".rpdf-ov{z-index:140 !important;font-family:'Instrument Sans',system-ui,sans-serif;color:#1E3A5C}" +
    ".rpdf-ov .overlaycard{max-width:400px}" +
    ".rpdf-done{text-align:center;padding:6px 0 2px}" +
    ".rpdf-tick{width:52px;height:52px;border-radius:50%;background:#DDF0E3;color:#1F6B3A;display:flex;align-items:center;justify-content:center;margin:4px auto 12px}" +
    ".rpdf-tick.bad{background:#FBE4E1;color:#B3261E}" +
    ".rpdf-done h3{margin:0 0 4px;display:block}.rpdf-done p{margin:0}" +
    ".rpdf-ov a.btn{text-decoration:none;display:inline-flex;align-items:center;justify-content:center}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var TICK = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';
  var CROSS = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var loading = {};
  function lib(name, ready) {
    if (ready()) return Promise.resolve();
    if (!loading[name]) {
      loading[name] = new Promise(function (ok, no) {
        var s = document.createElement("script"); s.src = LIBS[name]; s.async = true;
        s.onload = function () { ready() ? ok() : no(new Error("load")); };
        s.onerror = function () { loading[name] = null; no(new Error("load")); };
        document.head.appendChild(s);
      });
    }
    return loading[name];
  }

  function overlay(html) {
    var ov = document.createElement("div"); ov.className = "overlay rpdf-ov";
    ov.innerHTML = '<div class="overlaycard">' + html + "</div>";
    document.body.appendChild(ov);
    ov.close = function () { ov.remove(); };
    ov.onclick = function (e) { if (e.target === ov || (e.target.closest && e.target.closest(".rpdf-close"))) ov.close(); };
    ov.card = ov.querySelector(".overlaycard");
    return ov;
  }

  // ---------- photos: fetch once, crop to the frame the report shows them in ----------
  function fetchBlob(src) {
    return fetch(src, { mode: "cors" }).then(function (r) { if (!r.ok) throw new Error("img"); return r.blob(); })
      .catch(function () {
        return fetch(src, { mode: "cors", cache: "reload" }).then(function (r) { if (!r.ok) throw new Error("img"); return r.blob(); });
      });
  }
  function toImage(blob) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(blob), im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error("img")); };
      im.src = u;
    });
  }
  function loadPhotos(sheet) {
    var map = {}, jobs = [];
    Array.prototype.forEach.call(sheet.querySelectorAll("img"), function (img) {
      var src = img.currentSrc || img.src || "";
      if (!/^https?:/i.test(src) || map[src]) return;
      map[src] = true;
      jobs.push(fetchBlob(src).then(toImage).then(function (im) { map[src] = im; }).catch(function () { map[src] = null; }));
    });
    return Promise.all(jobs).then(function () { return map; });
  }
  // draw the photo the way the report frames it (object-fit: cover), at print sharpness
  function framed(im, boxW, boxH, scale) {
    var nw = im.naturalWidth, nh = im.naturalHeight;
    if (!nw || !nh || !boxW || !boxH) return null;
    var k = Math.max(boxW / nw, boxH / nh);
    var sw = boxW / k, sh = boxH / k, sx = (nw - sw) / 2, sy = (nh - sh) / 2;
    var out = Math.min(scale * 1.25, sw / boxW);       // never upscale the original
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(boxW * out)); c.height = Math.max(1, Math.round(boxH * out));
    var g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.88);
  }

  // ---------- page breaks: never through a photo, a line of text or a boxed note ----------
  var KEEP = "img,figure,li,tr,p,figcaption,.rp-adv,.rp-sigbox,.rp-warranty,.rp-head,.rp-chips,.rp-foot,.rp-pair,.rp-label,.rp-strong,.rp-text,.adv-pill";
  function breaks(sheet) {
    var top0 = sheet.getBoundingClientRect().top, blocks = [], cands = [];
    var all = sheet.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      var el = all[i], r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      var t = r.top - top0, b = r.bottom - top0;
      cands.push(t);
      if (!el.firstElementChild || (el.matches && el.matches(KEEP))) blocks.push([t, b]);
      // a heading stays with the first part of what it introduces
      if (el.classList && el.classList.contains("rp-label") && el.nextElementSibling) {
        var n = el.nextElementSibling.getBoundingClientRect();
        if (n.height) blocks.push([t, (n.top - top0) + Math.min(n.height, 70)]);
      }
    }
    var ok = cands.filter(function (y) {
      for (var j = 0; j < blocks.length; j++) if (blocks[j][0] < y - 0.5 && blocks[j][1] > y + 0.5) return false;
      return true;
    }).sort(function (a, b) { return a - b; });
    return ok;
  }

  function build(sheet) {
    var ref = ((sheet.querySelector(".rp-ref") || {}).textContent || "").trim();
    var liveW = sheet.getBoundingClientRect().width || SHEET_W;
    var estH = sheet.scrollHeight * (SHEET_W / liveW) + 200;
    var scale = Math.max(1, Math.min(2, Math.sqrt(MAX_AREA / (SHEET_W * estH))));
    var cuts = [], total = 0, photoFail = 0;

    return Promise.all([
      lib("html2canvas", function () { return typeof window.html2canvas === "function"; }),
      lib("jspdf", function () { return !!(window.jspdf && window.jspdf.jsPDF); }),
      loadPhotos(sheet),
      (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(function () {}) : null
    ]).then(function (res) {
      var photos = res[2];
      sheet.setAttribute("data-rpdf", "1");
      return window.html2canvas(sheet, {
        scale: scale, useCORS: true, backgroundColor: "#ffffff", logging: false,
        windowWidth: 900, windowHeight: 1200, scrollX: 0, scrollY: 0,
        onclone: function (doc) {
          var s = doc.querySelector('[data-rpdf="1"]');
          var fix = doc.createElement("style");
          fix.textContent =
            "html,body{background:#fff !important;overflow:visible !important;height:auto !important}" +
            ".reportlayer{position:static !important;overflow:visible !important;padding:0 !important;background:#fff !important;inset:auto !important}" +
            '[data-rpdf="1"]{width:' + SHEET_W + "px !important;max-width:none !important;margin:0 !important;padding:0 0 10px !important;box-shadow:none !important;border-radius:0 !important}" +
            ".noprint,.rz-rp-signoff.rp-unsigned{display:none !important}" +
            ".hdr,.nav,.toast,.busybar,.overlay,.sheetback{display:none !important}";
          doc.head.appendChild(fix);
          var waits = [];
          Array.prototype.forEach.call(s.querySelectorAll("img"), function (img) {
            var src = img.getAttribute("src") || "";
            if (!/^https?:/i.test(src)) return;
            var im = photos[img.src] || photos[src];
            if (!im) { photoFail++; return; }
            var r = img.getBoundingClientRect(), fit = (doc.defaultView.getComputedStyle(img).objectFit || "");
            var bw = r.width, bh = r.height;
            if (fit !== "cover" || !bh) { bh = bw * im.naturalHeight / im.naturalWidth; }
            var data = framed(im, bw, bh, scale);
            if (!data) { photoFail++; return; }
            img.removeAttribute("srcset"); img.removeAttribute("crossorigin");
            img.style.objectFit = "fill";
            waits.push(new Promise(function (ok) { img.onload = img.onerror = function () { ok(); }; img.src = data; setTimeout(ok, 4000); }));
          });
          return Promise.all(waits).then(function () {
            cuts = breaks(s);
            total = s.getBoundingClientRect().height;
          });
        }
      });
    }).then(function (canvas) {
      sheet.removeAttribute("data-rpdf");
      if (!canvas || !canvas.width || !canvas.height) throw new Error("empty");
      var px = canvas.width / SHEET_W;                 // canvas px per CSS px
      total = total || canvas.height / px;
      var pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
      pdf.setProperties({ title: "Completion Report " + ref, author: "Renowize Property Services" });
      var y = 0, pages = 0;
      while (y < total - 1) {
        var limit = y + PAGE_PX, end = total;
        if (limit < total) {
          end = 0;
          for (var i = 0; i < cuts.length; i++) { if (cuts[i] > y + 40 && cuts[i] <= limit) end = cuts[i]; }
          if (!end) end = limit;                       // one block taller than a page: split it
        }
        var sy = Math.round(y * px), sh = Math.min(canvas.height - sy, Math.round((end - y) * px));
        if (sh <= 0) break;
        var pc = document.createElement("canvas"); pc.width = canvas.width; pc.height = sh;
        var g = pc.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, pc.width, pc.height);
        g.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
        if (pages) pdf.addPage();
        pdf.addImage(pc.toDataURL("image/jpeg", 0.9), "JPEG", MARGIN, MARGIN, CONTENT_W, sh / px * CONTENT_W / SHEET_W, undefined, "FAST");
        pages++; y = end;
        if (pages > 60) break;
      }
      for (var p = 1; p <= pages && pages > 1; p++) {
        pdf.setPage(p); pdf.setFontSize(8); pdf.setTextColor(120, 132, 146);
        pdf.text("Page " + p + " of " + pages, PAGE_W - MARGIN, PAGE_H - 5.5, { align: "right" });
        if (ref) pdf.text("Completion Report " + ref, MARGIN, PAGE_H - 5.5);
      }
      var name = "Completion_Report_" + (ref.replace(/[^A-Za-z0-9_-]+/g, "-") || "Renowize") + ".pdf";
      var blob = pdf.output("blob");
      var file = null;
      try { file = new File([blob], name, { type: "application/pdf" }); } catch (e) {}
      return { blob: blob, file: file, name: name, pages: pages, ref: ref, photoFail: photoFail };
    }).catch(function (e) { sheet.removeAttribute("data-rpdf"); throw e; });
  }

  function ready(out) {
    if (lastUrl) { try { URL.revokeObjectURL(lastUrl); } catch (e) {} }
    var url = lastUrl = URL.createObjectURL(out.blob);
    window.__rzLastReportPdf = out;
    var canShare = false;
    try { canShare = !!(out.file && navigator.canShare && navigator.canShare({ files: [out.file] })); } catch (e) {}
    var ov = overlay(
      '<div class="rpdf-done"><div class="rpdf-tick">' + TICK + "</div><h3>Completion report ready</h3>" +
      '<p class="hint">' + esc(out.ref) + " · " + out.pages + (out.pages === 1 ? " page" : " pages") + " · PDF</p></div>" +
      (out.photoFail ? '<p class="hint" style="text-align:center">' + out.photoFail + (out.photoFail === 1 ? " photo" : " photos") + " couldn’t be loaded and may be missing — check your signal and try again.</p>" : "") +
      '<div class="btnrow">' +
      (canShare
        ? '<button class="btn primary rpdf-share">Share / save PDF</button>'
        : '<a class="btn primary rpdf-dl" href="' + url + '" download="' + esc(out.name) + '">Download PDF</a>') +
      '<a class="btn ghost" href="' + url + '" target="_blank" rel="noreferrer">Open</a>' +
      "</div>" +
      '<div class="btnrow" style="margin-top:8px"><button class="btn ghost rpdf-close">Done</button></div>');
    var sh = ov.card.querySelector(".rpdf-share");
    if (sh) sh.onclick = function () {
      navigator.share({ files: [out.file], title: "Completion Report " + out.ref }).catch(function () {});
    };
  }

  function failed() {
    var ov = overlay(
      '<div class="rpdf-done"><div class="rpdf-tick bad">' + CROSS + "</div><h3>Couldn’t build the PDF</h3>" +
      '<p class="hint">Check your signal and try again. You can also use your device’s print option instead.</p></div>' +
      '<div class="btnrow"><button class="btn ghost rpdf-print">Print instead</button><button class="btn primary rpdf-close">OK</button></div>');
    ov.card.querySelector(".rpdf-print").onclick = function () { ov.close(); try { window.print(); } catch (e) {} };
  }

  function run(btn) {
    if (busy) return;
    var sheet = document.querySelector(".reportlayer .reportsheet");
    if (!sheet) { try { window.print(); } catch (e) {} return; }
    busy = true;
    var label = btn.textContent;
    btn.disabled = true; btn.textContent = "Preparing PDF…";
    var done = function () { busy = false; btn.disabled = false; btn.textContent = label; };
    // let the "Preparing…" label paint before the heavy work starts
    setTimeout(function () {
      build(sheet).then(function (out) { done(); ready(out); })
        .catch(function (e) { done(); try { console.error("report pdf", e); } catch (x) {} failed(); });
    }, 60);
  }

  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".reportlayer .reportbar .btn.primary");
    if (!b) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    run(b);
  }, true);
})();
