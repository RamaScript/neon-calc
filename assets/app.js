/* Neon Calc — Light-First Design Engine + Safe Expression Parser (no eval) */
(function () {
  "use strict";

  const root = document.documentElement;
  const savedTheme = localStorage.getItem("nc_theme") || "mint";
  const savedMode = localStorage.getItem("nc_mode_v2") || "light";
  const savedFmt = localStorage.getItem("nc_num_fmt") || "en-US";
  root.setAttribute("data-theme", savedTheme);
  root.setAttribute("data-mode", savedMode);

  const MOON_SVG = '<svg class="svg-icon svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const SUN_SVG = '<svg class="svg-icon svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MENU_SVG = '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';
  const CLOSE_SVG = '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';

  const listeners = new Set();

  window.NeonCalc = {
    getLocale() {
      return localStorage.getItem("nc_num_fmt") || savedFmt;
    },
    setLocale(loc) {
      localStorage.setItem("nc_num_fmt", loc);
      document.querySelectorAll("[data-set-fmt]").forEach((b) => {
        b.classList.toggle("active", b.dataset.setFmt === loc);
      });
      listeners.forEach((fn) => fn());
    },
    onFormatChange(fn) {
      listeners.add(fn);
    },
    fmt(num, decimals = 2) {
      if (!Number.isFinite(num)) return "0";
      return num.toLocaleString(this.getLocale(), {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    },
    fmtClean(num, maxDecimals = 6) {
      if (!Number.isFinite(num)) return Number.isNaN(num) ? "Error" : "∞";
      if (Math.abs(num) < 1e-12) return "0";
      if (Math.abs(num) >= 1e14 || (Math.abs(num) > 0 && Math.abs(num) < 1e-7)) {
        return num.toExponential(6).replace(/\.?0+(?=e)/, "");
      }
      const fixed = Number(num.toFixed(maxDecimals));
      return fixed.toLocaleString(this.getLocale(), { maximumFractionDigits: maxDecimals });
    },
    toast(msg) {
      const existing = document.querySelector(".toast");
      if (existing) existing.remove();
      const el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      el.textContent = msg;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1700);
    },
    copy(text, label) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => this.toast(label || "Copied to clipboard"));
      } else {
        this.toast(label || "Ready to copy");
      }
    },
    share(title, text) {
      if (navigator.share) {
        navigator.share({ title, text, url: location.href }).catch(() => {});
      } else {
        this.copy(text + "\n" + location.href, "Summary copied to clipboard");
      }
    },
    renderDonut(svgId, firstVal, secondVal, firstColor, secondColor, centerLabel = "Interest") {
      const svg = document.getElementById(svgId);
      if (!svg) return;
      const total = Math.max(0, firstVal) + Math.max(0, secondVal);
      const r = 56;
      const c = 2 * Math.PI * r;
      const p1 = total > 0 ? Math.max(0, firstVal) / total : 1;
      const d1 = p1 * c;
      const d2 = (1 - p1) * c;
      const pct = total > 0 ? Math.round((1 - p1) * 100) : 0;
      svg.innerHTML = `
        <circle cx="72" cy="72" r="${r}" fill="none" stroke="var(--border)" stroke-width="15"></circle>
        <circle cx="72" cy="72" r="${r}" fill="none" stroke="${firstColor}" stroke-width="15"
          stroke-dasharray="${d1} ${c}" transform="rotate(-90 72 72)"></circle>
        <circle cx="72" cy="72" r="${r}" fill="none" stroke="${secondColor}" stroke-width="15"
          stroke-dasharray="${d2} ${c}" stroke-dashoffset="${-d1}" transform="rotate(-90 72 72)"></circle>
        <text x="72" y="69" text-anchor="middle" fill="var(--text)" font-size="20" font-weight="700">${pct}%</text>
        <text x="72" y="88" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="600">${centerLabel}</text>
      `;
    },
    evaluate: safeEvaluate,
  };

  document.addEventListener("DOMContentLoaded", () => {
    const modeBtn = document.getElementById("modeToggle");
    if (modeBtn) {
      const syncMode = () => {
        const isDark = root.getAttribute("data-mode") === "dark";
        modeBtn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
        modeBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", isDark ? "#0C100E" : "#F6F8F7");
      };
      syncMode();
      modeBtn.addEventListener("click", () => {
        const next = root.getAttribute("data-mode") === "dark" ? "light" : "dark";
        root.setAttribute("data-mode", next);
        localStorage.setItem("nc_mode_v2", next);
        syncMode();
      });
    }

    const menuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    if (menuBtn && navLinks) {
      menuBtn.innerHTML = MENU_SVG;
      menuBtn.addEventListener("click", () => {
        const open = navLinks.classList.toggle("open");
        menuBtn.innerHTML = open ? CLOSE_SVG : MENU_SVG;
        menuBtn.setAttribute("aria-expanded", String(open));
      });
    }

    document.querySelectorAll(".swatch[data-set-theme]").forEach((btn) => {
      const t = btn.getAttribute("data-set-theme");
      if (t === savedTheme) btn.classList.add("active");
      btn.addEventListener("click", () => {
        root.setAttribute("data-theme", t);
        localStorage.setItem("nc_theme", t);
        document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    document.querySelectorAll("[data-set-fmt]").forEach((b) => {
      b.classList.toggle("active", b.dataset.setFmt === window.NeonCalc.getLocale());
      b.addEventListener("click", () => window.NeonCalc.setLocale(b.dataset.setFmt));
    });

    initCalculator();
  });

  function safeEvaluate(raw, isDegrees = true) {
    let expr = String(raw || "")
      .trim()
      .replace(/,/g, "")
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−|–/g, "-");

    while (expr.length && /[+\-*/^]$/.test(expr)) expr = expr.slice(0, -1).trim();
    if (!expr) return null;

    let open = 0;
    for (const ch of expr) {
      if (ch === "(") open++;
      else if (ch === ")" && open > 0) open--;
    }
    if (open > 0) expr += ")".repeat(open);

    const tokenRe = /(\d+(?:\.\d*)?|\.\d+)|(asin|acos|atan|sin|cos|tan|log|ln|sqrt|π|e)|([+\-*/^()%!√])/g;
    const rawTokens = [];
    let pos = 0;
    while (pos < expr.length) {
      if (/\s/.test(expr[pos])) { pos++; continue; }
      tokenRe.lastIndex = pos;
      const m = tokenRe.exec(expr);
      if (!m || m.index !== pos) return null;
      if (m[1]) rawTokens.push({ t: "num", v: parseFloat(m[1]) });
      else if (m[2]) {
        if (m[2] === "π") rawTokens.push({ t: "num", v: Math.PI });
        else if (m[2] === "e") rawTokens.push({ t: "num", v: Math.E });
        else rawTokens.push({ t: "fn", v: m[2] });
      } else if (m[3]) {
        const s = m[3];
        if (s === "(") rawTokens.push({ t: "lp", v: s });
        else if (s === ")") rawTokens.push({ t: "rp", v: s });
        else if (s === "%") rawTokens.push({ t: "pct", v: s });
        else if (s === "!") rawTokens.push({ t: "fac", v: s });
        else if (s === "√") rawTokens.push({ t: "fn", v: "sqrt" });
        else rawTokens.push({ t: "op", v: s });
      }
      pos = tokenRe.lastIndex;
    }

    const tokens = [];
    for (const curr of rawTokens) {
      if (tokens.length) {
        const prev = tokens[tokens.length - 1];
        const prevEnd = prev.t === "num" || prev.t === "rp" || prev.t === "pct" || prev.t === "fac";
        const currStart = curr.t === "num" || curr.t === "lp" || curr.t === "fn";
        if (prevEnd && currStart) tokens.push({ t: "op", v: "*" });
      }
      tokens.push(curr);
    }

    let i = 0;
    let err = false;
    const peek = () => (i < tokens.length ? tokens[i] : null);
    const take = () => tokens[i++];
    const toRad = isDegrees ? Math.PI / 180 : 1;
    const fromRad = isDegrees ? 180 / Math.PI : 1;

    function fact(n) {
      if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) return NaN;
      if (n > 170) return Infinity;
      let acc = 1;
      for (let k = 2; k <= n; k++) acc *= k;
      return acc;
    }

    function applyFn(fn, arg) {
      switch (fn) {
        case "sin": { const v = Math.sin(arg * toRad); return Math.abs(v) < 1e-12 ? 0 : v; }
        case "cos": { const v = Math.cos(arg * toRad); return Math.abs(v) < 1e-12 ? 0 : v; }
        case "tan": {
          if (isDegrees && Math.abs(arg % 180) === 90) return Infinity;
          const v = Math.tan(arg * toRad);
          return Math.abs(v) < 1e-12 ? 0 : v;
        }
        case "asin": return arg < -1 || arg > 1 ? NaN : Math.asin(arg) * fromRad;
        case "acos": return arg < -1 || arg > 1 ? NaN : Math.acos(arg) * fromRad;
        case "atan": return Math.atan(arg) * fromRad;
        case "log": return arg <= 0 ? NaN : Math.log10(arg);
        case "ln": return arg <= 0 ? NaN : Math.log(arg);
        case "sqrt": return arg < 0 ? NaN : Math.sqrt(arg);
        default: err = true; return NaN;
      }
    }

    function parseExpr() {
      let left = parseTerm();
      while (!err && peek() && peek().t === "op" && (peek().v === "+" || peek().v === "-")) {
        const op = take().v;
        const start = i;
        const rightVal = parseTerm();
        const consumed = i - start;
        const isDirectPct =
          (consumed === 2 && tokens[start].t === "num" && tokens[start + 1].t === "pct") ||
          (consumed >= 3 && tokens[start].t === "lp" && tokens[i - 2].t === "rp" && tokens[i - 1].t === "pct");
        const right = isDirectPct ? left * rightVal : rightVal;
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();
      while (!err && peek() && peek().t === "op" && (peek().v === "*" || peek().v === "/")) {
        const op = take().v;
        const right = parseUnary();
        left = op === "*" ? left * right : right === 0 ? Infinity : left / right;
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().t === "op" && (peek().v === "+" || peek().v === "-")) {
        const op = take().v;
        return op === "-" ? -parseUnary() : parseUnary();
      }
      return parsePower();
    }

    function parsePower() {
      let base = parsePostfix();
      if (!err && peek() && peek().t === "op" && peek().v === "^") {
        take();
        base = Math.pow(base, parseUnary());
      }
      return base;
    }

    function parsePostfix() {
      let val = parsePrimary();
      while (!err && peek()) {
        if (peek().t === "pct") { take(); val /= 100; }
        else if (peek().t === "fac") { take(); val = fact(val); }
        else break;
      }
      return val;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) { err = true; return NaN; }
      if (tok.t === "num") { take(); return tok.v; }
      if (tok.t === "lp") {
        take();
        const v = parseExpr();
        if (peek() && peek().t === "rp") take();
        else err = true;
        return v;
      }
      if (tok.t === "fn") {
        const fn = take().v;
        let arg;
        if (peek() && peek().t === "lp") {
          take();
          arg = parseExpr();
          if (peek() && peek().t === "rp") take();
          else err = true;
        } else {
          arg = parseUnary();
        }
        return applyFn(fn, arg);
      }
      err = true;
      return NaN;
    }

    const result = parseExpr();
    if (err || i !== tokens.length) return null;
    return result;
  }

  function initCalculator() {
    const shell = document.getElementById("webCalc");
    if (!shell) return;

    const exprEl = document.getElementById("calcExpr");
    const resEl = document.getElementById("calcRes");
    const lastEl = document.getElementById("calcLast");
    const memEl = document.getElementById("calcMem");
    const sciBtn = document.getElementById("sciToggle");
    const degBtn = document.getElementById("degToggle");
    const histBtn = document.getElementById("histToggle");
    const histPanel = document.getElementById("calcHistoryPanel");
    const sciGrid = document.getElementById("sciGrid");

    let expr = "";
    let last = "";
    let justEval = false;
    let isDeg = true;
    let memory = 0;
    let history = [];
    try { history = JSON.parse(localStorage.getItem("nc_web_history") || "[]"); } catch (_) {}

    function saveHistory() {
      try { localStorage.setItem("nc_web_history", JSON.stringify(history.slice(0, 20))); } catch (_) {}
    }

    function renderHistory() {
      if (!histPanel) return;
      if (!history.length) {
        histPanel.innerHTML = '<div style="text-align:center;font-size:12.5px;color:var(--text-muted);padding:12px">No calculations yet</div>';
        return;
      }
      histPanel.innerHTML = history
        .map((h) => `<button type="button" class="calc-history-item" data-val="${h.raw}"><span>${h.e}</span><strong>= ${h.r}</strong></button>`)
        .join("");
      histPanel.querySelectorAll(".calc-history-item").forEach((b) => {
        b.onclick = () => { expr = b.dataset.val; justEval = false; histPanel.classList.remove("open"); histBtn?.classList.remove("active"); render(); };
      });
    }

    function render() {
      exprEl.textContent = expr || "0";
      lastEl.textContent = last;
      resEl.classList.toggle("evaluated", justEval);
      if (memEl) {
        memEl.style.display = Math.abs(memory) > 1e-12 ? "inline-block" : "none";
        memEl.textContent = "M " + window.NeonCalc.fmtClean(memory, 4);
      }
      if (!expr) { resEl.textContent = "0"; return; }
      const v = safeEvaluate(expr, isDeg);
      resEl.textContent = v === null ? "" : window.NeonCalc.fmtClean(v, 8);
    }

    function push(val) {
      if (justEval) {
        if (/^[+\-×÷^%!]/.test(val)) justEval = false;
        else { expr = ""; last = ""; justEval = false; }
      }
      if (["sin", "cos", "tan", "log", "ln", "√"].includes(val)) expr += val + "(";
      else if (val === "x²") { if (expr) expr += "^2"; }
      else if (val === "+/-") {
        if (!expr) expr = "-";
        else if (expr.startsWith("-") && !/[+\-×÷^]/.test(expr.slice(1))) expr = expr.slice(1);
        else expr = `-(${expr})`;
      } else expr += val;
      render();
    }

    function backspace() {
      if (justEval) { expr = ""; last = ""; justEval = false; }
      else {
        const trimmed = expr.replace(/(sin|cos|tan|log|ln|√)\($/, "");
        expr = trimmed === expr ? expr.slice(0, -1) : trimmed;
      }
      render();
    }

    function equals() {
      if (!expr) return;
      const v = safeEvaluate(expr, isDeg);
      if (v === null || Number.isNaN(v)) { resEl.textContent = "Error"; return; }
      if (!Number.isFinite(v)) { resEl.textContent = "Cannot ÷ 0"; return; }
      const raw = String(Number(v.toFixed(10)));
      const fmt = window.NeonCalc.fmtClean(v, 8);
      if (expr !== raw) {
        history.unshift({ e: expr, r: fmt, raw });
        history = history.slice(0, 20);
        saveHistory();
        renderHistory();
      }
      last = `${expr} =`;
      expr = raw;
      justEval = true;
      render();
    }

    shell.querySelectorAll("[data-key]").forEach((b) => {
      b.addEventListener("click", () => {
        const k = b.getAttribute("data-key");
        if (k === "AC") { expr = ""; last = ""; justEval = false; render(); }
        else if (k === "BACK") backspace();
        else if (k === "=") equals();
        else if (k === "MC") { memory = 0; render(); }
        else if (k === "MR") { if (Math.abs(memory) > 1e-12) push(String(Number(memory.toFixed(8)))); }
        else if (k === "M+") { const v = safeEvaluate(expr || "0", isDeg); if (Number.isFinite(v)) { memory += v; render(); } }
        else if (k === "M-") { const v = safeEvaluate(expr || "0", isDeg); if (Number.isFinite(v)) { memory -= v; render(); } }
        else push(k);
      });
    });

    if (sciBtn && sciGrid) {
      sciBtn.addEventListener("click", () => {
        const open = sciGrid.classList.toggle("open");
        sciBtn.classList.toggle("active", open);
      });
    }
    if (degBtn) {
      degBtn.addEventListener("click", () => {
        isDeg = !isDeg;
        degBtn.textContent = isDeg ? "DEG" : "RAD";
        render();
      });
    }
    if (histBtn && histPanel) {
      histBtn.addEventListener("click", () => {
        renderHistory();
        const open = histPanel.classList.toggle("open");
        histBtn.classList.toggle("active", open);
      });
    }

    // Long-press / double-click result to copy
    let pressTimer;
    resEl.addEventListener("pointerdown", () => {
      pressTimer = setTimeout(() => {
        window.NeonCalc.copy(resEl.textContent, "Copied " + resEl.textContent);
      }, 450);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
      resEl.addEventListener(ev, () => clearTimeout(pressTimer))
    );
    resEl.addEventListener("dblclick", () => {
      window.NeonCalc.copy(resEl.textContent, "Copied " + resEl.textContent);
    });

    document.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (/^[0-9.()%^+!]$/.test(e.key)) push(e.key);
      else if (e.key === "*") push("×");
      else if (e.key === "/") { e.preventDefault(); push("÷"); }
      else if (e.key === "-") push("-");
      else if (e.key === "Enter" || e.key === "=") { e.preventDefault(); equals(); }
      else if (e.key === "Backspace") backspace();
      else if (e.key === "Escape") { expr = ""; last = ""; justEval = false; render(); }
    });

    window.NeonCalc.onFormatChange(render);
    renderHistory();
    render();
  }
})();
