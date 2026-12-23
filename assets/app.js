/* Neon Calc — Safe Client-Side Math & Tools Engine (no eval) */
(function () {
  "use strict";

  const root = document.documentElement;
  const savedTheme = localStorage.getItem("nc_theme") || "mint";
  const savedMode = localStorage.getItem("nc_mode") || "dark";
  root.setAttribute("data-theme", savedTheme);
  root.setAttribute("data-mode", savedMode);

  // Theme & mobile nav controls
  document.addEventListener("DOMContentLoaded", () => {
    const modeBtn = document.getElementById("modeToggle");
    if (modeBtn) {
      const updateIcon = () => {
        modeBtn.textContent = root.getAttribute("data-mode") === "light" ? "🌙" : "☀️";
      };
      updateIcon();
      modeBtn.addEventListener("click", () => {
        const next = root.getAttribute("data-mode") === "light" ? "dark" : "light";
        root.setAttribute("data-mode", next);
        localStorage.setItem("nc_mode", next);
        updateIcon();
      });
    }

    const menuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    if (menuBtn && navLinks) {
      menuBtn.addEventListener("click", () => {
        const open = navLinks.classList.toggle("open");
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

    initCalculator();
  });

  // Utilities exposed globally for tool pages
  window.NeonCalc = {
    fmt(num, decimals = 2) {
      if (!Number.isFinite(num)) return "0";
      return num.toLocaleString("en-US", {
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
      return fixed.toLocaleString("en-US", { maximumFractionDigits: maxDecimals });
    },
    toast(msg) {
      const existing = document.querySelector(".toast");
      if (existing) existing.remove();
      const el = document.createElement("div");
      el.className = "toast";
      el.textContent = msg;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1700);
    },
    renderDonut(svgId, firstVal, secondVal, firstColor, secondColor) {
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
        <circle cx="72" cy="72" r="${r}" fill="none" stroke="var(--border)" stroke-width="16"></circle>
        <circle cx="72" cy="72" r="${r}" fill="none" stroke="${firstColor}" stroke-width="16"
          stroke-dasharray="${d1} ${c}" transform="rotate(-90 72 72)"></circle>
        <circle cx="72" cy="72" r="${r}" fill="none" stroke="${secondColor}" stroke-width="16"
          stroke-dasharray="${d2} ${c}" stroke-dashoffset="${-d1}" transform="rotate(-90 72 72)"></circle>
        <text x="72" y="70" text-anchor="middle" fill="var(--text)" font-size="19" font-weight="700">${pct}%</text>
        <text x="72" y="88" text-anchor="middle" fill="var(--text-muted)" font-size="11">Returns/Int</text>
      `;
    },
    evaluate: safeEvaluate,
  };

  // Safe recursive-descent math parser matching Neon Calc Android MathEngine
  function safeEvaluate(raw, isDegrees = true) {
    let expr = String(raw || "")
      .trim()
      .replace(/,/g, "")
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−|–/g, "-");

    while (expr.length && /[+\-*/^]$/.test(expr)) {
      expr = expr.slice(0, -1).trim();
    }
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

    // Insert implicit multiplication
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
    const sciBtn = document.getElementById("sciToggle");
    const degBtn = document.getElementById("degToggle");
    const sciGrid = document.getElementById("sciGrid");

    let expr = "";
    let last = "";
    let justEval = false;
    let isDeg = true;

    function render() {
      exprEl.textContent = expr || "0";
      lastEl.textContent = last;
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
      else expr = expr.replace(/(sin|cos|tan|log|ln|√)\($/, "") === expr ? expr.slice(0, -1) : expr.replace(/(sin|cos|tan|log|ln|√)\($/, "");
      render();
    }

    function equals() {
      if (!expr) return;
      const v = safeEvaluate(expr, isDeg);
      if (v === null || Number.isNaN(v)) { resEl.textContent = "Error"; return; }
      if (!Number.isFinite(v)) { resEl.textContent = "Cannot ÷ 0"; return; }
      last = `${expr} =`;
      expr = String(Number(v.toFixed(10)));
      resEl.textContent = window.NeonCalc.fmtClean(v, 8);
      exprEl.textContent = expr;
      lastEl.textContent = last;
      justEval = true;
    }

    shell.querySelectorAll("[data-key]").forEach((b) => {
      b.addEventListener("click", () => {
        const k = b.getAttribute("data-key");
        if (k === "AC") { expr = ""; last = ""; justEval = false; render(); }
        else if (k === "BACK") backspace();
        else if (k === "=") equals();
        else push(k);
      });
    });

    if (sciBtn && sciGrid) {
      sciBtn.addEventListener("click", () => {
        const open = sciGrid.classList.toggle("open");
        sciBtn.classList.toggle("active", open);
        sciBtn.textContent = open ? "Basic" : "Scientific";
      });
    }

    if (degBtn) {
      degBtn.addEventListener("click", () => {
        isDeg = !isDeg;
        degBtn.textContent = isDeg ? "DEG" : "RAD";
        render();
      });
    }

    const display = document.getElementById("calcDisplay");
    if (display) {
      display.addEventListener("dblclick", () => {
        navigator.clipboard?.writeText(resEl.textContent);
        window.NeonCalc.toast("Copied " + resEl.textContent);
      });
    }

    // Keyboard support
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

    render();
  }
})();
