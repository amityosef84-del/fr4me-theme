/* FR4ME — global.js
   Small, dependency-free web components shared across the theme. */

(() => {
  const FR4ME = (window.FR4ME = window.FR4ME || {});

  if (window.Shopify && window.Shopify.designMode) {
    document.documentElement.classList.add('shopify-design-mode');
  }

  /* ---------- Utilities ---------- */
  const FOCUSABLE =
    'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), iframe, summary';

  FR4ME.debounce = (fn, wait = 300) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  };

  FR4ME.trapFocus = (container) => {
    FR4ME.releaseFocus();
    const handler = (event) => {
      if (event.key !== 'Tab') return;
      const els = Array.from(container.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el.getClientRects().length
      );
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handler);
    FR4ME._trap = handler;
  };

  FR4ME.releaseFocus = () => {
    if (FR4ME._trap) document.removeEventListener('keydown', FR4ME._trap);
    FR4ME._trap = null;
  };

  FR4ME.toast = (message) => {
    const el = document.querySelector('[data-toast]');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(FR4ME._toastTimer);
    FR4ME._toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
  };

  FR4ME.fetchHTML = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const text = await res.text();
    return new DOMParser().parseFromString(text, 'text/html');
  };

  FR4ME.prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Drawer (menu, search, cart, filters) ---------- */
  class Fr4meDrawer extends HTMLElement {
    connectedCallback() {
      this.panel = this.querySelector('.drawer__panel');
      this.addEventListener('keyup', (e) => e.code === 'Escape' && this.close());
      this.querySelectorAll('[data-drawer-close]').forEach((btn) =>
        btn.addEventListener('click', () => this.close())
      );
    }

    open(trigger) {
      if (this.classList.contains('is-open')) return;
      this.trigger = trigger || document.activeElement;
      this.classList.add('is-open');
      this.setAttribute('aria-hidden', 'false');
      document.body.classList.add('scroll-lock');
      document.querySelectorAll(`[aria-controls="${this.id}"]`).forEach((t) => t.setAttribute('aria-expanded', 'true'));
      const focusTarget = this.querySelector('[data-autofocus]') || this.panel;
      requestAnimationFrame(() => focusTarget && focusTarget.focus({ preventScroll: true }));
      FR4ME.trapFocus(this);
      this.dispatchEvent(new CustomEvent('drawer:open', { bubbles: true }));
    }

    close() {
      if (!this.classList.contains('is-open')) return;
      this.classList.remove('is-open');
      this.setAttribute('aria-hidden', 'true');
      if (!document.querySelector('.drawer.is-open')) document.body.classList.remove('scroll-lock');
      document.querySelectorAll(`[aria-controls="${this.id}"]`).forEach((t) => t.setAttribute('aria-expanded', 'false'));
      FR4ME.releaseFocus();
      if (this.trigger && this.trigger.focus) this.trigger.focus({ preventScroll: true });
      this.dispatchEvent(new CustomEvent('drawer:close', { bubbles: true }));
    }
  }
  FR4ME.Drawer = Fr4meDrawer;
  if (!customElements.get('fr4me-drawer')) customElements.define('fr4me-drawer', Fr4meDrawer);

  // Global opener: any [data-drawer-open="ID"] opens that drawer.
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-drawer-open]');
    if (!trigger) return;
    const drawer = document.getElementById(trigger.dataset.drawerOpen);
    if (!drawer || typeof drawer.open !== 'function') return;
    event.preventDefault();
    drawer.open(trigger);
  });

  /* ---------- Sticky / transparent header ---------- */
  class SiteHeader extends HTMLElement {
    connectedCallback() {
      this.root = document.documentElement;
      this.onScroll = this.onScroll.bind(this);
      this.setHeight = this.setHeight.bind(this);
      window.addEventListener('scroll', this.onScroll, { passive: true });
      this.resizeObserver = new ResizeObserver(this.setHeight);
      this.resizeObserver.observe(this);
      this.setHeight();
      this.onScroll();

      // Keep header solid while a desktop dropdown is open or hovered.
      this.addEventListener('mouseenter', () => this.classList.add('is-hovered'));
      this.addEventListener('mouseleave', () => this.classList.remove('is-hovered'));
      this.querySelectorAll('details.header-menu__details').forEach((details) => {
        details.addEventListener('toggle', () => {
          if (details.open) {
            this.querySelectorAll('details.header-menu__details[open]').forEach((d) => d !== details && (d.open = false));
          }
          this.classList.toggle('has-open-menu', !!this.querySelector('details.header-menu__details[open]'));
        });
      });
      document.addEventListener('click', (e) => {
        if (!this.contains(e.target)) {
          this.querySelectorAll('details.header-menu__details[open]').forEach((d) => (d.open = false));
        }
      });
      this.addEventListener('keyup', (e) => {
        if (e.code !== 'Escape') return;
        const open = this.querySelector('details.header-menu__details[open]');
        if (open) {
          open.open = false;
          open.querySelector('summary').focus();
        }
      });
    }

    disconnectedCallback() {
      window.removeEventListener('scroll', this.onScroll);
      this.resizeObserver && this.resizeObserver.disconnect();
    }

    setHeight() {
      this.root.style.setProperty('--header-height', `${Math.round(this.getBoundingClientRect().height)}px`);
    }

    onScroll() {
      this.classList.toggle('is-scrolled', window.scrollY > 8);
    }
  }
  if (!customElements.get('site-header')) customElements.define('site-header', SiteHeader);

  /* ---------- Announcement rotator ---------- */
  class AnnouncementBar extends HTMLElement {
    connectedCallback() {
      // Expose the bar height so a full-screen hero can fit the first screen exactly.
      const setHeight = () =>
        document.documentElement.style.setProperty('--announcement-height', `${Math.round(this.getBoundingClientRect().height)}px`);
      new ResizeObserver(setHeight).observe(this);
      setHeight();
      this.slides = Array.from(this.querySelectorAll('[data-slide]'));
      if (this.slides.length < 2) return;
      this.index = 0;
      this.speed = (parseInt(this.dataset.speed, 10) || 5) * 1000;
      this.querySelector('[data-prev]')?.addEventListener('click', () => this.go(this.index - 1, true));
      this.querySelector('[data-next]')?.addEventListener('click', () => this.go(this.index + 1, true));
      this.addEventListener('mouseenter', () => this.stop());
      this.addEventListener('mouseleave', () => this.play());
      this.addEventListener('focusin', () => this.stop());
      this.addEventListener('focusout', () => this.play());
      this.addEventListener('shopify:block:select', (e) => {
        const i = this.slides.indexOf(e.target);
        if (i > -1) this.go(i, true);
      });
      if (this.dataset.autoplay === 'true' && !FR4ME.prefersReducedMotion()) this.play();
    }

    go(i, manual) {
      const n = this.slides.length;
      this.index = (i + n) % n;
      this.slides.forEach((s, idx) => {
        const active = idx === this.index;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', String(!active));
        s.querySelectorAll('a').forEach((a) => (a.tabIndex = active ? 0 : -1));
      });
      if (manual) this.stop();
    }

    play() {
      if (this.dataset.autoplay !== 'true' || FR4ME.prefersReducedMotion() || this.slides.length < 2) return;
      this.stop();
      this.timer = setInterval(() => this.go(this.index + 1), this.speed);
    }

    stop() {
      clearInterval(this.timer);
    }
  }
  if (!customElements.get('announcement-bar')) customElements.define('announcement-bar', AnnouncementBar);

  /* ---------- Reveal on scroll ---------- */
  FR4ME.initReveal = (scope = document) => {
    const els = scope.querySelectorAll('.reveal:not(.is-revealed)');
    if (!els.length) return;
    if (!document.body.classList.contains('has-reveal') || FR4ME.prefersReducedMotion() || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-revealed'));
      return;
    }
    const io = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    );
    els.forEach((el) => io.observe(el));
  };

  /* ---------- Predictive search ---------- */
  class PredictiveSearch extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('input[type="search"]');
      this.results = this.querySelector('[data-predictive-results]');
      this.status = this.querySelector('[data-predictive-status]');
      if (!this.input || !this.results) return;
      this.input.addEventListener(
        'input',
        FR4ME.debounce(() => this.search(), 280)
      );
    }

    async search() {
      const q = this.input.value.trim();
      if (q.length < 2) {
        this.results.innerHTML = '';
        return;
      }
      this.abort && this.abort.abort();
      this.abort = new AbortController();
      try {
        const url = `${FR4ME.routes.predictiveSearch}?q=${encodeURIComponent(q)}&section_id=predictive-search&resources[limit]=6`;
        const res = await fetch(url, { signal: this.abort.signal });
        if (!res.ok) return;
        const html = new DOMParser().parseFromString(await res.text(), 'text/html');
        const content = html.querySelector('#PredictiveSearchResults');
        this.results.innerHTML = content ? content.innerHTML : '';
        if (this.status) this.status.textContent = content ? content.dataset.statusText || '' : '';
      } catch (e) {
        /* aborted */
      }
    }
  }
  if (!customElements.get('predictive-search')) customElements.define('predictive-search', PredictiveSearch);

  /* ---------- Localization (language / country) ---------- */
  class LocalizationForm extends HTMLElement {
    connectedCallback() {
      this.querySelectorAll('select').forEach((select) =>
        select.addEventListener('change', () => this.querySelector('form').submit())
      );
    }
  }
  if (!customElements.get('localization-form')) customElements.define('localization-form', LocalizationForm);

  /* ---------- Hero video respects reduced motion ---------- */
  FR4ME.initVideos = (scope = document) => {
    if (!FR4ME.prefersReducedMotion()) return;
    scope.querySelectorAll('video[autoplay]').forEach((v) => {
      v.removeAttribute('autoplay');
      v.pause();
    });
  };

  /* ---------- Boot ---------- */
  const boot = () => {
    FR4ME.initReveal();
    FR4ME.initVideos();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  document.addEventListener('shopify:section:load', (e) => {
    FR4ME.initReveal(e.target);
    FR4ME.initVideos(e.target);
  });
})();
