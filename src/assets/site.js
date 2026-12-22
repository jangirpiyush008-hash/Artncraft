// Art & Craft — progressive enhancement only. Every page works without this file.
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  // ---- Mobile navigation ----
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    nav.setAttribute("data-open", "false");
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.setAttribute("data-open", String(open));
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  // ---- Cookie consent (Google Consent Mode). Analytics storage stays denied until Accept.
  var banner = document.getElementById("consent");
  if (banner) {
    var stored = null;
    try { stored = localStorage.getItem("ac-consent"); } catch (e) {}
    if (stored !== "granted" && stored !== "denied") banner.hidden = false;
    banner.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-consent]");
      if (!btn) return;
      var choice = btn.getAttribute("data-consent");
      try { localStorage.setItem("ac-consent", choice); } catch (err) {}
      if (typeof window.gtag === "function") window.gtag("consent", "update", { analytics_storage: choice });
      banner.hidden = true;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-cookie-settings]"), function (b) {
      b.addEventListener("click", function () { banner.hidden = false; banner.querySelector("[data-consent]").focus(); });
    });
  }

  // ---- Homepage article accordion: one panel open at a time ----
  // Native <details> handles keyboard (Enter/Space) and screen readers. This adds:
  // closing other panels when one opens (for browsers without <details name>),
  // Escape to close, and keeping the opened card in view.
  var expanders = Array.prototype.slice.call(document.querySelectorAll("details.expander"));
  expanders.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (!d.open) return;
      expanders.forEach(function (other) { if (other !== d && other.open) other.open = false; });
      var card = d.closest(".card");
      if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start" });
    });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && d.open) {
        d.open = false;
        d.querySelector("summary").focus();
      }
    });
  });

  // ---- Site search (runs entirely in the browser) ----
  var form = document.querySelector("[data-search-form]");
  if (form) {
    var input = form.querySelector("input[type=search]");
    var status = document.getElementById("search-status");
    var list = document.getElementById("search-results");
    var index = null;

    var norm = function (s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
    var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

    var render = function (q) {
      var terms = norm(q).split(/\s+/).filter(function (t) { return t.length > 1; });
      list.innerHTML = "";
      if (!terms.length) { status.textContent = "Type a word such as watercolor, clay or cards."; return; }
      var results = index.map(function (item) {
        var score = 0;
        var title = norm(item.title), cat = norm(item.category), desc = norm(item.description), body = norm(item.text);
        for (var i = 0; i < terms.length; i++) {
          var t = terms[i], hit = false;
          if (title.indexOf(t) > -1) { score += 10; hit = true; }
          if (cat.indexOf(t) > -1) { score += 5; hit = true; }
          if (desc.indexOf(t) > -1) { score += 4; hit = true; }
          if (body.indexOf(t) > -1) { score += 1; hit = true; }
          if (!hit) return null; // every term must match somewhere
        }
        return { item: item, score: score };
      }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });

      status.textContent = results.length
        ? results.length + (results.length === 1 ? " result" : " results") + " for \u201c" + q + "\u201d"
        : "No results for \u201c" + q + "\u201d. Try a broader word, or browse all Creative Ideas.";
      results.forEach(function (r) {
        var li = document.createElement("li");
        li.innerHTML = '<p class="kicker">' + esc(r.item.category) + '</p><h2><a href="' + esc(r.item.url) + '">' + esc(r.item.title) + "</a></h2><p>" + esc(r.item.description) + "</p>";
        list.appendChild(li);
      });
    };

    var run = function (q) {
      if (index) { render(q); return; }
      status.textContent = "Loading\u2026";
      fetch("/search-index.json", { credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (data) { index = data; render(q); })
        .catch(function () { status.textContent = "Search is unavailable right now. Please browse Creative Ideas instead."; });
    };

    var params = new URLSearchParams(window.location.search);
    var initial = (params.get("q") || "").slice(0, 100);
    if (initial) { input.value = initial; run(initial); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim().slice(0, 100);
      var url = new URL(window.location.href);
      if (q) url.searchParams.set("q", q); else url.searchParams.delete("q");
      window.history.replaceState(null, "", url);
      run(q);
    });
  }
})();
