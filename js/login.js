/* Nuvassa demo sign-in screen.
   A presentation gate for the prototype, not real security: the check runs in the browser.
   Pages inside the showcase frames skip it (the outer page already asked). */
(function () {
  var O = window.DS_LOGIN || {};
  var BASE = (document.currentScript && document.currentScript.src || "").replace(/js\/login\.js.*$/, "");
  var USER = "123", PASS = "123", KEY = O.key || "ds_signed_in";
  var framed = false;
  try { framed = window.top !== window.self; } catch (e) { framed = true; }
  var ok = false;
  try { if (/[?&]login\b/.test(location.search)) { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } } catch (e) {}
  try { ok = sessionStorage.getItem(KEY) === "1" || localStorage.getItem(KEY) === "1"; } catch (e) {}
  if (framed || ok) return;

  document.documentElement.classList.add("ds-locked");
  var css = `
  html.ds-locked body{overflow:hidden}
  html.ds-locked body>*:not(#dsLogin){visibility:hidden}
  #dsLogin{position:fixed;inset:0;z-index:2147483000;display:flex;font-family:Inter,system-ui,sans-serif;color:#fff;
    background:#071530;overflow:hidden;transition:opacity .7s ease,transform .7s ease}
  #dsLogin.Lout{opacity:0;transform:scale(1.04);pointer-events:none}
  #dsLogin .Lbg{position:absolute;inset:0;background:
    radial-gradient(60vw 50vw at 85% 0%,rgba(255,212,59,.22),transparent 60%),
    radial-gradient(70vw 60vw at 0% 100%,rgba(44,91,168,.55),transparent 60%),
    radial-gradient(40vw 40vw at 50% 60%,rgba(127,209,185,.10),transparent 60%),
    linear-gradient(135deg,#0D2552,#06122A 75%)}
  #dsLogin .Lblob{position:absolute;border-radius:50%;filter:blur(60px);opacity:.55;animation:dsFloat 14s ease-in-out infinite}
  #dsLogin .Lb1{width:38vw;height:38vw;left:-8vw;top:-10vw;background:#2C5BA8}
  #dsLogin .Lb2{width:30vw;height:30vw;right:-6vw;bottom:-8vw;background:#FFD43B;opacity:.28;animation-delay:-5s}
  #dsLogin .Lb3{width:22vw;height:22vw;left:40vw;top:55vh;background:#2FA37A;opacity:.22;animation-delay:-9s}
  @keyframes dsFloat{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(3vw,-2vw) scale(1.08)}}
  #dsLogin .Ldots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.08) 1.2px,transparent 1.6px);
    background-size:28px 28px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 60%);mask-image:linear-gradient(90deg,transparent,#000 60%)}
  #dsLogin .Lwrap{position:relative;display:grid;grid-template-columns:1.15fr .85fr;width:100%;height:100%}
  #dsLogin .Lhero{position:relative;padding:6vh 5vw;display:flex;flex-direction:column;justify-content:center;gap:22px}
  #dsLogin .Lbrand{display:flex;align-items:center;gap:14px;animation:dsUp .8s both}
  #dsLogin .Lbrand img{width:64px;height:64px;filter:drop-shadow(0 8px 24px rgba(255,212,59,.35))}
  #dsLogin .Lbrand b{font:700 40px/1 SG,Inter,sans-serif;letter-spacing:-.5px}
  #dsLogin .Lbrand b span{color:#FFD43B}
  #dsLogin .Lbrand small{display:block;font:500 14px Deva,Inter,sans-serif;color:#C9D3E6;margin-top:6px;letter-spacing:.3px}
  #dsLogin h1{font:700 clamp(30px,3.6vw,54px)/1.08 SG,Inter,sans-serif;margin:8px 0 0;max-width:16ch;letter-spacing:-1px;animation:dsUp .8s .1s both}
  #dsLogin h1 em{font-style:normal;background:linear-gradient(90deg,#FFD43B,#FFE58A,#7FD1B9);-webkit-background-clip:text;background-clip:text;color:transparent}
  #dsLogin .Llead{color:#C9D3E6;font-size:clamp(14px,1.1vw,17px);line-height:1.55;max-width:46ch;animation:dsUp .8s .2s both}
  #dsLogin .Lchips{display:flex;flex-wrap:wrap;gap:10px;animation:dsUp .8s .3s both}
  #dsLogin .Lchip{display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;background:rgba(255,255,255,.07);
    border:1px solid rgba(255,255,255,.12);font-size:13px;color:#E6ECF7;backdrop-filter:blur(6px)}
  #dsLogin .Lchip i{width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 12px var(--c)}
  #dsLogin .Lnet{position:absolute;right:-5vw;top:50%;transform:translateY(-50%);width:min(44vw,620px);opacity:.6;pointer-events:none}
  #dsLogin .Lnet .Larc{fill:none;stroke:url(#dsArc);stroke-width:1.6;stroke-linecap:round;stroke-dasharray:6 8;animation:dsDash 3s linear infinite}
  #dsLogin .Lnet .Lpt{fill:#9FB6DC}
  #dsLogin .Lnet .Lpt.Lr{fill:#E5484D}#dsLogin .Lnet .Lpt.Lg{fill:#2FA37A}#dsLogin .Lnet .Lpt.Ls{fill:#FFD43B}
  #dsLogin .Lnet .Lpulse{fill:none;stroke-width:1.5;transform-box:fill-box;transform-origin:center;animation:dsPulse 2.6s ease-out infinite}
  @keyframes dsDash{to{stroke-dashoffset:-56}}
  @keyframes dsPulse{0%{transform:scale(.6);opacity:.9}100%{transform:scale(3.2);opacity:0}}
  @keyframes dsUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
  #dsLogin .Lside{position:relative;display:flex;align-items:center;justify-content:center;padding:4vh 4vw}
  #dsLogin .Lcard{position:relative;width:100%;max-width:420px;padding:38px 34px 30px;border-radius:26px;
    background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.05));border:1px solid rgba(255,255,255,.18);
    box-shadow:0 30px 80px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.25);backdrop-filter:blur(22px) saturate(140%);
    -webkit-backdrop-filter:blur(22px) saturate(140%);animation:dsUp .9s .15s both}
  #dsLogin .Lcard:before{content:"";position:absolute;inset:-1px;border-radius:27px;padding:1px;pointer-events:none;
    background:linear-gradient(140deg,rgba(255,212,59,.8),transparent 35%,transparent 65%,rgba(127,209,185,.7));
    -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
  #dsLogin .Lcard h2{margin:0;font:700 26px SG,Inter,sans-serif}
  #dsLogin .Lcard p.Lsub{margin:6px 0 24px;color:#B8C5DD;font-size:14px}
  #dsLogin .Lbadge{display:inline-flex;align-items:center;gap:7px;font-size:11.5px;font-weight:600;letter-spacing:.6px;text-transform:uppercase;
    color:#FFE58A;background:rgba(255,212,59,.12);border:1px solid rgba(255,212,59,.35);padding:6px 11px;border-radius:999px;margin-bottom:16px}
  #dsLogin .Lbadge i{width:7px;height:7px;border-radius:50%;background:#FFD43B;animation:dsBlink 1.6s infinite}
  @keyframes dsBlink{50%{opacity:.25}}
  #dsLogin label{display:block;font-size:12.5px;font-weight:600;color:#C9D3E6;margin:0 0 7px;letter-spacing:.2px}
  #dsLogin .Lfield{position:relative;margin-bottom:16px}
  #dsLogin .Lfield svg.Lic{position:absolute;left:15px;top:50%;transform:translateY(-50%);width:18px;height:18px;stroke:#8FA3C6;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:stroke .2s}
  #dsLogin input{width:100%;box-sizing:border-box;height:52px;padding:0 46px 0 44px;border-radius:14px;border:1px solid rgba(255,255,255,.16);
    background:rgba(6,18,42,.55);color:#fff;font:500 15px Inter,sans-serif;outline:none;transition:border-color .2s,box-shadow .2s,background .2s}
  #dsLogin input::placeholder{color:#6F84A8}
  #dsLogin input:focus{border-color:#FFD43B;box-shadow:0 0 0 4px rgba(255,212,59,.18);background:rgba(6,18,42,.75)}
  #dsLogin .Lfield:focus-within svg.Lic{stroke:#FFD43B}
  #dsLogin .Leye{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:36px;height:36px;border:0;border-radius:10px;background:transparent;cursor:pointer;display:grid;place-items:center}
  #dsLogin .Leye:hover{background:rgba(255,255,255,.08)}
  #dsLogin .Leye svg{width:18px;height:18px;stroke:#8FA3C6;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  #dsLogin .Lrow{display:flex;justify-content:space-between;align-items:center;margin:2px 0 20px;font-size:13px;color:#B8C5DD}
  #dsLogin .Lrow input{all:revert;accent-color:#FFD43B;margin-right:7px}
  #dsLogin .Lgo{position:relative;width:100%;height:54px;border:0;border-radius:14px;cursor:pointer;overflow:hidden;
    font:700 16px Inter,sans-serif;color:#0A1F44;background:linear-gradient(135deg,#FFE27A,#FFD43B 45%,#F2C200);
    box-shadow:0 12px 30px rgba(255,212,59,.35),inset 0 1px 0 rgba(255,255,255,.5);transition:transform .15s,box-shadow .2s,background .4s}
  #dsLogin .Lgo:hover{transform:translateY(-1px);box-shadow:0 16px 36px rgba(255,212,59,.45)}
  #dsLogin .Lgo:active{transform:translateY(1px)}
  #dsLogin .Lgo:after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);
    transform:skewX(-20deg);animation:dsShine 3.2s ease-in-out infinite}
  @keyframes dsShine{0%,60%{left:-60%}100%{left:130%}}
  #dsLogin .Lgo.Lok{background:linear-gradient(135deg,#5CC99B,#2FA37A);color:#fff;box-shadow:0 12px 30px rgba(47,163,122,.4)}
  #dsLogin .Lgo .Lspin{display:none;width:20px;height:20px;border:2.5px solid rgba(10,31,68,.3);border-top-color:#0A1F44;border-radius:50%;animation:dsRot .7s linear infinite;margin:0 auto}
  #dsLogin .Lgo.Lbusy .Ltxt{display:none}#dsLogin .Lgo.Lbusy .Lspin{display:block}
  @keyframes dsRot{to{transform:rotate(360deg)}}
  #dsLogin .Lerr{min-height:20px;margin:-4px 0 10px;color:#FF9A9D;font-size:13px;font-weight:500;opacity:0;transition:opacity .2s}
  #dsLogin .Lerr.Lon{opacity:1}
  #dsLogin .Lcard.Lshake{animation:dsShake .45s}
  @keyframes dsShake{20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}
  #dsLogin .Lhint{margin-top:18px;padding-top:16px;border-top:1px dashed rgba(255,255,255,.15);font-size:12.5px;color:#9FB0CC;display:flex;justify-content:space-between;align-items:center;gap:10px}
  #dsLogin .Lhint button{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#E6ECF7;border-radius:10px;padding:7px 11px;font:600 12px Inter,sans-serif;cursor:pointer}
  #dsLogin .Lhint button:hover{border-color:#FFD43B;color:#FFE58A}
  #dsLogin .Lfoot{position:absolute;left:5vw;bottom:3vh;font-size:12px;color:#7F93B8}
  #dsLogin .Lwelcome{position:absolute;inset:0;display:grid;place-items:center;text-align:center;pointer-events:none;opacity:0;transition:opacity .5s}
  #dsLogin.Ldone .Lwelcome{opacity:1}#dsLogin.Ldone .Lwrap{opacity:0;transform:scale(.97);transition:all .5s}
  #dsLogin .Lwelcome b{display:block;font:700 clamp(28px,4vw,52px) SG,Inter,sans-serif}
  #dsLogin .Lwelcome span{color:#C9D3E6;font-size:16px}
  #dsLogin .Lwelcome .Ltick{width:84px;height:84px;margin:0 auto 18px;border-radius:50%;background:linear-gradient(135deg,#5CC99B,#2FA37A);display:grid;place-items:center;box-shadow:0 0 0 12px rgba(47,163,122,.15),0 20px 50px rgba(47,163,122,.4)}
  #dsLogin .Lwelcome .Ltick svg{width:42px;height:42px;stroke:#fff;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40}
  #dsLogin.Ldone .Lwelcome .Ltick svg{animation:dsDraw .5s .15s forwards}
  @keyframes dsDraw{to{stroke-dashoffset:0}}
  @media (max-width:860px){
    #dsLogin{overflow-y:auto}
    #dsLogin{flex-direction:column}#dsLogin .Lwrap{grid-template-columns:1fr;height:auto;flex:1 0 auto}
    #dsLogin .Lhero{padding:calc(env(safe-area-inset-top) + 28px) 24px 6px;gap:14px}
    #dsLogin .Lbrand img{width:48px;height:48px}#dsLogin .Lbrand b{font-size:30px}
    #dsLogin h1{font-size:28px}#dsLogin .Llead{font-size:14px}
    #dsLogin .Lchips{gap:8px}#dsLogin .Lchip{font-size:12px;padding:7px 11px}
    #dsLogin .Lnet{position:absolute;right:-30px;top:10px;transform:none;width:260px;opacity:.35}
    #dsLogin .Lside{padding:14px 18px 18px}
    #dsLogin .Lcard{padding:28px 22px 22px;border-radius:22px}
    #dsLogin .Lfoot{position:static;padding:0 24px calc(env(safe-area-inset-bottom) + 22px);text-align:center}
    #dsLogin .Llead{display:none}
    #dsLogin .Lside{padding-bottom:18px}
    #dsLogin .Lhint span{font-size:12px}
  }
  @media (prefers-reduced-motion:reduce){#dsLogin *{animation:none!important}}`;
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // Network art: Palghar-like cluster of centres with sharing arcs
  function net() {
    var R = function (s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }(7);
    var pts = [], i, s = "";
    for (i = 0; i < 34; i++) pts.push([60 + R() * 480, 60 + R() * 480, R()]);
    var arcs = "";
    for (i = 0; i < 14; i++) {
      var a = pts[i], b = pts[(i * 7 + 5) % pts.length];
      var mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * .25, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * .25;
      arcs += '<path class="Larc" style="animation-delay:-' + (i * .37).toFixed(2) + 's" d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '"/>';
    }
    pts.forEach(function (p, k) {
      var c = p[2] < .18 ? "r" : p[2] < .45 ? "g" : p[2] < .55 ? "s" : "";
      s += '<circle class="Lpt' + (c ? ' L' + c : '') + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (c ? 5 : 3.4) + '"/>';
      if (c === "r" || c === "s") s += '<circle class="Lpulse" style="animation-delay:-' + (k * .29).toFixed(2) + 's;stroke:' + (c === "r" ? "#E5484D" : "#FFD43B") + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="6"/>';
    });
    return '<svg class="Lnet" viewBox="0 0 600 600" aria-hidden="true"><defs><linearGradient id="dsArc" x1="0" x2="1"><stop offset="0" stop-color="#7FD1B9"/><stop offset="1" stop-color="#FFD43B"/></linearGradient></defs>' + arcs + s + '</svg>';
  }
  var ICU = '<svg class="Lic" viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  var ICL = '<svg class="Lic" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  var EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYEX = '<svg viewBox="0 0 24 24"><path d="M9.9 4.24A9 9 0 0 1 12 4c7 0 10 8 10 8a13 13 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/></svg>';

  function mount() {
    var d = document.createElement("div"); d.id = "dsLogin"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Sign in to Nuvassa");
    d.innerHTML =
      '<div class="Lbg"></div><div class="Lblob Lb1"></div><div class="Lblob Lb2"></div><div class="Lblob Lb3"></div><div class="Ldots"></div>' +
      '<div class="Lwrap"><section class="Lhero">' + net() +
        '<div class="Lbrand"><img src="' + BASE + 'icons/logo-mark-light.svg" alt=""><div><b><span class="nvlogo">n<span class="nvcap"><i></i><i></i></span>vassa</span></b><small>know where your medicine is</small></div></div>' +
        '<h1>No patient turned away while <em>medicine sits next door.</em></h1>' +
        '<p class="Llead">Forecasts medicine stock-outs at every primary health centre and moves spare stock between neighbours before anyone runs out.</p>' +
        '<div class="Lchips"><span class="Lchip" style="--c:#7FD1B9"><i></i>46 PHCs · Palghar</span><span class="Lchip" style="--c:#FFD43B"><i></i>14-day forecast</span><span class="Lchip" style="--c:#2FA37A"><i></i>Share first, buy last</span><span class="Lchip" style="--c:#E5484D"><i></i>Works offline</span></div>' +
      '</section><section class="Lside"><form class="Lcard" id="dsLF" autocomplete="on" novalidate>' +
        '<div class="Lbadge"><i></i>' + (O.badge || 'District command centre') + '</div>' +
        '<h2>Welcome back</h2><p class="Lsub">' + (O.sub || 'Sign in to plan today\'s medicine transfers.') + '</p>' +
        '<label for="dsU">Username</label><div class="Lfield">' + ICU + '<input id="dsU" name="username" autocomplete="username" placeholder="Enter your username" autocapitalize="none" spellcheck="false"></div>' +
        '<label for="dsP">Password</label><div class="Lfield">' + ICL + '<input id="dsP" name="password" type="password" autocomplete="current-password" placeholder="Enter your password"><button type="button" class="Leye" id="dsEye" aria-label="Show password">' + EYE + '</button></div>' +
        '<div class="Lrow"><label style="margin:0;font-weight:500;display:flex;align-items:center"><input type="checkbox" id="dsKeep">Keep me signed in</label><span>Secure · audit-logged</span></div>' +
        '<div class="Lerr" id="dsErr" role="alert"></div>' +
        '<button class="Lgo" id="dsGo" type="submit"><span class="Ltxt">Sign in</span><span class="Lspin"></span></button>' +
        '<div class="Lhint"><span>Demo access for judges</span><button type="button" id="dsDemo">Fill demo login</button></div>' +
      '</form></section></div>' +
      '<div class="Lfoot">IIM Mumbai Buildathon 2026 · Synthetic demo data</div>' +
      '<div class="Lwelcome"><div><div class="Ltick"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg></div><b>Welcome, Kartikeya</b><span>' + (O.welcome || 'Opening the Palghar command centre…') + '</span></div></div>';
    document.body.appendChild(d);
    var f = d.querySelector("#dsLF"), u = d.querySelector("#dsU"), p = d.querySelector("#dsP"), go = d.querySelector("#dsGo"), err = d.querySelector("#dsErr"), card = f;
    setTimeout(function () { try { u.focus({ preventScroll: true }); } catch (e) {} }, 400);
    d.querySelector("#dsEye").onclick = function () { var show = p.type === "password"; p.type = show ? "text" : "password"; this.innerHTML = show ? EYEX : EYE; this.setAttribute("aria-label", show ? "Hide password" : "Show password"); };
    d.querySelector("#dsDemo").onclick = function () { u.value = USER; p.value = PASS; err.classList.remove("Lon"); go.focus(); };
    [u, p].forEach(function (el) { el.addEventListener("input", function () { err.classList.remove("Lon"); }); });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (go.classList.contains("Lbusy")) return;
      go.classList.add("Lbusy");
      setTimeout(function () {
        if (u.value.trim().toLowerCase() === USER && p.value === PASS) {
          go.classList.remove("Lbusy"); go.classList.add("Lok"); go.querySelector(".Ltxt").textContent = "Signed in ✓";
          try { sessionStorage.setItem(KEY, "1"); if (d.querySelector("#dsKeep").checked) localStorage.setItem(KEY, "1"); } catch (e2) {}
          setTimeout(function () { d.classList.add("Ldone"); }, 350);
          setTimeout(function () { document.documentElement.classList.remove("ds-locked"); d.classList.add("Lout"); }, 1700);
          setTimeout(function () { d.remove(); window.dispatchEvent(new Event("resize")); }, 2450);
        } else {
          go.classList.remove("Lbusy");
          err.textContent = !u.value.trim() || !p.value ? "Enter your username and password." : "That username or password doesn't match. Try again.";
          err.classList.add("Lon"); card.classList.remove("Lshake"); void card.offsetWidth; card.classList.add("Lshake");
          p.value = ""; p.focus();
        }
      }, 650);
    });
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
