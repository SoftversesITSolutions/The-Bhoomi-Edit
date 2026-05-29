/* ============================================================
   Cart Page — Vasthram
   Vanilla JS. State is held in localStorage so the cart persists
   across pages. All DOM hooks use data-* attributes so a future
   backend can drop in without rewiring markup.
   ============================================================ */

(function () {
  'use strict';

  // ----------------------------------------
  // Constants & seed data
  // ----------------------------------------

  var STORAGE_KEY = 'vasthram.cart.v1';
  var FREE_SHIPPING_THRESHOLD = 2500;
  var FLAT_SHIPPING_FEE = 120;

  // Promo codes (frontend stub — backend will replace this).
  var PROMOS = {
    'VASTHRAM10': { type: 'percent', value: 10, label: 'VASTHRAM10 · 10% off' },
    'WELCOME200': { type: 'flat',    value: 200, label: 'WELCOME200 · ₹200 off' },
    'FREESHIP':   { type: 'shipping', value: 0,  label: 'FREESHIP · Free shipping' }
  };

  // Color name → swatch hex (warm earthy palette aligned with brand)
  var SWATCH_MAP = {
    'terracotta': '#b75a3a',
    'indigo':     '#3a4a73',
    'sage':       '#9bab8a',
    'ivory':      '#efe5d0',
    'maroon':     '#6c2230',
    'mustard':    '#cc9a3b',
    'jade':       '#5d8a76',
    'rose':       '#c98a8a',
    'charcoal':   '#3a3a3a',
    'sand':       '#d8c39a'
  };

  // Seed cart so the page demonstrates the full layout on first visit.
  var SEED_CART = [
    {
      id: 'vst-001',
      name: 'Terracotta Bloom',
      fabric: 'Handloom Cotton',
      occasion: 'Everyday Elegance',
      image: 'static/images/349eb3_ac26e866be3b4c0ca9e60033919aadd6~mv2.jpeg',
      price: 3400,
      color: 'Terracotta',
      colorKey: 'terracotta',
      size: 'free-size',
      quantity: 1
    },
    {
      id: 'vst-002',
      name: 'Indigo Whispers',
      fabric: 'Chanderi Silk',
      occasion: 'Festive Drapes',
      image: 'static/images/349eb3_4a8a8b5da85d45b58075faca240090bf~mv2.jpg',
      price: 5400,
      color: 'Indigo',
      colorKey: 'indigo',
      size: 'free-size',
      quantity: 1
    }
  ];

  // Suggestion product catalogue (for "You May Also Love" → add-to-cart)
  var SUGGESTION_LIBRARY = {
    'sg-001': {
      id: 'sg-001', name: 'Indigo Whispers', fabric: 'Chanderi Silk',
      occasion: 'Festive Drapes', price: 5400,
      color: 'Indigo', colorKey: 'indigo', size: 'free-size',
      image: 'static/images/349eb3_4a8a8b5da85d45b58075faca240090bf~mv2.jpg'
    },
    'sg-002': {
      id: 'sg-002', name: 'Terracotta Bloom', fabric: 'Handblock Cotton',
      occasion: 'Everyday Elegance', price: 3200,
      color: 'Terracotta', colorKey: 'terracotta', size: 'free-size',
      image: 'static/images/349eb3_ffc9f7f61e524c9b866440a1b60cc5c3~mv2.jpg'
    },
    'sg-003': {
      id: 'sg-003', name: 'Sage Reverie', fabric: 'Kanchipuram Silk',
      occasion: 'Wedding Sojourn', price: 7800,
      color: 'Sage', colorKey: 'sage', size: 'free-size',
      image: 'static/images/349eb3_7cc66c54d78f4225a49b450829a5486c~mv2.jpg.jpeg'
    },
    'sg-004': {
      id: 'sg-004', name: 'Ivory Verse', fabric: 'Handloom Cotton',
      occasion: 'Quiet Mornings', price: 2900,
      color: 'Ivory', colorKey: 'ivory', size: 'free-size',
      image: 'static/images/349eb3_4dc16e35890d413789acab81cf711438~mv2.jpg'
    }
  };

  // ----------------------------------------
  // State
  // ----------------------------------------

  var state = {
    items: [],
    promo: null // { code, type, value, label }
  };

  // ----------------------------------------
  // Storage helpers
  // ----------------------------------------

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.items = SEED_CART.slice();
        return;
      }
      var parsed = JSON.parse(raw);
      state.items = Array.isArray(parsed.items) ? parsed.items : [];
      state.promo = parsed.promo || null;
    } catch (err) {
      state.items = SEED_CART.slice();
      state.promo = null;
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        items: state.items,
        promo: state.promo
      }));
    } catch (err) {
      /* fail silently — storage might be disabled */
    }
  }

  // ----------------------------------------
  // Formatting
  // ----------------------------------------

  function formatINR(amount) {
    var n = Math.max(0, Math.round(amount));
    return n.toLocaleString('en-IN');
  }

  function swatchFor(colorKey) {
    if (!colorKey) return SWATCH_MAP['ivory'];
    return SWATCH_MAP[colorKey.toLowerCase()] || SWATCH_MAP['ivory'];
  }

  // ----------------------------------------
  // Calculations
  // ----------------------------------------

  function getSubtotal() {
    return state.items.reduce(function (sum, item) {
      return sum + (item.price * item.quantity);
    }, 0);
  }

  function getDiscount(subtotal) {
    if (!state.promo) return 0;
    if (state.promo.type === 'percent') {
      return Math.round(subtotal * (state.promo.value / 100));
    }
    if (state.promo.type === 'flat') {
      return Math.min(subtotal, state.promo.value);
    }
    return 0; // shipping promo doesn't reduce subtotal
  }

  function getShipping(subtotalAfterDiscount) {
    if (state.items.length === 0) return 0;
    if (state.promo && state.promo.type === 'shipping') return 0;
    if (subtotalAfterDiscount >= FREE_SHIPPING_THRESHOLD) return 0;
    return FLAT_SHIPPING_FEE;
  }

  function getItemsCount() {
    return state.items.reduce(function (n, item) { return n + item.quantity; }, 0);
  }

  // ----------------------------------------
  // Rendering
  // ----------------------------------------

  var dom = {};

  function cacheDom() {
    dom.list           = document.querySelector('[data-cart-list]');
    dom.empty          = document.getElementById('cart-empty');
    dom.template       = document.getElementById('cart-item-template');
    dom.itemsCount     = document.querySelector('[data-items-count]');
    dom.subtotal       = document.querySelector('[data-summary-subtotal]');
    dom.shipping       = document.querySelector('[data-summary-shipping]');
    dom.shippingHint   = document.querySelector('[data-shipping-hint]');
    dom.discountRow    = document.querySelector('[data-discount-row]');
    dom.discount       = document.querySelector('[data-summary-discount]');
    dom.discountCode   = document.querySelector('[data-discount-code]');
    dom.total          = document.querySelector('[data-summary-total]');
    dom.badge          = document.querySelector('[data-cart-badge]');
    dom.checkoutBtn    = document.querySelector('[data-checkout]');
    dom.promoInput     = document.querySelector('[data-promo-input]');
    dom.promoApply     = document.querySelector('[data-promo-apply]');
    dom.promoFeedback  = document.querySelector('[data-promo-feedback]');
    dom.toast          = document.querySelector('[data-toast]');
  }

  function renderItems() {
    dom.list.innerHTML = '';

    if (state.items.length === 0) {
      dom.list.hidden = true;
      dom.empty.hidden = false;
      return;
    }

    dom.list.hidden = false;
    dom.empty.hidden = true;

    state.items.forEach(function (item) {
      var node = dom.template.content.firstElementChild.cloneNode(true);

      node.setAttribute('data-product-id', item.id);
      node.setAttribute('data-color', item.colorKey || '');
      node.setAttribute('data-size', item.size || '');
      node.setAttribute('data-quantity', String(item.quantity));

      var img = node.querySelector('[data-item-image]');
      img.src = item.image;
      img.alt = item.name + ' — ' + (item.fabric || 'handloom saree');

      node.querySelector('[data-item-fabric]').textContent = item.fabric || '';
      node.querySelector('[data-item-name]').textContent = item.name;
      node.querySelector('[data-item-occasion]').textContent = item.occasion || '';
      node.querySelector('[data-item-price]').textContent = '₹' + formatINR(item.price * item.quantity);

      node.querySelector('[data-item-color]').textContent = item.color || '';
      var swatch = node.querySelector('[data-item-swatch]');
      swatch.style.setProperty('--swatch', swatchFor(item.colorKey));

      var sizeSelect = node.querySelector('[data-item-size-select]');
      if (sizeSelect) {
        // Make sure an option exists for the stored value
        var hasOption = Array.prototype.some.call(sizeSelect.options, function (o) {
          return o.value === item.size;
        });
        if (!hasOption && item.size) {
          var opt = document.createElement('option');
          opt.value = item.size;
          opt.textContent = item.size;
          sizeSelect.appendChild(opt);
        }
        sizeSelect.value = item.size || 'free-size';
      }

      node.querySelector('[data-item-qty]').textContent = String(item.quantity);

      var decBtn = node.querySelector('[data-qty-decrease]');
      if (item.quantity <= 1) decBtn.setAttribute('disabled', '');

      dom.list.appendChild(node);
    });
  }

  function renderSummary() {
    var subtotal = getSubtotal();
    var discount = getDiscount(subtotal);
    var subAfterDiscount = subtotal - discount;
    var shipping = getShipping(subAfterDiscount);
    var total = subAfterDiscount + shipping;

    dom.itemsCount.textContent = String(getItemsCount());
    dom.subtotal.textContent = formatINR(subtotal);

    // Shipping line
    if (state.items.length === 0) {
      dom.shipping.textContent = '₹0';
      dom.shippingHint.textContent = 'Calculated at checkout';
    } else if (shipping === 0) {
      dom.shipping.textContent = 'Free';
      if (state.promo && state.promo.type === 'shipping') {
        dom.shippingHint.textContent = 'Promo applied';
      } else {
        dom.shippingHint.textContent = 'Free over ₹' + formatINR(FREE_SHIPPING_THRESHOLD);
      }
    } else {
      dom.shipping.textContent = '₹' + formatINR(shipping);
      var remaining = FREE_SHIPPING_THRESHOLD - subAfterDiscount;
      dom.shippingHint.textContent = 'Add ₹' + formatINR(remaining) + ' for free shipping';
    }

    // Discount line
    if (discount > 0 && state.promo) {
      dom.discountRow.hidden = false;
      dom.discount.textContent = formatINR(discount);
      dom.discountCode.textContent = state.promo.code ? ' · ' + state.promo.code : '';
    } else {
      dom.discountRow.hidden = true;
    }

    dom.total.textContent = formatINR(total);

    // Cart icon badge — query at call time (header is injected after script load)
    var badge = dom.badge || document.querySelector('[data-cart-badge]');
    if (badge) {
      var count = getItemsCount();
      badge.textContent = String(count);
      badge.style.display = count > 0 ? '' : 'none';
    }
    // Also poke the shared loader so any other header instance refreshes
    if (window.VasthramComponents && typeof window.VasthramComponents.refreshCartBadge === 'function') {
      window.VasthramComponents.refreshCartBadge();
    }

    // Checkout button availability
    if (dom.checkoutBtn) {
      if (state.items.length === 0) {
        dom.checkoutBtn.setAttribute('disabled', '');
      } else {
        dom.checkoutBtn.removeAttribute('disabled');
      }
    }
  }

  function render() {
    renderItems();
    renderSummary();
  }

  // ----------------------------------------
  // Mutations
  // ----------------------------------------

  function findItemIndex(id, color, size) {
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      if (it.id === id && it.colorKey === color && it.size === size) return i;
    }
    return -1;
  }

  function addItem(item) {
    var idx = findItemIndex(item.id, item.colorKey, item.size);
    if (idx >= 0) {
      state.items[idx].quantity += 1;
    } else {
      state.items.push(Object.assign({}, item, { quantity: 1 }));
    }
    saveState();
    render();
  }

  function changeQuantity(id, color, size, delta) {
    var idx = findItemIndex(id, color, size);
    if (idx < 0) return;
    var next = state.items[idx].quantity + delta;
    if (next < 1) return;
    state.items[idx].quantity = next;
    saveState();
    render();
  }

  function updateSize(id, color, size, newSize) {
    var idx = findItemIndex(id, color, size);
    if (idx < 0) return;
    // Merge with existing entry of same id+color+newSize
    var merged = findItemIndex(id, color, newSize);
    if (merged >= 0 && merged !== idx) {
      state.items[merged].quantity += state.items[idx].quantity;
      state.items.splice(idx, 1);
    } else {
      state.items[idx].size = newSize;
    }
    saveState();
    render();
  }

  function removeItem(id, color, size, node) {
    var idx = findItemIndex(id, color, size);
    if (idx < 0) return;
    var removed = state.items[idx];
    state.items.splice(idx, 1);
    saveState();

    // Animate out
    if (node) {
      node.classList.add('is-removing');
      window.setTimeout(function () {
        render();
        toast('Removed “' + removed.name + '”');
      }, 320);
    } else {
      render();
      toast('Removed “' + removed.name + '”');
    }
  }

  function moveToWishlist(id, color, size, node) {
    // Frontend stub: same as remove with a friendlier message
    var idx = findItemIndex(id, color, size);
    if (idx < 0) return;
    var item = state.items[idx];
    state.items.splice(idx, 1);
    saveState();
    if (node) {
      node.classList.add('is-removing');
      window.setTimeout(function () {
        render();
        toast('Saved “' + item.name + '” to your wishlist');
      }, 320);
    } else {
      render();
      toast('Saved to your wishlist');
    }
  }

  // ----------------------------------------
  // Promo
  // ----------------------------------------

  function applyPromo() {
    var raw = (dom.promoInput.value || '').trim().toUpperCase();
    if (!raw) {
      promoFeedback('Please enter a promo code.', 'error');
      return;
    }
    if (state.items.length === 0) {
      promoFeedback('Add a saree to your basket before applying a code.', 'error');
      return;
    }
    var promo = PROMOS[raw];
    if (!promo) {
      promoFeedback('That code isn’t recognised.', 'error');
      return;
    }
    state.promo = Object.assign({ code: raw }, promo);
    saveState();
    render();
    promoFeedback('Applied — ' + promo.label, 'success');
  }

  function promoFeedback(msg, kind) {
    if (!dom.promoFeedback) return;
    dom.promoFeedback.textContent = msg;
    dom.promoFeedback.classList.remove('is-success', 'is-error');
    if (kind === 'success') dom.promoFeedback.classList.add('is-success');
    if (kind === 'error')   dom.promoFeedback.classList.add('is-error');
  }

  // ----------------------------------------
  // Toast
  // ----------------------------------------

  var toastTimer = null;
  function toast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      dom.toast.classList.remove('is-visible');
    }, 2400);
  }

  // ----------------------------------------
  // Event binding
  // ----------------------------------------

  function getItemContext(eventTarget) {
    var item = eventTarget.closest('[data-cart-item]');
    if (!item) return null;
    return {
      node: item,
      id: item.getAttribute('data-product-id'),
      color: item.getAttribute('data-color'),
      size: item.getAttribute('data-size')
    };
  }

  function onListClick(e) {
    var btn;
    if ((btn = e.target.closest('[data-qty-increase]'))) {
      var ctxI = getItemContext(btn); if (!ctxI) return;
      changeQuantity(ctxI.id, ctxI.color, ctxI.size, +1);
      return;
    }
    if ((btn = e.target.closest('[data-qty-decrease]'))) {
      var ctxD = getItemContext(btn); if (!ctxD) return;
      changeQuantity(ctxD.id, ctxD.color, ctxD.size, -1);
      return;
    }
    if ((btn = e.target.closest('[data-remove]'))) {
      var ctxR = getItemContext(btn); if (!ctxR) return;
      removeItem(ctxR.id, ctxR.color, ctxR.size, ctxR.node);
      return;
    }
    if ((btn = e.target.closest('[data-wishlist]'))) {
      var ctxW = getItemContext(btn); if (!ctxW) return;
      moveToWishlist(ctxW.id, ctxW.color, ctxW.size, ctxW.node);
      return;
    }
  }

  function onListChange(e) {
    var sel = e.target.closest('[data-item-size-select]');
    if (!sel) return;
    var ctx = getItemContext(sel);
    if (!ctx) return;
    var newSize = sel.value;
    updateSize(ctx.id, ctx.color, ctx.size, newSize);
  }

  function onSuggestionClick(e) {
    var btn = e.target.closest('[data-add-suggestion]');
    if (!btn) return;
    var card = btn.closest('[data-product-id]');
    if (!card) return;
    var id = card.getAttribute('data-product-id');
    var product = SUGGESTION_LIBRARY[id];
    if (!product) return;
    addItem(product);
    toast('Added “' + product.name + '” to your basket');
  }

  function onPromoSubmit(e) {
    if (e.key && e.key !== 'Enter') return;
    if (e.type === 'click' || e.key === 'Enter') {
      e.preventDefault();
      applyPromo();
    }
  }

  function onCheckout() {
    if (state.items.length === 0) return;
    window.location.href = 'checkout.html';
  }

  // ----------------------------------------
  // Init
  // ----------------------------------------

  function init() {
    cacheDom();
    if (!dom.list || !dom.template) return; // not on cart page

    loadState();
    render();

    // Restore promo code text into input (visual hint)
    if (state.promo && state.promo.code && dom.promoInput) {
      dom.promoInput.value = state.promo.code;
      promoFeedback('Applied — ' + state.promo.label, 'success');
    }

    dom.list.addEventListener('click', onListClick);
    dom.list.addEventListener('change', onListChange);

    var suggestionsGrid = document.querySelector('.suggestions-grid');
    if (suggestionsGrid) suggestionsGrid.addEventListener('click', onSuggestionClick);

    if (dom.promoApply) dom.promoApply.addEventListener('click', onPromoSubmit);
    if (dom.promoInput) dom.promoInput.addEventListener('keydown', onPromoSubmit);

    if (dom.checkoutBtn) dom.checkoutBtn.addEventListener('click', onCheckout);

    // Newsletter forms (cart variant + footer) — friendly no-op
    document.querySelectorAll('.cart-newsletter-form, .newsletter-form').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = form.querySelector('input[type="email"]');
        if (input && input.checkValidity()) {
          input.value = '';
          toast('Thank you — we’ll be in touch.');
        }
      });
    });

    // Reveal-on-scroll (mirrors site behavior so cart sections feel cohesive)
    initReveal();
  }

  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || els.length === 0) {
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
    }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Re-sync the header badge once the shared navigation finishes injecting.
  document.addEventListener('components:loaded', function () {
    if (window.VasthramComponents && typeof window.VasthramComponents.refreshCartBadge === 'function') {
      window.VasthramComponents.refreshCartBadge();
    }
  });
})();
