/* Renowize field app — one naming format for saved PDFs (v1)
   Every invoice or estimate PDF the app shares or downloads is named like the QuickBooks ones:
   "Invoice_MAT-RNW-0019.pdf", "Invoice_1110.pdf", "Estimate_141.pdf" — wherever in the app it was made. */
(function () {
  function rename(n) {
    n = String(n == null ? "" : n);
    var m = /^Renowize-(invoice|estimate)-(.*)\.pdf$/i.exec(n);
    if (m) return (m[1].toLowerCase() === "invoice" ? "Invoice" : "Estimate") + "_" + m[2] + ".pdf";
    m = /^(Invoice|Estimate)[- ](.*)\.pdf$/i.exec(n);
    if (m) return (m[1].toLowerCase() === "invoice" ? "Invoice" : "Estimate") + "_" + m[2] + ".pdf";
    return n;
  }
  try {
    var F = window.File;
    if (F) { var R = class extends F { constructor(b, n, o) { super(b, rename(n), o); } }; window.File = R; }
  } catch (e) {}
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[download]");
    if (a) { var d = a.getAttribute("download"); var nd = rename(d); if (nd !== d) a.setAttribute("download", nd); }
  }, true);
})();
