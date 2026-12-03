/* Wiz voice — talk to Wiz hands-free in the Renowize field app (same as the Property Passport).
   Speech -> Wiz -> natural voice, then listens again. Tap the circle to interrupt or to send early.

   <script src="/wiz-voice.js"></script>
   WizVoice.init({
     endpoint:   "https://jekuznpxhpkuntjyxkwh.supabase.co/functions/v1/wiz-voice",
     getSession: () => passportSessionToken,          // same token the app sends to Wiz
     getPropId:  () => currentPropertyId || null,     // optional
     getHistory: () => wizMessages,                   // optional: [{role:"user"|"assistant", content}]
     onTurn:     (you, wiz) => { addToWizChat(you, wiz); }, // optional: keep the typed chat in step
     onSignIn:   () => showSignIn(),                  // optional
   });
   someContainer.appendChild(WizVoice.micButton());   // mic button beside Wiz's send button
   WizVoice.speak(text);                              // optional: read any answer aloud
*/
(function () {
  const S = { cfg: null, el: null, stream: null, ctx: null, src: null, audio: null, live: false, history: [], finish: null, cancel: null };
  const MSG = {
    listening: "Listening…",
    thinking: "Thinking…",
    speaking: "Wiz is speaking. Tap to interrupt.",
    paused: "Tap the circle to talk.",
  };

  function css() {
    if (document.getElementById("wv-css")) return;
    const s = document.createElement("style");
    s.id = "wv-css";
    s.textContent = `
:root{--wv-bg:#F7F5F0;--wv-ink:#1F2A36;--wv-soft:#5A6573;--wv-accent:#1E3A5C;--wv-ring:rgba(30,58,92,.14)}
.wv{position:fixed;inset:0;z-index:9999;display:none;flex-direction:column;align-items:center;justify-content:center;gap:1.25rem;
  padding:calc(env(safe-area-inset-top,0px) + 1rem) 1.5rem calc(env(safe-area-inset-bottom,0px) + 1.5rem);
  background:var(--wv-bg);color:var(--wv-ink);font:16px/1.5 "Instrument Sans","Archivo",system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center}
.wv.on{display:flex}
.wv-x{position:absolute;top:calc(env(safe-area-inset-top,0px) + .75rem);right:1rem;border:0;background:transparent;color:var(--wv-soft);font:inherit;padding:.5rem .75rem;cursor:pointer}
.wv-status{color:var(--wv-soft);min-height:1.5em}
.wv-orb{--lvl:0;width:9.5rem;height:9.5rem;border-radius:50%;border:0;cursor:pointer;background:var(--wv-accent);
  box-shadow:0 0 0 calc(.6rem + var(--lvl)*2.2rem) var(--wv-ring);transition:box-shadow .08s linear,transform .3s ease,opacity .3s}
.wv[data-state="thinking"] .wv-orb{animation:wv-breathe 1.4s ease-in-out infinite}
.wv[data-state="speaking"] .wv-orb{animation:wv-talk .9s ease-in-out infinite}
.wv[data-state="paused"] .wv-orb,.wv[data-state="error"] .wv-orb{opacity:.55}
@keyframes wv-breathe{50%{transform:scale(.9)}}
@keyframes wv-talk{50%{transform:scale(1.06)}}
.wv-you,.wv-wiz{max-width:32rem;margin:0;font-size:15.5px}
.wv-you{color:var(--wv-soft);font-style:italic}
.wv-wiz{max-height:30vh;overflow:auto}
.wv-orb:focus-visible,.wv-x:focus-visible,.wv-mic:focus-visible{outline:3px solid var(--wv-accent);outline-offset:3px}
.wv-mic{display:inline-flex;align-items:center;justify-content:center;width:2.75rem;height:2.75rem;border-radius:50%;border:0;cursor:pointer;background:var(--wv-accent);color:#fff}
.wv-mic svg{width:1.25rem;height:1.25rem}
@media (prefers-reduced-motion:reduce){.wv-orb{animation:none!important;transition:none}}`;
    document.head.appendChild(s);
  }

  function ui() {
    if (S.el) return;
    css();
    const d = document.createElement("div");
    d.className = "wv";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-label", "Talk to Wiz");
    d.innerHTML = `<button class="wv-x" type="button">End</button>
<div class="wv-status" aria-live="polite"></div>
<button class="wv-orb" type="button" aria-label="Talk to Wiz"></button>
<p class="wv-you"></p><p class="wv-wiz"></p>`;
    d.querySelector(".wv-x").onclick = close;
    d.querySelector(".wv-orb").onclick = tapOrb;
    document.body.appendChild(d);
    S.el = d;
  }

  const $ = (c) => S.el.querySelector(c);
  function setState(st, text) {
    S.el.dataset.state = st;
    $(".wv-status").textContent = text || MSG[st] || "";
    if (st !== "listening") $(".wv-orb").style.setProperty("--lvl", 0);
  }

  function silentWav() {
    const n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    w(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  }
  // phones only allow sound that starts from a tap, so unlock the player on the first tap
  function unlockAudio() {
    if (!S.audio) { S.audio = new Audio(); S.audio.setAttribute("playsinline", ""); }
    S.audio.src = silentWav();
    S.audio.play().catch(() => {});
  }

  async function call(body) {
    if (S.cfg.extra) Object.assign(body, S.cfg.extra());
    if (S.cfg.invoke) {
      const d = await S.cfg.invoke(body);
      if (!d || !d.success) {
        const e = new Error((d && d.error) || "Wiz couldn't hear that. Try again.");
        e.signin = !!(d && d.signin);
        e.transcript = d && d.transcript;
        throw e;
      }
      return d;
    }
    const r = await fetch(S.cfg.endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out.success) {
      const e = new Error(out.error || "Wiz couldn't hear that. Try again.");
      e.signin = !!out.signin; e.transcript = out.transcript;
      throw e;
    }
    return out;
  }

  function play(b64) {
    return new Promise((res) => {
      const a = S.audio;
      const done = () => { a.onended = a.onerror = a.onpause = null; res(); };
      a.onended = a.onerror = a.onpause = done;
      a.src = "data:audio/mpeg;base64," + b64;
      a.play().catch(done);
    });
  }

  const toDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

  // record until the person stops talking
  function listen() {
    return new Promise((resolve) => {
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
      const rec = new MediaRecorder(S.stream, mime ? { mimeType: mime } : undefined);
      const chunks = [];
      const an = S.ctx.createAnalyser();
      an.fftSize = 1024;
      S.src.connect(an);
      const buf = new Float32Array(an.fftSize);
      const start = Date.now();
      let heard = false, quietSince = 0, keep = true;
      const stop = () => { if (rec.state !== "inactive") rec.stop(); };
      const t = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length), now = Date.now();
        $(".wv-orb").style.setProperty("--lvl", Math.min(1, rms * 12).toFixed(2));
        if (rms > 0.02) { heard = true; quietSince = 0; }
        else if (heard) { quietSince = quietSince || now; if (now - quietSince > 1300) stop(); }
        if (!heard && now - start > 9000) stop();
        if (now - start > 45000) stop();
      }, 60);
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        clearInterval(t);
        try { S.src.disconnect(an); } catch (_) {}
        S.finish = S.cancel = null;
        resolve(keep && heard && chunks.length ? new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" }) : null);
      };
      S.finish = () => { heard = true; stop(); };
      S.cancel = () => { keep = false; stop(); };
      rec.start(250);
    });
  }

  function history() {
    const h = S.cfg.getHistory ? S.cfg.getHistory() : S.history;
    return (Array.isArray(h) ? h : []).slice(-10);
  }

  async function loop() {
    while (S.live) {
      setState("listening");
      const blob = await listen();
      if (!S.live) return;
      if (!blob) { setState("paused"); S.live = false; return; }
      setState("thinking");
      try {
        const out = await call({
          action: "talk", session: S.cfg.getSession ? S.cfg.getSession() : null, audio: await toDataUrl(blob),
          history: history(), propId: S.cfg.getPropId ? S.cfg.getPropId() : null,
        });
        $(".wv-you").textContent = out.transcript;
        $(".wv-wiz").textContent = out.answer;
        S.history.push({ role: "user", content: out.transcript }, { role: "assistant", content: out.answer });
        if (S.cfg.onTurn) try { S.cfg.onTurn(out.transcript, out.answer); } catch (_) {}
        if (!S.live) return;
        if (out.audio) { setState("speaking"); await play(out.audio); }
      } catch (e) {
        if (e.transcript) $(".wv-you").textContent = e.transcript;
        if (e.signin) { close(); if (S.cfg.onSignIn) S.cfg.onSignIn(); return; }
        setState("error", e.message);
        S.live = false;
        return;
      }
    }
  }

  function tapOrb() {
    const st = S.el.dataset.state;
    if (st === "listening" && S.finish) S.finish();
    else if (st === "speaking") S.audio.pause();
    else if ((st === "paused" || st === "error") && !S.live) { unlockAudio(); S.live = true; loop(); }
  }

  async function open() {
    if (!S.cfg) throw new Error("WizVoice.init() first");
    ui();
    unlockAudio();
    $(".wv-you").textContent = "";
    $(".wv-wiz").textContent = "";
    S.el.classList.add("on");
    $(".wv-orb").focus();
    if (!navigator.mediaDevices || !window.MediaRecorder) { setState("error", "This browser can't record audio. Try Chrome or Safari."); return; }
    try {
      S.ctx = S.ctx || new (window.AudioContext || window.webkitAudioContext)();
      await S.ctx.resume();
      S.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      S.src = S.ctx.createMediaStreamSource(S.stream);
    } catch (e) {
      setState("error", "Allow microphone access for this site to talk to Wiz.");
      return;
    }
    S.live = true;
    loop();
  }

  function close() {
    S.live = false;
    if (S.cancel) S.cancel();
    if (S.audio) S.audio.pause();
    if (S.stream) S.stream.getTracks().forEach((t) => t.stop());
    S.stream = S.src = null;
    if (S.el) S.el.classList.remove("on");
  }

  function micButton() {
    css();
    const b = document.createElement("button");
    b.type = "button";
    b.className = "wv-mic";
    b.setAttribute("aria-label", "Talk to Wiz");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    b.onclick = open;
    return b;
  }

  async function speak(text) {
    unlockAudio();
    const out = await call({ action: "speak", session: S.cfg.getSession ? S.cfg.getSession() : null, text: String(text || "").slice(0, 3000) });
    return play(out.audio);
  }

  window.WizVoice = {
    init(cfg) { S.cfg = cfg; return this; },
    open, close, micButton, speak,
    stopSpeaking() { if (S.audio) S.audio.pause(); },
  };
})();
