(() => {
  const { CATEGORIES, HERO_SLIDES, PHOTOS } = window.THORPELAND_DATA;

/* ==========================================================================
   Header Scroll State & Mobile Navigation
   ========================================================================== */
function initHeader() {
  const header = document.getElementById('site-header');
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('primary-nav');

  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };

    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!isOpen);
    });

    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }
}

/* ==========================================================================
   Hero Slideshow (index.html)
   ========================================================================== */
function initHeroSlideshow() {
  const slidesContainer = document.getElementById('hero-slides');
  const dotsContainer = document.getElementById('hero-dots');
  const genreEl = document.getElementById('hero-genre');
  const titleEl = document.getElementById('hero-title');
  const prevBtn = document.getElementById('hero-prev');
  const nextBtn = document.getElementById('hero-next');
  const pauseBtn = document.getElementById('hero-pause');

  if (!slidesContainer || !dotsContainer) return;

  const slides = [...slidesContainer.querySelectorAll('.hero-slide')];
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let isPaused = prefersReduced;
  let timerId = null;

  dotsContainer.innerHTML = HERO_SLIDES.map(
    (s, idx) =>
      `<button type="button" class="hero-dot" role="tab" aria-selected="${idx === 0}" aria-label="Show ${s.title}" data-index="${idx}"></button>`
  ).join('');

  const dots = [...dotsContainer.querySelectorAll('.hero-dot')];

  function goToSlide(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current));
    dots.forEach((dot, i) => dot.setAttribute('aria-selected', String(i === current)));

    const meta = HERO_SLIDES[current];
    if (genreEl) genreEl.textContent = meta.genre;
    if (titleEl) titleEl.textContent = meta.title;
  }

  function startTimer() {
    stopTimer();
    if (isPaused) return;
    timerId = setInterval(() => goToSlide(current + 1), 6500);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function updatePauseBtn() {
    if (!pauseBtn) return;
    pauseBtn.setAttribute('aria-pressed', String(isPaused));
    pauseBtn.setAttribute('aria-label', isPaused ? 'Play slideshow' : 'Pause slideshow');
    pauseBtn.innerHTML = isPaused ? '&#9654;' : '&#10074;&#10074;';
  }

  dotsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.hero-dot');
    if (!btn) return;
    goToSlide(Number(btn.dataset.index));
    startTimer();
  });

  prevBtn?.addEventListener('click', () => {
    goToSlide(current - 1);
    startTimer();
  });

  nextBtn?.addEventListener('click', () => {
    goToSlide(current + 1);
    startTimer();
  });

  pauseBtn?.addEventListener('click', () => {
    isPaused = !isPaused;
    updatePauseBtn();
    if (isPaused) stopTimer();
    else startTimer();
  });

  updatePauseBtn();
  startTimer();
}

/* ==========================================================================
   Scroll-Driven Reveal Fallback (Modern Web Guidance)
   ========================================================================== */
let revealObserver = null;

function observeReveals(root = document) {
  const supportsViewTimeline = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  const noReducedMotion = matchMedia('(prefers-reduced-motion: no-preference)').matches;
  if (supportsViewTimeline || !noReducedMotion) return;

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 }
    );
  }

  root.querySelectorAll('.reveal-on-scroll').forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1), transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
    revealObserver.observe(el);
  });
}

/* ==========================================================================
   Portfolio Genre Strip, Filtering & Native <dialog> Lightbox (index.html)
   ========================================================================== */
function initPortfolio() {
  const genreStrip = document.getElementById('genre-strip');
  const filterBar = document.getElementById('filter-bar');
  const grid = document.getElementById('masonry-grid');
  const taglineEl = document.getElementById('gallery-active-tagline');
  const lightbox = document.getElementById('lightbox');

  if (!filterBar || !grid || !lightbox) return;

  const counts = CATEGORIES.reduce((acc, cat) => {
    acc[cat.id] = cat.id === 'all' ? PHOTOS.length : PHOTOS.filter((p) => p.category === cat.id).length;
    return acc;
  }, {});

  if (genreStrip) {
    const genreCats = CATEGORIES.filter((c) => c.id !== 'all');
    genreStrip.innerHTML = genreCats
      .map(
        (cat) => `
        <button type="button" class="genre-card reveal-on-scroll" data-category="${cat.id}">
          <img src="${cat.cover}" alt="${cat.label} photography preview" loading="lazy" width="400" height="500">
          <div class="genre-card-body">
            <span class="genre-card-count">${counts[cat.id]} Works</span>
            <h3 class="genre-card-title">${cat.label}</h3>
          </div>
        </button>
      `
      )
      .join('');

    genreStrip.addEventListener('click', (e) => {
      const card = e.target.closest('.genre-card');
      if (!card) return;
      setCategory(card.dataset.category, true);
      document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  filterBar.innerHTML = CATEGORIES.map(
    (cat) => `
      <button type="button" class="filter-pill" data-category="${cat.id}" aria-pressed="${cat.id === 'all'}">
        <span>${cat.label}</span>
        <span class="pill-count">${counts[cat.id]}</span>
      </button>
    `
  ).join('');

  let activeCategory = 'all';
  let filteredPhotos = [...PHOTOS];
  let activeLightboxIndex = 0;

  function renderGrid() {
    grid.innerHTML = filteredPhotos
      .map(
        (photo, idx) => `
        <button
          type="button"
          class="photo-card reveal-on-scroll"
          data-index="${idx}"
          aria-label="Inspect ${photo.title} (${photo.categoryLabel})"
        >
          <img
            src="${photo.thumb || photo.src}"
            alt="${photo.title} — ${photo.caption}"
            loading="lazy"
            style="aspect-ratio: ${photo.aspectRatio};"
          >
          <div class="photo-card-overlay">
            <div class="photo-card-genre">${photo.categoryLabel}</div>
            <h3 class="photo-card-title">${photo.title}</h3>
          </div>
        </button>
      `
      )
      .join('');
    observeReveals(grid);
  }

  function setCategory(categoryId, updateHash = false) {
    const valid = CATEGORIES.some((c) => c.id === categoryId);
    activeCategory = valid ? categoryId : 'all';
    filteredPhotos =
      activeCategory === 'all' ? [...PHOTOS] : PHOTOS.filter((p) => p.category === activeCategory);

    filterBar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.category === activeCategory));
    });

    const catObj = CATEGORIES.find((c) => c.id === activeCategory);
    if (taglineEl && catObj) {
      taglineEl.textContent = `${catObj.tagline} Click any frame to inspect in full detail.`;
    }

    if (updateHash) {
      const nextHash = activeCategory === 'all' ? '#gallery' : `#${activeCategory}`;
      history.replaceState(null, '', nextHash);
    }

    renderGrid();
  }

  filterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-pill');
    if (!btn) return;
    setCategory(btn.dataset.category, true);
  });

  // Lightbox elements
  const lbImg = document.getElementById('lightbox-img');
  const lbTitle = document.getElementById('lightbox-title');
  const lbGenre = document.getElementById('lightbox-genre');
  const lbCaption = document.getElementById('lightbox-caption');
  const lbMood = document.getElementById('lightbox-mood');
  const lbExif = document.getElementById('lightbox-exif');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbInquire = document.getElementById('lightbox-inquire');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');

  function showLightboxPhoto(index) {
    activeLightboxIndex = (index + filteredPhotos.length) % filteredPhotos.length;
    const photo = filteredPhotos[activeLightboxIndex];
    if (!photo) return;

    lbImg.src = photo.src;
    lbImg.alt = `${photo.title} — ${photo.caption}`;
    lbTitle.textContent = photo.title;
    lbGenre.textContent = photo.categoryLabel;
    lbCaption.textContent = photo.caption;
    lbMood.textContent = `Palette & Mood: ${photo.mood}`;

    if (photo.exif) {
      lbExif.hidden = false;
      lbExif.textContent = photo.exif;
    } else {
      lbExif.hidden = true;
      lbExif.textContent = '';
    }

    const num = String(activeLightboxIndex + 1).padStart(2, '0');
    const total = String(filteredPhotos.length).padStart(2, '0');
    lbCounter.textContent = `${num} / ${total}`;
    lbInquire.href = `contact.html?print=${encodeURIComponent(photo.title)}`;
  }

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.photo-card');
    if (!card) return;
    showLightboxPhoto(Number(card.dataset.index));
    lightbox.showModal();
  });

  lbPrev?.addEventListener('click', () => showLightboxPhoto(activeLightboxIndex - 1));
  lbNext?.addEventListener('click', () => showLightboxPhoto(activeLightboxIndex + 1));

  lbInquire?.addEventListener('click', () => {
    const photo = filteredPhotos[activeLightboxIndex];
    if (photo) sessionStorage.setItem('thorpeland_selected_print', photo.title);
  });

  lightbox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      showLightboxPhoto(activeLightboxIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      showLightboxPhoto(activeLightboxIndex + 1);
    }
  });

  lightbox.addEventListener('close', () => {
    lightbox.returnValue = '';
  });

  // Fallback for browsers without <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    lightbox.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, lightbox);
    });
    lightbox.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, lightbox)) lightbox.close();
    });
  }

  // Initialize from URL hash if present (e.g. index.html#infrared)
  const initialHash = window.location.hash.replace('#', '');
  if (CATEGORIES.some((c) => c.id === initialHash && initialHash !== 'all')) {
    setCategory(initialHash, false);
    requestAnimationFrame(() => {
      document.getElementById('gallery')?.scrollIntoView();
    });
  } else {
    setCategory('all', false);
  }
}

/* ==========================================================================
   Accessible Contact Form & Validation (contact.html)
   ========================================================================== */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const successPanel = document.getElementById('form-success');
  const successName = document.getElementById('success-name');
  const successSummary = document.getElementById('success-summary');
  const errorPanel = document.getElementById('form-error');
  const submitBtn = document.getElementById('submit-btn');
  const resetBtn = document.getElementById('reset-form-btn');
  if (!form) return;

  // Prefill from ?print=... URL parameter or sessionStorage fallback
  const params = new URLSearchParams(window.location.search);
  const printParam = params.get('print') || sessionStorage.getItem('thorpeland_selected_print');
  if (printParam) {
    sessionStorage.removeItem('thorpeland_selected_print');
    const subjectInput = document.getElementById('subject');
    const typeSelect = document.getElementById('inquiry-type');
    if (subjectInput) subjectInput.value = printParam;
    if (typeSelect) typeSelect.value = 'Fine Art Print';
  }

  // Polite live region for screen reader error announcements
  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);
  let announceTimer;
  let announcedField;

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const isFieldInvalid = (el) => {
    if (supportsUserInvalid) return el.matches(':user-invalid');
    return el.classList.contains('user-invalid-fallback');
  };

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const invalid = isFieldInvalid(el);
    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  // Fallback for browsers without :user-invalid
  if (!supportsUserInvalid) {
    const updateFallback = (input) => {
      const valid = input.validity.valid;
      input.classList.toggle('user-invalid-fallback', !valid);
      input.classList.toggle('user-valid-fallback', valid);
    };

    form.addEventListener(
      'blur',
      (e) => {
        const input = e.target;
        if (!input.checkValidity) return;
        const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(input, state);
        if (state.hasInteracted) updateFallback(input);
      },
      true
    );

    const onInputOrChange = (e) => {
      const input = e.target;
      if (!input.checkValidity) return;
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(input, state);
      if (state.hasBlurred) updateFallback(input);
    };
    form.addEventListener('input', onInputOrChange);
    form.addEventListener('change', onInputOrChange);
  }

  form.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));

  form.addEventListener('blur', (e) => syncAria(e.target, true), true);
  form.addEventListener('input', (e) => {
    if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
  });
  form.addEventListener('change', (e) => syncAria(e.target, true), true);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const controls = [...form.querySelectorAll('input:not([name="_honey"]), select, textarea')];
    let firstInvalid = null;

    for (const el of controls) {
      if (!el.validity.valid) {
        if (!supportsUserInvalid) {
          el.classList.add('user-invalid-fallback');
          el.classList.remove('user-valid-fallback');
        }
        announced.add(el);
        syncAria(el);
        if (!firstInvalid) firstInvalid = el;
      }
    }

    // Trigger native browser constraint tracking for :user-invalid when supported
    if (firstInvalid) {
      form.reportValidity();
      firstInvalid.focus();
      return;
    }

    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const type = String(data.get('inquiryType') || '').trim();
    const subject = String(data.get('subject') || '').trim();
    const message = String(data.get('message') || '').trim();

    if (errorPanel) errorPanel.hidden = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';
    }

    const emailSubject = `Thorpeland Inquiry — ${type}${subject ? `: ${subject}` : ''}`;
    const payload = {
      name,
      email,
      inquiryType: type,
      subject,
      message,
      _subject: emailSubject,
      _replyto: email,
      _template: 'table',
      _honey: '',
    };

    try {
      const endpoint = `https://formsubmit.co/ajax/${atob('dGhvcnBlMzIyQGdtYWlsLmNvbQ==')}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      if (successName) successName.textContent = name;
      if (successSummary) {
        successSummary.textContent = `Your ${type.toLowerCase()} inquiry${subject ? ` regarding "${subject}"` : ''} has been sent to Thorpe. He typically responds within 1–2 business days.`;
      }

      form.hidden = true;
      if (successPanel) {
        successPanel.hidden = false;
        successPanel.focus();
      }
    } catch {
      if (errorPanel) errorPanel.hidden = false;
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Inquiry';
      }
    }
  });

  resetBtn?.addEventListener('click', () => {
    form.reset();
    if (errorPanel) errorPanel.hidden = true;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Inquiry';
    }
    form.querySelectorAll('input:not([name="_honey"]), select, textarea').forEach((el) => {
      el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
      dirtyState.delete(el);
      syncAria(el);
    });
    if (successPanel) successPanel.hidden = true;
    form.hidden = false;
    document.getElementById('name')?.focus();
  });
}

/* ==========================================================================
   Photo Right-Click & Drag Protection
   ========================================================================== */
function initPhotoProtection() {
  const PROTECTED_PHOTO_SELECTOR =
    '.photo-card, .photo-card img, .lightbox-stage, #lightbox-img, .hero-slide, .hero-slide img, .genre-card, .genre-card img, .pillar-card img, .portrait-frame img';

  const toast = document.createElement('div');
  toast.id = 'copy-warning-toast';
  toast.className = 'copy-warning-toast';
  toast.setAttribute('role', 'alert');
  toast.setAttribute('popover', 'manual');
  toast.textContent = 'Copying photos is not allowed.';
  document.body.append(toast);

  const supportsPopover = typeof toast.showPopover === 'function';
  let hideTimer = null;

  function showCopyWarning() {
    clearTimeout(hideTimer);
    if (supportsPopover) {
      try {
        if (toast.matches(':popover-open')) toast.hidePopover();
        toast.showPopover();
      } catch {
        toast.classList.add('is-visible');
      }
    } else {
      toast.classList.add('is-visible');
    }

    hideTimer = setTimeout(() => {
      if (supportsPopover) {
        try {
          if (toast.matches(':popover-open')) toast.hidePopover();
        } catch {
          toast.classList.remove('is-visible');
        }
      } else {
        toast.classList.remove('is-visible');
      }
    }, 2800);
  }

  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest?.(PROTECTED_PHOTO_SELECTOR)) {
      e.preventDefault();
      showCopyWarning();
    }
  });

  document.addEventListener('dragstart', (e) => {
    if (e.target.closest?.(PROTECTED_PHOTO_SELECTOR)) {
      e.preventDefault();
    }
  });
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */
initHeader();
initHeroSlideshow();
initPortfolio();
initContactForm();
initPhotoProtection();
observeReveals();
})();
