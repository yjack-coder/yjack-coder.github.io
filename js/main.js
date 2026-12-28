(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(id) { return document.getElementById(id); }
  function fmt(n) { return n.toLocaleString("en-US"); }

  /* ---------- pages: one view at a time ---------- */
  var ORDER = ["home", "water", "voting", "forecast", "now", "software", "music", "about"];
  var NAMES = { home: "Home", water: "Water", voting: "Voting", forecast: "Forecasting", now: "Now", software: "Software", music: "Music", about: "About" };
  var ALIAS = { contact: "about", top: "home", rivers: "water", lakes: "now", projects: "software", song: "music", songs: "music" };
  var navLinks = document.querySelectorAll(".topbar nav a");
  var current = null, hooks = {};
  function show(id, user) {
    id = ALIAS[id] || id;
    if (ORDER.indexOf(id) < 0) id = "home";
    if (id === current) return;
    ORDER.forEach(function (v) { $(v).classList.toggle("on", v === id); });
    navLinks.forEach(function (a) {
      if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    var nx = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];
    $("nextview").setAttribute("href", "#" + nx);
    $("nextname").textContent = NAMES[nx];
    document.title = id === "home" ? "Yingjie (Jack) Zhao" : NAMES[id] + " · Yingjie (Jack) Zhao";
    var prev = current; current = id;
    if (prev && hooks[prev] && hooks[prev].leave) hooks[prev].leave();
    if (hooks[id] && hooks[id].enter) hooks[id].enter();
    window.scrollTo(0, 0);
    requestAnimationFrame(function () { window.scrollTo(0, 0); });
    if (user) {
      var h = $(id).querySelector("h1") || $(id);
      h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true });
    }
  }
  window.addEventListener("hashchange", function () { show(location.hash.slice(1), true); });

  /* ---------- water loop: real outlines, one closing into the next ---------- */
  var LOOP = JSON.parse($("loop").textContent);
  var morphs = Array.prototype.slice.call(document.querySelectorAll(".morph"));
  var roKind = document.querySelector(".ro-kind"), roP = document.querySelector(".ro-p b");
  var KIND = { river: "Labeled river", lake: "Labeled lake", river_called_lake: "Labeled river · model says lake" };
  function toD(pts) {
    var s = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (var i = 1; i < pts.length; i++) s += "L" + pts[i][0].toFixed(1) + " " + pts[i][1].toFixed(1);
    return s + "Z";
  }
  function mix(A, B, t) {
    var out = new Array(A.length);
    for (var i = 0; i < A.length; i++) out[i] = [A[i][0] + (B[i][0] - A[i][0]) * t, A[i][1] + (B[i][1] - A[i][1]) * t];
    return out;
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function paint(d, kind, p) {
    morphs.forEach(function (m) {
      if (!m.getClientRects().length) return;
      m.querySelectorAll("path").forEach(function (el) { el.setAttribute("d", d); });
      m.setAttribute("class", "morph" + (m.classList.contains("mini") ? " mini" : "") + " k-" + kind);
    });
    if (roKind) { roKind.textContent = KIND[kind]; roP.textContent = p.toFixed(2); }
  }
  var HOLD = 2600, MORPH = 2000, idx = 0, t0 = null;
  function frame(ts) {
    if (t0 === null) t0 = ts;
    var e = ts - t0, a = LOOP[idx], b = LOOP[(idx + 1) % LOOP.length];
    if (e < HOLD) { paint(toD(a.pts), a.kind, a.p); }
    else if (e < HOLD + MORPH) {
      var t = ease((e - HOLD) / MORPH);
      paint(toD(mix(a.pts, b.pts, t)), t < .5 ? a.kind : b.kind, a.p + (b.p - a.p) * t);
    } else { idx = (idx + 1) % LOOP.length; t0 = ts; }
    requestAnimationFrame(frame);
  }
  if (reduce) {
    paint(toD(LOOP[0].pts), LOOP[0].kind, LOOP[0].p);
    setInterval(function () { idx = (idx + 1) % LOOP.length; paint(toD(LOOP[idx].pts), LOOP[idx].kind, LOOP[idx].p); }, 5000);
  } else requestAnimationFrame(frame);

  /* ---------- water chapters ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tabs [role=tab]"));
  var chaps = ["c1", "c2", "c3", "c4"].map($);
  var chap = 0, chapHooks = {};
  function selectChap(i, focus) {
    if (i < 0 || i > 3) return;
    if (chapHooks[chap] && chapHooks[chap].leave) chapHooks[chap].leave();
    chap = i;
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
    chaps.forEach(function (c, k) { c.classList.toggle("on", k === i); });
    $("pg").textContent = (i + 1) + " / 4";
    $("prev").disabled = i === 0; $("next").disabled = i === 3;
    if (focus) tabs[i].focus();
    if (chapHooks[i] && chapHooks[i].enter) chapHooks[i].enter();
  }
  tabs.forEach(function (t, k) {
    t.addEventListener("click", function () { selectChap(k); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); selectChap((k + 1) % 4, true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); selectChap((k + 3) % 4, true); }
    });
  });
  $("prev").addEventListener("click", function () { selectChap(chap - 1); });
  $("next").addEventListener("click", function () { selectChap(chap + 1); });
  document.addEventListener("keydown", function (e) {
    if (current !== "water" || e.target.closest("input,[role=tab],button,a")) return;
    if (e.key === "ArrowRight") selectChap(chap + 1);
    if (e.key === "ArrowLeft") selectChap(chap - 1);
  });
  hooks.water = { enter: function () { if (chapHooks[chap] && chapHooks[chap].enter) chapHooks[chap].enter(); },
                  leave: function () { if (chapHooks[chap] && chapHooks[chap].leave) chapHooks[chap].leave(); } };

  /* ---------- deferral: plays by itself until touched ---------- */
  var D = $("defer");
  var curve = JSON.parse(D.getAttribute("data-curve"));
  var range = $("defer-range"), waffle = $("waffle");
  for (var i = 0; i < 100; i++) waffle.appendChild(document.createElement("i"));
  var cells = waffle.children;
  var sv = $("spark"), W = 460, H = 130, P = 30, maxE = curve[0].errors;
  function x(f) { return P + (W - P - 4) * f / 30; }
  function y(e) { return 8 + (H - 34) * (1 - e / maxE); }
  var dl = "", da = "M" + x(0) + " " + y(0);
  curve.forEach(function (c, k) { var s = x(c.defer_pct).toFixed(1) + " " + y(c.errors).toFixed(1); dl += (k ? "L" : "M") + s; da += "L" + s; });
  da += "L" + x(30) + " " + y(0) + "Z";
  sv.innerHTML = '<path class="area" d="' + da + '"/><line class="axis" x1="' + P + '" x2="' + (W - 4) + '" y1="' + y(0) + '" y2="' + y(0) + '"/>' +
    '<path class="line" d="' + dl + '"/>' +
    [0, 10, 20, 30].map(function (v) { return '<text x="' + (x(v) - (v ? 10 : 0)) + '" y="' + (H - 6) + '">' + v + '%</text>'; }).join("") +
    '<text x="0" y="' + (y(maxE) + 4) + '">' + maxE + '</text><text x="12" y="' + (y(0) + 4) + '">0</text><circle r="4.5" id="spark-dot"/>';
  var dot = $("spark-dot");
  function update() {
    var c = curve[+range.value];
    $("d-pct").textContent = c.defer_pct + "%";
    $("d-err").textContent = fmt(c.errors);
    $("d-acc").textContent = c.bacc.toFixed(1) + "%";
    $("d-lab").textContent = fmt(c.labelled);
    for (var j = 0; j < 100; j++) cells[j].classList.toggle("d", j >= 100 - c.defer_pct);
    dot.setAttribute("cx", x(c.defer_pct)); dot.setAttribute("cy", y(c.errors));
    range.setAttribute("aria-valuetext", c.defer_pct + "% sent to a person: " + fmt(c.errors) + " errors among " + fmt(c.labelled) + " labeled, balanced accuracy " + c.bacc.toFixed(1) + "%");
  }
  range.addEventListener("input", update); update();
  var auto = null, touched = false, dir = 1, wait = 0;
  function stopAuto() { if (auto) { clearInterval(auto); auto = null; } }
  function startAuto() {
    if (touched || reduce || auto) return;
    auto = setInterval(function () {
      if (wait > 0) { wait--; return; }
      var v = +range.value + dir;
      if (v >= 30) { v = 30; dir = -1; wait = 22; } else if (v <= 0) { v = 0; dir = 1; wait = 14; }
      range.value = v; update();
    }, 90);
  }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    range.addEventListener(ev, function () { touched = true; stopAuto(); }, { passive: true });
  });
  chapHooks[2] = { enter: startAuto, leave: stopAuto };

  /* ---------- ballots: same votes, different order ---------- */
  var box = $("ballots"), btnR = $("reorder");
  var orders = [[0, 1, 2, 3, 4], [3, 1, 2, 0, 4]];
  var probs = [{ D: 99 }, { A: 49, D: 47 }];
  var state = 0, cards = Array.prototype.slice.call(box.children);
  function bars(p) {
    ["A", "B", "C", "D"].forEach(function (k) {
      var el = $("pb-" + k), v = p[k] || 0;
      el.querySelector("i").style.width = v + "%";
      el.querySelector(".v").textContent = v ? v + "%" : "small";
    });
    $("pb-note").textContent = state === 0
      ? "The model's probability for each candidate. D gets 99%."
      : "Same ballots, new order. A gets 49%, D 47%; B and C share the small remainder.";
  }
  function arrange(animate) {
    var first = cards.map(function (c) { return c.getBoundingClientRect(); });
    orders[state].forEach(function (k) { box.appendChild(cards[k]); });
    if (animate && !reduce) {
      cards.forEach(function (c, k) {
        var last = c.getBoundingClientRect(), dx = first[k].left - last.left, dy = first[k].top - last.top;
        c.style.transition = "none"; c.style.transform = "translate(" + dx + "px," + dy + "px)";
        requestAnimationFrame(function () { requestAnimationFrame(function () { c.style.transition = ""; c.style.transform = ""; }); });
      });
    }
    Array.prototype.forEach.call(box.children, function (c, k) { c.querySelector(".who").textContent = "Ballot " + (k + 1); });
    $("order-label").textContent = state === 0 ? "Order 1 of 2" : "Order 2 of 2";
    btnR.setAttribute("aria-pressed", state === 1 ? "true" : "false");
    bars(probs[state]);
  }
  btnR.addEventListener("click", function () { state = 1 - state; arrange(true); });
  hooks.voting = { enter: function () { bars({}); setTimeout(function () { bars(probs[state]); }, 250); } };
  arrange(false);

  /* ---------- music player: waveform from the real audio ---------- */
  var musicView = $("music"), au = $("audio"), pl = $("player"), pb = $("pbtn");
  var seek = $("pseek"), cur = $("pcur"), durEl = $("pdur"), pr = $("playedrect");
  var ptrack = $("ptrack"), playhead = $("playhead"), hoverhead = $("hoverhead"), hovertip = $("hovertip");
  var pback = $("pback"), pfwd = $("pfwd"), pmute = $("pmute"), pvol = $("pvol"), pvolWrap = $("pvol-wrap");
  var stateTxt = $("m-state-txt"), artClock = $("art-clock");
  var DUR = 94.26, pRaf = null, lastVol = 1;
  function getDur() { return isFinite(au.duration) && au.duration > 0 ? au.duration : DUR; }
  function mmss(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function paintP() {
    var d = getDur(), t = Math.min(d, Math.max(0, au.currentTime || 0)), ratio = d ? t / d : 0;
    pr.setAttribute("width", (700 * ratio).toFixed(2));
    if (playhead) playhead.style.left = (ratio * 100).toFixed(3) + "%";
    pl.classList.toggle("has-progress", t > 0.05);
    seek.max = d.toFixed(2);
    seek.value = t;
    var curStr = mmss(t), durStr = mmss(d);
    cur.textContent = curStr;
    if (durEl) durEl.textContent = durStr;
    if (artClock) artClock.textContent = curStr + " / " + durStr;
  }
  function tickP() {
    paintP();
    if (!au.paused && !au.ended) pRaf = requestAnimationFrame(tickP); else pRaf = null;
  }
  function setPlayingUI(on) {
    pl.classList.toggle("playing", on);
    if (musicView) musicView.classList.toggle("is-playing", on);
    pb.setAttribute("aria-label", on ? "Pause Full Tank, Spare Key" : "Play Full Tank, Spare Key");
    if (stateTxt) stateTxt.textContent = on ? "Playing" : (au.currentTime > 0.05 ? "Paused" : "Ready");
  }
  function togglePlay() { if (au.paused) au.play(); else au.pause(); }
  function jumpBy(delta) {
    var d = getDur();
    au.currentTime = Math.min(d, Math.max(0, (au.currentTime || 0) + delta));
    paintP();
    if (au.paused && stateTxt) stateTxt.textContent = au.currentTime > 0.05 ? "Paused" : "Ready";
  }
  function paintVol() {
    var muted = au.muted || au.volume <= 0.001;
    var v = muted ? 0 : au.volume;
    var pct = Math.round(v * 100);
    if (pvol) {
      pvol.value = v.toFixed(2);
      pvol.style.setProperty("--vol", pct + "%");
      pvol.setAttribute("aria-valuetext", pct + "%");
    }
    if (pvolWrap) {
      pvolWrap.classList.toggle("is-muted", muted);
      pvolWrap.classList.toggle("is-low", !muted && v <= 0.5);
    }
    if (pmute) {
      pmute.setAttribute("aria-pressed", muted ? "true" : "false");
      pmute.setAttribute("aria-label", muted ? "Unmute" : "Mute");
    }
  }
  function toggleMute() {
    if (au.muted || au.volume <= 0.001) {
      au.muted = false;
      au.volume = lastVol > 0.05 ? lastVol : 0.7;
    } else {
      lastVol = au.volume;
      au.muted = true;
    }
    paintVol();
  }
  pb.addEventListener("click", togglePlay);
  if (pback) pback.addEventListener("click", function () { jumpBy(-10); });
  if (pfwd) pfwd.addEventListener("click", function () { jumpBy(10); });
  if (pmute) pmute.addEventListener("click", toggleMute);
  if (pvol) {
    pvol.addEventListener("input", function () {
      var v = Math.min(1, Math.max(0, +pvol.value));
      au.volume = v;
      if (v <= 0.001) { au.muted = true; } else { au.muted = false; lastVol = v; }
      paintVol();
    });
  }
  au.addEventListener("loadedmetadata", paintP);
  au.addEventListener("play", function () { setPlayingUI(true); if (!pRaf) pRaf = requestAnimationFrame(tickP); });
  au.addEventListener("pause", function () { setPlayingUI(false); if (pRaf) { cancelAnimationFrame(pRaf); pRaf = null; } paintP(); });
  au.addEventListener("timeupdate", paintP);
  au.addEventListener("ended", function () { au.currentTime = 0; setPlayingUI(false); paintP(); });
  seek.addEventListener("input", function () { au.currentTime = +seek.value; paintP(); if (au.paused && stateTxt) stateTxt.textContent = au.currentTime > 0.05 ? "Paused" : "Ready"; });
  if (ptrack && hoverhead && hovertip) {
    ptrack.addEventListener("pointermove", function (e) {
      var rect = ptrack.getBoundingClientRect();
      if (!rect.width) return;
      var r = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      var pct = (r * 100).toFixed(2) + "%";
      hoverhead.style.left = pct;
      hovertip.style.left = Math.min(96, Math.max(4, r * 100)).toFixed(2) + "%";
      hovertip.textContent = mmss(r * getDur());
      ptrack.classList.add("hovering");
    });
    ptrack.addEventListener("pointerleave", function () { ptrack.classList.remove("hovering"); });
  }
  document.addEventListener("keydown", function (e) {
    if (current !== "music" || e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.code === "Space" && tag !== "BUTTON" && tag !== "A") { e.preventDefault(); togglePlay(); }
    else if (e.key === "ArrowLeft" && e.target !== seek && e.target !== pvol) { e.preventDefault(); jumpBy(-5); }
    else if (e.key === "ArrowRight" && e.target !== seek && e.target !== pvol) { e.preventDefault(); jumpBy(5); }
    else if ((e.key === "m" || e.key === "M") && tag !== "INPUT") { e.preventDefault(); toggleMute(); }
  });
  paintP();
  paintVol();

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  selectChap(0);
  show(location.hash.slice(1), false);
  window.addEventListener("load", function () { setTimeout(function () { window.scrollTo(0, 0); }, 0); });
})();
