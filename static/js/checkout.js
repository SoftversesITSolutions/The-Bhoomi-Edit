/* ============================================================
   Checkout Page — Vasthram
   Vanilla JS. Reads cart from localStorage (set by cart.js),
   handles validation, delivery/payment selection, and a
   simulated place-order flow.
   ============================================================ */

(function () {
  'use strict';

  // ----------------------------------------
  // Constants
  // ----------------------------------------

  var STORAGE_KEY = 'vasthram.cart.v1';
  var FREE_SHIPPING_THRESHOLD = 2500;
  var COD_FEE = 30;

  var PROMOS = {
    'VASTHRAM10': { type: 'percent', value: 10, label: 'VASTHRAM10 · 10% off' },
    'WELCOME200': { type: 'flat',    value: 200, label: 'WELCOME200 · ₹200 off' },
    'FREESHIP':   { type: 'shipping', value: 0,  label: 'FREESHIP · Free shipping' }
  };

  var DELIVERY = {
    'standard': { fee: 0, eta: '5–7 business days', label: 'Standard' },
    'express':  { fee: 250, eta: '2–3 business days', label: 'Express' }
  };

  // Fallback cart so the layout demonstrates correctly if visited directly
  var FALLBACK_CART = [
    { id: 'vst-001', name: 'Terracotta Bloom', fabric: 'Handloom Cotton', occasion: 'Everyday Elegance',
      image: 'static/images/349eb3_ac26e866be3b4c0ca9e60033919aadd6~mv2.jpeg',
      price: 3400, color: 'Terracotta', colorKey: 'terracotta', size: 'free-size', quantity: 1 }
  ];

  // ----------------------------------------
  // State
  // ----------------------------------------

  var state = {
    items: [],
    promo: null,
    delivery: 'standard',
    payment: 'upi'
  };

  function loadCart() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { items: FALLBACK_CART.slice(), promo: null };
      var parsed = JSON.parse(raw);
      return {
        items: Array.isArray(parsed.items) ? parsed.items : [],
        promo: parsed.promo || null
      };
    } catch (err) {
      return { items: FALLBACK_CART.slice(), promo: null };
    }
  }

  function saveCart() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        items: state.items,
        promo: state.promo
      }));
    } catch (err) { /* silent */ }
  }

  // ----------------------------------------
  // DOM cache
  // ----------------------------------------

  var dom = {};

  function cacheDom() {
    dom.form              = document.getElementById('checkout-form');
    dom.itemsList         = document.querySelector('[data-summary-items]');
    dom.itemsEmpty        = document.querySelector('[data-summary-empty]');
    dom.template          = document.getElementById('summary-item-template');

    dom.subtotal          = document.querySelector('[data-sum-subtotal]');
    dom.shipping          = document.querySelector('[data-sum-shipping]');
    dom.shippingHint      = document.querySelector('[data-sum-shipping-hint]');
    dom.discountRow       = document.querySelector('[data-sum-discount-row]');
    dom.discount          = document.querySelector('[data-sum-discount]');
    dom.discountCode      = document.querySelector('[data-sum-discount-code]');
    dom.codRow            = document.querySelector('[data-sum-cod-row]');
    dom.codAmount         = document.querySelector('[data-sum-cod]');
    dom.total             = document.querySelector('[data-sum-total]');
    dom.totalMobile       = document.querySelector('[data-total-mobile]');
    dom.eta               = document.querySelector('[data-sum-eta]');

    dom.promoInput        = document.querySelector('[data-promo-input]');
    dom.promoApply        = document.querySelector('[data-promo-apply]');
    dom.promoFeedback     = document.querySelector('[data-promo-feedback]');

    dom.summaryToggle     = document.querySelector('[data-summary-toggle]');
    dom.summaryCollapsible= document.querySelector('[data-summary-collapsible]');

    dom.placeBtn          = document.querySelector('[data-place-order]');
    dom.placeBtnMobile    = document.querySelector('[data-place-order-mobile]');

    dom.noteField         = document.getElementById('order-note');
    dom.noteCount         = document.querySelector('[data-note-count]');

    dom.successModal      = document.querySelector('[data-success-modal]');
    dom.successEmail      = document.querySelector('[data-success-email]');
    dom.successOrder      = document.querySelector('[data-success-order]');

    dom.toast             = document.querySelector('[data-toast]');

    dom.deliveryRadios    = document.querySelectorAll('input[name="delivery"]');
    dom.paymentRadios     = document.querySelectorAll('input[name="payment"]');
  }

  // ----------------------------------------
  // Formatting
  // ----------------------------------------

  function formatINR(amount) {
    return Math.max(0, Math.round(amount)).toLocaleString('en-IN');
  }

  // ----------------------------------------
  // Calculations
  // ----------------------------------------

  function getSubtotal() {
    return state.items.reduce(function (s, it) { return s + (it.price * it.quantity); }, 0);
  }

  function getDiscount(subtotal) {
    if (!state.promo) return 0;
    if (state.promo.type === 'percent') return Math.round(subtotal * (state.promo.value / 100));
    if (state.promo.type === 'flat') return Math.min(subtotal, state.promo.value);
    return 0;
  }

  function getShipping(subAfterDiscount) {
    if (state.items.length === 0) return 0;
    var base = DELIVERY[state.delivery] || DELIVERY.standard;
    if (state.delivery === 'standard') {
      if (state.promo && state.promo.type === 'shipping') return 0;
      if (subAfterDiscount >= FREE_SHIPPING_THRESHOLD) return 0;
      return 0; // standard delivery itself is free; threshold doesn't add cost
    }
    return base.fee;
  }

  function getCodFee() {
    return state.payment === 'cod' && state.items.length > 0 ? COD_FEE : 0;
  }

  // ----------------------------------------
  // Rendering
  // ----------------------------------------

  function renderItems() {
    dom.itemsList.innerHTML = '';
    if (state.items.length === 0) {
      dom.itemsList.hidden = true;
      dom.itemsEmpty.hidden = false;
      return;
    }
    dom.itemsList.hidden = false;
    dom.itemsEmpty.hidden = true;

    state.items.forEach(function (item) {
      var node = dom.template.content.firstElementChild.cloneNode(true);
      node.setAttribute('data-product-id', item.id);
      node.setAttribute('data-color', item.colorKey || '');
      node.setAttribute('data-size', item.size || '');
      node.setAttribute('data-quantity', String(item.quantity));

      var img = node.querySelector('[data-summary-image]');
      img.src = item.image;
      img.alt = item.name;

      node.querySelector('[data-summary-qty]').textContent = item.quantity;
      node.querySelector('[data-summary-fabric]').textContent = item.fabric || '';
      node.querySelector('[data-summary-name]').textContent = item.name;
      node.querySelector('[data-summary-color]').textContent = item.color || '';
      node.querySelector('[data-summary-size]').textContent = formatSize(item.size);
      node.querySelector('[data-summary-price]').textContent = '₹' + formatINR(item.price * item.quantity);

      dom.itemsList.appendChild(node);
    });
  }

  function formatSize(s) {
    if (!s) return 'Free Size';
    if (s === 'free-size') return 'Free Size';
    if (s === 'custom-blouse') return '+ Custom Blouse';
    if (s === 'petite') return 'Petite';
    if (s === 'tall') return 'Tall';
    return s;
  }

  function renderSummary() {
    var subtotal = getSubtotal();
    var discount = getDiscount(subtotal);
    var sub = subtotal - discount;
    var shipping = getShipping(sub);
    var cod = getCodFee();
    var total = sub + shipping + cod;

    dom.subtotal.textContent = formatINR(subtotal);

    // Shipping line
    if (state.items.length === 0) {
      dom.shipping.textContent = '₹0';
      dom.shippingHint.textContent = '—';
    } else if (shipping === 0) {
      dom.shipping.textContent = 'Free';
      dom.shippingHint.textContent = state.delivery === 'standard' ? 'Standard' : (DELIVERY[state.delivery].label || 'Standard');
    } else {
      dom.shipping.textContent = '₹' + formatINR(shipping);
      dom.shippingHint.textContent = DELIVERY[state.delivery].label;
    }

    // Discount
    if (discount > 0 && state.promo) {
      dom.discountRow.hidden = false;
      dom.discount.textContent = formatINR(discount);
      dom.discountCode.textContent = state.promo.code ? ' · ' + state.promo.code : '';
    } else {
      dom.discountRow.hidden = true;
    }

    // COD
    if (cod > 0) {
      dom.codRow.hidden = false;
      dom.codAmount.textContent = formatINR(cod);
    } else {
      dom.codRow.hidden = true;
    }

    dom.total.textContent = formatINR(total);
    if (dom.totalMobile) dom.totalMobile.textContent = formatINR(total);

    // ETA
    var etaBase = DELIVERY[state.delivery].eta;
    dom.eta.textContent = etaBase;

    // Place order button availability
    [dom.placeBtn, dom.placeBtnMobile].forEach(function (btn) {
      if (!btn) return;
      if (state.items.length === 0) btn.setAttribute('disabled', '');
      else btn.removeAttribute('disabled');
    });
  }

  function render() {
    renderItems();
    renderSummary();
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
      promoFeedback('Add a saree to your basket first.', 'error');
      return;
    }
    var promo = PROMOS[raw];
    if (!promo) {
      promoFeedback('That code isn’t recognised.', 'error');
      return;
    }
    state.promo = Object.assign({ code: raw }, promo);
    saveCart();
    render();
    promoFeedback('Applied — ' + promo.label, 'success');
  }

  function promoFeedback(msg, kind) {
    dom.promoFeedback.textContent = msg;
    dom.promoFeedback.classList.remove('is-success', 'is-error');
    if (kind) dom.promoFeedback.classList.add('is-' + kind);
  }

  // ----------------------------------------
  // Toast
  // ----------------------------------------

  var toastTimer = null;
  function toast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      dom.toast.classList.remove('is-visible');
    }, 2600);
  }

  // ----------------------------------------
  // Field validation
  // ----------------------------------------

  var VALIDATORS = {
    'required': function (v) { return v.trim().length > 0 ? null : 'This field is required.'; },
    'email':    function (v) {
      if (!v.trim()) return 'Please enter your email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address.';
      return null;
    },
    'phone':    function (v) {
      var d = v.replace(/\D/g, '');
      if (!d) return 'Please enter your phone number.';
      if (d.length < 10) return 'Please enter a 10-digit phone number.';
      return null;
    },
    'pincode':  function (v) {
      var d = v.replace(/\D/g, '');
      if (!d) return 'Please enter your pincode.';
      if (d.length !== 6) return 'Pincode must be 6 digits.';
      return null;
    }
  };

  function validateField(field) {
    var input = field.querySelector('input, select, textarea');
    if (!input) return true;
    var rule = input.getAttribute('data-validate');
    if (!rule) return true;
    var validator = VALIDATORS[rule];
    if (!validator) return true;

    var err = validator(input.value || '');
    var errNode = field.querySelector('.field-error');
    if (err) {
      field.classList.add('is-error');
      if (errNode) errNode.textContent = err;
      return false;
    } else {
      field.classList.remove('is-error');
      if (errNode) errNode.textContent = '';
      return true;
    }
  }

  function validateAll() {
    var fields = dom.form.querySelectorAll('.field');
    var firstInvalid = null;
    var ok = true;
    fields.forEach(function (f) {
      var passed = validateField(f);
      if (!passed) {
        ok = false;
        if (!firstInvalid) firstInvalid = f;
      }
    });

    // Payment-specific validation
    if (state.payment === 'upi') {
      var upi = document.getElementById('upi-id');
      if (upi && upi.value.trim() && !/^[a-zA-Z0-9._-]+@[a-zA-Z]+$/.test(upi.value.trim())) {
        ok = false;
        var f = upi.closest('.field');
        f.classList.add('is-error');
        var errNode = f.querySelector('.field-error');
        if (errNode) errNode.textContent = 'Please enter a valid UPI ID.';
        if (!firstInvalid) firstInvalid = f;
      }
    }

    if (state.payment === 'card') {
      var cn = document.getElementById('card-number');
      if (cn) {
        var digits = (cn.value || '').replace(/\s/g, '');
        if (digits.length < 13) {
          ok = false;
          var ff = cn.closest('.field');
          ff.classList.add('is-error');
          var e = ff.querySelector('.field-error');
          if (e) e.textContent = 'Please enter a valid card number.';
          if (!firstInvalid) firstInvalid = ff;
        }
      }
    }

    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var firstInput = firstInvalid.querySelector('input, select, textarea');
      if (firstInput) firstInput.focus({ preventScroll: true });
    }
    return ok;
  }

  // ----------------------------------------
  // Field formatting helpers (card, expiry, pincode, phone)
  // ----------------------------------------

  function attachInputFormatters() {
    var cardNum = document.getElementById('card-number');
    if (cardNum) {
      cardNum.addEventListener('input', function () {
        var v = cardNum.value.replace(/\D/g, '').slice(0, 16);
        cardNum.value = v.replace(/(.{4})/g, '$1 ').trim();
      });
    }

    var cardExp = document.getElementById('card-exp');
    if (cardExp) {
      cardExp.addEventListener('input', function () {
        var v = cardExp.value.replace(/\D/g, '').slice(0, 4);
        cardExp.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v;
      });
    }

    var pincode = document.getElementById('ship-pincode');
    if (pincode) {
      pincode.addEventListener('input', function () {
        pincode.value = pincode.value.replace(/\D/g, '').slice(0, 6);
      });
    }

    var phone = document.getElementById('contact-phone');
    if (phone) {
      phone.addEventListener('input', function () {
        phone.value = phone.value.replace(/[^\d+\s-]/g, '').slice(0, 14);
      });
    }
  }

  // ----------------------------------------
  // Order note counter
  // ----------------------------------------

  function attachNoteCounter() {
    if (!dom.noteField || !dom.noteCount) return;
    var update = function () {
      dom.noteCount.textContent = String(dom.noteField.value.length);
    };
    dom.noteField.addEventListener('input', update);
    update();
  }

  // ----------------------------------------
  // Delivery / payment selection
  // ----------------------------------------

  function onDeliveryChange() {
    dom.deliveryRadios.forEach(function (r) {
      if (r.checked) state.delivery = r.value;
    });
    render();
  }

  function onPaymentChange() {
    dom.paymentRadios.forEach(function (r) {
      if (r.checked) state.payment = r.value;
    });
    render();
  }

  // ----------------------------------------
  // Summary toggle (mobile)
  // ----------------------------------------

  function onSummaryToggle() {
    var open = dom.summaryCollapsible.classList.toggle('is-open');
    dom.summaryToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    var label = dom.summaryToggle.querySelector('.checkout-summary-toggle-label');
    if (label) label.textContent = open ? 'Hide details' : 'Show details';
  }

  function syncSummaryForViewport() {
    // Open by default on desktop, closed on mobile
    if (!dom.summaryCollapsible) return;
    if (window.matchMedia('(min-width: 992px)').matches) {
      dom.summaryCollapsible.classList.add('is-open');
    } else {
      dom.summaryCollapsible.classList.remove('is-open');
      if (dom.summaryToggle) dom.summaryToggle.setAttribute('aria-expanded', 'false');
    }
  }

  // ----------------------------------------
  // Place order
  // ----------------------------------------

  function generateOrderRef() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var s = '';
    for (var i = 0; i < 6; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return 'VST-' + s;
  }

  function onSubmit(e) {
    e.preventDefault();
    if (state.items.length === 0) {
      toast('Your basket is empty. Add a saree to continue.');
      return;
    }
    if (!validateAll()) {
      toast('Please complete the highlighted fields.');
      return;
    }

    var btns = [dom.placeBtn, dom.placeBtnMobile];
    btns.forEach(function (b) { if (b) b.classList.add('is-loading'); });

    // Simulate processing
    window.setTimeout(function () {
      btns.forEach(function (b) { if (b) b.classList.remove('is-loading'); });
      openSuccessModal();
    }, 900);
  }

  function openSuccessModal() {
    var email = (document.getElementById('contact-email') || {}).value || 'your email';
    var orderRef = generateOrderRef();
    if (dom.successEmail) dom.successEmail.textContent = email;
    if (dom.successOrder) dom.successOrder.textContent = orderRef;
    dom.successModal.hidden = false;
    dom.successModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Clear cart on success
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [], promo: null }));
    } catch (err) { /* silent */ }
  }

  function closeSuccessModal() {
    dom.successModal.hidden = true;
    dom.successModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // ----------------------------------------
  // Init
  // ----------------------------------------

  function init() {
    cacheDom();
    if (!dom.form) return;

    var loaded = loadCart();
    state.items = loaded.items;
    state.promo = loaded.promo;

    // Determine initial delivery + payment from DOM
    dom.deliveryRadios.forEach(function (r) { if (r.checked) state.delivery = r.value; });
    dom.paymentRadios.forEach(function (r) { if (r.checked) state.payment = r.value; });

    render();

    // Restore promo input
    if (state.promo && state.promo.code && dom.promoInput) {
      dom.promoInput.value = state.promo.code;
      promoFeedback('Applied — ' + state.promo.label, 'success');
    }

    // Listeners
    dom.deliveryRadios.forEach(function (r) {
      r.addEventListener('change', onDeliveryChange);
    });
    dom.paymentRadios.forEach(function (r) {
      r.addEventListener('change', onPaymentChange);
    });

    if (dom.promoApply) dom.promoApply.addEventListener('click', applyPromo);
    if (dom.promoInput) {
      dom.promoInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); applyPromo(); }
      });
    }

    if (dom.summaryToggle) dom.summaryToggle.addEventListener('click', onSummaryToggle);

    // Per-field blur validation (lighter touch than full-form)
    dom.form.querySelectorAll('.field input[data-validate], .field select[data-validate], .field textarea[data-validate]').forEach(function (input) {
      input.addEventListener('blur', function () {
        validateField(input.closest('.field'));
      });
      input.addEventListener('input', function () {
        var f = input.closest('.field');
        if (f && f.classList.contains('is-error')) validateField(f);
      });
    });

    attachInputFormatters();
    attachNoteCounter();

    dom.form.addEventListener('submit', onSubmit);

    // Modal close
    document.querySelectorAll('[data-modal-close]').forEach(function (el) {
      el.addEventListener('click', closeSuccessModal);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dom.successModal && !dom.successModal.hidden) {
        closeSuccessModal();
      }
    });

    syncSummaryForViewport();
    window.addEventListener('resize', syncSummaryForViewport);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
