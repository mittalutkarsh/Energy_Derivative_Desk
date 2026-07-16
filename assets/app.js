/* ============================================================
   app.js — sidebar nav, the interactive forward curve, and the
   four-stage strategy desk (choose → collect → enter → devise).
   All trades, signals and rules resolve from strategy-data.js,
   which is drawn entirely from the manual.
   ============================================================ */
(function () {
  "use strict";
  var REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- reading-page sidebar (mobile) ---------------- */
  function initNav() {
    var hamb = document.querySelector(".hamb");
    var scrim = document.querySelector(".scrim");
    if (hamb) hamb.addEventListener("click", function () { document.body.classList.toggle("nav-open"); });
    if (scrim) scrim.addEventListener("click", function () { document.body.classList.remove("nav-open"); });
    document.querySelectorAll(".sidebar .nav-link").forEach(function (a) {
      a.addEventListener("click", function () { document.body.classList.remove("nav-open"); });
    });
  }

  /* ============================================================
     FORWARD-CURVE GEOMETRY (shared by hero + result)
     k in [-1,1]: k<0 backwardation (front rich), k>0 contango.
     ============================================================ */
  var GEO = { W: 560, H: 300, padL: 46, padR: 34, padT: 34, padB: 52, n: 6 };
  function xsOf(g) { var xs = []; for (var i = 0; i < g.n; i++) xs.push(g.padL + i * (g.W - g.padL - g.padR) / (g.n - 1)); return xs; }
  function priceAt(k, t) { return 0.5 - k * (0.5 - t) * 0.62 + 0.05 * Math.abs(k) * Math.sin(Math.PI * t); }
  function yOf(g, p) { return g.padT + (1 - p) * (g.H - g.padT - g.padB); }
  function curvePts(g, k) {
    var xs = xsOf(g), pts = [];
    for (var i = 0; i < g.n; i++) { var t = i / (g.n - 1); pts.push([xs[i], yOf(g, priceAt(k, t))]); }
    return pts;
  }
  function smoothPath(pts) {
    var d = "M " + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (var i = 1; i < pts.length; i++) {
      var p0 = pts[i - 1], p1 = pts[i], cx = (p0[0] + p1[0]) / 2;
      d += " C " + cx.toFixed(1) + " " + p0[1].toFixed(1) + " " + cx.toFixed(1) + " " + p1[1].toFixed(1) + " " + p1[0].toFixed(1) + " " + p1[1].toFixed(1);
    }
    return d;
  }
  function areaPath(g, pts) {
    return smoothPath(pts) + " L " + pts[pts.length - 1][0].toFixed(1) + " " + (g.H - g.padB) + " L " + pts[0][0].toFixed(1) + " " + (g.H - g.padB) + " Z";
  }
  function stateOf(k) {
    if (k < -0.12) return { name: "BACKWARDATION", col: "#D19A3E" };
    if (k > 0.12) return { name: "CONTANGO", col: "#2AA0A6" };
    return { name: "FLAT \u00B7 ROLLING", col: "#8FA6A5" };
  }

  /* ---------------- hero interactive curve ---------------- */
  function initHeroCurve() {
    var host = document.getElementById("curve");
    if (!host) return;
    var g = GEO, xs = xsOf(g), months = ["M1", "M2", "M3", "M4", "M5", "M6"];
    var s = "";
    s += '<svg viewBox="0 0 ' + g.W + ' ' + g.H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Interactive forward curve">';
    s += '<defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">';
    s += '<stop offset="0%" stop-color="#B07D2A" stop-opacity="0.28"/><stop offset="100%" stop-color="#B07D2A" stop-opacity="0"/></linearGradient>';
    s += '<linearGradient id="hl" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#D19A3E"/><stop offset="100%" stop-color="#2AA0A6"/></linearGradient></defs>';
    s += '<line x1="' + g.padL + '" y1="' + (g.H - g.padB) + '" x2="' + (g.W - g.padR) + '" y2="' + (g.H - g.padB) + '" stroke="rgba(143,166,165,.22)"/>';
    for (var i = 0; i < g.n; i++) {
      s += '<line x1="' + xs[i] + '" y1="' + g.padT + '" x2="' + xs[i] + '" y2="' + (g.H - g.padB) + '" stroke="rgba(143,166,165,.08)"/>';
      s += '<text x="' + xs[i] + '" y="' + (g.H - g.padB + 22) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="12" fill="#8FA6A5">' + months[i] + '</text>';
    }
    s += '<text x="' + g.padL + '" y="' + (g.padT - 14) + '" font-family="IBM Plex Mono,monospace" font-size="10" letter-spacing="2" fill="#8FA6A5">FORWARD PRICE</text>';
    s += '<path id="hc-area" d="" fill="url(#hg)"/><path id="hc-line" d="" fill="none" stroke="url(#hl)" stroke-width="3" stroke-linecap="round"/>';
    for (var m = 0; m < g.n; m++) s += '<circle class="hc-node" data-i="' + m + '" r="4" fill="#0a161b" stroke="#D19A3E" stroke-width="2"/>';
    s += '</svg>';
    host.innerHTML = s;

    var line = document.getElementById("hc-line"), area = document.getElementById("hc-area"), nodes = host.querySelectorAll(".hc-node");
    var stateEl = document.getElementById("hc-state"), rollEl = document.getElementById("hc-roll"), barEl = document.getElementById("hc-bar");
    var slider = document.getElementById("hc-slider"), snaps = document.querySelectorAll(".snap button");

    function draw(k) {
      var pts = curvePts(g, k);
      line.setAttribute("d", smoothPath(pts)); area.setAttribute("d", areaPath(g, pts));
      nodes.forEach(function (nd) { var idx = +nd.getAttribute("data-i"); nd.setAttribute("cx", pts[idx][0]); nd.setAttribute("cy", pts[idx][1]); });
      var st = stateOf(k);
      if (stateEl) { stateEl.textContent = st.name; stateEl.style.color = st.col; }
      if (rollEl) {
        if (k < -0.12) rollEl.textContent = "Long & rolled: earns roll yield";
        else if (k > 0.12) rollEl.textContent = "Long & rolled: bleeds roll yield";
        else rollEl.textContent = "Roll yield \u2248 neutral";
      }
      if (barEl) { barEl.style.width = (8 + Math.abs(k) * 92) + "%"; barEl.style.background = k < -0.12 ? "#B07D2A" : (k > 0.12 ? "#1C7C82" : "#5a6b6b"); }
      snaps.forEach(function (b) {
        var v = b.getAttribute("data-k");
        var on = (v === "back" && k < -0.12) || (v === "flat" && Math.abs(k) <= 0.12) || (v === "cont" && k > 0.12);
        b.setAttribute("aria-pressed", on);
      });
    }

    var playing = !REDUCE, raf;
    function setSlider(k) { if (slider) slider.value = Math.round(k * 100); draw(k); }
    setSlider(-0.55); // initial paint, no empty flash
    if (slider) slider.addEventListener("input", function () { playing = false; if (raf) cancelAnimationFrame(raf); draw(this.value / 100); });
    snaps.forEach(function (b) {
      b.addEventListener("click", function () { playing = false; if (raf) cancelAnimationFrame(raf); var v = this.getAttribute("data-k"); setSlider(v === "back" ? -0.7 : v === "cont" ? 0.7 : 0); });
    });

    if (playing) {
      var t0 = null, dur = 4200, dir = 1;
      var loop = function (ts) {
        if (!playing) return;
        if (!t0) t0 = ts;
        var raw = (ts - t0) / dur;
        if (raw >= 1) { t0 = ts; dir *= -1; raw = 0; }
        var p = dir > 0 ? raw : 1 - raw;
        var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        setSlider(-0.7 + e * 1.4);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      // stop the intro after ~2 sweeps, rest on backwardation
      setTimeout(function () { if (playing) { playing = false; if (raf) cancelAnimationFrame(raf); setSlider(-0.55); } }, 8600);
    } else { setSlider(-0.5); }
  }

  /* ---------------- static result curve ---------------- */
  function resultCurveSVG(shape, thesis) {
    var g = { W: 520, H: 210, padL: 40, padR: 30, padT: 26, padB: 44, n: 6 };
    var k = shape === "back" ? -0.62 : shape === "cont" ? 0.62 : shape === "flat" ? 0 : -0.5;
    var illustrative = !shape;
    var xs = xsOf(g), pts = curvePts(g, k), months = ["M1", "M2", "M3", "M4", "M5", "M6"];
    var st = stateOf(k);
    var s = '<svg viewBox="0 0 ' + g.W + ' ' + g.H + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">';
    s += '<defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#B07D2A" stop-opacity="0.24"/><stop offset="100%" stop-color="#B07D2A" stop-opacity="0"/></linearGradient>';
    s += '<linearGradient id="rl" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#D19A3E"/><stop offset="100%" stop-color="#2AA0A6"/></linearGradient></defs>';
    s += '<line x1="' + g.padL + '" y1="' + (g.H - g.padB) + '" x2="' + (g.W - g.padR) + '" y2="' + (g.H - g.padB) + '" stroke="rgba(143,166,165,.22)"/>';
    for (var i = 0; i < g.n; i++) s += '<text x="' + xs[i] + '" y="' + (g.H - g.padB + 20) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="11" fill="#8FA6A5">' + months[i] + '</text>';
    s += '<path d="' + areaPath(g, pts) + '" fill="url(#rg)"/><path d="' + smoothPath(pts) + '" fill="none" stroke="url(#rl)" stroke-width="2.6" stroke-linecap="round"/>';
    // annotate legs for a curve thesis: long M1 / short M2 (or reverse per shape lean handled in caption)
    for (var m = 0; m < g.n; m++) s += '<circle cx="' + pts[m][0] + '" cy="' + pts[m][1] + '" r="3.4" fill="#0a161b" stroke="#D19A3E" stroke-width="1.8"/>';
    if (thesis === "curve" || thesis === "carry") {
      s += '<text x="' + pts[0][0] + '" y="' + (pts[0][1] - 10) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="10" fill="#D19A3E">M1</text>';
      s += '<text x="' + pts[1][0] + '" y="' + (pts[1][1] - 10) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="10" fill="#2AA0A6">M2</text>';
    }
    s += '<text x="' + (g.W - g.padR) + '" y="' + (g.padT - 8) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="11" letter-spacing="1" fill="' + st.col + '">' + st.name + '</text>';
    s += '</svg>';
    var cap;
    if (illustrative) cap = "Illustrative term structure \u2014 this trade is not primarily a curve view.";
    else if (shape === "back") cap = "Your reported curve: backwardation. A long front / short next earns roll yield as contracts age; a long-dated roll bleeds. (\u00A73)";
    else if (shape === "cont") cap = "Your reported curve: contango. A long rolled position bleeds roll yield; a short M1\u2013M2 earns it. (\u00A73)";
    else cap = "Your reported curve: roughly flat \u2014 little roll yield either way; the move you forecast has to carry the trade.";
    return { svg: s, cap: cap };
  }

  /* ============================================================
     STRATEGY DESK — four stages
     ============================================================ */
  function initFlow() {
    var host = document.getElementById("stage1-fields");
    if (!host) return;
    var st = { role: "spec", market: "", thesis: "", answers: {} };

    /* ---- faithful setup resolver (matches the manual's fallbacks) ---- */
    function resolveSetup(market, thesis) {
      var m = SETUPS[market] || {};
      if (m[thesis]) return { setup: m[thesis], note: null };
      if (thesis === "benchmark") return { setup: m.curve || m.direction, note: "Benchmark spreads in the manual are a crude-oil concept (Brent\u2013WTI); for " + MARKETS[market].label + " the curve and location tools carry the same idea." };
      if (thesis === "location" && (market === "rbob" || market === "ulsd")) return { setup: m.direction, note: "The manual expresses product location through New York Harbor logistics and the import arb rather than a listed hub spread \u2014 treat it as a direction / logistics call (\u00A76)." };
      if (market === "power" && (thesis === "volatility" || thesis === "event")) return { setup: m.direction, note: "For power, own or bound movement with on-peak call or heat-rate options rather than a listed straddle book (\u00A79)." };
      if (market === "power" && thesis === "carry") return { setup: m.curve, note: "Power is effectively non-storable, so there is no inventory carry; express timing through on-peak calendar spreads instead (\u00A79)." };
      if (market === "ngl" && thesis === "volatility") return { setup: m.event, note: "NGL / ethanol vol is thin \u2014 the manual shapes it with call-spreads and calendar-spread options (\u00A78)." };
      var any = m.direction || m.curve || Object.values(m)[0];
      return { setup: any, note: "The manual's closest playbook for this combination is shown; the linked sections give the full treatment." };
    }

    function optList(items) { return items.map(function (o) { return '<option value="' + o.v + '">' + o.label + '</option>'; }).join(""); }
    function selHTML(id, label, fh, items, val, disabled) {
      var h = '<div class="field"><label for="' + id + '">' + label + '</label>';
      if (fh) h += '<span class="fh">' + fh + '</span>';
      h += '<select id="' + id + '"' + (disabled ? ' disabled' : '') + '>';
      h += '<option value="" ' + (val ? '' : 'selected') + ' disabled>Choose\u2026</option>';
      h += items.map(function (o) { return '<option value="' + o.v + '"' + (o.v === val ? ' selected' : '') + '>' + o.label + '</option>'; }).join("");
      h += '</select></div>';
      return h;
    }

    function thesisItems() {
      if (st.role === "hedge") return Object.keys(PROTECT).map(function (k) { return { v: k, label: PROTECT[k].label }; });
      return Object.keys(THESES).map(function (k) { return { v: k, label: THESES[k].label }; });
    }
    function marketItems() { return Object.keys(MARKETS).map(function (k) { return { v: k, label: MARKETS[k].label }; }); }

    /* ---- Stage 1 ---- */
    function renderStage1() {
      var roleItems = [{ v: "spec", label: "Trading for P&L (speculate)" }, { v: "hedge", label: "Hedging a real exposure" }];
      var thesisLabel = st.role === "hedge" ? "What are you protecting?" : "What are you trying to trade?";
      var thesisHint = st.role === "hedge" ? "the exposure you want to reshape (\u00A713)" : "the single question this trade answers (\u00A712)";
      var h = '<div class="fields">';
      h += selHTML("f-role", "Who are you in this trade?", "the two paths use different structures", roleItems, st.role, false);
      h += selHTML("f-market", "Market", "the contract you'll trade", marketItems(), st.market, false);
      h += selHTML("f-thesis", thesisLabel, thesisHint, thesisItems(), st.thesis, false);
      h += '</div>';
      host.innerHTML = h;
      document.getElementById("f-role").addEventListener("change", function () { st.role = this.value; st.thesis = ""; renderStage1(); relock(); syncS1btn(); });
      document.getElementById("f-market").addEventListener("change", function () { st.market = this.value; relock(); syncS1btn(); });
      document.getElementById("f-thesis").addEventListener("change", function () { st.thesis = this.value; relock(); syncS1btn(); });
      syncS1btn();
    }
    function syncS1btn() { var b = document.getElementById("s1-btn"); if (b) b.disabled = !(st.market && st.thesis); }

    /* ---- stage plumbing ---- */
    function setStage(nOn, doneUpTo) {
      [1, 2, 3, 4].forEach(function (i) {
        var el = document.getElementById("stage-" + i); if (!el) return;
        el.classList.toggle("on", i === nOn);
        el.classList.toggle("done", i <= doneUpTo);
      });
    }
    function unlock(id) { var c = document.getElementById(id); if (c) c.classList.remove("locked"); }
    function relock() {
      st.answers = {};
      var c2 = document.getElementById("card-2"), c3 = document.getElementById("card-3");
      if (c2) c2.classList.add("locked");
      if (c3) c3.classList.add("locked");
      var b2 = document.getElementById("stage2-body"), b3 = document.getElementById("stage3-body");
      if (b2) b2.innerHTML = lockLine("Choose a market and view above to see the data you need.");
      if (b3) b3.innerHTML = lockLine("Get the data list first.");
      var res = document.getElementById("result"); if (res) res.innerHTML = emptyResult();
      setStage(1, 0);
    }
    function scrollTo(id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" }); }

    function sigLabel(sig, market) { return (sig.mk && sig.mk[market]) ? sig.mk[market] : sig.q; }
    function optSummary(sig) { return sig.opts.map(function (o) { return o.label.split(" \u2014 ")[0].split(" (")[0]; }).join(" / "); }

    /* ---- Stage 2: data to gather + prompt ---- */
    function buildStage2() {
      var body = document.getElementById("stage2-body");
      var mk = MARKETS[st.market];
      if (st.role === "hedge") {
        var p = PROTECT[st.thesis];
        var h = '<p class="lead">To design a hedge that <b>' + p.label.toLowerCase() + '</b> in ' + mk.label + ', collect and return these inputs:</p>';
        h += '<ul class="readings">' + HEDGE_GATHER.map(function (x, i) { return '<li><span class="rn">' + (i + 1) + '</span><span>' + x + '</span></li>'; }).join("") + '</ul>';
        h += promptPanel(hedgePrompt(p, mk));
        h += agenticBox();
        body.innerHTML = h;
      } else {
        var r = resolveSetup(st.market, st.thesis), t = THESES[st.thesis];
        var sigs = SIGNALS[st.thesis] || [];
        var h2 = '<p class="lead">To confirm a <b>' + t.label.toLowerCase() + '</b> trade in ' + mk.label + ' \u2014 <span class="mono">' + r.setup.trade + '</span> \u2014 collect and return these readings:</p>';
        h2 += '<ul class="readings">' + sigs.map(function (sg, i) {
          return '<li><span class="rn">' + (i + 1) + '</span><span><b>' + sigLabel(sg, st.market) + '</b> <span style="color:var(--ink-3)">\u2014 report as: ' + optSummary(sg) + '</span></span></li>';
        }).join("") + '</ul>';
        h2 += '<details class="watchwrap"><summary>Fuller watch-list from the manual</summary><ul>' + mk.watch.map(function (w) { return '<li>' + w + '</li>'; }).join("") + '</ul></details>';
        h2 += promptPanel(specPrompt(t, mk, r, sigs));
        h2 += agenticBox();
        body.innerHTML = h2;
      }
      wireCopy(body);
    }
    function agenticBox() {
      return '<div class="agentic"><span>\u25C8</span><div><b>Tip \u2014 use an agent.</b> Paste the prompt into an agentic / research mode with web access (or hand it to an analyst). Ask it to return dated values with sources, then enter the readings in the next step.</div></div>';
    }
    function promptPanel(text) {
      return '<div class="prompt-panel"><div class="ph"><span class="t">Research prompt \u2014 copy &amp; run in agentic mode</span>' +
        '<button class="copy-btn" data-copy>Copy</button></div><pre class="prompt-body">' + esc(text) + '</pre></div>';
    }

    /* ---- Stage 3: enter the readings ---- */
    function buildStage3() {
      var body = document.getElementById("stage3-body");
      var sigs = st.role === "hedge" ? HEDGE_SIGNALS : (SIGNALS[st.thesis] || []);
      var h = '<div class="fields">';
      sigs.forEach(function (sg) { h += selHTML("s-" + sg.id, sigLabel(sg, st.market), sg.fh, sg.opts, st.answers[sg.id] || "", false); });
      h += '</div>';
      body.innerHTML = h;
      sigs.forEach(function (sg) {
        document.getElementById("s-" + sg.id).addEventListener("change", function () { st.answers[sg.id] = this.value; syncS3btn(); });
      });
      syncS3btn();
    }
    function syncS3btn() {
      var sigs = st.role === "hedge" ? HEDGE_SIGNALS : (SIGNALS[st.thesis] || []);
      var ok = sigs.every(function (sg) { return st.answers[sg.id]; });
      var b = document.getElementById("s3-btn"); if (b) b.disabled = !ok;
    }

    /* ---- prompt text ---- */
    function numbered(list, s) { s = s || 1; return list.map(function (x, i) { return "  " + (i + s) + ". " + x; }).join("\n"); }
    function bullets(list) { return list.map(function (x) { return "  \u2022 " + x; }).join("\n"); }
    function specPrompt(t, mk, r, sigs) {
      var L = [];
      L.push("COLLECT & RETURN \u2014 data to confirm a " + t.label + " trade in " + mk.label, "");
      L.push("I'm evaluating: " + r.setup.trade + ".");
      L.push("  Legs: " + r.setup.legs);
      L.push("  The question this trade answers (\u00A712): " + t.q, "");
      L.push("Run this in an agentic / research mode with live web access. For each item give the value, the reading, the date, and the source.", "");
      L.push("Key readings the desk needs:");
      L.push(numbered(sigs.map(function (sg) { return sigLabel(sg, st.market) + "  [report as: " + optSummary(sg) + "]"; })), "");
      L.push("Fuller checklist from the manual for " + mk.label + ":");
      L.push(bullets(mk.watch), "");
      L.push("Also report, per the \u00A712 pre-trade checklist:");
      L.push(bullets([
        "Carry: is the relevant spread a tailwind or a leak? (daily carry \u2248 spread \u00F7 days between expiries)",
        "Volatility: implied vs realized on " + mk.label + " options, and where skew is richest",
        "Event path: what could gap the position \u2014 weather, outages, OPEC, storage / EIA prints",
        "Sizing inputs: typical daily / weekly \u03C3 so a routine 3\u20134\u03C3 move won't knock it out",
        "Friction: bid-ask, market impact and roll-cost budget"
      ]), "");
      L.push("Return the readings and I'll enter them into the strategy desk to devise the trade.");
      return L.join("\n");
    }
    function hedgePrompt(p, mk) {
      var L = [];
      L.push("COLLECT & RETURN \u2014 inputs to design a hedge: " + p.label + " in " + mk.label, "");
      L.push("Run this in an agentic / research mode with live web access; cite sources and dates.", "");
      L.push("Please gather:");
      L.push(numbered(HEDGE_GATHER), "");
      L.push("Also report, per \u00A712:");
      L.push(bullets([
        "Curve shape on " + mk.label + " and whether it helps or hurts the structure",
        "Where option skew sits (which wing is rich)",
        "Typical daily / weekly \u03C3 for sizing and the VaR budget"
      ]), "");
      L.push("Return the figures and I'll enter them into the desk to size the program.");
      return L.join("\n");
    }

    /* ---- Stage 4: derive ---- */
    function ans(id) { return st.answers[id]; }
    function R(tone, tag, text) { return { tone: tone, tag: tag, text: text }; }

    function deriveSpec() {
      var r = resolveSetup(st.market, st.thesis), s = r.setup, t = THESES[st.thesis];
      var out = { trade: s.trade, legs: s.legs, works: s.works, risk: s.risk, instrument: s.instrument, links: s.links, note: r.note, reasons: [], side: "", verdict: "Favorable", vtone: "good", curveState: null };
      var th = st.thesis;

      if (th === "direction") {
        var c = ans("cat"), j = ans("jump");
        if (c === "none") { out.verdict = "Stand aside"; out.vtone = "bad"; out.side = "Wait for a clear catalyst, or switch to a curve / location expression."; out.reasons.push(R("warn", "catalyst", "No single story \u2014 the manual reserves an outright for conviction that overwhelms curve and basis noise. Trade a spread instead.")); }
        else { var up = c === "bull"; out.side = up ? "Take the long side." : "Take the short side."; out.reasons.push(R(up ? "up" : "down", "catalyst", "Your catalyst points " + (up ? "higher" : "lower") + " \u2014 that's the one-leg story an outright needs.")); if (j === "high") { out.instrument = "Use a defined-risk " + (up ? "call spread" : "put spread") + " \u2014 jump risk is high, so cap the tail; " + s.instrument.toLowerCase(); out.reasons.push(R("warn", "event risk", "High near-term event risk \u2014 the manual prefers defined-risk options into known windows.")); } else { out.instrument = "An outright works here; size to the vol regime. " + s.instrument; out.reasons.push(R("neutral", "tape", "Quiet tape \u2014 a clean outright expresses the view with least friction.")); } }
      }
      else if (th === "curve") {
        var inv = ans("inv"), front = ans("front"), tr = ans("trend");
        var score = (inv === "below" ? 1 : inv === "above" ? -1 : 0) + (tr === "firm" ? 1 : tr === "ease" ? -1 : 0);
        out.curveState = front;
        out.reasons.push(R(inv === "below" ? "up" : inv === "above" ? "down" : "flat", "storage", "Inventory " + ({ below: "below", inline: "about", above: "above" }[inv]) + " normal \u2014 " + (inv === "below" ? "supports a tightening front." : inv === "above" ? "argues for a looser front." : "neutral for the front.")));
        out.reasons.push(R(tr === "firm" ? "up" : tr === "ease" ? "down" : "flat", "demand", "Near-term pull is " + ({ firm: "firming", neutral: "steady", ease: "easing" }[tr]) + "."));
        if (score > 0) { out.side = "Long front / short next \u2014 bet the front richens."; }
        else if (score < 0) { out.side = "Short front / long next \u2014 bet the front cheapens."; }
        else { out.side = "Signals are split \u2014 favour a butterfly (+1, \u22122, +1) to isolate shape and filter parallel shifts."; out.verdict = "Mixed"; out.vtone = "mixed"; }
        // carry
        if (front === "back") out.reasons.push(R(score >= 0 ? "up" : "down", "carry", "Backwardation \u2014 a long-front spread is paid to wait; a short-front spread pays carry away."));
        else if (front === "cont") out.reasons.push(R(score <= 0 ? "up" : "down", "carry", "Contango \u2014 a long-front spread bleeds carry; a short-front spread is paid to wait."));
        else out.reasons.push(R("flat", "carry", "Flat front \u2014 little roll yield either way; the shape move must carry the trade."));
        if (score !== 0) {
          var carrySupports = (score > 0 && front === "back") || (score < 0 && front === "cont");
          if (carrySupports) { out.verdict = "Favorable"; out.vtone = "good"; }
          else if (front === "flat") { out.verdict = "Favorable"; out.vtone = "good"; }
          else { out.verdict = "Mixed"; out.vtone = "mixed"; out.reasons.push(R("warn", "conflict", "The shape view and the carry point opposite ways \u2014 size smaller and keep a time stop.")); }
        }
      }
      else if (th === "location") {
        var con = ans("constraint"), cap = ans("capacity");
        if (con === "tight" && cap === "none") { out.side = "Long the target hub / short the benchmark \u2014 the constraint should richen it here."; out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("up", "constraint", "Constraint tightening with no relief \u2014 value should accumulate at your hub.")); }
        else if (con === "ease" || cap === "coming") { out.side = "Play the narrowing \u2014 long the laggard hub / short the rich one (per the setup)."; out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("down", "constraint", (cap === "coming" ? "New capacity is coming \u2014 " : "The constraint is easing \u2014 ") + "the discount should narrow.")); }
        else { out.side = "Stable constraint \u2014 wait for a catalyst, or trade it small."; out.verdict = "Mixed"; out.vtone = "mixed"; out.reasons.push(R("flat", "constraint", "No clear change in the physical picture.")); }
        out.reasons.push(R("neutral", "carry", "Basis has no clean daily carry; marks converge toward the settlement window."));
      }
      else if (th === "benchmark") {
        var ex = ans("exports");
        if (ex === "strong") { out.side = "Long Brent / short WTI \u2014 U.S. light-sweet is cheap to the world and exports pull."; out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("up", "exports", "Export pull strengthening \u2014 a widening Brent\u2013WTI is the expression.")); }
        else if (ex === "weak") { out.side = "Short Brent / long WTI \u2014 the pull eases and the spread narrows."; out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("down", "exports", "Export pull weakening \u2014 the spread should narrow.")); }
        else { out.side = "Stable balance \u2014 little edge; wait for a catalyst."; out.verdict = "Mixed"; out.vtone = "mixed"; out.reasons.push(R("flat", "exports", "No clear global-vs-domestic driver right now.")); }
      }
      else if (th === "processing") {
        var op = ans("outpace"), se = ans("season"), ir = ans("inrisk");
        if (op === "no") { out.side = "Run the short-side mirror \u2014 sell the margin (short products/power, long the input)."; out.reasons.push(R("down", "margin", "You expect the margin to compress \u2014 the manual's short-side mirror when stocks are heavy.")); }
        else { out.side = "Put the crack / spark on long \u2014 buy the output, sell the input in ratio."; out.reasons.push(R(op === "yes" ? "up" : "flat", "margin", op === "yes" ? "Output should outpace input \u2014 the margin widens." : "Output vs input is unclear \u2014 keep size modest.")); }
        out.reasons.push(R(se === "yes" ? "up" : "down", "season", se === "yes" ? "The seasonal window supports the margin." : "No seasonal tailwind \u2014 smaller size."));
        if (ir === "high") { out.reasons.push(R("warn", "hidden risk", "High risk the input outruns the output \u2014 the manual warns this becomes disguised outright risk, not clean relative value.")); out.verdict = "Mixed"; out.vtone = "mixed"; }
        else { out.reasons.push(R("neutral", "input", "Input unlikely to outrun the output \u2014 the relative-value read holds.")); out.verdict = (op === "yes" && se === "yes") ? "Favorable" : "Mixed"; out.vtone = out.verdict === "Favorable" ? "good" : "mixed"; }
      }
      else if (th === "volatility") {
        var iv = ans("ivrv"), ev = ans("evt");
        if (iv === "cheap") { out.side = "Own movement \u2014 long straddle / strangle (long gamma, long vega)."; out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("up", "vol", "Implied cheap vs realized \u2014 movement is cheap to own." + (ev === "yes" ? " With a jump approaching, that's the setup." : ""))); }
        else if (iv === "rich" && ev === "yes") { out.side = "Stand aside from selling \u2014 do not short premium into an approaching event."; out.verdict = "Stand aside"; out.vtone = "bad"; out.reasons.push(R("warn", "vol", "Implied rich but a jump is close \u2014 the manual warns selling into the event gets run over. Own defined convexity or wait.")); }
        else if (iv === "rich") { out.side = "Sell movement \u2014 collect theta (short straddle / strangle, delta-hedged)."; out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("down", "vol", "Implied rich vs realized with no near event \u2014 theta is on your side.")); out.reasons.push(R("warn", "gaps", "Commodity jumps are real \u2014 keep it defined or delta-hedged.")); }
        else { out.side = "Vol is fair \u2014 trade it small, or wait for dislocation."; out.verdict = "Mixed"; out.vtone = "mixed"; out.reasons.push(R("flat", "vol", "Implied roughly in line with realized \u2014 little edge either way.")); }
      }
      else if (th === "carry") {
        var stt = ans("state"), pe = ans("persist");
        out.curveState = stt;
        if (stt === "back") { out.side = "Long the calendar spread \u2014 backwardation pays you to hold."; out.reasons.push(R("up", "state", "Backwardation \u2014 a long spread earns carry as contracts age.")); }
        else if (stt === "cont") { out.side = "Short the calendar spread \u2014 in contango a short earns the roll."; out.reasons.push(R("down", "state", "Contango \u2014 a short spread earns the roll while a long bleeds.")); }
        else { out.side = "Flat curve \u2014 no carry to harvest; wait for a tilt."; out.reasons.push(R("flat", "state", "Flat term structure \u2014 no roll yield to collect.")); }
        if (stt === "flat") { out.verdict = "Stand aside"; out.vtone = "bad"; }
        else if (pe === "unc") { out.verdict = "Mixed"; out.vtone = "mixed"; out.reasons.push(R("warn", "persistence", "Flip risk \u2014 a fundamental turn makes the tailwind a leak. Size down; set a time and a level stop.")); }
        else { out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("up", "persistence", "Structure likely to persist while you wait.")); }
        out.reasons.push(R("neutral", "estimate", "Quick check: daily carry \u2248 spread \u00F7 days between expiries."));
      }
      else if (th === "event") {
        var cat = ans("cat"), pr = ans("priced"), sta = ans("stance");
        var catNote = { weather: "winter cold \u2014 winter calls / CSOs price the fear", hurricane: "hurricane season \u2014 Gulf refining / NGL / offshore concentration lifts skew", opec: "an OPEC / macro print \u2014 a time-boxed inflection", storage: "a storage / EIA inflection", blend: "the blend switch / turnaround window", lng: "LNG feedgas maintenance \u2014 a Gulf pull on Henry Hub", policy: "a policy / RFS headline" }[cat] || "the window";
        if ((pr === "no" || pr === "partly") && sta === "own") { out.side = "Own premium into the window \u2014 calls, call-spreads or CSOs targeting " + catNote + "."; out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("up", "priced", "Risk is " + (pr === "no" ? "under-priced" : "only partly priced") + " and you're carrying through \u2014 own the convexity.")); }
        else if (pr === "rich" && sta === "fade") { out.side = "Fade the rich vol \u2014 sell skew / vol before it mean-reverts."; out.verdict = "Favorable"; out.vtone = "good"; out.reasons.push(R("down", "priced", "Richly priced and you're fading \u2014 sell the premium.")); out.reasons.push(R("warn", "gaps", "You're short premium into an event \u2014 keep it defined and pre-set exits.")); }
        else if (pr === "rich" && sta === "own") { out.side = "Careful \u2014 you'd be paying up for risk already in the price."; out.verdict = "Mixed"; out.vtone = "mixed"; out.reasons.push(R("warn", "priced", "Owning richly-priced premium is expensive \u2014 prefer spreads over outright options, or wait.")); }
        else { out.side = "Little edge \u2014 selling cheap vol earns little for real gap risk."; out.verdict = "Mixed"; out.vtone = "mixed"; out.reasons.push(R("flat", "priced", "Fading under-priced vol gives away convexity cheaply.")); }
        out.reasons.push(R("neutral", "window", "Define the window (start / stop) and pre-set exits before the catalyst.")); 
      }
      return out;
    }

    function deriveHedge() {
      var h = HEDGE[st.thesis], p = PROTECT[st.thesis];
      var cover = ans("cover"), tail = ans("tail");
      var out = { trade: h.trade, legs: h.legs, works: h.works, risk: h.risk, instrument: h.instrument, links: h.links, reasons: [], side: "", verdict: "Program design", vtone: "prog", curveState: null };
      var layer = { light: "Layer lightly \u2014 around 25\u201340% coverage, adding on dips.", standard: "Layer on the 9\u20136\u20133\u20131 cadence: 25% at \u22129m, +25% at \u22126m, +25% at \u22123m, then top-up / trim to a 50\u201375% target at \u22121m.", heavy: "Lock most of the exposure now, keeping a little room to average." }[cover];
      out.reasons.push(R("up", "coverage", layer));
      if (tail === "high") { out.reasons.push(R("warn", "tail", "You fear the tail \u2014 keep full protection: a plain collar (not a three-way), and a put spread rather than a naked short put.")); out.side = "Full-protection version \u2014 don't sell the far wing."; }
      else { out.reasons.push(R("neutral", "tail", "You'll finance premium by selling a wing \u2014 a three-way / call-spread cheapens the hedge, but be paid enough for the tail it re-opens.")); out.side = "Financed version \u2014 sell a wing to cut premium, sized for the tail."; }
      out.reasons.push(R("neutral", "basis", "Track the basis between your proxy and the real exposure; add basis swaps / CSOs to cut it.")); 
      return out;
    }

    /* ---- render the ticket ---- */
    function renderResult() {
      var out = st.role === "hedge" ? deriveHedge() : deriveSpec();
      var mk = MARKETS[st.market];
      var kick = st.role === "hedge" ? ("Hedge \u00B7 " + PROTECT[st.thesis].label + " \u00B7 " + mk.label) : (THESES[st.thesis].label + " \u00B7 " + mk.label);
      var links = (out.links || []).map(function (n) { return '<a class="chip-link" href="' + SECTION_FILE(n) + '">' + (SECTION_LABEL[n] || ("\u00A7" + n)) + "</a>"; }).join("");
      var primary = (out.links && out.links[0]) ? '<a class="chip-link go" href="' + SECTION_FILE(out.links[0]) + '">Read the full method \u2192 ' + (SECTION_LABEL[out.links[0]] || ("\u00A7" + out.links[0])) + '</a>' : "";

      var h = '<div class="ticket"><div class="thead">';
      h += '<div class="k">' + kick + '</div>';
      h += '<div class="trade">' + out.trade + '</div>';
      h += '<div class="legs">' + out.legs + '</div>';
      h += '<div class="verdict-pill ' + out.vtone + '"><span class="dotp"></span>' + out.verdict + '</div>';
      h += '</div><div class="tbody">';
      if (out.side) h += '<div class="rb"><div class="h">The call</div><p>' + out.side + '</p></div>';
      if (out.note) h += '<div class="rb"><div class="h">Note on this combination</div><p>' + out.note + '</p></div>';
      h += '<div class="rb"><div class="h">Why \u2014 from your readings</div></div>';
      h += '<ul class="reasons">' + out.reasons.map(function (r) { return '<li class="' + r.tone + '"><span class="tag">' + r.tag + '</span><span>' + r.text + '</span></li>'; }).join("") + '</ul>';
      h += '<div class="rb"><div class="h">When it works</div><p>' + out.works + '</p></div>';
      h += '<div class="rb"><div class="h">Risk to watch</div><p class="risk">' + out.risk + '</p></div>';
      h += '<div class="rb"><div class="h">Instrument</div><p>' + out.instrument + '</p></div>';
      // result curve
      var rc = resultCurveSVG(out.curveState, st.thesis);
      h += '<div class="rescurve"><div class="rc-h">Forward curve</div>' + rc.svg + '<div class="rc-cap">' + rc.cap + '</div></div>';
      h += '<div class="reslinks">' + primary + links + '<a class="chip-link" href="' + SECTION_FILE(12) + '">\u00A712 Checklist</a></div>';
      h += '</div></div>';
      document.getElementById("result").innerHTML = h;
    }

    /* ---- copy wiring ---- */
    function wireCopy(scope) {
      scope.querySelectorAll("[data-copy]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var pre = btn.closest(".prompt-panel").querySelector(".prompt-body");
          var text = pre.textContent;
          function done() { btn.textContent = "Copied \u2713"; btn.classList.add("copied"); setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("copied"); }, 1800); }
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
          function fallback() { try { var r = document.createRange(); r.selectNode(pre); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); document.execCommand("copy"); sel.removeAllRanges(); } catch (e) {} done(); }
        });
      });
    }

    /* ---- buttons ---- */
    document.getElementById("s1-btn").addEventListener("click", function () {
      buildStage2(); buildStage3();
      unlock("card-2"); unlock("card-3");
      setStage(2, 1);
      scrollTo("stage-2");
    });
    var s3 = document.getElementById("s3-btn");
    if (s3) s3.addEventListener("click", function () { renderResult(); setStage(4, 3); scrollTo("stage-4"); });
    var reset = document.getElementById("reset-btn");
    if (reset) reset.addEventListener("click", function () {
      st = { role: "spec", market: "", thesis: "", answers: {} };
      renderStage1();
      document.getElementById("card-2").classList.add("locked");
      document.getElementById("card-3").classList.add("locked");
      document.getElementById("stage2-body").innerHTML = lockLine("Choose a market and view above to see the data you need.");
      document.getElementById("stage3-body").innerHTML = lockLine("Get the data list first.");
      document.getElementById("result").innerHTML = emptyResult();
      setStage(1, 0);
      scrollTo("stage-1");
    });

    function lockLine(t) { return '<p class="lockline">' + t + '</p>'; }
    function emptyResult() {
      return '<div class="result-empty"><span class="ico">Output</span>' +
        '<p>Work through the three steps and the desk names the trade the manual would use, judges your readings, and links to the chapter that explains it.</p>' +
        '<ul class="mini"><li>The call and a favorable / mixed / stand-aside verdict</li><li>Line-by-line reasoning from the data you entered</li><li>A forward-curve read and the risk to watch</li></ul></div>';
    }

    // boot the flow
    renderStage1();
    document.getElementById("stage2-body").innerHTML = lockLine("Choose a market and view above to see the data you need.");
    document.getElementById("stage3-body").innerHTML = lockLine("Get the data list first.");
    document.getElementById("result").innerHTML = emptyResult();
    setStage(1, 0);
  }

  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }

  document.addEventListener("DOMContentLoaded", function () { initNav(); initHeroCurve(); initFlow(); });
})();
