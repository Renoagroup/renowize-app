/* Renowize field app — server sign-in + photo storage (v1)
   1. PINs are checked on the server (they're no longer stored where the phones can read them). A correct PIN returns a
      sign-in token that unlocks owner-only features (Finance, the team's AI questions) on the server side.
   2. New photos and receipts are uploaded to Supabase Storage instead of being saved inside the job data; existing
      ones are moved across automatically the first time a job is opened. */
(function () {
  var TOKEN_KEY = "rz-team-token";
  function sb() { return window.__rnwSB; }

  // ---------- sign-in ----------
  function invoke(fn, body) {
    if (!sb()) return Promise.reject(new Error("App not ready — try again."));
    return sb().functions.invoke(fn, { body: body }).then(function (r) {
      if (r.error) {
        var ctx = r.error.context;
        if (ctx && typeof ctx.json === "function") {
          return ctx.json().then(function (j) { return j; }, function () { throw new Error(r.error.message || "Connection problem."); });
        }
        throw new Error(r.error.message || "Connection problem.");
      }
      return r.data;
    });
  }
  window.__rzInvoke = invoke;

  window.__rzPin = function (user, pin) {
    return invoke("team", { action: "login", userId: user.id, pin: String(pin) }).then(function (res) {
      if (res && res.success && res.token) {
        try { localStorage.setItem(TOKEN_KEY, res.token); } catch (e) {}
        return { ok: true };
      }
      return { ok: false, error: (res && res.error) || "Wrong PIN — try again." };
    }).catch(function (e) {
      return { ok: false, error: navigator.onLine === false ? "You're offline — PIN sign-in needs signal." : (e.message || "Couldn't check the PIN — try again.") };
    });
  };

  // token for the signed-in person, or null if they signed in before this update (they need to sign in again once)
  window.__rzToken = function (uid) {
    try {
      var t = localStorage.getItem(TOKEN_KEY);
      if (!t) return null;
      var b = t.split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
      while (b.length % 4) b += "=";
      var p = JSON.parse(decodeURIComponent(escape(atob(b))));
      if (!p || p.exp < Date.now() || (uid && p.uid !== uid)) return null;
      return t;
    } catch (e) { return null; }
  };

  // shared "sign in again" block used by Finance and the Assistant
  window.__rzRelogin = function (el, what) {
    el.innerHTML = '<div class="card"><h2 style="margin-top:0">' + what + '</h2>' +
      '<p class="hint">For security, sign out and sign back in with your PIN once to unlock this on this phone.</p>' +
      '<div class="btnrow"><button class="btn primary rz-signout">Sign out now</button></div></div>';
    el.querySelector(".rz-signout").onclick = function () {
      try { localStorage.removeItem("rnw-session"); localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      location.reload();
    };
  };

  // ---------- photos & receipts → Storage ----------
  var BUCKET = "job-photos";
  var done = {}; // data URL fingerprint → uploaded URL (so repeated saves don't re-upload)
  function fp(s) { return s.length + ":" + s.slice(30, 90) + ":" + s.slice(-60); }
  function isPhotoKey(k) { return /^(photos|receipts):/.test(String(k || "")); }
  function hasData(v) {
    return Array.isArray(v) && v.some(function (x) { return x && typeof x.src === "string" && x.src.indexOf("data:image") === 0; });
  }
  function rid() { return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }

  function upload(key, src) {
    var f = fp(src);
    if (done[f]) return Promise.resolve(done[f]);
    var m = /^data:(image\/[a-z+]+);base64,/.exec(src);
    var type = m ? m[1] : "image/jpeg";
    if (["image/jpeg", "image/png", "image/webp"].indexOf(type) < 0) return Promise.resolve(src);
    var ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
    var path = String(key).replace(/[^A-Za-z0-9_-]+/g, "-") + "/" + rid() + "." + ext;
    return fetch(src).then(function (r) { return r.blob(); }).then(function (blob) {
      return sb().storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false, cacheControl: "31536000" });
    }).then(function (r) {
      if (r.error) throw r.error;
      var url = sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      done[f] = url;
      return url;
    });
  }

  // called by the app just before it saves anything
  window.__rzOffload = function (key, value) {
    if (!isPhotoKey(key) || !hasData(value) || !sb() || navigator.onLine === false) return Promise.resolve(value);
    return Promise.all(value.map(function (x) {
      if (!x || typeof x.src !== "string" || x.src.indexOf("data:image") !== 0) return x;
      return upload(key, x.src).then(function (url) {
        var y = {}; for (var k in x) y[k] = x[k]; y.src = url; return y;
      }).catch(function (e) { console.warn("photo upload failed, keeping it in the job for now", e); return x; });
    }));
  };

  // called by the app when it reads anything: older jobs with photos stored inline get moved across in the background
  var migrating = {};
  window.__rzMigrate = function (key, value, save) {
    if (!isPhotoKey(key) || !hasData(value) || migrating[key] || typeof save !== "function") return;
    migrating[key] = true;
    setTimeout(function () {
      Promise.resolve(save(key, value)).catch(function () {}).then(function () { migrating[key] = false; });
    }, 1500);
  };
})();
