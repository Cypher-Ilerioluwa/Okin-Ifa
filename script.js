// ============================================================
// OKIN IFA TEMPLE — shared behavior
// ============================================================
(function () {
  "use strict";

  /* Header: solid on scroll + mobile nav toggle */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");

  function onScroll() {
    if (header) {
      if (window.scrollY > 24) header.classList.add("is-scrolled");
      else header.classList.remove("is-scrolled");
    }
    var bar = document.querySelector(".scroll-progress");
    if (bar) {
      var h = document.documentElement;
      var scrolled = h.scrollTop || document.body.scrollTop;
      var height = (h.scrollHeight - h.clientHeight) || 1;
      bar.style.width = Math.min(100, (scrolled / height) * 100) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toggle && nav) {
    var backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop";
    document.body.appendChild(backdrop);
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
      backdrop.classList.toggle("is-open", !open);
      document.body.style.overflow = !open ? "hidden" : "";
    });
    backdrop.addEventListener("click", function () { if (toggle.getAttribute("aria-expanded") === "true") toggle.click(); });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860 && toggle.getAttribute("aria-expanded") === "true") toggle.click();
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        backdrop.classList.remove("is-open");
        document.body.style.overflow = "";
      });
    });
  }


  /* Page-load flag drives hero entrance animation */
  window.requestAnimationFrame(function () { document.documentElement.classList.add("is-loaded"); document.body.classList.add("is-loaded"); });

  /* Stagger siblings inside grids automatically */
  document.querySelectorAll(".odu-grid,.svc-grid,.cards-3,.commit-grid,.process-light,.topics,.offerings,.glossary,.fact-stack").forEach(function (grid) {
    Array.prototype.forEach.call(grid.children, function (child, i) {
      child.classList.add("reveal");
      child.style.setProperty("--d", Math.min(i * 0.06, 0.5) + "s");
    });
  });
  document.querySelectorAll(".section-head").forEach(function (h) { h.classList.add("reveal"); });

  /* Close mobile menu with Escape */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && toggle && toggle.getAttribute("aria-expanded") === "true") toggle.click();
  });


  /* Scroll-triggered reveals */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* Animated counters (numbers with data-count) */
  var counters = document.querySelectorAll("[data-count]");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (counters.length && "IntersectionObserver" in window) {
    var cIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = parseInt(el.getAttribute("data-count"), 10);
        var suffix = el.getAttribute("data-suffix") || "";
        cIo.unobserve(el);
        if (reduceMotion || isNaN(target)) {
          el.textContent = target + suffix;
          return;
        }
        var start = 0;
        var duration = 1400;
        var startTime = null;
        function step(ts) {
          if (!startTime) startTime = ts;
          var progress = Math.min((ts - startTime) / duration, 1);
          var eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(start + (target - start) * eased) + suffix;
          if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.3 });
    counters.forEach(function (el) { cIo.observe(el); });
  }

  /* Cursor ember glow — desktop pointer only */
  if (window.matchMedia("(hover:hover) and (pointer:fine)").matches && !reduceMotion) {
    var ember = document.createElement("div");
    ember.className = "cursor-ember";
    document.body.appendChild(ember);
    var emberActive = false;
    window.addEventListener("mousemove", function (e) {
      ember.style.left = e.clientX + "px";
      ember.style.top = e.clientY + "px";
      if (!emberActive) { ember.classList.add("is-active"); emberActive = true; }
    });
    document.addEventListener("mouseleave", function () { ember.classList.remove("is-active"); emberActive = false; });
  }

  /* FAQ accordion */
  document.querySelectorAll(".faq-q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq-item");
      var answer = item.querySelector(".faq-a");
      var isOpen = item.getAttribute("data-open") === "true";

      document.querySelectorAll(".faq-item").forEach(function (other) {
        if (other !== item) {
          other.setAttribute("data-open", "false");
          other.querySelector(".faq-a").style.maxHeight = null;
          other.querySelector(".faq-q").setAttribute("aria-expanded", "false");
        }
      });

      item.setAttribute("data-open", String(!isOpen));
      btn.setAttribute("aria-expanded", String(!isOpen));
      answer.style.maxHeight = !isOpen ? answer.scrollHeight + "px" : null;
    });
  });

  /* Contact / booking form: posts JSON to /api/consult. If delivery fails for any reason,
     the visitor is offered a pre-filled WhatsApp message so no request is lost. */
  var form = document.getElementById("consult-form");
  if (form) {
    var status = document.getElementById("form-status");
    var submitBtn = form.querySelector('button[type="submit"]');
    var WA = "2349165035248";

    var show = function (msg, kind) {
      status.textContent = msg;
      status.classList.remove("ok", "error");
      if (kind) status.classList.add(kind);
    };
    var label = function (id) {
      var el = form.querySelector("#" + id);
      return el && el.options ? el.options[el.selectedIndex].text : (el ? el.value : "");
    };
    var whatsappLink = function () {
      var t = "Hello, I would like to request a consultation.\n" +
        "Name: " + form.querySelector("#name").value.trim() + "\n" +
        "Phone: " + form.querySelector("#phone").value.trim() + "\n" +
        "Service: " + label("service") + "\n" +
        "Format: " + label("mode") + "\n" +
        "Location: " + label("location") +
        (form.querySelector("#message").value.trim() ? "\nNote: " + form.querySelector("#message").value.trim() : "");
      return "https://wa.me/" + WA + "?text=" + encodeURIComponent(t);
    };
    var showFallback = function () {
      status.classList.remove("ok");
      status.classList.add("error");
      status.textContent = "We couldn't send your request just now. Nothing has been lost. ";
      var a = document.createElement("a");
      a.href = whatsappLink();
      a.target = "_blank";
      a.rel = "noopener";
      a.className = "inline-link";
      a.textContent = "Send it on WhatsApp instead";
      status.appendChild(a);
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var valid = true;
      form.querySelectorAll("[required]").forEach(function (field) {
        var bad = !field.value.trim();
        field.style.borderColor = bad ? "#b34a35" : "";
        field.setAttribute("aria-invalid", bad ? "true" : "false");
        if (bad) valid = false;
      });
      var email = form.querySelector("#email");
      if (email.value.trim() && !email.checkValidity()) { valid = false; email.style.borderColor = "#b34a35"; }
      if (!valid) {
        show("Please complete the highlighted fields. Name and phone are required, and any email must be valid.", "error");
        var first = form.querySelector('[aria-invalid="true"], #email[style*="border-color"]');
        if (first) first.focus();
        return;
      }

      var payload = {};
      new FormData(form).forEach(function (v, k) { payload[k] = v; });

      submitBtn.disabled = true;
      show("Sending your request…");

      fetch("/api/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error("status " + res.status);
          return res.json();
        })
        .then(function (data) {
          if (!data.ok) throw new Error("rejected");
          var first = form.querySelector("#name").value.trim().split(" ")[0];
          show("Thank you, " + first + ". Your request has been received. Expect a reply from the temple within one to two days.", "ok");
          form.reset();
        })
        .catch(function () { showFallback(); })
        .then(function () { submitBtn.disabled = false; });
    });
  }

  /* ============================================================
     Hero motion: seal, glow, embers, split headline, parallax,
     magnetic buttons, and a header that tucks away on scroll down
     ============================================================ */
  var heroes = document.querySelectorAll(".hero, .page-hero");
  var fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;

  /* Headline: wrap each word so it can rise out of a mask */
  document.querySelectorAll(".hero h1, .page-hero h1").forEach(function (h1) {
    var idx = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.nodeValue.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            var outer = document.createElement("span");
            outer.className = "w";
            var inner = document.createElement("span");
            inner.style.setProperty("--i", idx++);
            inner.textContent = p;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) {
          walk(n);
        }
      });
    })(h1);
    h1.classList.add("is-split");
  });

  heroes.forEach(function (hero) {
    /* Seal for inner pages (home and 404 already have their own) */
    if (hero.classList.contains("page-hero") && !hero.querySelector(".hero-medallion, .notfound-seal")) {
      var seal = document.createElement("div");
      seal.className = "hero-medallion page-seal";
      seal.setAttribute("aria-hidden", "true");
      seal.innerHTML = '<div class="medallion-ring r1"><span class="bead"></span></div><div class="medallion-ring r2"><span class="bead"></span></div><div class="medallion-ring r3"></div><img src="/logo-480.webp" alt="" width="480" height="480">';
      hero.appendChild(seal);
    }
    var glow = document.createElement("div");
    glow.className = "hero-glow";
    glow.setAttribute("aria-hidden", "true");
    hero.insertBefore(glow, hero.firstChild);

    /* Parallax + magnetic buttons (mouse only) */
    if (fine && !reduceMotion) {
      var layers = hero.querySelectorAll(".hero-medallion");
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5;
        var ny = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach(function (l) {
          l.style.setProperty("--px", (-nx * 26).toFixed(1) + "px");
          l.style.setProperty("--py", (-ny * 20).toFixed(1) + "px");
        });
      });
      hero.addEventListener("pointerleave", function () {
        layers.forEach(function (l) { l.style.setProperty("--px", "0px"); l.style.setProperty("--py", "0px"); });
      });
      hero.querySelectorAll(".btn").forEach(function (b) {
        b.addEventListener("pointermove", function (e) {
          var r = b.getBoundingClientRect();
          b.style.setProperty("--mx", ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + "px");
          b.style.setProperty("--my", ((e.clientY - r.top - r.height / 2) * 0.2).toFixed(1) + "px");
        });
        b.addEventListener("pointerleave", function () { b.style.setProperty("--mx", "0px"); b.style.setProperty("--my", "0px"); });
      });
    }

    /* Rising embers: canvas, runs only while the hero is on screen */
    if (!reduceMotion) {
      var cv = document.createElement("canvas");
      cv.className = "hero-embers";
      cv.setAttribute("aria-hidden", "true");
      hero.insertBefore(cv, glow.nextSibling);
      var ctx = cv.getContext("2d");
      if (!ctx) return;
      var W = 0, H = 0, dpr = 1, parts = [], running = false, visible = false, last = 0;
      var size = function () {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = hero.clientWidth; H = hero.clientHeight;
        cv.width = W * dpr; cv.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = Math.round(Math.min(46, Math.max(14, W / 34)));
        while (parts.length < n) parts.push(spawn(true));
        parts.length = n;
      };
      var spawn = function (anywhere) {
        return { x: Math.random() * (W || 1), y: anywhere ? Math.random() * (H || 1) : (H || 1) + 10,
          r: 0.6 + Math.random() * 1.9, v: 12 + Math.random() * 34, a: 0.25 + Math.random() * 0.6,
          ph: Math.random() * 6.28, sw: 8 + Math.random() * 22, hue: Math.random() < 0.8 ? "240,204,120" : "134,201,162" };
      };
      var frame = function (t) {
        if (!running) return;
        var dt = Math.min((t - last) / 1000, 0.05); last = t;
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i];
          p.y -= p.v * dt; p.ph += dt * 1.4;
          var x = p.x + Math.sin(p.ph) * p.sw;
          var life = Math.max(0, Math.min(1, p.y / H));
          var alpha = p.a * Math.min(1, life * 3) * (0.65 + 0.35 * Math.sin(p.ph * 2));
          if (p.y < -10) { parts[i] = spawn(false); continue; }
          var g = ctx.createRadialGradient(x, p.y, 0, x, p.y, p.r * 4);
          g.addColorStop(0, "rgba(" + p.hue + "," + alpha.toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + p.hue + ",0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x, p.y, p.r * 4, 0, 6.2832); ctx.fill();
        }
        requestAnimationFrame(frame);
      };
      var sync = function () {
        var should = visible && !document.hidden;
        if (should && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
        else if (!should) running = false;
      };
      size();
      if ("ResizeObserver" in window) new ResizeObserver(size).observe(hero); else window.addEventListener("resize", size);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { visible = en[0].isIntersecting; sync(); }, { threshold: 0.01 }).observe(hero);
      } else { visible = true; sync(); }
      document.addEventListener("visibilitychange", sync);
    }
  });

  /* Smart header: hides while scrolling down, returns when scrolling up */
  if (header) {
    var lastY = window.scrollY;
    window.addEventListener("scroll", function () {
      var y = window.scrollY;
      var menuOpen = toggle && toggle.getAttribute("aria-expanded") === "true";
      if (menuOpen || y < 240) header.classList.remove("is-hidden");
      else if (y > lastY + 6) header.classList.add("is-hidden");
      else if (y < lastY - 6) header.classList.remove("is-hidden");
      lastY = y;
    }, { passive: true });
    header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
  }

  /* Footer year */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
