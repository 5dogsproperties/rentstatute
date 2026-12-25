/* Shared behavior. Does not change page copy. */
(function () {
  function markCiteLinks() {
    document.querySelectorAll("a").forEach(function (a) {
      if (a.classList.contains("brand")) return;
      var t = (a.textContent || "").replace(/\s+/g, " ").trim();
      if (t.length <= 42 && /^(?:\d+\s+O\.S\.|§\s*\d|\d+\s+U\.S\.C\.|\d+\s+CFR\b)/.test(t)) a.classList.add("cite-link");
    });
  }
  if (window.requestIdleCallback) requestIdleCallback(markCiteLinks, { timeout: 1800 });
  else setTimeout(markCiteLinks, 1);
  var tocLinks = document.querySelectorAll(".toc a[href^='#']");
  if (tocLinks.length) {
    var markToc = function () {
      var y = window.scrollY + 120;
      var current = tocLinks[0];
      tocLinks.forEach(function (a) {
        var id = a.getAttribute("href").slice(1);
        var el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top + window.scrollY <= y) current = a;
      });
      tocLinks.forEach(function (a) {
        if (a === current) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    var tocTick = 0;
    window.addEventListener("scroll", function () {
      if (tocTick) return;
      tocTick = requestAnimationFrame(function () {
        tocTick = 0;
        markToc();
      });
    }, { passive: true });
    if (window.requestIdleCallback) requestIdleCallback(markToc, { timeout: 1200 });
    else setTimeout(markToc, 1);
  }
  document.querySelectorAll(".badge-date").forEach(function (el) {
    var prev = el.previousSibling;
    if (prev && prev.nodeType === 3) prev.textContent = prev.textContent.replace(/\s+$/, "\u00a0");
  });
  function mobileMenus() {
    return document.querySelectorAll("details.mob-menu, details#jumpd");
  }
  var menuLocked = false;
  var menuSavedY = 0;
  var menuHash = "";
  var pendingLock = null;
  var menuPrevMargin = "";
  function jumpVisible(jump) {
    return jump && getComputedStyle(jump).display !== "none";
  }
  function measureLock() {
    var mast = document.querySelector(".mast");
    var jump = document.querySelector(".jump");
    pendingLock = {
      mastTop: mast ? Math.max(0, mast.getBoundingClientRect().top) : 0,
      mastH: mast ? mast.getBoundingClientRect().height : 0,
      jumpTop: jumpVisible(jump) ? Math.max(0, jump.getBoundingClientRect().top, mast ? mast.getBoundingClientRect().bottom : 0) : 0,
      jumpH: jumpVisible(jump) ? jump.getBoundingClientRect().height : 0
    };
  }
  function pinBar(el, top) {
    if (!el || getComputedStyle(el).display === "none") return;
    el.style.position = "fixed";
    el.style.top = top + "px";
    el.style.left = "0";
    el.style.right = "0";
    el.style.width = "100%";
  }
  function unpinBar(el) {
    if (!el) return;
    el.style.position = "";
    el.style.top = "";
    el.style.left = "";
    el.style.right = "";
    el.style.width = "";
  }
  function lockMenuScroll() {
    if (menuLocked) return;
    menuSavedY = window.scrollY || window.pageYOffset || 0;
    if (!pendingLock) measureLock();
    var lock = pendingLock;
    pendingLock = null;
    var root = document.documentElement;
    root.style.setProperty("--mast-lock-top", lock.mastTop + "px");
    root.style.setProperty("--mast-lock-h", lock.mastH + "px");
    root.style.setProperty("--jump-lock-top", lock.jumpTop + "px");
    root.style.setProperty("--jump-lock-h", lock.jumpH + "px");
    pinBar(document.querySelector(".mast"), lock.mastTop);
    pinBar(document.querySelector(".jump"), lock.jumpTop);
    var main = document.querySelector("main");
    if (main) {
      menuPrevMargin = main.style.marginTop;
      main.style.marginTop = (lock.mastH + lock.jumpH) + "px";
    }
    document.body.style.position = "fixed";
    document.body.style.top = -menuSavedY + "px";
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    root.classList.add("menu-open");
    document.body.classList.add("menu-open");
    menuLocked = true;
  }
  function unlockMenuScroll() {
    if (!menuLocked) return;
    var hash = menuHash;
    menuHash = "";
    unpinBar(document.querySelector(".mast"));
    unpinBar(document.querySelector(".jump"));
    var main = document.querySelector("main");
    if (main) main.style.marginTop = menuPrevMargin;
    var root = document.documentElement;
    root.style.removeProperty("--mast-lock-top");
    root.style.removeProperty("--mast-lock-h");
    root.style.removeProperty("--jump-lock-top");
    root.style.removeProperty("--jump-lock-h");
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    root.classList.remove("menu-open");
    document.body.classList.remove("menu-open");
    menuLocked = false;
    var root = document.documentElement;
    var prevBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, menuSavedY);
    if (hash) {
      var id = hash.replace(/^#/, "");
      var target = id && document.getElementById(id);
      if (target) target.scrollIntoView();
    }
    root.style.scrollBehavior = prevBehavior;
  }
  function syncMenuLock() {
    var open = false;
    mobileMenus().forEach(function (menu) {
      if (menu.open) open = true;
    });
    if (open) lockMenuScroll();
    else unlockMenuScroll();
  }
  function closeMobileMenus() {
    mobileMenus().forEach(function (menu) {
      menu.open = false;
    });
    syncMenuLock();
  }
  mobileMenus().forEach(function (menu) {
    menu.addEventListener("toggle", syncMenuLock);
  });
  document.addEventListener("pointerdown", function (e) {
    if (menuLocked) return;
    var t = e.target;
    if (t.closest && (t.closest("details.mob-menu summary") || t.closest("details#jumpd summary") || t.closest('button[aria-label="Menu"]'))) measureLock();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (menuLocked || (e.key !== "Enter" && e.key !== " ")) return;
    var t = e.target;
    if (t.closest && (t.closest("details.mob-menu summary") || t.closest("details#jumpd summary"))) measureLock();
  }, true);
  window.addEventListener("resize", closeMobileMenus);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a");
    if (!a || !menuLocked) return;
    var href = a.getAttribute("href") || "";
    if (href.charAt(0) === "#") menuHash = href;
    if (a.closest("details.mob-menu, details#jumpd")) closeMobileMenus();
  }, true);
  document.addEventListener("touchmove", function (e) {
    if (!menuLocked) return;
    var panel = openMenuPanel();
    var touch = e.touches && e.touches[0];
    if (panel && touch && pointInRect(touch.clientX, touch.clientY, panel.getBoundingClientRect())) return;
    e.preventDefault();
  }, { passive: false });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = document.querySelectorAll("details[open]");
    for (var i = 0; i < open.length; i++) {
      var d = open[i];
      var summary = d.querySelector("summary");
      var inside = d.contains(document.activeElement);
      d.open = false;
      if (inside && summary) summary.focus();
    }
    syncMenuLock();
  });

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", "G-ZR6F1B2NFM");

  function loadAnalytics() {
    if (window.__rsAnalytics) return;
    window.__rsAnalytics = true;
    var g = document.createElement("script");
    g.async = true;
    g.src = "https://www.googletagmanager.com/gtag/js?id=G-ZR6F1B2NFM";
    document.head.appendChild(g);
    var c = document.createElement("script");
    c.async = true;
    c.src = "https://gc.zgo.at/count.js";
    c.setAttribute("data-goatcounter", "https://5dogsproperties.goatcounter.com/count");
    document.body.appendChild(c);
  }

  function afterLoad(fn) {
    if (document.readyState === "complete") fn();
    else window.addEventListener("load", fn);
  }

  function scheduleAnalytics() {
    var started = false;
    function go() {
      if (started) return;
      started = true;
      loadAnalytics();
    }
    ["pointerdown", "keydown", "scroll", "touchstart"].forEach(function (ev) {
      window.addEventListener(ev, go, { once: true, passive: true });
    });
    afterLoad(function () {
      setTimeout(go, 6000);
    });
  }
  scheduleAnalytics();

  var menuPointer = null;
  function pointInRect(x, y, rect) {
    return rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }
  function openMenuPanel() {
    var panel = null;
    mobileMenus().forEach(function (menu) {
      if (!menu.open || panel) return;
      panel = menu.querySelector(".mob-menu-panel, nav") || menu;
    });
    return panel;
  }
  function outsideMenuTap(x, y) {
    var panel = openMenuPanel();
    if (pointInRect(x, y, panel && panel.getBoundingClientRect())) return false;
    var toggles = document.querySelectorAll("details.mob-menu summary, details#jumpd summary, button[aria-label='Menu']");
    for (var i = 0; i < toggles.length; i++) {
      if (pointInRect(x, y, toggles[i].getBoundingClientRect())) return false;
    }
    return true;
  }
  document.addEventListener("pointerdown", function (e) {
    if (!menuLocked) return;
    menuPointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      outside: outsideMenuTap(e.clientX, e.clientY)
    };
  });
  document.addEventListener("pointerup", function (e) {
    if (!menuPointer || e.pointerId !== menuPointer.id) return;
    var start = menuPointer;
    menuPointer = null;
    if (!menuLocked || !start.outside) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) return;
    if (outsideMenuTap(e.clientX, e.clientY)) closeMobileMenus();
  });
  document.addEventListener("pointercancel", function (e) {
    if (menuPointer && e.pointerId === menuPointer.id) menuPointer = null;
  });
  addEventListener("scroll", function () {
    if (menuLocked) return;
    var m = document.querySelector("details.mob-menu");
    if (m && m.open) m.open = false;
    syncMenuLock();
  }, { passive: true });

  var captchaStarted = false;
  function loadCaptcha() {
    if (captchaStarted) return;
    var form = document.getElementById("waitlist-form");
    if (!form) return;
    captchaStarted = true;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://web3forms.com/client/script.js";
    document.body.appendChild(s);
    if (!document.querySelector('script[src*="js.hcaptcha.com"]')) {
      var h = document.createElement("script");
      h.async = true;
      h.src = "https://js.hcaptcha.com/1/api.js";
      document.body.appendChild(h);
    }
  }
  window.rsLoadCaptcha = loadCaptcha;

  afterLoad(function () {
    var form = document.getElementById("waitlist-form");
    if (!form) return;
    form.addEventListener("focusin", loadCaptcha);
    form.addEventListener("pointerdown", loadCaptcha);
    if (!window.IntersectionObserver) {
      loadCaptcha();
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          loadCaptcha();
          io.disconnect();
          break;
        }
      }
    }, { rootMargin: "200px" });
    io.observe(form);
  });

  var fontCss = "/* Self-hosted Fraunces, Inter, and JetBrains Mono. Latin subset. font-display: optional. */\n@font-face {\n  font-family: \"Fraunces\";\n  font-style: italic;\n  font-weight: 500 700;\n  font-display: optional;\n  src: url(\"/assets/fonts/fraunces-italic-latin.woff2\") format(\"woff2\");\n  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;\n}\n@font-face {\n  font-family: \"Fraunces\";\n  font-style: normal;\n  font-weight: 500 700;\n  font-display: optional;\n  src: url(\"/assets/fonts/fraunces-latin.woff2\") format(\"woff2\");\n  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;\n}\n@font-face {\n  font-family: \"Inter\";\n  font-style: italic;\n  font-weight: 400 700;\n  font-display: optional;\n  src: url(\"/assets/fonts/inter-italic-latin.woff2\") format(\"woff2\");\n  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;\n}\n@font-face {\n  font-family: \"Inter\";\n  font-style: normal;\n  font-weight: 400 700;\n  font-display: optional;\n  src: url(\"/assets/fonts/inter-latin.woff2\") format(\"woff2\");\n  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;\n}\n@font-face {\n  font-family: \"JetBrains Mono\";\n  font-style: normal;\n  font-weight: 400 500;\n  font-display: optional;\n  src: url(\"/assets/fonts/jetbrains-mono-latin.woff2\") format(\"woff2\");\n  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;\n}\n";
  function loadFonts() {
    if (document.getElementById("rs-fonts")) return;
    var css = fontCss;
    if (document.getElementById("rs-critical")) {
      css = css.replace(/@font-face \{\n  font-family: "Fraunces";[\s\S]*?\}\n/g, "");
    }
    var s = document.createElement("style");
    s.id = "rs-fonts";
    s.appendChild(document.createTextNode(css));
    document.head.appendChild(s);
  }
  afterLoad(function () {
    if (window.requestIdleCallback) requestIdleCallback(loadFonts, { timeout: 2500 });
    else setTimeout(loadFonts, 1);
  });

})();
