(function () {
  'use strict';

  /* =============================================
     Filter accordion toggles
  ============================================= */

  var filterGroupBtns = document.querySelectorAll('.filter-group-btn');

  filterGroupBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      var bodyId = btn.getAttribute('aria-controls');
      var body = document.getElementById(bodyId);
      if (!body) return;

      btn.setAttribute('aria-expanded', String(!expanded));
      if (expanded) {
        body.hidden = true;
      } else {
        body.hidden = false;
      }
    });
  });

  /* =============================================
     Mobile filter drawer
  ============================================= */

  var filterBtn = document.getElementById('mobile-filter-btn');
  var sidebar = document.getElementById('filter-sidebar');
  var overlay = document.getElementById('filter-overlay');
  var sidebarCloseBtn = document.getElementById('sidebar-close-btn');
  var applyBtn = document.getElementById('apply-filters-btn');

  function openFilterDrawer() {
    if (!sidebar) return;
    sidebar.classList.add('open');
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    filterBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    sidebarCloseBtn && sidebarCloseBtn.focus();
  }

  function closeFilterDrawer() {
    if (!sidebar) return;
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    filterBtn && filterBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    filterBtn && filterBtn.focus();
  }

  if (filterBtn) filterBtn.addEventListener('click', openFilterDrawer);
  if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', closeFilterDrawer);
  if (overlay) overlay.addEventListener('click', closeFilterDrawer);
  if (applyBtn) applyBtn.addEventListener('click', function () {
    applyFilters();
    closeFilterDrawer();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sidebar && sidebar.classList.contains('open')) {
      closeFilterDrawer();
    }
  });

  /* =============================================
     Price range dual slider
  ============================================= */

  var priceMin = document.getElementById('price-min');
  var priceMax = document.getElementById('price-max');
  var priceMinVal = document.getElementById('price-min-val');
  var priceMaxVal = document.getElementById('price-max-val');
  var priceFill = document.getElementById('price-fill');

  function formatPrice(val) {
    return '₹' + Number(val).toLocaleString('en-IN');
  }

  function updatePriceSlider() {
    if (!priceMin || !priceMax) return;
    var min = parseInt(priceMin.value);
    var max = parseInt(priceMax.value);
    var rangeMin = parseInt(priceMin.min);
    var rangeMax = parseInt(priceMin.max);

    if (min > max - 500) {
      priceMin.value = max - 500;
      min = max - 500;
    }

    var leftPct = ((min - rangeMin) / (rangeMax - rangeMin)) * 100;
    var rightPct = ((max - rangeMin) / (rangeMax - rangeMin)) * 100;

    if (priceFill) {
      priceFill.style.left = leftPct + '%';
      priceFill.style.width = (rightPct - leftPct) + '%';
    }

    if (priceMinVal) priceMinVal.textContent = formatPrice(min);
    if (priceMaxVal) priceMaxVal.textContent = formatPrice(max);
  }

  if (priceMin) priceMin.addEventListener('input', updatePriceSlider);
  if (priceMax) priceMax.addEventListener('input', function () {
    var min = parseInt(priceMin.value);
    var max = parseInt(priceMax.value);
    if (max < min + 500) {
      priceMax.value = min + 500;
    }
    updatePriceSlider();
  });

  updatePriceSlider();

  /* =============================================
     Sync both sort selects
  ============================================= */

  var sortDesktop = document.getElementById('sort-desktop');
  var sortMobile = document.getElementById('sort-mobile');

  function onSortChange(val) {
    if (sortDesktop) sortDesktop.value = val;
    if (sortMobile) sortMobile.value = val;
    sortAndRender(val);
  }

  if (sortDesktop) sortDesktop.addEventListener('change', function () {
    onSortChange(this.value);
  });
  if (sortMobile) sortMobile.addEventListener('change', function () {
    onSortChange(this.value);
  });

  /* =============================================
     Filtering & sorting logic
  ============================================= */

  var allCards = Array.from(document.querySelectorAll('#plp-grid .product-card'));
  var emptyState = document.getElementById('plp-empty');
  var countRange = document.getElementById('count-range');
  var countTotal = document.getElementById('count-total');
  var clearAllBtn = document.getElementById('clear-all-btn');
  var activeChips = document.getElementById('active-chips');
  var activeCountEl = document.getElementById('active-count');
  var emptyCloseBtn = document.getElementById('empty-clear-btn');

  function getActiveFilters() {
    var form = document.getElementById('filter-form');
    if (!form) return {};
    var active = {};
    var checkboxes = form.querySelectorAll('input[type="checkbox"]:checked');
    checkboxes.forEach(function (cb) {
      if (!active[cb.name]) active[cb.name] = [];
      active[cb.name].push(cb.value);
    });
    var minPrice = priceMin ? parseInt(priceMin.value) : 500;
    var maxPrice = priceMax ? parseInt(priceMax.value) : 10000;
    if (minPrice > 500 || maxPrice < 10000) {
      active['price'] = [minPrice, maxPrice];
    }
    return active;
  }

  function cardMatchesFilters(card, filters) {
    var keys = Object.keys(filters);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var vals = filters[key];

      if (key === 'price') {
        var cardPrice = parseInt(card.getAttribute('data-price') || '0');
        if (cardPrice < vals[0] || cardPrice > vals[1]) return false;
        continue;
      }

      var cardAttr = (card.getAttribute('data-' + key) || '').toLowerCase();
      var matched = vals.some(function (v) {
        return cardAttr.indexOf(v) !== -1;
      });
      if (!matched) return false;
    }
    return true;
  }

  function applyFilters() {
    var filters = getActiveFilters();
    var visible = [];

    allCards.forEach(function (card) {
      if (cardMatchesFilters(card, filters)) {
        card.hidden = false;
        visible.push(card);
      } else {
        card.hidden = true;
      }
    });

    var total = visible.length;
    if (emptyState) emptyState.hidden = total > 0;

    if (countRange) countRange.textContent = total > 0 ? '1–' + total : '0';
    if (countTotal) countTotal.textContent = total;

    renderChips(filters);
    updateActiveCount(filters);
  }

  function renderChips(filters) {
    if (!activeChips) return;
    activeChips.innerHTML = '';
    var hasAny = false;

    Object.keys(filters).forEach(function (key) {
      var vals = filters[key];
      if (key === 'price') {
        hasAny = true;
        var chip = makeChip('₹' + vals[0].toLocaleString('en-IN') + ' – ₹' + vals[1].toLocaleString('en-IN'), function () {
          if (priceMin) priceMin.value = 500;
          if (priceMax) priceMax.value = 10000;
          updatePriceSlider();
          applyFilters();
        });
        activeChips.appendChild(chip);
      } else {
        vals.forEach(function (v) {
          hasAny = true;
          var label = v.replace(/-/g, ' ');
          label = label.charAt(0).toUpperCase() + label.slice(1);
          var chip = makeChip(label, function () {
            var cb = document.querySelector('input[name="' + key + '"][value="' + v + '"]');
            if (cb) {
              cb.checked = false;
              applyFilters();
            }
          });
          activeChips.appendChild(chip);
        });
      }
    });

    activeChips.hidden = !hasAny;
  }

  function makeChip(label, onRemove) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-chip';
    btn.setAttribute('aria-label', 'Remove filter: ' + label);
    btn.innerHTML = label + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    btn.addEventListener('click', onRemove);
    return btn;
  }

  function updateActiveCount(filters) {
    if (!activeCountEl) return;
    var n = 0;
    Object.keys(filters).forEach(function (k) {
      n += k === 'price' ? 1 : filters[k].length;
    });
    activeCountEl.hidden = n === 0;
    activeCountEl.textContent = n + ' active';
  }

  function clearFilters() {
    var form = document.getElementById('filter-form');
    if (form) {
      form.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
        cb.checked = false;
      });
    }
    if (priceMin) priceMin.value = 500;
    if (priceMax) priceMax.value = 10000;
    updatePriceSlider();
    applyFilters();
  }

  if (clearAllBtn) clearAllBtn.addEventListener('click', clearFilters);
  if (emptyCloseBtn) emptyCloseBtn.addEventListener('click', clearFilters);

  document.querySelectorAll('#filter-form input[type="checkbox"]').forEach(function (cb) {
    cb.addEventListener('change', applyFilters);
  });

  if (priceMin) priceMin.addEventListener('change', applyFilters);
  if (priceMax) priceMax.addEventListener('change', applyFilters);

  /* =============================================
     Sort
  ============================================= */

  function sortAndRender(method) {
    var grid = document.getElementById('plp-grid');
    if (!grid) return;

    var visible = allCards.filter(function (c) { return !c.hidden; });
    var sorted = visible.slice();

    if (method === 'price-asc') {
      sorted.sort(function (a, b) {
        return parseInt(a.getAttribute('data-price')) - parseInt(b.getAttribute('data-price'));
      });
    } else if (method === 'price-desc') {
      sorted.sort(function (a, b) {
        return parseInt(b.getAttribute('data-price')) - parseInt(a.getAttribute('data-price'));
      });
    } else if (method === 'alpha') {
      sorted.sort(function (a, b) {
        return (a.getAttribute('data-name') || '').localeCompare(b.getAttribute('data-name') || '');
      });
    }

    sorted.forEach(function (card) {
      grid.appendChild(card);
    });
  }

  /* =============================================
     Wishlist toggle
  ============================================= */

  document.querySelectorAll('.btn-wish-card').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      btn.classList.toggle('wished');
      var wished = btn.classList.contains('wished');
      btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace(
        wished ? 'Add' : 'Remove', wished ? 'Remove' : 'Add'
      ));
    });
  });

  /* =============================================
     Also-Like Carousel
  ============================================= */

  var track = document.getElementById('also-like-track');
  var viewport = document.getElementById('also-like-viewport');
  var prevBtn = document.querySelector('.carousel-prev');
  var nextBtn = document.querySelector('.carousel-next');

  var currentSlide = 0;

  function getVisibleCount() {
    var w = window.innerWidth;
    if (w >= 1024) return 4;
    if (w >= 640) return 3;
    return 2;
  }

  function getTotalSlides() {
    if (!track) return 0;
    var cards = track.querySelectorAll('.also-like-card');
    return Math.max(0, cards.length - getVisibleCount());
  }

  function goToSlide(index) {
    if (!track || !viewport) return;
    var cards = track.querySelectorAll('.also-like-card');
    if (!cards.length) return;

    currentSlide = Math.max(0, Math.min(index, getTotalSlides()));

    var cardWidth = cards[0].getBoundingClientRect().width;
    var gap = parseFloat(getComputedStyle(track).gap) || 0;
    var offset = currentSlide * (cardWidth + gap);

    track.style.transform = 'translateX(-' + offset + 'px)';

    if (prevBtn) prevBtn.disabled = currentSlide === 0;
    if (nextBtn) nextBtn.disabled = currentSlide >= getTotalSlides();
  }

  if (prevBtn) prevBtn.addEventListener('click', function () { goToSlide(currentSlide - 1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { goToSlide(currentSlide + 1); });

  window.addEventListener('resize', function () {
    goToSlide(0);
  });

  goToSlide(0);

  /* =============================================
     Pagination (UI only — simulates page change)
  ============================================= */

  var pageNums = document.querySelectorAll('.page-num');
  var pagePrev = document.querySelector('.page-prev');
  var pageNext = document.querySelector('.page-next');

  function getActivePage() {
    var active = document.querySelector('.page-num--active');
    return active ? parseInt(active.textContent) : 1;
  }

  function setActivePage(btn) {
    pageNums.forEach(function (p) {
      p.classList.remove('page-num--active');
      p.removeAttribute('aria-current');
    });
    btn.classList.add('page-num--active');
    btn.setAttribute('aria-current', 'page');

    var pageVal = parseInt(btn.textContent);
    var totalPages = pageNums.length;
    if (pagePrev) pagePrev.disabled = pageVal === 1;
    if (pageNext) pageNext.disabled = pageVal === totalPages;

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  pageNums.forEach(function (btn) {
    btn.addEventListener('click', function () { setActivePage(btn); });
  });

  if (pagePrev) pagePrev.addEventListener('click', function () {
    var current = getActivePage();
    var target = document.querySelector('.page-num:nth-child(' + (current - 1) + ')');
    if (target) setActivePage(target);
  });

  if (pageNext) pageNext.addEventListener('click', function () {
    var current = getActivePage();
    var target = document.querySelector('.page-num:nth-child(' + (current + 1) + ')');
    if (target) setActivePage(target);
  });

  /* =============================================
     Newsletter form
  ============================================= */

  var nlForm = document.querySelector('.plp-newsletter-form');
  if (nlForm) {
    nlForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = nlForm.querySelector('input[type="email"]');
      if (!input || !input.value) return;
      var btn = nlForm.querySelector('button[type="submit"]');
      if (btn) {
        btn.textContent = 'Thank you!';
        btn.disabled = true;
      }
      input.value = '';
    });
  }

  /* =============================================
     Scroll reveal (reuses .reveal / .visible
     pattern from script.js — safe to call again
     since script.js uses unobserve after firing)
  ============================================= */

  if ('IntersectionObserver' in window) {
    var plpReveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          plpReveal.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    document.querySelectorAll('#main-content .reveal').forEach(function (el) {
      if (!el.classList.contains('visible')) {
        plpReveal.observe(el);
      }
    });
  } else {
    document.querySelectorAll('#main-content .reveal').forEach(function (el) {
      el.classList.add('visible');
    });
  }

})();
