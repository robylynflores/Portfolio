/* ==========================================================================
   Portfolio Scripts (Vanilla JS, no libraries besides Bootstrap's bundle)
   --------------------------------------------------------------------------
   1.  Preloader
   2.  Navbar: background on scroll, active link, back-to-top (one scroll handler)
   3.  Mobile menu: close after choosing a link, on Escape, or on outside click
   4.  Typing animation
   5.  Scroll reveal (Intersection Observer)
   6.  Animated skill bars
   7.  Animated counters
   8.  Project filtering
   9.  Capstone screenshot gallery
   10. Contact form (validation + mailto / form-service submission)
   11. Back-to-top button & footer year
   ========================================================================== */
'use strict';

(() => {
  // Lets CSS know JavaScript is running (used to hide reveal elements before they animate in)
  document.documentElement.classList.add('js');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /**
   * Runs a callback once when an element scrolls into view.
   * Falls back to running immediately on old browsers or with reduced motion.
   */
  function onceVisible(elements, callback, options = { threshold: 0.2 }) {
    if (!('IntersectionObserver' in window)) {
      elements.forEach(callback);
      return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          callback(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, options);
    elements.forEach((el) => observer.observe(el));
  }

  /* 1. PRELOADER --------------------------------------------------------- */
  function initPreloader() {
    const preloader = $('#preloader');
    if (!preloader) return;

    let done = false;
    const hide = () => {
      if (done) return;
      done = true;
      preloader.classList.add('is-hidden');
      setTimeout(() => preloader.remove(), 600);
    };

    if (document.readyState === 'complete') hide();
    else window.addEventListener('load', hide, { once: true });
    setTimeout(hide, 2500); // never block visitors for long on slow connections
  }

  /* 2. NAVBAR STATE ON SCROLL ------------------------------------------- */
  function initScrollState() {
    const nav = $('#mainNav');
    const backToTop = $('#backToTop');
    const links = $$('#mainNav .nav-link[data-nav]');
    const sections = $$('main section[id]');
    if (!nav) return;

    const setActive = (key) => {
      links.forEach((link) => {
        const isActive = link.dataset.nav === key;
        link.classList.toggle('active', isActive);
        if (isActive) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };

    const update = () => {
      const y = window.scrollY;
      nav.classList.toggle('scrolled', y > 20);
      if (backToTop) backToTop.classList.toggle('is-visible', y > window.innerHeight * 0.8);

      // Active section = last section whose top has passed ~35% of the viewport.
      const marker = y + window.innerHeight * 0.35;
      let current = sections[0];
      sections.forEach((section) => {
        if (section.offsetTop <= marker) current = section;
      });
      // At the very bottom, highlight the last section (Contact is often too short to reach the marker).
      if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1];
      }
      if (current) setActive(current.dataset.nav || current.id);
    };

    // Throttle with requestAnimationFrame for smooth performance
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  /* 3. MOBILE MENU ------------------------------------------------------- */
  function initMobileMenu() {
    const menu = $('#navMenu');
    const toggler = $('.navbar-toggler');
    if (!menu || !toggler || !window.bootstrap) return;

    const collapse = bootstrap.Collapse.getOrCreateInstance(menu, { toggle: false });
    const isOpen = () => menu.classList.contains('show');

    // Keep the toggle's accessible name in sync with its state
    menu.addEventListener('shown.bs.collapse', () => toggler.setAttribute('aria-label', 'Close menu'));
    menu.addEventListener('hidden.bs.collapse', () => toggler.setAttribute('aria-label', 'Open menu'));

    // Close after a link is chosen so the section is visible
    $$('a', menu).forEach((link) => {
      link.addEventListener('click', () => { if (isOpen()) collapse.hide(); });
    });

    // Escape closes the menu and returns focus to the toggle
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) {
        collapse.hide();
        toggler.focus();
      }
    });

    // Tapping outside the open menu closes it
    document.addEventListener('click', (event) => {
      if (isOpen() && !event.target.closest('#mainNav')) collapse.hide();
    });
  }

  /* 4. TYPING ANIMATION -------------------------------------------------- */
  function initTyping() {
    const el = $('#typed');
    if (!el) return;

    let words = [];
    try { words = JSON.parse(el.dataset.words || '[]'); } catch (e) { words = []; }
    if (!words.length) return;
    if (prefersReducedMotion) { el.textContent = words[0]; return; }

    let wordIndex = 0;
    let charIndex = words[0].length; // start fully typed (matches the HTML), then delete
    let deleting = true;

    const TYPE_SPEED = 75;
    const DELETE_SPEED = 35;
    const HOLD_TIME = 1800;
    const NEXT_WORD_DELAY = 350;

    const tick = () => {
      const word = words[wordIndex];
      charIndex += deleting ? -1 : 1;
      el.textContent = word.slice(0, charIndex);

      let delay = deleting ? DELETE_SPEED : TYPE_SPEED;
      if (!deleting && charIndex === word.length) {
        deleting = true;
        delay = HOLD_TIME;
      } else if (deleting && charIndex === 0) {
        deleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        delay = NEXT_WORD_DELAY;
      }
      setTimeout(tick, delay);
    };

    setTimeout(tick, HOLD_TIME + 600);
  }

  /* 5. SCROLL REVEAL ----------------------------------------------------- */
  function initReveal() {
    const items = $$('.reveal');
    items.forEach((el) => {
      if (el.dataset.delay) el.style.setProperty('--reveal-delay', el.dataset.delay);
    });

    if (prefersReducedMotion) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    onceVisible(items, (el) => el.classList.add('is-visible'), {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    });
  }

  /* 6. SKILL BARS -------------------------------------------------------- */
  // Reads data-level (0-100) from each .skill, writes the label, ARIA values and animates the bar.
  function levelLabel(level) {
    if (level >= 80) return { text: 'Advanced', cls: 'lv-3' };
    if (level >= 60) return { text: 'Intermediate', cls: 'lv-2' };
    return { text: 'Beginner', cls: 'lv-1' };
  }

  function initSkills() {
    const skills = $$('.skill');
    skills.forEach((skill) => {
      const level = Math.max(0, Math.min(100, parseInt(skill.dataset.level, 10) || 0));
      const name = $('.skill-name', skill)?.textContent.trim() || 'Skill';
      const label = levelLabel(level);
      const value = $('.skill-value', skill);
      const track = $('.skill-track', skill);

      if (value) value.innerHTML = `<span class="${label.cls}">${label.text}</span> &middot; ${level}%`;
      if (track) {
        track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-label', `${name} proficiency`);
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', '100');
        track.setAttribute('aria-valuenow', String(level));
        track.setAttribute('aria-valuetext', `${level}%, ${label.text}`);
      }
      skill.dataset.levelValue = level;
    });

    const fill = (skill) => {
      const bar = $('.skill-fill', skill);
      if (bar) bar.style.width = `${skill.dataset.levelValue}%`;
    };
    onceVisible(skills, fill, { threshold: 0.4 });
  }

  /* 7. COUNTERS ---------------------------------------------------------- */
  function initCounters() {
    const counters = $$('.counter');
    const animate = (el) => {
      const target = parseInt(el.dataset.target, 10) || 0;
      if (prefersReducedMotion) { el.textContent = target.toLocaleString(); return; }

      const duration = 1600;
      const start = performance.now();
      const easeOut = (t) => 1 - Math.pow(1 - t, 3);
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        el.textContent = Math.round(target * easeOut(progress)).toLocaleString();
        if (progress < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    };
    onceVisible(counters, animate, { threshold: 0.6 });
  }

  /* 8. PROJECT FILTERING ------------------------------------------------- */
  function initProjectFilter() {
    const buttons = $$('.filter-btn');
    const items = $$('.project-item');
    const status = $('#filterStatus');
    if (!buttons.length || !items.length) return;

    const applyFilter = (filter, label) => {
      let shown = 0;
      items.forEach((item) => {
        const categories = (item.dataset.category || '').split(/\s+/);
        const match = filter === 'all' || categories.includes(filter);
        item.hidden = !match;
        item.classList.remove('is-entering');
        if (match) {
          shown += 1;
          if (!prefersReducedMotion) {
            void item.offsetWidth; // restart the CSS animation
            item.classList.add('is-entering');
          }
        }
      });
      if (status) status.textContent = `Showing ${shown} ${shown === 1 ? 'project' : 'projects'}: ${label}.`;
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        applyFilter(btn.dataset.filter, btn.textContent.trim());
      });
    });
  }

  /* 9. CAPSTONE GALLERY -------------------------------------------------- */
  function initGallery() {
    const main = $('#galleryMain');
    const caption = $('#galleryCaption');
    const thumbs = $$('.gallery-thumb');
    if (!main || !thumbs.length) return;

    thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => {
        if (thumb.classList.contains('active')) return;
        thumbs.forEach((t) => {
          const active = t === thumb;
          t.classList.toggle('active', active);
          t.setAttribute('aria-pressed', String(active));
        });

        const swap = () => {
          main.src = thumb.dataset.src;
          main.alt = thumb.dataset.alt || '';
          if (caption) caption.textContent = thumb.dataset.caption || '';
          main.classList.remove('is-swapping');
        };
        if (prefersReducedMotion) { swap(); return; }
        main.classList.add('is-swapping');
        setTimeout(swap, 200);
      });
    });
  }

  /* 10. CONTACT FORM ----------------------------------------------------- */
  function initContactForm() {
    const form = $('#contactForm');
    const status = $('#formStatus');
    if (!form) return;

    const setStatus = (message, type) => {
      if (!status) return;
      status.textContent = message;
      status.className = `form-status mb-0 ${type ? `is-${type}` : ''}`;
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!form.checkValidity()) {
        form.classList.add('was-validated');
        const firstInvalid = form.querySelector(':invalid');
        if (firstInvalid) firstInvalid.focus();
        setStatus('Please fix the highlighted fields.', 'error');
        return;
      }

      const data = new FormData(form);
      const endpoint = (form.dataset.endpoint || '').trim();
      const submitBtn = form.querySelector('[type="submit"]');

      // Option A: a form service such as Formspree is configured
      if (endpoint) {
        submitBtn.disabled = true;
        setStatus('Sending…');
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            body: data,
            headers: { Accept: 'application/json' }
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          form.reset();
          form.classList.remove('was-validated');
          setStatus('Thanks! Your message was sent. I will reply soon.', 'success');
        } catch (error) {
          setStatus(`Sorry, the message could not be sent. Please email ${form.dataset.email} directly.`, 'error');
        } finally {
          submitBtn.disabled = false;
        }
        return;
      }

      // Option B (default): open the visitor's email app with everything pre-filled
      const to = form.dataset.email;
      const subject = encodeURIComponent(data.get('subject'));
      const body = encodeURIComponent(
        `${data.get('message')}\n\n— ${data.get('name')} (${data.get('email')})`
      );
      window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
      form.classList.remove('was-validated');
      setStatus(`Opening your email app… If nothing happens, email ${to} directly.`, 'success');
    });
  }

  /* 11. BACK TO TOP & YEAR ---------------------------------------------- */
  function initBackToTop() {
    const btn = $('#backToTop');
    if (!btn) return;
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      // Move keyboard focus back to the top so the next Tab starts at the navigation
      const brand = $('#mainNav .navbar-brand');
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  function initYear() {
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();
  }

  /* INIT ---------------------------------------------------------------- */
  const init = () => {
    initPreloader();
    initScrollState();
    initMobileMenu();
    initTyping();
    initReveal();
    initSkills();
    initCounters();
    initProjectFilter();
    initGallery();
    initContactForm();
    initBackToTop();
    initYear();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
