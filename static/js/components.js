/* ============================================================
   Vasthram — Shared Component Loader
   Nav + footer HTML is now embedded directly in every page, so
   this file only handles JS initialisation (drawer, dropdowns,
   cart badge, etc.).  The fetch path is kept as a fallback for
   any page that still uses the old empty-placeholder pattern.
   ============================================================ */

(function () {
  'use strict';

  var NAV_URL = 'components/navigation.html';
  var FOOTER_URL = 'components/footer.html';

  var CART_STORAGE_KEY = 'vasthram.cart.v1';

  // ----------------------------------------
  // Inject — skip if content already embedded
  // ----------------------------------------

  function injectInto(placeholderId, url) {
    var holder = document.getElementById(placeholderId);
    if (!holder) return Promise.resolve(false);

    // Content already baked into the page — skip fetch entirely.
    // Detect by checking for real structural elements (not comments).
    if (holder.querySelector('.site-header, .announcement-bar, .site-footer, footer')) {
      return Promise.resolve(true);
    }

    // Fallback fetch for any page that still has an empty placeholder.
    return fetch(url, { credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
        return res.text();
      })
      .then(function (html) {
        holder.innerHTML = html;
        return true;
      })
      .catch(function (err) {
        console.warn('[components] Could not load ' + url + ': ' + err.message);
        return false;
      });
  }

  // ----------------------------------------
  // Post-injection: header + mobile drawer
  // ----------------------------------------

  function initHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    var onScroll = function () {
      header.classList.toggle('scrolled', window.scrollY > 10);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initMobileNav() {
    var btnOpen = document.querySelector('.btn-menu');
    var mobileNav = document.getElementById('mobile-nav');
    if (!btnOpen || !mobileNav) return;

    var btnClose = mobileNav.querySelector('.mobile-nav-close-btn');
    var overlay = mobileNav.querySelector('.mobile-nav-overlay');

    function openMenu() {
      mobileNav.classList.add('open');
      mobileNav.setAttribute('aria-hidden', 'false');
      btnOpen.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (btnClose) btnClose.focus();
    }

    function closeMenu() {
      mobileNav.classList.remove('open');
      mobileNav.setAttribute('aria-hidden', 'true');
      btnOpen.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      btnOpen.focus();
    }

    btnOpen.addEventListener('click', openMenu);
    if (btnClose) btnClose.addEventListener('click', closeMenu);
    if (overlay) overlay.addEventListener('click', closeMenu);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) closeMenu();
    });

    mobileNav.querySelectorAll('.mobile-nav-links a, .mobile-nav-sub a, .mobile-nav-utility-link, .mobile-nav-brand').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });
  }

  // ----------------------------------------
  // Smooth scroll for injected anchor links
  // (event-delegated, so it covers nav + footer)
  // ----------------------------------------

  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link) return;
      var href = link.getAttribute('href');
      if (!href || href === '#') return;
      var target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      var header = document.querySelector('.site-header');
      var offset = header ? header.offsetHeight : 0;
      var top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  }

  // ----------------------------------------
  // Active-link highlight + cart badge
  // ----------------------------------------

  function markActivePage() {
    var path = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('[data-nav-link]').forEach(function (a) {
      if (a.getAttribute('data-nav-link') === path) {
        a.setAttribute('aria-current', 'page');
        a.classList.add('is-active');
      }
    });

    // Cart icon: highlight when on cart page
    if (path === 'cart.html') {
      var cart = document.querySelector('.cart-count');
      if (cart) cart.setAttribute('aria-current', 'page');
    }
  }

  function refreshCartBadge() {
    var badge = document.querySelector('[data-cart-badge]');
    if (!badge) return;
    var count = 0;
    try {
      var raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items)) {
          count = parsed.items.reduce(function (n, it) { return n + (it.quantity || 0); }, 0);
        }
      }
    } catch (err) { /* silent */ }
    badge.textContent = String(count);
    badge.style.display = count > 0 ? '' : 'none';
  }

  // ----------------------------------------
  // Newsletter (soft confirmation)
  // ----------------------------------------

  function initNewsletter() {
    document.querySelectorAll('.newsletter-form').forEach(function (form) {
      if (form.dataset.bound === '1') return;
      form.dataset.bound = '1';
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = form.querySelector('input[type="email"]');
        if (input && input.checkValidity()) {
          input.value = '';
          var btn = form.querySelector('button[type="submit"]');
          if (btn) {
            var old = btn.textContent;
            btn.textContent = 'Thank you';
            btn.disabled = true;
            window.setTimeout(function () {
              btn.textContent = old;
              btn.disabled = false;
            }, 2200);
          }
        }
      });
    });
  }

  // ----------------------------------------
  // Desktop dropdowns (Shop Sarees / Collections / Shop by Fabric / Account)
  // ----------------------------------------

  function initDropdowns() {
    var dropdowns = document.querySelectorAll('[data-nav-dropdown]');
    if (!dropdowns.length) return;

    function closeAll(except) {
      dropdowns.forEach(function (d) {
        if (d === except) return;
        var trigger = d.querySelector('.nav-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      });
    }

    dropdowns.forEach(function (item) {
      var trigger = item.querySelector('.nav-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var open = trigger.getAttribute('aria-expanded') === 'true';
        closeAll(item);
        trigger.setAttribute('aria-expanded', open ? 'false' : 'true');
      });

      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          trigger.setAttribute('aria-expanded', 'false');
          trigger.focus();
        }
      });
    });

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-nav-dropdown]')) return;
      closeAll(null);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll(null);
    });
  }

  // ----------------------------------------
  // Mobile drawer accordion (Shop Sarees +, Collections +, ...)
  // ----------------------------------------

  function initMobileAccordion() {
    document.querySelectorAll('[data-mobile-accordion]').forEach(function (group) {
      var toggle = group.querySelector('.mobile-nav-toggle');
      var sub = group.querySelector('.mobile-nav-sub');
      if (!toggle || !sub) return;

      toggle.addEventListener('click', function () {
        var open = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
        if (open) {
          sub.hidden = true;
        } else {
          sub.hidden = false;
        }
      });
    });
  }

  // ----------------------------------------
  // Search overlay
  // ----------------------------------------

  function initSearchOverlay() {
    var overlay = document.querySelector('[data-search-overlay]');
    var openBtn = document.querySelector('[data-search-open]');
    var input   = document.querySelector('[data-search-input]');
    var closers = document.querySelectorAll('[data-search-close]');
    if (!overlay || !openBtn) return;

    function open() {
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      window.setTimeout(function () { if (input) input.focus(); }, 60);
    }
    function close() {
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      openBtn.focus();
    }

    openBtn.addEventListener('click', open);
    closers.forEach(function (el) { el.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.getAttribute('aria-hidden') === 'false') close();
    });
  }

  // ----------------------------------------
  // Reveal observe for any .reveal inside injected content
  // ----------------------------------------

  function initRevealForInjected(scope) {
    if (!scope) return;
    var els = scope.querySelectorAll('.reveal:not(.visible)');
    if (els.length === 0) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  // ----------------------------------------
  // Orchestrate
  // ----------------------------------------

  function start() {
    var tasks = [];
    if (document.getElementById('navbar-placeholder'))  tasks.push(injectInto('navbar-placeholder', NAV_URL));
    if (document.getElementById('footer-placeholder'))  tasks.push(injectInto('footer-placeholder', FOOTER_URL));

    Promise.all(tasks).then(function () {
      initHeader();
      initMobileNav();
      initSmoothScroll();
      initDropdowns();
      initMobileAccordion();
      initSearchOverlay();
      markActivePage();
      refreshCartBadge();
      initNewsletter();
      initRevealForInjected(document.getElementById('navbar-placeholder'));
      initRevealForInjected(document.getElementById('footer-placeholder'));

      // Let other scripts (cart.js, etc.) react to component load if they wish.
      document.dispatchEvent(new CustomEvent('components:loaded'));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  // Expose a small helper so other scripts can request a badge refresh
  // after they mutate the cart in storage.
  window.VasthramComponents = {
    refreshCartBadge: refreshCartBadge
  };
})();
