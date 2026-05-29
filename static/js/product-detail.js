(function () {
  'use strict';

  /* ─────────────────────────────────────────
     Gallery image data
  ───────────────────────────────────────── */
  var GALLERY_IMAGES = [
    {
      src: 'static/images/349eb3_4dc16e35890d413789acab81cf711438~mv2.jpg',
      alt: 'Soft Handloom Cotton Saree in Terracotta — full view'
    },
    {
      src: 'static/images/349eb3_4bef0efe34a04b6282ee9937a59f320c~mv2.jpg',
      alt: 'Terracotta saree — print texture closeup'
    },
    {
      src: 'static/images/349eb3_ffc9f7f61e524c9b866440a1b60cc5c3~mv2.jpg',
      alt: 'Terracotta saree — pallu detail'
    },
    {
      src: 'static/images/349eb3_ac26e866be3b4c0ca9e60033919aadd6~mv2.jpeg',
      alt: 'Terracotta saree — styled drape'
    },
    {
      src: 'static/images/349eb3_ea33c096f42048858a2dd17be229bb0c~mv2.jpg',
      alt: 'Terracotta saree — border detail'
    },
    {
      src: 'static/images/349eb3_f1ba1f0924c147c6ace35017f0c700f3~mv2.jpg',
      alt: 'Terracotta saree — full styled look'
    }
  ];

  var currentGalleryIndex = 0;

  /* ─────────────────────────────────────────
     Desktop Image Gallery
  ───────────────────────────────────────── */

  var mainWrap = document.getElementById('pdp-main-wrap');
  var mainImg = document.getElementById('pdp-main-img');
  var thumbBtns = document.querySelectorAll('.pdp-thumb');

  function setGalleryImage(index) {
    if (index < 0 || index >= GALLERY_IMAGES.length) return;
    currentGalleryIndex = index;

    if (mainImg) {
      mainImg.src = GALLERY_IMAGES[index].src;
      mainImg.alt = GALLERY_IMAGES[index].alt;
      mainImg.classList.remove('is-zoomed');
    }

    thumbBtns.forEach(function (btn, i) {
      btn.classList.toggle('pdp-thumb--active', i === index);
      btn.setAttribute('aria-pressed', String(i === index));
    });

    setMobileSlide(index);
    setLightboxImage(index);
  }

  thumbBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var idx = parseInt(btn.getAttribute('data-index'));
      setGalleryImage(idx);
    });
  });

  /* ─────────────────────────────────────────
     Desktop Zoom: in-place scale on hover
  ───────────────────────────────────────── */

  if (mainWrap && mainImg) {

    mainWrap.addEventListener('mouseenter', function () {
      mainImg.classList.add('is-zoomed');
    });

    mainWrap.addEventListener('mouseleave', function () {
      mainImg.classList.remove('is-zoomed');
      mainImg.style.transformOrigin = '50% 50%';
    });

    mainWrap.addEventListener('mousemove', function (e) {
      if (!mainImg.classList.contains('is-zoomed')) return;
      var rect = mainWrap.getBoundingClientRect();
      var x = ((e.clientX - rect.left) / rect.width) * 100;
      var y = ((e.clientY - rect.top) / rect.height) * 100;
      mainImg.style.transformOrigin = x + '% ' + y + '%';
    });

    mainWrap.addEventListener('click', function () {
      openLightbox(currentGalleryIndex);
    });
  }

  /* ─────────────────────────────────────────
     Mobile Gallery: scroll-snap + dots
  ───────────────────────────────────────── */

  var mobileSlides = document.getElementById('pdp-mobile-slides');
  var slideDots = document.querySelectorAll('.pdp-dot');

  function setMobileSlide(index) {
    if (!mobileSlides) return;
    var slideEl = mobileSlides.children[index];
    if (slideEl) {
      mobileSlides.scrollTo({ left: slideEl.offsetLeft, behavior: 'smooth' });
    }
    slideDots.forEach(function (dot, i) {
      dot.classList.toggle('pdp-dot--active', i === index);
    });
  }

  if (mobileSlides) {
    var scrollTimeout;
    mobileSlides.addEventListener('scroll', function () {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(function () {
        var slideWidth = mobileSlides.offsetWidth;
        var idx = Math.round(mobileSlides.scrollLeft / slideWidth);
        currentGalleryIndex = idx;
        slideDots.forEach(function (dot, i) {
          dot.classList.toggle('pdp-dot--active', i === idx);
        });
        thumbBtns.forEach(function (btn, i) {
          btn.classList.toggle('pdp-thumb--active', i === idx);
          btn.setAttribute('aria-pressed', String(i === idx));
        });
      }, 80);
    }, { passive: true });
  }

  /* Mobile zoom buttons open lightbox */
  document.querySelectorAll('.pdp-mobile-zoom-btn').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var idx = parseInt(btn.getAttribute('data-index'));
      openLightbox(idx);
    });
  });

  /* Desktop zoom button */
  var zoomBtn = document.getElementById('pdp-zoom-btn');
  if (zoomBtn) {
    zoomBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openLightbox(currentGalleryIndex);
    });
  }

  /* ─────────────────────────────────────────
     Lightbox
  ───────────────────────────────────────── */

  var lightbox = document.getElementById('pdp-lightbox');
  var lbImg = document.getElementById('pdp-lb-img');
  var lbCounter = document.getElementById('pdp-lb-counter');
  var lbClose = document.getElementById('pdp-lb-close');
  var lbPrev = document.getElementById('pdp-lb-prev');
  var lbNext = document.getElementById('pdp-lb-next');
  var lbOverlay = document.getElementById('pdp-lb-overlay');
  var lbThumbBtns = document.querySelectorAll('.pdp-lb-thumb');
  var lbCurrentIndex = 0;
  var lbFocusOrigin = null;

  function setLightboxImage(index) {
    lbCurrentIndex = Math.max(0, Math.min(index, GALLERY_IMAGES.length - 1));

    if (lbImg) {
      lbImg.style.opacity = '0';
      lbImg.src = GALLERY_IMAGES[lbCurrentIndex].src;
      lbImg.alt = GALLERY_IMAGES[lbCurrentIndex].alt;
      lbImg.onload = function () { lbImg.style.opacity = '1'; };
    }

    if (lbCounter) {
      lbCounter.textContent = (lbCurrentIndex + 1) + ' / ' + GALLERY_IMAGES.length;
    }

    lbThumbBtns.forEach(function (btn, i) {
      btn.classList.toggle('pdp-lb-thumb--active', i === lbCurrentIndex);
    });

    if (lbPrev) lbPrev.disabled = lbCurrentIndex === 0;
    if (lbNext) lbNext.disabled = lbCurrentIndex === GALLERY_IMAGES.length - 1;
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lbFocusOrigin = document.activeElement;
    setLightboxImage(index);
    lightbox.classList.add('lb-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('lb-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lbFocusOrigin) lbFocusOrigin.focus();
  }

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbOverlay) lbOverlay.addEventListener('click', closeLightbox);

  if (lbPrev) lbPrev.addEventListener('click', function () {
    setLightboxImage(lbCurrentIndex - 1);
  });

  if (lbNext) lbNext.addEventListener('click', function () {
    setLightboxImage(lbCurrentIndex + 1);
  });

  lbThumbBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var idx = parseInt(btn.getAttribute('data-lb-index'));
      setLightboxImage(idx);
    });
  });

  /* Keyboard navigation in lightbox */
  document.addEventListener('keydown', function (e) {
    if (!lightbox || !lightbox.classList.contains('lb-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') setLightboxImage(lbCurrentIndex - 1);
    if (e.key === 'ArrowRight') setLightboxImage(lbCurrentIndex + 1);
  });

  /* Touch swipe in lightbox */
  var lbImgWrap = document.getElementById('pdp-lb-img-wrap');
  var lbTouchStartX = 0;

  if (lbImgWrap) {
    lbImgWrap.addEventListener('touchstart', function (e) {
      lbTouchStartX = e.touches[0].clientX;
    }, { passive: true });

    lbImgWrap.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - lbTouchStartX;
      if (Math.abs(dx) > 50) {
        if (dx < 0) setLightboxImage(lbCurrentIndex + 1);
        else setLightboxImage(lbCurrentIndex - 1);
      }
    }, { passive: true });
  }

  /* ─────────────────────────────────────────
     Colour variation
  ───────────────────────────────────────── */

  var colorInputs = document.querySelectorAll('input[name="pdp-color"]');
  var selectedColorEl = document.getElementById('selected-color');
  var pdpInfo = document.getElementById('pdp-info');

  colorInputs.forEach(function (input) {
    input.addEventListener('change', function () {
      var name = input.getAttribute('data-color-name') || input.value;
      if (selectedColorEl) selectedColorEl.textContent = name;
      if (pdpInfo) pdpInfo.setAttribute('data-color', input.value);
    });
  });

  /* ─────────────────────────────────────────
     Size selection
  ───────────────────────────────────────── */

  var sizeInputs = document.querySelectorAll('input[name="pdp-size"]');
  var selectedSizeEl = document.getElementById('selected-size');
  var sizeOptions = document.querySelectorAll('.pdp-size-btn');

  sizeInputs.forEach(function (input) {
    input.addEventListener('change', function () {
      var name = input.getAttribute('data-size-name') || input.value;
      if (selectedSizeEl) selectedSizeEl.textContent = name;
      if (pdpInfo) pdpInfo.setAttribute('data-size', input.value);

      sizeOptions.forEach(function (btn) {
        var btnInput = btn.querySelector('input[type="radio"]');
        btn.classList.toggle('pdp-size-btn--active', btnInput && btnInput.checked);
      });
    });
  });

  /* ─────────────────────────────────────────
     Quantity selector
  ───────────────────────────────────────── */

  var qtyInput = document.getElementById('pdp-qty');
  var qtyDec = document.getElementById('qty-dec');
  var qtyInc = document.getElementById('qty-inc');

  function getQty() { return parseInt(qtyInput ? qtyInput.value : 1) || 1; }

  if (qtyDec) {
    qtyDec.addEventListener('click', function () {
      var v = getQty();
      if (v > 1 && qtyInput) qtyInput.value = v - 1;
    });
  }

  if (qtyInc) {
    qtyInc.addEventListener('click', function () {
      var v = getQty();
      var max = parseInt(qtyInput.max) || 10;
      if (v < max && qtyInput) qtyInput.value = v + 1;
    });
  }

  /* ─────────────────────────────────────────
     Add to Bag / Buy Now
  ───────────────────────────────────────── */

  var toast = document.getElementById('pdp-toast');
  var toastTimeout;

  function showToast(msg) {
    if (!toast) return;
    clearTimeout(toastTimeout);
    var span = toast.querySelector('span') || toast;
    if (toast.childNodes.length > 1) {
      toast.lastChild.textContent = ' ' + msg;
    }
    toast.classList.add('show');
    toast.setAttribute('aria-hidden', 'false');
    toastTimeout = setTimeout(function () {
      toast.classList.remove('show');
      toast.setAttribute('aria-hidden', 'true');
    }, 2800);
  }

  var addToBagBtn = document.getElementById('btn-add-to-bag');
  var buyNowBtn = document.getElementById('btn-buy-now');
  var stickyBtn = document.getElementById('pdp-sticky-bag');

  function handleAddToBag() {
    var color = document.querySelector('input[name="pdp-color"]:checked');
    var size = document.querySelector('input[name="pdp-size"]:checked');
    var qty = getQty();
    var colorName = color ? color.getAttribute('data-color-name') : 'Terracotta';
    var sizeName = size ? size.getAttribute('data-size-name') : 'Free Size';
    showToast('Added to bag — ' + colorName + ', ' + sizeName + ', Qty: ' + qty);
  }

  if (addToBagBtn) addToBagBtn.addEventListener('click', handleAddToBag);
  if (stickyBtn) stickyBtn.addEventListener('click', handleAddToBag);

  if (buyNowBtn) {
    buyNowBtn.addEventListener('click', function () {
      showToast('Proceeding to checkout…');
    });
  }

  /* ─────────────────────────────────────────
     Wishlist toggle
  ───────────────────────────────────────── */

  var wishlistPdpBtn = document.getElementById('btn-wishlist-pdp');
  var wishlistLabel = wishlistPdpBtn ? wishlistPdpBtn.querySelector('.wishlist-label') : null;

  if (wishlistPdpBtn) {
    wishlistPdpBtn.addEventListener('click', function () {
      var isWished = wishlistPdpBtn.classList.toggle('wished');
      wishlistPdpBtn.setAttribute('aria-pressed', String(isWished));
      if (wishlistLabel) {
        wishlistLabel.textContent = isWished ? 'Saved to Wishlist' : 'Save to Wishlist';
      }
      if (isWished) showToast('Saved to wishlist');
    });
  }

  /* ─────────────────────────────────────────
     Accordion sections
  ───────────────────────────────────────── */

  var accBtns = document.querySelectorAll('.pdp-acc-btn');

  accBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      var bodyId = btn.getAttribute('aria-controls');
      var body = document.getElementById(bodyId);
      if (!body) return;

      btn.setAttribute('aria-expanded', String(!expanded));
      body.hidden = expanded;
    });
  });

  /* ─────────────────────────────────────────
     Related & Recently Viewed carousels
  ───────────────────────────────────────── */

  function initCarousel(trackId, prevBtnSel, nextBtnSel) {
    var track = document.getElementById(trackId);
    var prevBtn = document.querySelector(prevBtnSel);
    var nextBtn = document.querySelector(nextBtnSel);
    if (!track) return;

    var pos = 0;

    function getCardWidth() {
      var card = track.firstElementChild;
      if (!card) return 0;
      var style = getComputedStyle(track);
      var gap = parseFloat(style.gap) || 0;
      return card.getBoundingClientRect().width + gap;
    }

    function getVisibleCount() {
      if (!track.parentElement) return 2;
      var vpWidth = track.parentElement.getBoundingClientRect().width;
      var cw = getCardWidth();
      return cw > 0 ? Math.round(vpWidth / cw) : 2;
    }

    function getTotalCards() {
      return track.children.length;
    }

    function goTo(index) {
      var max = Math.max(0, getTotalCards() - getVisibleCount());
      pos = Math.max(0, Math.min(index, max));
      track.style.transform = 'translateX(-' + (pos * getCardWidth()) + 'px)';
      if (prevBtn) prevBtn.disabled = pos === 0;
      if (nextBtn) nextBtn.disabled = pos >= max;
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(pos - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(pos + 1); });

    goTo(0);

    window.addEventListener('resize', function () { goTo(0); });
  }

  initCarousel('pdp-related-track', '.pdp-rel-prev', '.pdp-rel-next');
  initCarousel('pdp-rv-track', '.pdp-rv-prev', '.pdp-rv-next');

  /* ─────────────────────────────────────────
     Sticky Add to Bag bar (mobile)
     Appears when primary CTAs scroll out of view
  ───────────────────────────────────────── */

  var stickyBar = document.getElementById('pdp-sticky-bar');
  var ctaPrimary = document.querySelector('.pdp-cta-primary');

  if (stickyBar && ctaPrimary) {
    var stickyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        stickyBar.classList.toggle('visible', !entry.isIntersecting);
      });
    }, { threshold: 0, rootMargin: '-60px 0px 0px 0px' });

    stickyObserver.observe(ctaPrimary);
  }

  /* ─────────────────────────────────────────
     Newsletter
  ───────────────────────────────────────── */

  var nlForm = document.querySelector('.pdp-newsletter-form');
  if (nlForm) {
    nlForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = nlForm.querySelector('input[type="email"]');
      if (!input || !input.value) return;
      var btn = nlForm.querySelector('button[type="submit"]');
      if (btn) { btn.textContent = 'Thank you!'; btn.disabled = true; }
      input.value = '';
    });
  }

  /* ─────────────────────────────────────────
     Scroll reveal
     Reuses the same .reveal / .visible pattern
     from script.js (IntersectionObserver fires
     once, then unobserves — safe to re-observe
     any elements script.js hasn't seen yet)
  ───────────────────────────────────────── */

  if ('IntersectionObserver' in window) {
    var pdpReveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          pdpReveal.unobserve(entry.target);
        }
      });
    }, { threshold: 0.07, rootMargin: '0px 0px -30px 0px' });

    document.querySelectorAll('#main-content .reveal').forEach(function (el) {
      if (!el.classList.contains('visible')) {
        pdpReveal.observe(el);
      }
    });
  } else {
    document.querySelectorAll('#main-content .reveal').forEach(function (el) {
      el.classList.add('visible');
    });
  }

})();
