// AP1 Arcade: Login (E-Mail + Passwort) und Bestenlisten über Supabase.
// Erwartet window.ARCADE_CONFIG (shared/config.js) und die supabase-js UMD-Bibliothek.
(function () {
  "use strict";
  var GAMES = {
    "kritischer-pfad": "Kritischer Pfad Rush",
    "subnet-sniper": "Subnet Sniper",
    "raid-stack": "RAID Stack",
    "watt-the-cost": "Watt the Cost?",
    "phishing-or-not": "Phishing or Not?",
    "sql-dungeon": "SQL Dungeon",
    "backup-bunker": "Backup Bunker",
    "struktogramm": "Struktogramm-Puzzle",
    "nutzwert-duell": "Nutzwert-Duell",
    "schutzbedarf": "Schutzbedarf-Schmiede"
  };
  var cfg = window.ARCADE_CONFIG || {};
  var sb = null, user = null, profile = null, pending = null, listeners = [];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function msgDe(e) {
    var m = (e && (e.message || e.error_description)) || String(e);
    var map = [
      [/invalid login credentials/i, "E-Mail oder Passwort ist falsch."],
      [/user already registered|already been registered/i, "Für diese E-Mail gibt es schon ein Konto. Melde dich an."],
      [/at least 6 characters|password should be/i, "Das Passwort muss mindestens 6 Zeichen haben."],
      [/email not confirmed/i, "Bitte bestätige zuerst deine E-Mail (Link im Postfach)."],
      [/database error saving new user/i, "Der Anzeigename ist schon vergeben oder enthält unerlaubte Zeichen."],
      [/rate limit|too many/i, "Zu viele Versuche. Bitte warte kurz."],
      [/invalid email|unable to validate email/i, "Die E-Mail-Adresse ist ungültig."],
      [/failed to fetch|network/i, "Keine Verbindung zum Server."]
    ];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(m)) return map[i][1];
    return m;
  }

  // ---------- Styles ----------
  var css = "" +
    "#arcade-account{display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap}" +
    ".ab-btn{font:600 14px system-ui,sans-serif;min-height:36px;padding:0 14px;border-radius:99px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer}" +
    ".ab-btn:focus-visible,.ab-m input:focus-visible,.ab-m button:focus-visible{outline:3px solid #2457c5;outline-offset:2px}" +
    ".ab-name{font:600 14px system-ui,sans-serif;opacity:.9}" +
    ".ab-mask{position:fixed;inset:0;background:#000a;display:flex;align-items:center;justify-content:center;padding:16px;z-index:1000}" +
    ".ab-m{background:#fff;color:#14171c;border-radius:12px;padding:22px;width:100%;max-width:400px;font:16px/1.5 system-ui,sans-serif;box-shadow:0 20px 60px #0008;color-scheme:light}" +
    ".ab-m h2{font:700 22px/1.2 system-ui,sans-serif;margin:0 0 12px}" +
    ".ab-tabs{display:flex;gap:6px;margin-bottom:14px}" +
    ".ab-tabs button{flex:1;min-height:40px;border:1px solid #c9ced6;background:#f3f5f8;border-radius:8px;font:600 14px system-ui;cursor:pointer;color:#14171c}" +
    ".ab-tabs button.on{background:#14171c;color:#fff;border-color:#14171c}" +
    ".ab-m label{display:block;font-size:14px;font-weight:600;margin:10px 0 4px}" +
    ".ab-m input{width:100%;box-sizing:border-box;font:16px system-ui;min-height:44px;padding:0 12px;border:1px solid #c9ced6;border-radius:8px;background:#fff;color:#14171c}" +
    ".ab-m .ab-go{width:100%;margin-top:16px;min-height:46px;border:0;border-radius:8px;background:#14171c;color:#fff;font:700 16px system-ui;cursor:pointer}" +
    ".ab-m .ab-go:disabled{opacity:.6}" +
    ".ab-m .ab-link{background:none;border:0;color:#2457c5;font:500 14px system-ui;cursor:pointer;padding:8px 0;text-decoration:underline}" +
    ".ab-m .ab-err{color:#c4231d;font-size:14px;margin-top:10px;min-height:20px}" +
    ".ab-m .ab-ok{color:#1f6f3a;font-size:14px;margin-top:10px}" +
    ".ab-m .ab-note{font-size:13px;color:#5b6470;margin:8px 0 0}" +
    ".ab-x{float:right;background:none;border:0;font:700 22px system-ui;cursor:pointer;color:#5b6470;min-height:36px;min-width:36px}" +
    ".ab-board{margin:12px 0 16px;font:15px/1.4 system-ui,sans-serif}" +
    ".ab-board h3{font:700 16px system-ui,sans-serif;margin:0 0 6px}" +
    ".ab-board table{border-collapse:collapse;width:100%}" +
    ".ab-board td{padding:5px 6px;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}" +
    ".ab-board td.r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}" +
    ".ab-board td.p{width:2.2em;opacity:.7}" +
    ".ab-board tr.me td{font-weight:700;background:color-mix(in srgb,currentColor 10%,transparent)}" +
    ".ab-board .ab-msg{font-size:14px;opacity:.85;margin:4px 0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // ---------- Account-Anzeige ----------
  function account() {
    var el = document.getElementById("arcade-account");
    if (!el) return;
    if (!sb) { el.innerHTML = ""; return; }
    if (user) {
      el.innerHTML = '<span class="ab-name"></span><button class="ab-btn" type="button">Abmelden</button>';
      el.querySelector(".ab-name").textContent = profile ? profile.display_name : user.email;
      el.querySelector("button").onclick = function () { sb.auth.signOut(); };
    } else {
      el.innerHTML = '<button class="ab-btn" type="button">Anmelden für die Bestenliste</button>';
      el.querySelector("button").onclick = function () { openLogin("login"); };
    }
  }

  // ---------- Login-Dialog ----------
  var mask = null;
  function closeLogin() { if (mask) { mask.remove(); mask = null; } }
  function openLogin(mode) {
    if (!sb) return;
    closeLogin();
    mask = document.createElement("div"); mask.className = "ab-mask";
    mask.innerHTML = '<div class="ab-m" role="dialog" aria-modal="true" aria-labelledby="ab-h"></div>';
    document.body.appendChild(mask);
    mask.addEventListener("mousedown", function (e) { if (e.target === mask) closeLogin(); });
    mask.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLogin(); });
    render(mode || "login");
  }
  function render(mode) {
    var box = mask.querySelector(".ab-m");
    var tabs = (mode === "login" || mode === "signup")
      ? '<div class="ab-tabs"><button type="button" data-m="login" class="' + (mode === "login" ? "on" : "") + '">Anmelden</button><button type="button" data-m="signup" class="' + (mode === "signup" ? "on" : "") + '">Registrieren</button></div>' : "";
    var f = "";
    if (mode === "login") f = '<label for="ab-e">E-Mail</label><input id="ab-e" type="email" autocomplete="email" required><label for="ab-p">Passwort</label><input id="ab-p" type="password" autocomplete="current-password" required><button class="ab-go">Anmelden</button><button type="button" class="ab-link" data-m="reset">Passwort vergessen?</button>';
    if (mode === "signup") f = '<label for="ab-n">Anzeigename (erscheint in der Bestenliste)</label><input id="ab-n" maxlength="20" autocomplete="nickname" required><label for="ab-e">E-Mail</label><input id="ab-e" type="email" autocomplete="email" required><label for="ab-p">Passwort (mind. 6 Zeichen)</label><input id="ab-p" type="password" autocomplete="new-password" minlength="6" required><button class="ab-go">Konto anlegen</button><p class="ab-note">2 bis 20 Zeichen: Buchstaben, Zahlen, Leerzeichen, Punkt, Strich. Kein echter Name nötig.</p>';
    if (mode === "reset") f = '<label for="ab-e">E-Mail</label><input id="ab-e" type="email" autocomplete="email" required><button class="ab-go">Link zum Zurücksetzen senden</button><button type="button" class="ab-link" data-m="login">Zurück zur Anmeldung</button>';
    if (mode === "newpw") f = '<label for="ab-p">Neues Passwort (mind. 6 Zeichen)</label><input id="ab-p" type="password" autocomplete="new-password" minlength="6" required><button class="ab-go">Passwort speichern</button>';
    var title = { login: "Anmelden", signup: "Konto anlegen", reset: "Passwort zurücksetzen", newpw: "Neues Passwort" }[mode];
    box.innerHTML = '<button type="button" class="ab-x" aria-label="Schließen">×</button><h2 id="ab-h">' + title + '</h2>' + tabs + '<form novalidate>' + f + '<div class="ab-err" role="alert"></div></form>';
    box.querySelector(".ab-x").onclick = closeLogin;
    box.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { render(b.dataset.m); }; });
    var form = box.querySelector("form");
    form.onsubmit = function (e) { e.preventDefault(); submitForm(mode, form); };
    var first = form.querySelector("input"); if (first) first.focus();
  }
  function val(form, id) { var i = form.querySelector("#" + id); return i ? i.value.trim() : ""; }
  async function submitForm(mode, form) {
    var err = form.querySelector(".ab-err"), go = form.querySelector(".ab-go");
    err.textContent = ""; go.disabled = true;
    try {
      if (mode === "login") {
        var r = await sb.auth.signInWithPassword({ email: val(form, "ab-e"), password: form.querySelector("#ab-p").value });
        if (r.error) throw r.error;
        closeLogin();
      } else if (mode === "signup") {
        var name = val(form, "ab-n");
        if (!/^[A-Za-z0-9ÄÖÜäöüß _.-]{2,20}$/.test(name)) throw new Error("Der Anzeigename muss 2 bis 20 Zeichen haben (Buchstaben, Zahlen, Leerzeichen, Punkt, Strich).");
        var taken = await sb.from("profiles").select("id").ilike("display_name", name.replace(/[\\%_]/g, "\\$&")).limit(1);
        if (taken.error) throw taken.error;
        if (taken.data && taken.data.length) throw new Error("Dieser Anzeigename ist schon vergeben.");
        var s = await sb.auth.signUp({ email: val(form, "ab-e"), password: form.querySelector("#ab-p").value, options: { data: { display_name: name }, emailRedirectTo: location.origin + location.pathname } });
        if (s.error) throw s.error;
        if (s.data && s.data.session) { closeLogin(); }
        else form.innerHTML = '<p class="ab-ok">Fast geschafft! Wir haben dir eine E-Mail geschickt. Klicke auf den Link darin und melde dich danach hier an.</p>';
      } else if (mode === "reset") {
        var p = await sb.auth.resetPasswordForEmail(val(form, "ab-e"), { redirectTo: location.origin + location.pathname });
        if (p.error) throw p.error;
        form.innerHTML = '<p class="ab-ok">Wenn es ein Konto mit dieser E-Mail gibt, ist ein Link unterwegs. Öffne ihn, um ein neues Passwort zu setzen.</p>';
      } else if (mode === "newpw") {
        var u = await sb.auth.updateUser({ password: form.querySelector("#ab-p").value });
        if (u.error) throw u.error;
        form.innerHTML = '<p class="ab-ok">Passwort gespeichert. Du bist angemeldet.</p>';
      }
    } catch (e) { err.textContent = msgDe(e); }
    finally { if (go.isConnected) go.disabled = false; }
  }

  // ---------- Punkte und Bestenliste ----------
  async function submit(game, score) {
    score = Math.round(Number(score) || 0);
    if (!sb) return { ok: false, reason: "offline" };
    if (score <= 0) return { ok: false, reason: "zero" };
    if (!user) { pending = { game: game, score: score }; return { ok: false, reason: "login" }; }
    var r = await sb.from("scores").insert({ game: game, score: score });
    if (r.error) return { ok: false, reason: "error", message: msgDe(r.error) };
    return { ok: true };
  }
  async function renderBoard(game, el, opts) {
    if (!el) return;
    opts = opts || {};
    var head = opts.noTitle ? "" : "<h3>Bestenliste " + esc(GAMES[game] || game) + "</h3>";
    el.classList.add("ab-board");
    if (!sb) { el.innerHTML = head + '<p class="ab-msg">Die Online-Bestenliste ist noch nicht eingerichtet.</p>'; return; }
    el.innerHTML = head + '<p class="ab-msg">Lade …</p>';
    var r = await sb.from("leaderboard").select("display_name,best").eq("game", game).order("best", { ascending: false }).limit(opts.limit || 10);
    if (r.error) { el.innerHTML = head + '<p class="ab-msg">Bestenliste nicht erreichbar: ' + esc(msgDe(r.error)) + "</p>"; return; }
    var me = profile && profile.display_name;
    var rows = r.data.map(function (x, i) {
      return '<tr class="' + (x.display_name === me ? "me" : "") + '"><td class="p">' + (i + 1) + '.</td><td>' + esc(x.display_name) + '</td><td class="r">' + Number(x.best).toLocaleString("de-DE") + "</td></tr>";
    }).join("");
    var note = "";
    if (!user && opts.score) note = '<p class="ab-msg">Melde dich an, damit deine ' + Number(opts.score).toLocaleString("de-DE") + ' Punkte gespeichert werden. <button type="button" class="ab-btn ab-login">Anmelden</button></p>';
    else if (opts.result && opts.result.reason === "error") note = '<p class="ab-msg">Punkte konnten nicht gespeichert werden: ' + esc(opts.result.message) + "</p>";
    else if (opts.result && opts.result.ok) note = '<p class="ab-msg">Deine Punkte sind gespeichert.</p>';
    el.innerHTML = head + note + (rows ? "<table>" + rows + "</table>" : '<p class="ab-msg">Noch keine Einträge. Sei die oder der Erste!</p>');
    var lb = el.querySelector(".ab-login"); if (lb) lb.onclick = function () { openLogin("login"); };
  }
  async function gameOver(game, score) {
    var el = document.getElementById("lb");
    var res = await submit(game, score);
    lastBoard = { game: game, el: el, score: score };
    renderBoard(game, el, { score: score, result: res });
  }
  var lastBoard = null;

  async function loadProfile() {
    profile = null;
    if (!user) return;
    var r = await sb.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
    if (!r.error) profile = r.data;
  }

  function init(client) {
    sb = client;
    if (!sb) { account(); return; }
    sb.auth.onAuthStateChange(function (event, session) {
      user = session ? session.user : null;
      setTimeout(async function () {
        await loadProfile();
        account();
        if (event === "PASSWORD_RECOVERY") { openLogin("newpw"); }
        if (user && pending) {
          var p = pending; pending = null;
          var res = await submit(p.game, p.score);
          if (lastBoard && lastBoard.game === p.game && lastBoard.el && lastBoard.el.isConnected) renderBoard(p.game, lastBoard.el, { result: res });
        } else if (lastBoard && lastBoard.el && lastBoard.el.isConnected) renderBoard(lastBoard.game, lastBoard.el, {});
        listeners.forEach(function (f) { try { f(user, profile); } catch (e) {} });
      }, 0);
    });
  }

  window.Arcade = {
    GAMES: GAMES,
    submit: submit,
    renderBoard: renderBoard,
    gameOver: gameOver,
    openLogin: openLogin,
    onChange: function (f) { listeners.push(f); },
    get user() { return user; },
    get profile() { return profile; },
    _init: init
  };

  var ok = cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase && window.supabase.createClient;
  function start() { init(ok ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
