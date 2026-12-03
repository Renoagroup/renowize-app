/* Renowize field app — tap any photo to view it full screen (v1)
   Works on job photos, receipts, completion-report photos, trade cards and showcase thumbnails.
   Swipe left/right (or arrows) for the next photo in the same set, pinch or double-tap to zoom, tap × / backdrop to close. */
(function () {
  // which images open the viewer; photo tiles used for picking website photos are left alone
  var SEL = ".ph:not(.pub) img, .rp-photos img, .rp-pair img, img.cardimg, img.cardpreview, img.showthumb";
  // the container whose images form one swipeable set
  var GROUP = ".grid, .rp-photos, .rp-section, .reportsheet, .card, .row";

  var css =
    ".pv{position:fixed;inset:0;z-index:95;background:rgba(8,14,22,.96);display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none}" +
    ".pv-top{display:flex;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 8px;color:#fff;font:600 .9rem 'Instrument Sans',system-ui,sans-serif}" +
    ".pv-x{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:1.6rem;line-height:1;cursor:pointer}" +
    ".pv-stage{flex:1;position:relative;overflow:hidden}" +
    ".pv-stage img{position:absolute;left:50%;top:50%;max-width:100%;max-height:100%;transform-origin:center center;will-change:transform;-webkit-user-drag:none}" +
    ".pv-nav{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:1.5rem;cursor:pointer}" +
    ".pv-prev{left:10px}.pv-next{right:10px}" +
    ".pv-cap{color:rgba(255,255,255,.8);text-align:center;padding:8px 14px calc(14px + env(safe-area-inset-bottom,0px));font:.85rem 'Instrument Sans',system-ui,sans-serif;min-height:20px}" +
    SEL.split(",").map(function (s) { return s.trim() + "{cursor:zoom-in}"; }).join("") +
    "@media print{.pv{display:none!important}}";

  function addCss() {
    if (document.getElementById("rz-pv-css")) return;
    var st = document.createElement("style"); st.id = "rz-pv-css"; st.textContent = css; document.head.appendChild(st);
  }

  function open(list, index) {
    var i = index, scale = 1, tx = 0, ty = 0;
    var ov = document.createElement("div");
    ov.className = "pv";
    ov.innerHTML =
      '<div class="pv-top"><span class="pv-count"></span><button class="pv-x" aria-label="Close">×</button></div>' +
      '<div class="pv-stage"><img alt="">' +
      (list.length > 1 ? '<button class="pv-nav pv-prev" aria-label="Previous">‹</button><button class="pv-nav pv-next" aria-label="Next">›</button>' : "") +
      '</div><div class="pv-cap"></div>';
    document.body.appendChild(ov);
    var prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    var img = ov.querySelector("img"), stage = ov.querySelector(".pv-stage");

    function apply(anim) {
      img.style.transition = anim ? "transform .2s ease" : "none";
      img.style.transform = "translate(-50%,-50%) translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
    }
    function show(n) {
      i = (n + list.length) % list.length;
      scale = 1; tx = 0; ty = 0; apply(false);
      img.src = list[i].src;
      img.alt = list[i].alt || "";
      ov.querySelector(".pv-count").textContent = list.length > 1 ? (i + 1) + " / " + list.length : "";
      ov.querySelector(".pv-cap").textContent = list[i].caption || "";
    }
    function clamp() {
      if (scale <= 1) { scale = 1; tx = 0; ty = 0; return; }
      var r = stage.getBoundingClientRect();
      var w = img.offsetWidth * scale, h = img.offsetHeight * scale;
      var mx = Math.max(0, (w - r.width) / 2), my = Math.max(0, (h - r.height) / 2);
      tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
    }
    function close() {
      ov.remove(); document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey, true);
    }
    function onKey(e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      else if (e.key === "ArrowRight" && list.length > 1) show(i + 1);
      else if (e.key === "ArrowLeft" && list.length > 1) show(i - 1);
    }
    document.addEventListener("keydown", onKey, true);
    ov.querySelector(".pv-x").onclick = close;
    if (list.length > 1) {
      ov.querySelector(".pv-prev").onclick = function (e) { e.stopPropagation(); show(i - 1); };
      ov.querySelector(".pv-next").onclick = function (e) { e.stopPropagation(); show(i + 1); };
    }

    // ---- touch / mouse: pinch, pan, swipe, double-tap, tap-to-close ----
    var pts = {}, start = null, lastTap = 0, moved = false;
    function count() { return Object.keys(pts).length; }
    function two() { var k = Object.keys(pts); return [pts[k[0]], pts[k[1]]]; }
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

    stage.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".pv-nav")) return;
      stage.setPointerCapture(e.pointerId);
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      moved = false;
      if (count() === 2) { var p = two(); start = { d: dist(p[0], p[1]), scale: scale, tx: tx, ty: ty }; }
      else start = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, t: Date.now() };
    });
    stage.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId] || !start) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (count() === 2 && start.d) {
        var p = two();
        scale = Math.max(1, Math.min(5, start.scale * dist(p[0], p[1]) / start.d));
        moved = true; clamp(); apply(false);
      } else if (count() === 1 && start.x != null) {
        var dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
        if (scale > 1) { tx = start.tx + dx; ty = start.ty + dy; clamp(); apply(false); }
        else { tx = dx; apply(false); } // follow the finger for a swipe
      }
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId];
      if (count() === 1) { // pinch ended with one finger still down — restart a pan from here
        var k = Object.keys(pts)[0];
        start = { x: pts[k].x, y: pts[k].y, tx: tx, ty: ty, t: Date.now() };
        return;
      }
      if (count() > 0 || !start) return;
      var s = start; start = null;
      if (s.d) return; // end of a pinch
      var dx = e.clientX - s.x;
      if (scale === 1 && moved) {
        if (list.length > 1 && Math.abs(dx) > 60) { show(i + (dx < 0 ? 1 : -1)); return; }
        tx = 0; apply(true); return;
      }
      if (moved) return;
      // a tap
      var now = Date.now();
      if (now - lastTap < 300) { // double-tap: zoom in to that spot / back out
        lastTap = 0;
        if (scale > 1) { scale = 1; tx = 0; ty = 0; }
        else {
          var r = stage.getBoundingClientRect();
          scale = 2.5;
          tx = (r.left + r.width / 2 - e.clientX) * 1.5; ty = (r.top + r.height / 2 - e.clientY) * 1.5;
          clamp();
        }
        apply(true);
        return;
      }
      lastTap = now;
      var onImg = e.target === img;
      setTimeout(function () { if (lastTap === now && !onImg && scale === 1) close(); }, 310);
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("wheel", function (e) {
      e.preventDefault();
      scale = Math.max(1, Math.min(5, scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      clamp(); apply(false);
    }, { passive: false });

    show(i);
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || t.tagName !== "IMG" || !t.matches(SEL) || !t.src) return;
    e.preventDefault(); e.stopPropagation();
    var group = t.closest(GROUP) || t.parentNode;
    var imgs = Array.prototype.filter.call(group.querySelectorAll("img"), function (x) { return x.matches(SEL) && x.src; });
    if (imgs.indexOf(t) < 0) imgs = [t];
    var list = imgs.map(function (x) {
      var fig = x.closest("figure"), tile = x.closest(".ph");
      var cap = (fig && fig.querySelector("figcaption") && fig.querySelector("figcaption").textContent) ||
        (tile && tile.querySelector(".ph-tag") && tile.querySelector(".ph-tag").textContent) || "";
      return { src: x.currentSrc || x.src, alt: x.alt, caption: cap };
    });
    open(list, imgs.indexOf(t));
  }, true);

  addCss();
})();
