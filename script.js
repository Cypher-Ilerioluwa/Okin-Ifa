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

  /* Footer year */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
