(function () {
  'use strict';

  // Sticky header shadow on scroll
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('scrolled', window.scrollY > 10);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Mobile nav drawer
  var btnOpen = document.querySelector('.btn-menu');
  var mobileNav = document.getElementById('mobile-nav');
  var btnClose = mobileNav ? mobileNav.querySelector('.mobile-nav-close button') : null;
  var overlay = mobileNav ? mobileNav.querySelector('.mobile-nav-overlay') : null;

  function openMenu() {
    if (!mobileNav) return;
    mobileNav.classList.add('open');
    mobileNav.setAttribute('aria-hidden', 'false');
    btnOpen.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    if (btnClose) btnClose.focus();
  }

  function closeMenu() {
    if (!mobileNav) return;
    mobileNav.classList.remove('open');
    mobileNav.setAttribute('aria-hidden', 'true');
    btnOpen.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    btnOpen.focus();
  }

  if (btnOpen) btnOpen.addEventListener('click', openMenu);
  if (btnClose) btnClose.addEventListener('click', closeMenu);
  if (overlay) overlay.addEventListener('click', closeMenu);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mobileNav && mobileNav.classList.contains('open')) {
      closeMenu();
    }
  });

  // Close mobile nav on link click
  if (mobileNav) {
    mobileNav.querySelectorAll('.mobile-nav-links a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });
  }

  // Category tabs (Shop by Category)
  var categoryTabs = document.querySelectorAll('.category-tab');
  var categoryPanels = document.querySelectorAll('.category-grid-wrapper .category-grid');

  categoryTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.getAttribute('data-cat');

      categoryTabs.forEach(function (t) {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      categoryPanels.forEach(function (panel) {
        if (panel.id === 'cat-' + target) {
          panel.hidden = false;
          triggerRevealIn(panel);
        } else {
          panel.hidden = true;
        }
      });
    });
  });

  // Fresh Fits filter tabs
  var fitsTabs = document.querySelectorAll('.fits-tab');
  var fitsGrid = document.getElementById('fits-grid');
  var productCards = fitsGrid ? fitsGrid.querySelectorAll('.product-card') : [];

  fitsTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var filter = tab.getAttribute('data-filter');

      fitsTabs.forEach(function (t) {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      productCards.forEach(function (card) {
        if (filter === 'all') {
          card.hidden = false;
        } else {
          var categories = card.getAttribute('data-category') || '';
          card.hidden = categories.indexOf(filter) === -1;
        }
      });
    });
  });

  // Scroll reveal (IntersectionObserver)
  function triggerRevealIn(container) {
    container.querySelectorAll('.reveal:not(.visible)').forEach(function (el) {
      el.classList.add('visible');
    });
  }

  var revealElements = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealElements.forEach(function (el) {
      el.classList.add('visible');
    });
  }

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var targetId = link.getAttribute('href');
      if (targetId === '#') return;
      var target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        var headerOffset = header ? header.offsetHeight : 0;
        var top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
    });
  });

  /* ----------------------------------------
     Quick Add — wires every .product-card on the site to the
     same localStorage cart that cart.js / checkout.js read.
     ---------------------------------------- */

  var CART_KEY = 'vasthram.cart.v1';

  function slugify(s) {
    return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function parsePrice(s) {
    return parseInt(String(s || '').replace(/[^\d]/g, ''), 10) || 0;
  }

  function readProductFromCard(card) {
    if (!card) return null;
    var nameEl  = card.querySelector('.product-card-name');
    var priceEl = card.querySelector('.product-card-price');
    var fabEl   = card.querySelector('.product-card-fabric');
    var imgEl   = card.querySelector('img');
    var name    = (nameEl ? nameEl.textContent : '').trim();
    var price   = parsePrice(priceEl ? priceEl.textContent : '');
    if (!name || !price) return null;
    return {
      id: 'pc-' + slugify(name),
      name: name,
      fabric: (fabEl ? fabEl.textContent : '').trim() || 'Handloom Saree',
      occasion: 'Everyday Elegance',
      image: imgEl ? imgEl.getAttribute('src') : '',
      price: price,
      color: 'Natural',
      colorKey: 'sand',
      size: 'free-size'
    };
  }

  function loadCart() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      if (!raw) return { items: [], promo: null };
      var p = JSON.parse(raw);
      return { items: Array.isArray(p.items) ? p.items : [], promo: p.promo || null };
    } catch (e) { return { items: [], promo: null }; }
  }

  function saveCart(state) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function addProduct(product) {
    var state = loadCart();
    var hit = -1;
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      if (it.id === product.id && it.colorKey === product.colorKey && it.size === product.size) {
        hit = i; break;
      }
    }
    if (hit >= 0) {
      state.items[hit].quantity = (state.items[hit].quantity || 1) + 1;
    } else {
      var fresh = {}; for (var k in product) fresh[k] = product[k]; fresh.quantity = 1;
      state.items.push(fresh);
    }
    saveCart(state);
    if (window.VasthramComponents && window.VasthramComponents.refreshCartBadge) {
      window.VasthramComponents.refreshCartBadge();
    }
  }

  /* Lightweight toast */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'cart-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2400);
  }

  /* Delegated click — Quick Add buttons across the site */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.product-card-quick, [data-card-add]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var card = btn.closest('.product-card');
    var product = readProductFromCard(card);
    if (!product) return;
    addProduct(product);
    toast('Added “' + product.name + '” to your basket');
  });
})();
