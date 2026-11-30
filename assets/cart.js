/* FR4ME — cart.js
   Add to cart, cart drawer, cart page and order note, using the Ajax Cart API
   with the Section Rendering API so all markup stays in Liquid. */

(() => {
  const FR4ME = (window.FR4ME = window.FR4ME || {});
  const routes = () => FR4ME.routes || {};

  /** Section ids to re-render after a cart change. */
  FR4ME.cartSectionIds = () => {
    const ids = [];
    if (document.getElementById('CartDrawer')) ids.push('cart-drawer');
    document.querySelectorAll('[data-cart-section-id]').forEach((el) => ids.push(el.dataset.cartSectionId));
    return ids;
  };

  /** Replace every [data-cart-region] in the page with its fresh version. */
  FR4ME.renderCartSections = (sections) => {
    if (!sections) return;
    Object.values(sections).forEach((html) => {
      if (!html) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('[data-cart-region]').forEach((fresh) => {
        const current = document.querySelector(`[data-cart-region="${fresh.dataset.cartRegion}"]`);
        if (current) current.replaceWith(fresh);
      });
    });
  };

  FR4ME.updateCartCount = (count) => {
    if (typeof count !== 'number' || Number.isNaN(count)) return;
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = count;
      el.hidden = count === 0;
    });
  };

  /* ---------- Cart drawer ---------- */
  if (FR4ME.Drawer && !customElements.get('cart-drawer')) {
    class CartDrawer extends FR4ME.Drawer {}
    customElements.define('cart-drawer', CartDrawer);
  } else if (!FR4ME.Drawer) {
    // global.js loads first (both deferred); this is only a safety net.
    window.addEventListener('DOMContentLoaded', () => {
      if (FR4ME.Drawer && !customElements.get('cart-drawer')) {
        customElements.define('cart-drawer', class extends FR4ME.Drawer {});
      }
    });
  }

  /* ---------- Product form (add to cart) ---------- */
  class ProductForm extends HTMLElement {
    connectedCallback() {
      this.form = this.querySelector('form');
      if (!this.form) return;
      this.form.querySelector('[name="id"]')?.removeAttribute('disabled');
      this.submitButton = this.form.querySelector('[type="submit"]');
      this.errorEl = this.querySelector('[data-form-error]');
      if (FR4ME.cartType === 'drawer') {
        this.form.addEventListener('submit', (e) => this.onSubmit(e));
      }
    }

    async onSubmit(event) {
      event.preventDefault();
      if (!this.submitButton || this.submitButton.getAttribute('aria-disabled') === 'true') return;
      this.setLoading(true);
      this.showError('');

      const body = new FormData(this.form);
      const sections = FR4ME.cartSectionIds();
      body.append('sections', sections.join(','));
      body.append('sections_url', window.location.pathname);

      try {
        const res = await fetch(`${routes().cartAdd}.js`, {
          method: 'POST',
          headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/javascript' },
          body,
        });
        const data = await res.json();
        if (data.status) {
          this.showError(data.description || data.message || FR4ME.strings.cartError);
          return;
        }
        FR4ME.renderCartSections(data.sections);
        const region = document.querySelector('[data-cart-region="drawer"]');
        if (region) FR4ME.updateCartCount(parseInt(region.dataset.cartItemCount, 10));
        document.dispatchEvent(new CustomEvent('cart:updated', { detail: data }));
        const drawer = document.getElementById('CartDrawer');
        if (drawer && drawer.open) drawer.open(this.submitButton);
        else FR4ME.toast(FR4ME.strings.addedToCart);
      } catch (e) {
        this.showError(FR4ME.strings.cartError);
      } finally {
        this.setLoading(false);
      }
    }

    setLoading(on) {
      if (!this.submitButton) return;
      this.submitButton.classList.toggle('is-loading', on);
      this.submitButton.setAttribute('aria-busy', String(on));
    }

    showError(message) {
      if (!this.errorEl) return;
      this.errorEl.textContent = message;
      this.errorEl.hidden = !message;
    }
  }
  if (!customElements.get('product-form')) customElements.define('product-form', ProductForm);

  /* ---------- Cart items (drawer + page) ---------- */
  class CartItems extends HTMLElement {
    connectedCallback() {
      this.addEventListener('click', (e) => {
        const step = e.target.closest('[data-qty-change]');
        if (step) {
          e.preventDefault();
          const input = this.querySelector(`[data-qty-input][data-key="${CSS.escape(step.dataset.key)}"]`);
          const next = Math.max(0, (parseInt(input.value, 10) || 0) + parseInt(step.dataset.qtyChange, 10));
          input.value = next;
          this.update(step.dataset.key, next);
          return;
        }
        const remove = e.target.closest('[data-cart-remove]');
        if (remove) {
          e.preventDefault();
          this.update(remove.dataset.key, 0);
        }
      });
      this.addEventListener(
        'change',
        FR4ME.debounce
          ? FR4ME.debounce((e) => this.onInput(e), 350)
          : (e) => this.onInput(e)
      );
    }

    onInput(e) {
      if (!e.target.matches('[data-qty-input]')) return;
      this.update(e.target.dataset.key, Math.max(0, parseInt(e.target.value, 10) || 0));
    }

    async update(key, quantity) {
      this.classList.add('is-updating');
      this.setAttribute('aria-busy', 'true');
      try {
        const res = await fetch(`${routes().cartChange}.js`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            id: key,
            quantity,
            sections: FR4ME.cartSectionIds(),
            sections_url: window.location.pathname,
          }),
        });
        const data = await res.json();
        if (data.status || data.errors) {
          FR4ME.toast(data.description || data.message || data.errors || FR4ME.strings.cartError);
          this.classList.remove('is-updating');
          this.removeAttribute('aria-busy');
          return;
        }
        FR4ME.renderCartSections(data.sections);
        FR4ME.updateCartCount(data.item_count);
        document.dispatchEvent(new CustomEvent('cart:updated', { detail: data }));
        const drawer = document.getElementById('CartDrawer');
        if (drawer && drawer.classList.contains('is-open')) {
          drawer.querySelector('.drawer__panel')?.focus({ preventScroll: true });
        }
      } catch (e) {
        FR4ME.toast(FR4ME.strings.cartError);
        this.classList.remove('is-updating');
        this.removeAttribute('aria-busy');
      }
    }
  }
  if (!customElements.get('cart-items')) customElements.define('cart-items', CartItems);

  /* ---------- Order note ---------- */
  class CartNote extends HTMLElement {
    connectedCallback() {
      const textarea = this.querySelector('textarea');
      if (!textarea) return;
      let timer;
      textarea.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          fetch(`${routes().cartUpdate}.js`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ note: textarea.value }),
          });
        }, 400);
      });
    }
  }
  if (!customElements.get('cart-note')) customElements.define('cart-note', CartNote);
})();
