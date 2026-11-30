/* FR4ME — facets.js
   Native Shopify filtering and sorting without full page reloads.
   Works without JS too: the form submits as a normal GET request. */

(() => {
  if (customElements.get('facets-container')) return;

  class FacetsContainer extends HTMLElement {
    connectedCallback() {
      this.sectionId = this.dataset.sectionId;
      this.form = this.querySelector('[data-facets-form]');
      if (!this.form) return;

      const debounced = window.FR4ME && FR4ME.debounce ? FR4ME.debounce(() => this.onChange(), 450) : () => this.onChange();
      this.form.addEventListener('change', (e) => {
        // Sort select applies immediately; filters are debounced.
        if (e.target.name === 'sort_by') this.onChange();
        else debounced();
      });
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.onChange();
        const drawer = this.querySelector('fr4me-drawer.is-open');
        if (drawer) drawer.close();
      });
      this.addEventListener('click', (e) => {
        const link = e.target.closest('[data-facet-link]');
        if (!link) return;
        e.preventDefault();
        const url = new URL(link.href, window.location.origin);
        this.render(url.searchParams.toString(), { scroll: link.closest('.pagination') !== null });
      });
      this.onPopState = (e) => {
        if (e.state && e.state.facets) this.render(e.state.query, { push: false });
      };
      window.addEventListener('popstate', this.onPopState);
    }

    disconnectedCallback() {
      window.removeEventListener('popstate', this.onPopState);
    }

    onChange() {
      const params = new URLSearchParams(new FormData(this.form));
      [...params.keys()].forEach((key) => {
        if (params.getAll(key).every((v) => v === '')) params.delete(key);
      });
      this.render(params.toString());
    }

    async render(query, { push = true, scroll = false } = {}) {
      this.classList.add('is-loading');
      const base = window.location.pathname;
      const url = `${base}?${query}${query ? '&' : ''}section_id=${encodeURIComponent(this.sectionId)}`;
      const activeId = document.activeElement && document.activeElement.id;
      try {
        const res = await fetch(url);
        const html = new DOMParser().parseFromString(await res.text(), 'text/html');
        html.querySelectorAll('[data-facets-region]').forEach((fresh) => {
          const current = this.querySelector(`[data-facets-region="${fresh.dataset.facetsRegion}"]`);
          if (!current) return;
          if (fresh.dataset.facetsRegion === 'filters') {
            // Keep the accordion open/closed state the visitor chose.
            const openState = [...current.querySelectorAll('details')].map((d) => d.open);
            current.innerHTML = fresh.innerHTML;
            current.querySelectorAll('details').forEach((d, i) => {
              if (openState[i] !== undefined) d.open = openState[i];
            });
          } else {
            current.innerHTML = fresh.innerHTML;
          }
        });
        if (push) {
          history.pushState({ facets: true, query }, '', `${base}${query ? `?${query}` : ''}`);
        }
        if (activeId) {
          const el = document.getElementById(activeId);
          if (el) el.focus({ preventScroll: true });
        }
        if (scroll) this.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (window.FR4ME && FR4ME.initReveal) FR4ME.initReveal(this);
      } catch (e) {
        window.location.href = `${base}?${query}`;
      } finally {
        this.classList.remove('is-loading');
      }
    }
  }

  customElements.define('facets-container', FacetsContainer);
})();
