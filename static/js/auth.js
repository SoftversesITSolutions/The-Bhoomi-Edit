/* ============================================================
   Auth Page — Vasthram
   Tab switching, field validation, password strength,
   ?next= redirect, forgot-password modal, Django-friendly forms.
   ============================================================ */

(function () {
  'use strict';

  // ----------------------------------------
  // DOM cache
  // ----------------------------------------

  var dom = {};

  function cacheDom() {
    dom.tabsWrap  = document.querySelector('.auth-tabs');
    dom.tabs      = document.querySelectorAll('.auth-tab');
    dom.panels    = document.querySelectorAll('[data-tab-panel]');
    dom.signin    = document.querySelector('[data-tab-panel="signin"]');
    dom.signup    = document.querySelector('[data-tab-panel="signup"]');
    dom.cardTitle = document.querySelector('[data-title]');
    dom.cardSub   = document.querySelector('[data-sub]');
    dom.eyebrow   = document.querySelector('[data-eyebrow]');
    dom.toast     = document.querySelector('[data-toast]');

    dom.forgotLink   = document.querySelector('[data-forgot-link]');
    dom.forgotModal  = document.querySelector('[data-forgot-modal]');
    dom.forgotForm   = document.querySelector('[data-forgot-form]');
    dom.forgotFeed   = document.querySelector('[data-forgot-feedback]');
  }

  // ----------------------------------------
  // Page copy per tab
  // ----------------------------------------

  var COPY = {
    'signin': {
      eyebrow: 'Welcome back',
      title:   'Sign in to your account',
      sub:     'Pick up where you left off — your basket, your saved sarees, and your draped stories.'
    },
    'signup': {
      eyebrow: 'Welcome to The Bhoomi Edit',
      title:   'Create your account',
      sub:     'A handful of details — and you can follow the looms behind every saree we share.'
    }
  };

  function applyCopy(tab) {
    var c = COPY[tab];
    if (!c) return;
    if (dom.eyebrow)   dom.eyebrow.textContent   = c.eyebrow;
    if (dom.cardTitle) dom.cardTitle.textContent = c.title;
    if (dom.cardSub)   dom.cardSub.textContent   = c.sub;
  }

  // ----------------------------------------
  // ?next= handling — redirect after success
  // ----------------------------------------

  function getNextParam() {
    var params = new URLSearchParams(window.location.search);
    var raw = params.get('next');
    if (!raw) return null;
    var safe = String(raw).toLowerCase();
    // Whitelist of allowed redirect targets
    var allowed = ['checkout', 'cart', 'products', 'index', 'account'];
    for (var i = 0; i < allowed.length; i++) {
      if (safe === allowed[i] || safe === allowed[i] + '.html' || safe.indexOf(allowed[i] + '.html') === 0) {
        return allowed[i] === 'index' ? 'index.html' : allowed[i] + '.html';
      }
    }
    return null;
  }

  function applyNextToHiddenInputs() {
    var next = getNextParam();
    document.querySelectorAll('[data-next]').forEach(function (input) {
      input.value = next ? next : '';
    });
    // Subtle banner if next=checkout
    if (next === 'checkout.html') {
      var banner = document.createElement('p');
      banner.className = 'auth-card-eyebrow';
      banner.style.color = 'var(--color-dark-soft)';
      banner.style.fontStyle = 'italic';
      banner.style.letterSpacing = '0.04em';
      banner.style.textTransform = 'none';
      banner.style.fontWeight = '400';
      banner.style.fontFamily = "var(--font-display)";
      banner.textContent = 'Sign in to continue to checkout — your basket is waiting.';
      var head = document.querySelector('.auth-card-head');
      if (head) head.appendChild(banner);
    }
  }

  function redirectAfterSuccess() {
    var next = getNextParam();
    window.location.href = next || 'index.html';
  }

  // ----------------------------------------
  // Tab switching
  // ----------------------------------------

  function activateTab(tabName) {
    dom.tabs.forEach(function (btn) {
      var isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.setAttribute('tabindex', isActive ? '0' : '-1');
    });

    dom.panels.forEach(function (panel) {
      var match = panel.dataset.tabPanel === tabName;
      if (match) {
        panel.hidden = false;
        // Restart entrance animation
        panel.classList.remove('is-active');
        // Force reflow
        void panel.offsetWidth;
        panel.classList.add('is-active');
      } else {
        panel.classList.remove('is-active');
        panel.hidden = true;
      }
    });

    if (dom.tabsWrap) dom.tabsWrap.setAttribute('data-active', tabName);
    applyCopy(tabName);

    // Reflect tab in URL hash for shareability (no history pollution)
    if (history.replaceState) {
      history.replaceState(null, '', '#' + tabName);
    }
  }

  function initTabs() {
    dom.tabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateTab(btn.dataset.tab);
      });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var current = btn.dataset.tab;
          var next = current === 'signin' ? 'signup' : 'signin';
          activateTab(next);
          var nextBtn = document.querySelector('.auth-tab[data-tab="' + next + '"]');
          if (nextBtn) nextBtn.focus();
        }
      });
    });

    // Inline switch links inside each form
    document.querySelectorAll('[data-switch-to]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var to = btn.dataset.switchTo;
        activateTab(to);
        var tabBtn = document.querySelector('.auth-tab[data-tab="' + to + '"]');
        if (tabBtn) tabBtn.focus();
      });
    });

    // Honor URL hash (#signin or #signup)
    var hash = (window.location.hash || '').replace('#', '');
    if (hash === 'signup' || hash === 'signin') {
      activateTab(hash);
    }
  }

  // ----------------------------------------
  // Validation
  // ----------------------------------------

  var VALIDATORS = {
    'required': function (v) {
      return v.trim().length > 0 ? null : 'This field is required.';
    },
    'name': function (v) {
      if (!v.trim()) return 'Please enter your full name.';
      if (v.trim().length < 2) return 'Please enter your full name.';
      return null;
    },
    'email': function (v) {
      if (!v.trim()) return 'Please enter your email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address.';
      return null;
    },
    'phone': function (v) {
      var d = v.replace(/\D/g, '');
      if (!d) return 'Please enter your phone number.';
      if (d.length < 10) return 'Please enter a 10-digit phone number.';
      return null;
    },
    'password': function (v) {
      if (!v) return 'Please enter your password.';
      if (v.length < 8) return 'Password must be at least 8 characters.';
      return null;
    },
    'password-strong': function (v) {
      if (!v) return 'Please choose a password.';
      if (v.length < 8) return 'Use at least 8 characters.';
      if (scorePassword(v) < 2) return 'Mix letters, numbers, and a symbol to strengthen it.';
      return null;
    },
    'password-match': function (v, input) {
      var matchId = input.getAttribute('data-match');
      if (!matchId) return null;
      var other = document.getElementById(matchId);
      if (!other) return null;
      if (!v) return 'Please confirm your password.';
      if (v !== other.value) return 'Passwords don\'t match.';
      return null;
    }
  };

  function validateField(field) {
    var input = field.querySelector('input');
    if (!input) return true;
    var rule = input.getAttribute('data-validate');
    if (!rule) return true;
    var validator = VALIDATORS[rule];
    if (!validator) return true;

    var err = validator(input.value || '', input);
    var errNode = field.querySelector('.auth-field-error');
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

  function validateForm(form) {
    var fields = form.querySelectorAll('[data-field]');
    var ok = true;
    var firstInvalid = null;
    fields.forEach(function (f) {
      var passed = validateField(f);
      if (!passed) {
        ok = false;
        if (!firstInvalid) firstInvalid = f;
      }
    });

    // Custom: required checkbox (terms on signup)
    var requiredCheckboxes = form.querySelectorAll('input[type="checkbox"][required]');
    requiredCheckboxes.forEach(function (cb) {
      if (!cb.checked) {
        ok = false;
        var label = cb.closest('.auth-check');
        if (label) label.style.color = 'var(--color-maroon)';
      } else {
        var l = cb.closest('.auth-check');
        if (l) l.style.color = '';
      }
    });

    if (firstInvalid) {
      var first = firstInvalid.querySelector('input');
      if (first) first.focus({ preventScroll: false });
    }
    return ok;
  }

  function attachLiveValidation() {
    document.querySelectorAll('.auth-field input[data-validate]').forEach(function (input) {
      input.addEventListener('blur', function () {
        validateField(input.closest('[data-field]'));
      });
      input.addEventListener('input', function () {
        var f = input.closest('[data-field]');
        if (f && f.classList.contains('is-error')) validateField(f);
        // If this is the original password, re-validate the confirm field too
        if (input.id === 'signup-password') {
          var confirm = document.getElementById('signup-password-confirm');
          if (confirm) {
            var cf = confirm.closest('[data-field]');
            if (cf && (cf.classList.contains('is-error') || confirm.value)) validateField(cf);
          }
        }
      });
    });
  }

  // ----------------------------------------
  // Password strength
  // ----------------------------------------

  function scorePassword(v) {
    if (!v) return 0;
    var score = 0;
    if (v.length >= 8)  score++;
    if (v.length >= 12) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) score++;
    return Math.min(score, 4);
  }

  var STRENGTH_LABEL = [
    'Choose a password of 8 characters or more.',
    'Weak — try adding numbers or symbols.',
    'Fair — getting better.',
    'Strong — almost there.',
    'Excellent — beautifully secure.'
  ];

  function attachStrengthMeter() {
    var input = document.getElementById('signup-password');
    var meter = document.querySelector('[data-strength]');
    var label = document.querySelector('[data-strength-label]');
    if (!input || !meter || !label) return;
    input.addEventListener('input', function () {
      var s = scorePassword(input.value);
      meter.setAttribute('data-level', String(s));
      label.textContent = STRENGTH_LABEL[s];
    });
  }

  // ----------------------------------------
  // Password show/hide
  // ----------------------------------------

  function attachPasswordToggles() {
    document.querySelectorAll('[data-password-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inputId = btn.getAttribute('data-password-toggle');
        var input = document.getElementById(inputId);
        if (!input) return;
        var isPressed = btn.getAttribute('aria-pressed') === 'true';
        var nextPressed = !isPressed;
        btn.setAttribute('aria-pressed', String(nextPressed));
        btn.setAttribute('aria-label', nextPressed ? 'Hide password' : 'Show password');
        input.type = nextPressed ? 'text' : 'password';
        input.focus();
      });
    });
  }

  // ----------------------------------------
  // Phone formatter
  // ----------------------------------------

  function attachPhoneFormatter() {
    var phone = document.getElementById('signup-phone');
    if (!phone) return;
    phone.addEventListener('input', function () {
      phone.value = phone.value.replace(/[^\d+\s-]/g, '').slice(0, 14);
    });
  }

  // ----------------------------------------
  // Submit handling (simulated)
  // ----------------------------------------

  function attachSubmits() {
    if (dom.signin) {
      dom.signin.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validateForm(dom.signin)) {
          toast('Please complete the highlighted fields.');
          return;
        }
        simulateAndRedirect(dom.signin, 'Welcome back.');
      });
    }
    if (dom.signup) {
      dom.signup.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validateForm(dom.signup)) {
          toast('Please complete the highlighted fields.');
          return;
        }
        simulateAndRedirect(dom.signup, 'Account created — welcome to Vasthram.');
      });
    }
  }

  function simulateAndRedirect(form, message) {
    var btn = form.querySelector('[data-submit]');
    if (btn) btn.classList.add('is-loading');
    window.setTimeout(function () {
      if (btn) btn.classList.remove('is-loading');
      toast(message);
      window.setTimeout(redirectAfterSuccess, 700);
    }, 800);
  }

  // ----------------------------------------
  // OAuth placeholder
  // ----------------------------------------

  function attachOAuth() {
    document.querySelectorAll('[data-oauth]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var provider = btn.getAttribute('data-oauth');
        toast('Continue with ' + provider.charAt(0).toUpperCase() + provider.slice(1) + ' — coming soon.');
      });
    });
  }

  // ----------------------------------------
  // Forgot password modal
  // ----------------------------------------

  function openForgot() {
    if (!dom.forgotModal) return;
    dom.forgotModal.hidden = false;
    dom.forgotModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    // Pre-fill email from signin field if present
    var signinEmail = document.getElementById('signin-email');
    var forgotEmail = document.getElementById('forgot-email');
    if (signinEmail && forgotEmail && signinEmail.value) {
      forgotEmail.value = signinEmail.value;
    }
    if (forgotEmail) forgotEmail.focus();
  }

  function closeForgot() {
    if (!dom.forgotModal) return;
    dom.forgotModal.hidden = true;
    dom.forgotModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (dom.forgotFeed) {
      dom.forgotFeed.textContent = '';
      dom.forgotFeed.classList.remove('is-success', 'is-error');
    }
  }

  function attachForgot() {
    if (dom.forgotLink) {
      dom.forgotLink.addEventListener('click', function (e) {
        e.preventDefault();
        openForgot();
      });
    }
    document.querySelectorAll('[data-modal-close]').forEach(function (el) {
      el.addEventListener('click', closeForgot);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dom.forgotModal && !dom.forgotModal.hidden) closeForgot();
    });

    if (dom.forgotForm) {
      dom.forgotForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var emailField = dom.forgotForm.querySelector('[data-field]');
        if (!validateField(emailField)) return;
        var btn = dom.forgotForm.querySelector('[data-submit]');
        if (btn) btn.classList.add('is-loading');
        window.setTimeout(function () {
          if (btn) btn.classList.remove('is-loading');
          if (dom.forgotFeed) {
            dom.forgotFeed.textContent = 'A reset link is on its way — check your inbox.';
            dom.forgotFeed.classList.add('is-success');
          }
        }, 700);
      });
    }
  }

  // ----------------------------------------
  // CSRF placeholder
  // ----------------------------------------

  function injectCsrfPlaceholder() {
    // Server-rendered template (Django) should overwrite the value via {% csrf_token %}.
    // On the static site we leave it blank so the field is still POSTed.
    document.querySelectorAll('[data-csrf]').forEach(function (input) {
      if (!input.value) {
        // Try to pick up from a meta tag if a backend rendered one
        var meta = document.querySelector('meta[name="csrf-token"]');
        if (meta) input.value = meta.getAttribute('content') || '';
      }
    });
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
  // Init
  // ----------------------------------------

  function init() {
    cacheDom();
    if (!dom.tabsWrap) return;

    initTabs();
    attachLiveValidation();
    attachStrengthMeter();
    attachPasswordToggles();
    attachPhoneFormatter();
    attachSubmits();
    attachOAuth();
    attachForgot();
    injectCsrfPlaceholder();
    applyNextToHiddenInputs();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
