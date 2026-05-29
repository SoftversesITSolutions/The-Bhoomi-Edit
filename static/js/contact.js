/* ============================================================
   Contact Page — Vasthram
   Form validation, FAQ accordion, newsletter, toast
   ============================================================ */

(function () {
  'use strict';

  // ----------------------------------------
  // Validators
  // ----------------------------------------

  var VALIDATORS = {
    name: function (v) {
      if (!v.trim()) return 'Please enter your name.';
      if (v.trim().length < 2) return 'Name must be at least 2 characters.';
      return null;
    },
    email: function (v) {
      if (!v.trim()) return 'Please enter your email address.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address.';
      return null;
    },
    phone: function (v) {
      if (!v.trim()) return null; // optional
      var d = v.replace(/\D/g, '');
      if (d.length < 10) return 'Please enter a valid 10-digit number.';
      return null;
    },
    select: function (v) {
      if (!v) return 'Please select an option.';
      return null;
    },
    message: function (v) {
      if (!v.trim()) return 'Please enter your message.';
      if (v.trim().length < 10) return 'Message is too short.';
      return null;
    }
  };

  function validateField(fieldEl) {
    var input = fieldEl.querySelector('input, select, textarea');
    if (!input) return true;
    var rule = input.getAttribute('data-validate');
    if (!rule) return true;
    var fn = VALIDATORS[rule];
    if (!fn) return true;
    var err = fn(input.value || '');
    var errEl = fieldEl.querySelector('.cf-error');
    if (err) {
      fieldEl.classList.add('is-error');
      if (errEl) errEl.textContent = err;
      return false;
    }
    fieldEl.classList.remove('is-error');
    if (errEl) errEl.textContent = '';
    return true;
  }

  function validateForm(form) {
    var fields = form.querySelectorAll('[data-field]');
    var ok = true, first = null;
    fields.forEach(function (f) {
      if (!validateField(f)) {
        ok = false;
        if (!first) first = f;
      }
    });
    if (first) {
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var inp = first.querySelector('input, select, textarea');
      if (inp) inp.focus({ preventScroll: true });
    }
    return ok;
  }

  // ----------------------------------------
  // Contact form
  // ----------------------------------------

  function initContactForm() {
    var form = document.querySelector('[data-contact-form]');
    if (!form) return;

    var submitBtn = form.querySelector('[data-submit]');
    var successEl = form.querySelector('[data-success]');

    // Live validation on blur + clear error on re-input
    form.querySelectorAll('[data-field] input, [data-field] select, [data-field] textarea').forEach(function (inp) {
      inp.addEventListener('blur', function () {
        validateField(inp.closest('[data-field]'));
      });
      inp.addEventListener('input', function () {
        var f = inp.closest('[data-field]');
        if (f && f.classList.contains('is-error')) validateField(f);
      });
    });

    // Character counter for message
    var msg = form.querySelector('#message');
    var counter = form.querySelector('[data-msg-count]');
    if (msg && counter) {
      msg.addEventListener('input', function () {
        counter.textContent = msg.value.length;
      });
    }

    // Phone formatter
    var phone = form.querySelector('#phone');
    if (phone) {
      phone.addEventListener('input', function () {
        phone.value = phone.value.replace(/[^\d+\s-]/g, '').slice(0, 14);
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validateForm(form)) {
        toast('Please complete the highlighted fields.');
        return;
      }
      submitBtn.classList.add('is-loading');
      // Simulate async submit (replace with real fetch/POST for backend)
      window.setTimeout(function () {
        submitBtn.classList.remove('is-loading');
        form.reset();
        if (counter) counter.textContent = '0';
        if (successEl) {
          successEl.hidden = false;
          successEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        toast('Message sent — we\'ll be in touch soon.');
        // Re-hide success after 8s
        window.setTimeout(function () {
          if (successEl) successEl.hidden = true;
        }, 8000);
      }, 900);
    });
  }

  // ----------------------------------------
  // FAQ accordion
  // ----------------------------------------

  function initFaq() {
    document.querySelectorAll('[data-faq]').forEach(function (item) {
      var trigger = item.querySelector('.faq-trigger');
      var panel   = item.querySelector('.faq-panel');
      if (!trigger || !panel) return;

      trigger.addEventListener('click', function () {
        var isOpen = trigger.getAttribute('aria-expanded') === 'true';
        // Close all others
        document.querySelectorAll('[data-faq] .faq-trigger[aria-expanded="true"]').forEach(function (t) {
          if (t === trigger) return;
          t.setAttribute('aria-expanded', 'false');
          var p = t.closest('[data-faq]').querySelector('.faq-panel');
          if (p) p.hidden = true;
        });
        trigger.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        panel.hidden = isOpen;
      });

      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
          trigger.setAttribute('aria-expanded', 'false');
          panel.hidden = true;
          trigger.focus();
        }
      });
    });
  }

  // ----------------------------------------
  // Newsletter
  // ----------------------------------------

  function initNewsletter() {
    document.querySelectorAll('[data-newsletter]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = form.querySelector('input[type="email"]');
        if (input && input.checkValidity()) {
          input.value = '';
          var btn = form.querySelector('button');
          if (btn) {
            var orig = btn.textContent;
            btn.textContent = 'Thank you';
            btn.disabled = true;
            window.setTimeout(function () {
              btn.textContent = orig;
              btn.disabled = false;
            }, 2500);
          }
          toast('You\'re subscribed — welcome to the Vasthram family.');
        }
      });
    });
  }

  // ----------------------------------------
  // Scroll reveal (mirrors site behaviour)
  // ----------------------------------------

  function initReveal() {
    var els = document.querySelectorAll('.reveal');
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
    }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  // ----------------------------------------
  // Toast
  // ----------------------------------------

  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.querySelector('[data-toast]');
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'cart-toast';
        toastEl.setAttribute('role', 'status');
        toastEl.setAttribute('aria-live', 'polite');
        document.body.appendChild(toastEl);
      }
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  // ----------------------------------------
  // Init
  // ----------------------------------------

  function init() {
    initContactForm();
    initFaq();
    initNewsletter();
    initReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
