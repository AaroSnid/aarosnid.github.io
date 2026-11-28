/* AaronOS boot / nav transition.
   - Full boot plays ONCE per tab session, and ONLY on the home page
     (<body data-home="1">): a build-and-flash command typed on the dev
     machine, then the board's console: U-Boot, the update image flashed with
     a progress bar, kernel + init output, the banner, then `man aaron`
     reveals the page. Machine output appears in bursts; only the two
     commands are typed.
   - Every other page load (and home after the first boot) types the command
     from <body data-navcmd> after the prompt path in <body data-navpath>,
     holds it briefly, then reveals the page.
   - Any key or a tap skips (Ctrl/Meta shortcuts still reach the browser).
     Hard time caps so the visitor is never trapped.
     prefers-reduced-motion: no overlay at all. */
(function () {
  "use strict";

  // ---- Fixed values: update here ------------------------------------------
  var FIXED = {
    // Deploy date used only when document.lastModified can't be read.
    fallbackDeploy: new Date(Date.UTC(2026, 10, 28, 0, 5, 25)), // 2026-11-28 00:05:25 UTC
    codename: "Waterloo",
    imageSize: "48.2 MiB",
    kernel: "6.12.0-aaron",
    board: "AaronOS Portfolio Board",
    ram: "512 MiB",
    mmc: "mmc0",
    tty: "tty1",
    // Opening command, typed on the dev machine before the board resets.
    // Keep prompt + command within ~33 characters so it fits a 320px phone.
    hostPrompt: "aaron@dev:~$ ",
    flashCmd: "make && ./flash.sh",
  };
  // ---------------------------------------------------------------------------

  var STORAGE_KEY = "portfolio_booted";
  var HOLD_MS = 420;       // finished command stays visible this long
  var TYPE_MS = 30;        // human typing speed, ms per character
  var BOOT_CAP_MS = 7000;  // hard cap for the full boot (theme.css failsafe is 7.5s)

  var body = document.body;
  var reduce = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isHome = body.getAttribute("data-home") === "1";
  var navCmd = body.getAttribute("data-navcmd") || "man aaron";
  var navPath = body.getAttribute("data-navpath") || "~";

  var booted = false;
  try { booted = sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (e) {}

  function markBooted() {
    try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (e) {}
  }

  if (reduce || !body.classList.contains("booting")) {
    body.classList.remove("booting");
    markBooted();
    return;
  }

  // ---- overlay scaffold ----
  var overlay = document.createElement("div");
  overlay.id = "boot";
  var inner = document.createElement("div");
  inner.className = "wrap";
  inner.setAttribute("aria-hidden", "true"); // decorative output only
  overlay.appendChild(inner);

  var skip = document.createElement("button");
  skip.className = "skip";
  skip.type = "button";
  skip.textContent = "press any key to skip";
  skip.setAttribute("aria-label", "Skip intro animation");
  overlay.appendChild(skip);
  body.appendChild(overlay);

  var timers = [];
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

  var done = false;
  var MODIFIERS = { Shift: 1, Control: 1, Alt: 1, Meta: 1 };
  function onKey(e) {
    if (MODIFIERS[e.key]) return;               // a modifier on its own
    if (!(e.ctrlKey || e.metaKey)) e.preventDefault(); // let shortcuts (reload…) through
    finish();
  }
  function finish() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    document.removeEventListener("keydown", onKey, true);
    markBooted();
    body.classList.remove("booting");
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
  }
  document.addEventListener("keydown", onKey, true);
  // Click/tap anywhere on the overlay (including the button). "click" rather
  // than pointerdown so the tap can't fall through to a link underneath.
  overlay.addEventListener("click", finish);

  // ---- output helpers ----
  // Keep the newest line in view, like a console.
  function follow() { overlay.scrollTop = overlay.scrollHeight; }

  // addLine("text") or addLine([["text", "class"], "more text", ...])
  function addLine(parts, cls) {
    var p = document.createElement("p");
    p.className = "line" + (cls ? " " + cls : "");
    setParts(p, parts);
    inner.appendChild(p);
    follow();
    return p;
  }
  function setParts(el, parts) {
    el.textContent = "";
    [].concat(parts == null ? [] : parts).forEach(function (part) {
      if (typeof part === "string") { el.appendChild(document.createTextNode(part)); return; }
      var s = document.createElement("span");
      s.className = part[1];
      s.textContent = part[0];
      el.appendChild(s);
    });
  }
  function blank() { return addLine(""); }

  // Type `text` after an instantly shown `prefix`, `speed` ms per character.
  function type(el, prefix, text, speed, cb) {
    var i = 0;
    (function step() {
      if (done) return;
      el.textContent = prefix + text.slice(0, i);
      if (i >= text.length) { if (cb) cb(); return; }
      i++;
      timers.push(setTimeout(step, speed));
    })();
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  // ---------- SHORT NAV TRANSITION ----------
  if (!isHome || booted) {
    var prompt = "aaron@portfolio:" + navPath + "$ ";
    // Keep typing under ~0.9s even for long commands.
    var speed = Math.max(10, Math.min(20, Math.floor(900 / Math.max(1, navCmd.length))));
    type(addLine(""), prompt, navCmd, speed, function () { at(HOLD_MS, finish); });
    at(navCmd.length * speed + HOLD_MS + 800, finish); // hard cap
    return;
  }

  // ---------- FULL BOOT (first home load per session) ----------
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Visitor's clock, read once; both the rtc0 and AaronOS lines use it.
  var now = new Date();

  // Deploy date from document.lastModified ("MM/DD/YYYY hh:mm:ss", local
  // time). On GitHub Pages this is the latest deploy's Last-Modified header.
  // Without that header the browser reports the current time instead, so a
  // value within a few seconds of now counts as missing.
  function deployDate() {
    var m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(document.lastModified || "");
    if (!m) return FIXED.fallbackDeploy;
    var d = new Date(+m[3], +m[1] - 1, +m[2], +m[4], +m[5], +m[6]);
    if (isNaN(d.getTime())) return FIXED.fallbackDeploy;
    if (Math.abs(now.getTime() - d.getTime()) < 10000) return FIXED.fallbackDeploy;
    return d;
  }
  var deploy = deployDate();
  var release = deploy.getUTCFullYear() + "." + pad2(deploy.getUTCMonth() + 1); // e.g. 2026.11

  // "Nov 28 2026 - 00:05:25 +0000"
  var buildStamp = MON[deploy.getUTCMonth()] + " " + pad2(deploy.getUTCDate()) + " " +
    deploy.getUTCFullYear() + " - " + pad2(deploy.getUTCHours()) + ":" +
    pad2(deploy.getUTCMinutes()) + ":" + pad2(deploy.getUTCSeconds()) + " +0000";

  // "2026-11-28T06:16:26 UTC"
  var rtc = now.toISOString().slice(0, 19) + " UTC";

  // Time zone abbreviation from the browser ("EST"), or its offset ("GMT-5").
  function zoneName() {
    try {
      var parts = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(now);
      for (var i = 0; i < parts.length; i++) if (parts[i].type === "timeZoneName") return parts[i].value;
    } catch (e) {}
    var off = -now.getTimezoneOffset();
    return "GMT" + (off < 0 ? "-" : "+") + Math.floor(Math.abs(off) / 60) +
      (Math.abs(off) % 60 ? ":" + pad2(Math.abs(off) % 60) : "");
  }
  // "Sat Nov 28 01:16 EST 2026"
  var localStamp = DAY[now.getDay()] + " " + MON[now.getMonth()] + " " + pad2(now.getDate()) + " " +
    pad2(now.getHours()) + ":" + pad2(now.getMinutes()) + " " + zoneName() + " " + now.getFullYear();

  var BANNER =
    "    _    _    ____   ___  _   _\n" +
    "   / \\  / \\  |  _ \\ / _ \\| \\ | |\n" +
    "  / _ \\/ _ \\ | |_) | | | |  \\| |\n" +
    " / ___ \\ ___\\|  _ <| |_| | |\\  |\n" +
    "/_/   \\_\\   \\|_| \\_\\\\___/|_| \\_|   S N I D E R";

  function kernel(ts, msg) { return addLine([["[" + ts + "] ", "ts"], msg]); }

  // ---- stage 0: build + flash on the dev machine (0.0–~0.95s) ----
  // Prompt appears at once, a short human pause, the command is typed, then
  // "Enter" and the board's console output starts. Stage times inside
  // board() are relative to that moment.
  var host = addLine(FIXED.hostPrompt);
  at(150, function () {
    type(host, FIXED.hostPrompt, FIXED.flashCmd, TYPE_MS, function () {
      at(250, function () { blank(); board(); });
    });
  });

  function board() {
    // ---- stage 1: U-Boot (0.0–1.0s) ----
    at(0, function () {
      addLine("U-Boot " + release + "-aaron (" + buildStamp + ")");
    });
    at(150, function () {
      addLine("Model:  " + FIXED.board);
      addLine("DRAM:   " + FIXED.ram);
    });
    at(300, function () {
      addLine("MMC:    " + FIXED.mmc);
    });
    var countdown;
    at(400, function () { countdown = addLine("Hit any key to stop autoboot:  2"); });
    at(700, function () { countdown.textContent = "Hit any key to stop autoboot:  1"; });
    at(1000, function () { countdown.textContent = "Hit any key to stop autoboot:  0"; });

    // ---- stage 2: flash the update image (1.0–2.5s) ----
    at(1050, function () {
      blank();
      addLine("Update image found: aaronos-" + release + ".img (" + FIXED.imageSize + ")");
    });
    // Uneven 9..22% steps (as before), spread evenly over a fixed window so the
    // bar always lands on time.
    var BAR_CELLS = 24, BAR_START = 1150, BAR_END = 2150;
    var steps = [0];
    while (steps[steps.length - 1] < 100) {
      steps.push(Math.min(100, steps[steps.length - 1] + Math.floor(Math.random() * 14) + 9));
    }
    var bar;
    function drawBar(pct) {
      var filled = Math.round((pct / 100) * BAR_CELLS), cells = "";
      for (var k = 0; k < BAR_CELLS; k++) cells += (k < filled ? "\u2588" : "\u2591");
      bar.textContent = "Writing " + FIXED.mmc + "  [" + cells + "] " + ("  " + pct).slice(-3) + "%";
    }
    steps.forEach(function (pct, i) {
      at(BAR_START + Math.round(i * (BAR_END - BAR_START) / (steps.length - 1)), function () {
        if (!bar) bar = addLine("");
        drawBar(pct);
      });
    });
    var verify;
    at(2200, function () { verify = addLine("Verifying ................................. "); });
    at(2400, function () { verify.appendChild(okSpan()); });
    at(2500, function () { addLine("Starting kernel ..."); });

    function okSpan() {
      var s = document.createElement("span");
      s.className = "ok";
      s.textContent = "OK";
      return s;
    }

    // ---- stage 3: kernel + init (2.6–3.1s) ----
    at(2600, function () {
      blank();
      kernel("    0.000000", "Booting Linux on physical CPU 0x0");
      kernel("    0.000000", "Linux version " + FIXED.kernel + " #1 SMP PREEMPT");
    });
    at(2750, function () {
      kernel("    0.873114", "EXT4-fs (mmcblk0p2): mounted filesystem");
      kernel("    0.912502", "rtc0: system clock set to " + rtc);
    });
    at(2850, function () { kernel("    0.940117", "Run /sbin/init as init process"); });
    at(2975, function () { addLine(["Starting syslogd: ", ["OK", "ok"]]); });
    at(3075, function () { addLine(["Starting network: ", ["OK", "ok"]]); });

    // ---- stage 4: banner (3.15–3.9s, held) ----
    at(3150, function () {
      blank();
      addLine(BANNER, "banner");
      addLine("AaronOS " + release + " (" + FIXED.codename + ")  " + FIXED.tty + "  " + localStamp);
    });

    // ---- stage 5: man aaron (3.9–4.5s) ----
    at(3900, function () {
      blank();
      type(addLine(""), "aaron@portfolio:~$ ", "man aaron", TYPE_MS, function () { at(330, finish); });
    });
  } // end board()

  at(BOOT_CAP_MS, finish); // hard cap
})();
