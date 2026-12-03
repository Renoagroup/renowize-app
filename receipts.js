/* Renowize field app — receipt scanning (v1)
   When a receipt photo is added to a job, Wiz reads it (supplier, each item, quantity, price) and adds the lines to the
   job's Materials automatically at cost ex VAT, at 0% markup (Cagkan or Muzaffer add the markup) — no typing. A small banner shows
   what was added. Needs Wiz switched on (the Anthropic API key). */
(function () {
  var css =
    ".rz-rtoast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:95;max-width:min(92vw,460px);width:max-content;" +
    "background:#1F2A36;color:#fff;border-radius:14px;padding:12px 14px;font:500 14px 'Instrument Sans',system-ui,sans-serif;box-shadow:0 10px 30px rgba(20,30,40,.3);display:flex;gap:10px;align-items:flex-start}" +
    ".rz-rtoast .s{width:18px;height:18px;flex:0 0 18px;border-radius:50%;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;animation:rzSpin 1s linear infinite;margin-top:1px}" +
    ".rz-rtoast.ok .s{animation:none;border:0;background:#2E7D4F}.rz-rtoast.bad .s{animation:none;border:0;background:#C0392B}" +
    ".rz-rtoast small{display:block;color:#C9D3DE;margin-top:3px;font-size:12.5px;line-height:1.4}" +
    "@keyframes rzSpin{to{transform:rotate(360deg)}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var box = null, hideT = null;
  function toast(kind, text, sub) {
    if (!box) { box = document.createElement("div"); document.body.appendChild(box); }
    clearTimeout(hideT);
    box.className = "rz-rtoast" + (kind ? " " + kind : "");
    box.innerHTML = '<span class="s" aria-hidden="true"></span><span>' + text + (sub ? "<small>" + sub + "</small>" : "") + "</span>";
    box.style.display = "flex";
    if (kind) hideT = setTimeout(function () { box.style.display = "none"; }, kind === "bad" ? 7000 : 5500);
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function uid() {
    try { var t = localStorage.getItem("rz-team-token"); var b = t.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(atob(b)).uid; } catch (e) { return null; }
  }

  window.__rzScanReceipts = function (jobId, receipts) {
    var token = window.__rzToken && window.__rzToken(uid());
    if (!token || !window.__rzInvoke || !receipts || !receipts.length) return;
    toast("", "Wiz is reading " + (receipts.length === 1 ? "the receipt" : receipts.length + " receipts") + "…", "Items will be added to Materials");
    var all = [], suppliers = [], problems = 0;
    receipts.reduce(function (p, rc) {
      return p.then(function () {
        return window.__rzInvoke("scan", { token: token, image: rc.src, jobRef: jobId }).then(function (r) {
          if (!r || !r.success) { problems++; if (r && r.setup) throw new Error(r.error); return; }
          var R = r.receipt;
          if (R.not_a_receipt || !R.items.length) { problems++; return; }
          if (R.supplier) suppliers.push(R.supplier);
          R.items.forEach(function (i) { all.push({ item: i.item, qty: i.qty, unitCost: i.unit_net, supplier: R.supplier || "Receipt" }); });
        }).catch(function (e) { if (/API key|switched on/.test(e.message)) throw e; problems++; });
      });
    }, Promise.resolve()).then(function () {
      if (!all.length) { toast("bad", "Couldn’t read " + (receipts.length === 1 ? "that receipt" : "those receipts"), "Try a flatter, well-lit photo — or add the materials by hand."); return; }
      return window.__rzAddMat(jobId, all).then(function (ok) {
        if (!ok) throw new Error("Couldn’t add the items to the job.");
        var cost = all.reduce(function (s, i) { return s + (Number(i.qty) || 1) * (Number(i.unitCost) || 0); }, 0);
        toast("ok", "Added " + all.length + " item" + (all.length === 1 ? "" : "s") + " to Materials" + (suppliers.length ? " from " + esc(suppliers.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ")) : ""),
          "£" + cost.toFixed(2) + " at cost ex VAT · markup to be added" + (problems ? " · " + problems + " couldn’t be read" : ""));
      });
    }).catch(function (e) { toast("bad", "Receipt not scanned", esc(e.message)); });
  };
})();
