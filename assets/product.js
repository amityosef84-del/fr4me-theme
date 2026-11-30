/* FR4ME — product.js
   Gallery (swipe, thumbnails, zoom), variant picker, quantity, sticky add to cart,
   product recommendations. */

(() => {
  const FR4ME = (window.FR4ME = window.FR4ME || {});
  const isRTL = () => document.documentElement.dir === 'rtl';

  /* ---------- Media gallery ---------- */
  class MediaGallery extends HTMLElement {
    connectedCallback() {
      this.slider = this.querySelector('[data-gallery-slider]');
      this.slides = Array.from(this.querySelectorAll('.gallery__slide'));
      this.thumbs = Array.from(this.querySelectorAll('[data-gallery-thumb]'));
      this.counter = this.querySelector('[data-gallery-current]');
      this.dialog = this.querySelector('[data-zoom-dialog]');
      this.index = 0;

      this.thumbs.forEach((thumb) =>
        thumb.addEventListener('click', () => this.goTo(parseInt(thumb.dataset.galleryThumb, 10)))
      );
      this.querySelector('[data-gallery-prev]')?.addEventListener('click', () => this.goTo(this.index - 1));
      this.querySelector('[data-gallery-next]')?.addEventListener('click', () => this.goTo(this.index + 1));

      if ('IntersectionObserver' in window && this.slider) {
        this.observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
                this.setActive(parseInt(entry.target.dataset.index, 10) || 0);
              }
            });
          },
          { root: this.slider, threshold: [0.6] }
        );
        this.slides.forEach((s) => this.observer.observe(s));
      }

      // Pause videos when they leave the view.
      this.slider?.addEventListener(
        'scroll',
        () => this.slides.forEach((s, i) => i !== this.index && s.querySelector('video')?.pause()),
        { passive: true }
      );

      // Zoom
      this.querySelectorAll('[data-zoom-open]').forEach((btn) =>
        btn.addEventListener('click', () => this.openZoom(parseInt(btn.dataset.zoomOpen, 10)))
      );
      this.querySelector('[data-zoom-close]')?.addEventListener('click', () => this.dialog.close());
      this.dialog?.addEventListener('click', (e) => {
        if (e.target === this.dialog) this.dialog.close();
      });
      this.dialog?.addEventListener('close', () => {
        document.body.classList.remove('scroll-lock');
        this.lastZoomTrigger?.focus({ preventScroll: true });
      });

      // Keyboard arrows on the slider
      this.slider?.setAttribute('tabindex', '0');
      this.slider?.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const forward = (e.key === 'ArrowRight') !== isRTL();
        this.goTo(this.index + (forward ? 1 : -1));
      });
    }

    goTo(i, smooth = true) {
      const n = this.slides.length;
      if (!n) return;
      const index = ((i % n) + n) % n;
      const slide = this.slides[index];
      const left = slide.offsetLeft; // slider is position:relative, so it is the offsetParent
      const behavior = smooth && !FR4ME.prefersReducedMotion?.() ? 'smooth' : 'auto';
      // offsetLeft works in both directions; scrollLeft is negative in RTL.
      const target = isRTL() ? left - (this.slider.scrollWidth - this.slider.clientWidth) : left;
      this.slider.scrollTo({ left: target, behavior });
      this.setActive(index);
    }

    goToMedia(mediaId) {
      const idx = this.slides.findIndex((s) => s.dataset.mediaId === String(mediaId));
      if (idx > -1) this.goTo(idx, false);
    }

    setActive(index) {
      this.index = index;
      this.slides.forEach((s, i) => s.classList.toggle('is-active', i === index));
      this.thumbs.forEach((t, i) => {
        if (i === index) {
          t.setAttribute('aria-current', 'true');
          t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        } else {
          t.removeAttribute('aria-current');
        }
      });
      if (this.counter) this.counter.textContent = index + 1;
    }

    openZoom(index) {
      if (!this.dialog || typeof this.dialog.showModal !== 'function') return;
      this.lastZoomTrigger = document.activeElement;
      this.dialog.showModal();
      document.body.classList.add('scroll-lock');
      const img = this.dialog.querySelector(`[data-zoom-index="${index}"]`);
      if (img) {
        img.loading = 'eager';
        requestAnimationFrame(() => img.scrollIntoView({ block: 'start' }));
      }
    }
  }
  if (!customElements.get('media-gallery')) customElements.define('media-gallery', MediaGallery);

  /* ---------- Variant picker ---------- */
  class VariantPicker extends HTMLElement {
    connectedCallback() {
      this.sectionId = this.dataset.sectionId;
      this.section = this.closest('[data-section-id]');
      try {
        this.variants = JSON.parse(this.querySelector('[data-variants]').textContent);
      } catch (e) {
        this.variants = [];
      }
      this.addEventListener('change', (e) => this.onChange(e));
    }

    selectedOptions() {
      const picked = [];
      this.querySelectorAll('[data-option-position]').forEach((el) => {
        const pos = parseInt(el.dataset.optionPosition, 10) - 1;
        if (el.tagName === 'SELECT') picked[pos] = el.value;
        else if (el.checked) picked[pos] = el.value;
      });
      return picked;
    }

    onChange() {
      const options = this.selectedOptions();
      const variant = this.variants.find((v) => v.options.every((o, i) => o === options[i]));
      // Update the visible "selected value" labels immediately.
      this.querySelectorAll('fieldset').forEach((fs) => {
        const checked = fs.querySelector('input:checked');
        const label = fs.querySelector('.variant-picker__selected');
        if (checked && label) label.textContent = checked.value;
      });

      const input = document.querySelector(`#${this.dataset.formId} [data-variant-input]`);
      if (!variant) {
        this.setUnavailable();
        return;
      }
      if (input) input.value = variant.id;
      if (variant.media) this.section?.querySelector('media-gallery')?.goToMedia(variant.media);
      if (this.dataset.updateUrl === 'true') {
        const url = new URL(window.location.href);
        url.searchParams.set('variant', variant.id);
        history.replaceState({}, '', url.toString());
      }
      this.render(variant.id);
    }

    setUnavailable() {
      document.querySelectorAll(`[form="${this.dataset.formId}"][type="submit"], #${this.dataset.formId} [data-add-button]`).forEach((btn) => {
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
        btn.textContent = FR4ME.strings.unavailable;
      });
    }

    async render(variantId) {
      this.abort?.abort();
      this.abort = new AbortController();
      try {
        const res = await fetch(`${this.dataset.url}?variant=${variantId}&section_id=${this.sectionId}`, {
          signal: this.abort.signal,
        });
        const html = new DOMParser().parseFromString(await res.text(), 'text/html');
        const activeId = document.activeElement?.id;
        ['price', 'inventory', 'button', 'sticky', 'picker'].forEach((name) => {
          const fresh = html.querySelector(`[data-variant-region="${name}"]`);
          const current = this.section?.querySelector(`[data-variant-region="${name}"]`);
          if (fresh && current) current.innerHTML = fresh.innerHTML;
        });
        if (activeId) document.getElementById(activeId)?.focus({ preventScroll: true });
      } catch (e) {
        /* aborted or offline: keep current markup */
      }
    }
  }
  if (!customElements.get('variant-picker')) customElements.define('variant-picker', VariantPicker);

  /* ---------- Quantity input ---------- */
  class QuantityInput extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('input');
      this.querySelectorAll('[data-step]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const min = parseInt(this.input.min, 10) || 1;
          const next = Math.max(min, (parseInt(this.input.value, 10) || min) + parseInt(btn.dataset.step, 10));
          this.input.value = next;
          this.input.dispatchEvent(new Event('change', { bubbles: true }));
        })
      );
    }
  }
  if (!customElements.get('quantity-input')) customElements.define('quantity-input', QuantityInput);

  /* ---------- Sticky add to cart (mobile) ---------- */
  class StickyAtc extends HTMLElement {
    connectedCallback() {
      const form = document.getElementById(this.dataset.formId);
      this.target = form?.querySelector('[data-add-button]') || form;
      if (!this.target) return;
      this.hidden = false;
      this.ticking = false;
      this.onScroll = () => {
        if (this.ticking) return;
        this.ticking = true;
        requestAnimationFrame(() => {
          this.ticking = false;
          this.update();
        });
      };
      window.addEventListener('scroll', this.onScroll, { passive: true });
      window.addEventListener('resize', this.onScroll, { passive: true });
      this.update();
    }

    update() {
      // Show only once the main add-to-cart button has scrolled above the viewport.
      const target = this.target.isConnected ? this.target : document.getElementById(this.dataset.formId)?.querySelector('[data-add-button]');
      if (!target) return;
      this.target = target;
      const passed = target.getBoundingClientRect().bottom < 0;
      if (passed === this.classList.contains('is-visible')) return;
      this.classList.toggle('is-visible', passed);
      this.setAttribute('aria-hidden', String(!passed));
      this.querySelectorAll('button').forEach((b) => (b.tabIndex = passed ? 0 : -1));
    }

    disconnectedCallback() {
      window.removeEventListener('scroll', this.onScroll);
      window.removeEventListener('resize', this.onScroll);
    }
  }
  if (!customElements.get('sticky-atc')) customElements.define('sticky-atc', StickyAtc);

  /* ---------- Product recommendations (fallback) ---------- */
  class ProductRecommendations extends HTMLElement {
    connectedCallback() {
      if (!('IntersectionObserver' in window)) return this.load();
      const io = new IntersectionObserver(
        (entries, obs) => {
          if (!entries[0].isIntersecting) return;
          obs.disconnect();
          this.load();
        },
        { rootMargin: '0px 0px 400px 0px' }
      );
      io.observe(this);
    }

    async load() {
      try {
        const res = await fetch(this.dataset.url);
        const html = new DOMParser().parseFromString(await res.text(), 'text/html');
        const results = html.querySelector('[data-recommendations-results]');
        if (results && results.innerHTML.trim()) {
          this.innerHTML = results.innerHTML;
        } else {
          this.closest('.related-products')?.remove();
        }
      } catch (e) {
        this.closest('.related-products')?.remove();
      }
    }
  }
  if (!customElements.get('product-recommendations')) {
    customElements.define('product-recommendations', ProductRecommendations);
  }
})();
