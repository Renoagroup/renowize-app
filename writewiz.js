/* Renowize field app — "Write with Wiz" (v1)
   A button under Description of works (and inside Advisory works) that drafts the text from the job's details or
   polishes whatever the engineer typed into clear, professional English for the customer — even if they typed it in
   Bulgarian or Turkish. One tap to undo. Works on any textarea marked data-wiz="description" or "advisory". */
(function () {
  var SPARK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"></path></svg>';
  var css =
    ".wiz-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px}" +
    ".wiz-btn{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 13px;border-radius:999px;border:1px solid #C9D3DE;background:#fff;color:#1E3A5C;font:600 .82rem 'Instrument Sans',system-ui,sans-serif;cursor:pointer}" +
    ".wiz-btn:disabled{opacity:.6}.wiz-btn.busy svg{animation:wizSpin 1s linear infinite}" +
    "@keyframes wizSpin{to{transform:rotate(360deg)}}" +
    ".wiz-undo{border:0;background:none;color:#5C6E81;font:600 .8rem 'Instrument Sans',sans-serif;cursor:pointer;text-decoration:underline}" +
    ".wiz-msg{font-size:.8rem;color:#B3261E}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // set a React-managed textarea's value so the app notices (controlled or save-on-blur fields)
  function setValue(ta, v) {
    var set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    set.call(ta, v);
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    ta.dispatchEvent(new Event("change", { bubbles: true }));
    ta.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    ta.dispatchEvent(new FocusEvent("blur"));
  }
  function uid() {
    try { var t = localStorage.getItem("rz-team-token"); var b = t.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(atob(b)).uid; } catch (e) { return null; }
  }

  window.__rzWiz = function (ta, field, jobRef) {
    if (ta.getAttribute("data-wiz-ready")) return;
    ta.setAttribute("data-wiz-ready", "1");
    var bar = document.createElement("div");
    bar.className = "wiz-bar";
    bar.innerHTML = '<button type="button" class="wiz-btn">' + SPARK + '<span></span></button><button type="button" class="wiz-undo" hidden>Undo</button><span class="wiz-msg" hidden></span>';
    ta.parentNode.insertBefore(bar, ta.nextSibling);
    var btn = bar.querySelector(".wiz-btn"), label = btn.querySelector("span"), undo = bar.querySelector(".wiz-undo"), msg = bar.querySelector(".wiz-msg");
    var before = null;
    function relabel() { label.textContent = ta.value.trim() ? "Polish with Wiz" : (field === "description" && jobRef ? "Write with Wiz" : "Polish with Wiz"); }
    ta.addEventListener("input", relabel); relabel();
    btn.onclick = function () {
      var token = window.__rzToken && window.__rzToken(uid());
      msg.hidden = true;
      if (!token) { msg.textContent = "Sign out and back in with your PIN to use Wiz."; msg.hidden = false; return; }
      before = ta.value;
      btn.disabled = true; btn.classList.add("busy"); label.textContent = ta.value.trim() ? "Polishing…" : "Writing…";
      window.__rzInvoke("team", { action: "write", token: token, field: field, text: ta.value, jobRef: jobRef || "" }).then(function (r) {
        if (!r || !r.success) throw new Error((r && r.error) || "Wiz couldn't do that.");
        setValue(ta, r.text);
        undo.hidden = false;
      }).catch(function (e) { msg.textContent = e.message; msg.hidden = false; })
        .then(function () { btn.disabled = false; btn.classList.remove("busy"); relabel(); });
    };
    undo.onclick = function () { if (before !== null) setValue(ta, before); undo.hidden = true; relabel(); };
  };

  function scan() {
    var els = document.querySelectorAll("textarea[data-wiz]:not([data-wiz-ready])");
    for (var i = 0; i < els.length; i++) window.__rzWiz(els[i], els[i].getAttribute("data-wiz"), els[i].getAttribute("data-ref") || "");
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
