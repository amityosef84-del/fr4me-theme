/* FR4ME — sections.js
   Components for editorial sections: slideshow, carousel, tabs, before/after,
   hotspots (shop the look), hover list, video stories. Each one is guarded,
   so the file can be included by several sections on the same page. */

(() => {
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isRTL = () => document.documentElement.dir === 'rtl';
  const define = (name, cls) => !customElements.get(name) && customElements.define(name, cls);

  /** Scroll a horizontal scroller so `el` sits at its inline-start edge (RTL aware). */
  const scrollToItem = (scroller, el, smooth = true) => {
    const max = scroller.scrollWidth - scroller.clientWidth;
    const left = isRTL() ? el.offsetLeft + el.offsetWidth - scroller.clientWidth - max : el.offsetLeft;
    scroller.scrollTo({ left, behavior: smooth && !reduced() ? 'smooth' : 'auto' });
  };

  /* ---------- Slideshow ---------- */
  class SlideShow extends HTMLElement {
    connectedCallback() {
      this.slides = Array.from(this.querySelectorAll('[data-slide]'));
      this.dots = Array.from(this.querySelectorAll('[data-dot]'));
      this.index = 0;
      if (this.slides.length < 2) return;
      this.querySelector('[data-prev]')?.addEventListener('click', () => this.go(this.index - 1, true));
      this.querySelector('[data-next]')?.addEventListener('click', () => this.go(this.index + 1, true));
      this.dots.forEach((d, i) => d.addEventListener('click', () => this.go(i, true)));
      this.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const forward = (e.key === 'ArrowRight') !== isRTL();
        this.go(this.index + (forward ? 1 : -1), true);
      });
      // Swipe
      let x0 = null;
      this.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
      this.addEventListener('touchend', (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        x0 = null;
        if (Math.abs(dx) < 40) return;
        const forward = (dx < 0) !== isRTL();
        this.go(this.index + (forward ? 1 : -1), true);
      });
      this.speed = (parseInt(this.dataset.speed, 10) || 6) * 1000;
      this.addEventListener('mouseenter', () => this.pause());
      this.addEventListener('mouseleave', () => this.play());
      this.addEventListener('focusin', () => this.pause());
      this.addEventListener('focusout', () => this.play());
      this.addEventListener('shopify:block:select', (e) => {
        const i = this.slides.indexOf(e.target);
        if (i > -1) {
          this.pause();
          this.go(i);
        }
      });
      this.play();
    }

    go(i, manual = false) {
      const n = this.slides.length;
      this.index = ((i % n) + n) % n;
      this.slides.forEach((s, k) => {
        const on = k === this.index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', String(!on));
        s.querySelectorAll('a, button, video').forEach((el) => (el.tabIndex = on ? 0 : -1));
        const video = s.querySelector('video');
        if (video && !reduced()) on ? video.play().catch(() => {}) : video.pause();
      });
      this.dots.forEach((d, k) => d.setAttribute('aria-current', String(k === this.index)));
      if (manual) this.play();
    }

    play() {
      this.pause();
      if (this.dataset.autoplay !== 'true' || reduced() || this.slides.length < 2) return;
      this.timer = setInterval(() => this.go(this.index + 1), this.speed);
      this.style.setProperty('--slide-speed', `${this.speed}ms`);
      this.classList.add('is-playing');
    }

    pause() {
      clearInterval(this.timer);
      this.classList.remove('is-playing');
    }
  }
  define('slide-show', SlideShow);

  /* ---------- Horizontal carousel with arrows ---------- */
  class ScrollCarousel extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('[data-carousel-track]');
      if (!this.track) return;
      this.prev = this.querySelector('[data-carousel-prev]');
      this.next = this.querySelector('[data-carousel-next]');
      this.prev?.addEventListener('click', () => this.step(-1));
      this.next?.addEventListener('click', () => this.step(1));
      this.track.addEventListener('scroll', () => this.update(), { passive: true });
      new ResizeObserver(() => this.update()).observe(this.track);
      this.update();
    }

    items() {
      return Array.from(this.track.children);
    }

    step(dir) {
      const items = this.items();
      if (!items.length) return;
      const width = items[0].getBoundingClientRect().width;
      const perView = Math.max(1, Math.round(this.track.clientWidth / width));
      const progress = Math.abs(this.track.scrollLeft);
      const current = Math.round(progress / width);
      const target = items[Math.min(items.length - 1, Math.max(0, current + dir * perView))];
      scrollToItem(this.track, target);
    }

    update() {
      const max = this.track.scrollWidth - this.track.clientWidth;
      const pos = Math.abs(this.track.scrollLeft);
      if (this.prev) this.prev.disabled = pos <= 2;
      if (this.next) this.next.disabled = pos >= max - 2;
      this.classList.toggle('is-scrollable', max > 2);
    }
  }
  define('scroll-carousel', ScrollCarousel);

  /* ---------- Tabs (product tabs) ---------- */
  class TabsPanel extends HTMLElement {
    connectedCallback() {
      this.tabs = Array.from(this.querySelectorAll('[role="tab"]'));
      this.panels = Array.from(this.querySelectorAll('[role="tabpanel"]'));
      this.tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => this.select(i));
        tab.addEventListener('keydown', (e) => {
          const keys = { ArrowRight: isRTL() ? -1 : 1, ArrowLeft: isRTL() ? 1 : -1, Home: 'first', End: 'last' };
          if (!(e.key in keys)) return;
          e.preventDefault();
          let next = keys[e.key] === 'first' ? 0 : keys[e.key] === 'last' ? this.tabs.length - 1 : i + keys[e.key];
          next = (next + this.tabs.length) % this.tabs.length;
          this.select(next);
          this.tabs[next].focus();
        });
      });
    }

    select(i) {
      this.tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      this.panels.forEach((p, k) => {
        p.hidden = k !== i;
        if (k === i && window.FR4ME && FR4ME.initReveal) FR4ME.initReveal(p);
      });
    }
  }
  define('tabs-panel', TabsPanel);

  /* ---------- Before / after ---------- */
  class BeforeAfter extends HTMLElement {
    connectedCallback() {
      this.range = this.querySelector('input[type="range"]');
      if (!this.range) return;
      const set = () => this.style.setProperty('--position', `${this.range.value}%`);
      this.range.addEventListener('input', set);
      set();
    }
  }
  define('before-after', BeforeAfter);

  /* ---------- Hotspots (shop the look) ---------- */
  class LookHotspots extends HTMLElement {
    connectedCallback() {
      this.dots = Array.from(this.querySelectorAll('[data-hotspot]'));
      this.cards = Array.from(this.querySelectorAll('[data-hotspot-card]'));
      this.carousel = this.querySelector('[data-carousel-track]');
      this.dots.forEach((dot) => dot.addEventListener('click', () => this.activate(dot.dataset.hotspot, true)));
      if (this.carousel) {
        this.carousel.addEventListener(
          'scroll',
          () => {
            clearTimeout(this.t);
            this.t = setTimeout(() => {
              const box = this.carousel.getBoundingClientRect();
              const visible = this.cards.find((c) => {
                const r = c.getBoundingClientRect();
                return r.left >= box.left - 4 && r.right <= box.right + 4;
              });
              if (visible) this.activate(visible.dataset.hotspotCard, false);
            }, 80);
          },
          { passive: true }
        );
      }
      if (this.dots[0]) this.activate(this.dots[0].dataset.hotspot, false);
    }

    activate(id, scroll) {
      this.dots.forEach((d) => d.setAttribute('aria-pressed', String(d.dataset.hotspot === id)));
      this.cards.forEach((c) => c.classList.toggle('is-active', c.dataset.hotspotCard === id));
      const card = this.cards.find((c) => c.dataset.hotspotCard === id);
      if (scroll && card && this.carousel) scrollToItem(this.carousel, card);
    }
  }
  define('look-hotspots', LookHotspots);

  /* ---------- Hover list (big text links that swap an image) ---------- */
  class HoverList extends HTMLElement {
    connectedCallback() {
      this.items = Array.from(this.querySelectorAll('[data-hover-item]'));
      this.images = Array.from(this.querySelectorAll('[data-hover-image]'));
      this.items.forEach((item) => {
        const on = () => this.show(item.dataset.hoverItem);
        item.addEventListener('mouseenter', on);
        item.addEventListener('focus', on);
      });
    }

    show(id) {
      this.items.forEach((i) => i.classList.toggle('is-active', i.dataset.hoverItem === id));
      this.images.forEach((img) => img.classList.toggle('is-active', img.dataset.hoverImage === id));
    }
  }
  define('hover-list', HoverList);

  /* ---------- Video stories (center video plays, others paused) ---------- */
  class VideoStories extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('[data-carousel-track]');
      this.videos = Array.from(this.querySelectorAll('video'));
      if (!this.track || !('IntersectionObserver' in window)) return;
      this.io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            const v = e.target.querySelector('video');
            e.target.classList.toggle('is-active', e.intersectionRatio > 0.75);
            if (!v || reduced()) return;
            if (e.intersectionRatio > 0.75) v.play().catch(() => {});
            else v.pause();
          }),
        { root: this.track, threshold: [0, 0.75, 1] }
      );
      Array.from(this.track.children).forEach((c) => this.io.observe(c));
      this.querySelectorAll('[data-sound]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const v = btn.closest('[data-story]').querySelector('video');
          if (!v) return;
          v.muted = !v.muted;
          btn.setAttribute('aria-pressed', String(!v.muted));
        })
      );
    }

    disconnectedCallback() {
      this.io?.disconnect();
    }
  }
  define('video-stories', VideoStories);
})();
