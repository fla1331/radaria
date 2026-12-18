/* RadarIA — comportamento do site (sem framework, sem rastreadores).
   Menu, busca/filtros, links de afiliado, voltar ao topo,
   consentimento de cookies e carregamento opcional (Analytics/
   AdSense) somente após consentimento. */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Links de afiliado (arquivo central affiliates.js) ---------- */
  var affiliates = window.RADARIA_AFFILIATES || {};
  $$("[data-affiliate]").forEach(function (a) {
    var url = affiliates[a.getAttribute("data-affiliate")];
    if (url) a.setAttribute("href", url);
    a.setAttribute("rel", "sponsored nofollow noopener");
    a.setAttribute("target", "_blank");
  });

  /* ---------- Menu mobile ---------- */
  var toggle = $(".menu-toggle"), nav = $(".primary-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    $$("a", nav).forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- Carrossel (páginas antigas EN/ES) ---------- */
  var slides = $$(".slide"), current = 0, timer = null;
  function showSlide(i) {
    if (!slides.length) return;
    current = (i + slides.length) % slides.length;
    slides.forEach(function (s, n) { s.classList.toggle("active", n === current); });
  }
  var nextBtn = $('[data-slide="next"]'), prevBtn = $('[data-slide="prev"]');
  if (nextBtn) nextBtn.addEventListener("click", function () { showSlide(current + 1); });
  if (prevBtn) prevBtn.addEventListener("click", function () { showSlide(current - 1); });
  if (slides.length > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var start = function () { timer = setInterval(function () { showSlide(current + 1); }, 6500); };
    start();
    var shell = $(".carousel-shell");
    if (shell) {
      shell.addEventListener("mouseenter", function () { clearInterval(timer); });
      shell.addEventListener("mouseleave", start);
    }
  }

  /* ---------- Busca e filtros de ferramentas ---------- */
  var cards = $$("[data-search-card]"), search = $("#tool-search"),
      chips = $$("[data-filter]"), empty = $(".empty-state"), active = "all";
  function normalize(t) {
    return (t || "").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function filter() {
    var q = normalize(search ? search.value.trim() : ""), shown = 0;
    cards.forEach(function (c) {
      var match = (active === "all" || c.dataset.category === active) &&
                  (!q || normalize(c.dataset.searchCard).indexOf(q) !== -1);
      c.hidden = !match;
      if (match) shown++;
    });
    if (empty) empty.style.display = shown ? "none" : "block";
    var count = $("#results-count");
    if (count) count.textContent = shown + (shown === 1 ? " ferramenta encontrada" : " ferramentas encontradas");
  }
  if (search) {
    search.addEventListener("input", filter);
    var qParam = new URLSearchParams(window.location.search).get("q");
    if (qParam) search.value = qParam;
  }
  chips.forEach(function (b) {
    b.addEventListener("click", function () {
      active = b.dataset.filter;
      chips.forEach(function (x) {
        x.classList.toggle("active", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      filter();
    });
  });
  if (cards.length) filter();

  /* ---------- Botão voltar ao topo (só ícone, à direita) ---------- */
  var toTop = $(".back-to-top");
  if (!toTop) {
    toTop = document.createElement("button");
    toTop.className = "back-to-top";
    toTop.type = "button";
    toTop.setAttribute("aria-label", "Voltar ao topo");
    toTop.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
    document.body.appendChild(toTop);
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      toTop.classList.toggle("show", window.scrollY > 600);
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", function () {
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });

  /* ---------- Reveal suave ---------- */
  if ("IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- Consentimento de cookies ----------
     Aceitar e recusar têm o mesmo destaque. Nenhum script de
     terceiros carrega sem consentimento: Analytics só com
     "analytics", AdSense só com "ads" (IDs em config.js). */
  var KEY = "radaria-consent";
  var banner = $(".cookie-banner"), modal = $(".cookie-modal");
  var prefs = null;
  try { prefs = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { prefs = null; }

  function loadOptionalScripts(p) {
    var cfg = window.RADARIA_CONFIG || {};
    if (p.analytics && cfg.gaMeasurementId && !window.__radariaGA) {
      window.__radariaGA = true;
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.gaMeasurementId);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", cfg.gaMeasurementId, { anonymize_ip: true });
    }
    if (p.ads && cfg.adsenseClientId && !window.__radariaAds) {
      window.__radariaAds = true;
      var a = document.createElement("script");
      a.async = true;
      a.crossOrigin = "anonymous";
      a.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
              encodeURIComponent(cfg.adsenseClientId);
      document.head.appendChild(a);
    }
  }
  function closeAll() {
    if (banner) banner.classList.remove("show");
    if (modal) modal.classList.remove("show");
  }
  function save(p) {
    prefs = {
      essential: true,
      analytics: !!p.analytics,
      ads: !!p.ads,
      updated: new Date().toISOString()
    };
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) {}
    closeAll();
    loadOptionalScripts(prefs);
    document.dispatchEvent(new CustomEvent("radaria:consent", { detail: prefs }));
  }
  function openSettings() {
    if (!modal) return;
    var ca = $("#consent-analytics"), cd = $("#consent-ads");
    if (ca) ca.checked = !!(prefs && prefs.analytics);
    if (cd) cd.checked = !!(prefs && prefs.ads);
    modal.classList.add("show");
    var first = $(".cookie-dialog-actions .save", modal) || $("button", modal);
    if (first) first.focus();
  }
  if (banner && !prefs) {
    setTimeout(function () { banner.classList.add("show"); }, 500);
  }
  if (prefs) loadOptionalScripts(prefs);
  $$("[data-consent-accept]").forEach(function (b) {
    b.addEventListener("click", function () { save({ analytics: true, ads: true }); });
  });
  $$("[data-consent-reject]").forEach(function (b) {
    b.addEventListener("click", function () { save({ analytics: false, ads: false }); });
  });
  $$("[data-consent-settings]").forEach(function (b) {
    b.addEventListener("click", openSettings);
  });
  $$("[data-consent-save]").forEach(function (b) {
    b.addEventListener("click", function () {
      save({
        analytics: !!($("#consent-analytics") && $("#consent-analytics").checked),
        ads: !!($("#consent-ads") && $("#consent-ads").checked)
      });
    });
  });
  $$("[data-consent-close]").forEach(function (b) {
    b.addEventListener("click", closeAll);
  });
  $$("[data-open-consent]").forEach(function (b) {
    b.addEventListener("click", function (ev) {
      ev.preventDefault();
      if (modal) openSettings();
      else if (banner) banner.classList.add("show");
    });
  });
  if (modal) {
    modal.addEventListener("click", function (ev) { if (ev.target === modal) closeAll(); });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeAll();
    });
  }
  window.RadarIAConsent = {
    get: function () { return prefs; },
    open: openSettings
  };
})();
