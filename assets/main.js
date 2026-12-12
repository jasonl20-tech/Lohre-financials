// Lohre & Co. — small progressive enhancements (site works without JS)
(() => {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  const setOpen = (open) => {
    if (!header || !toggle) return;
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  if (header && toggle) {
    toggle.addEventListener('click', () => setOpen(!header.classList.contains('nav-open')));
    nav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('nav-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => e.matches && setOpen(false));
  }

  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Country dropdown: custom listbox that switches the contact details per market
  const country = document.querySelector('[data-country]');
  if (country) {
    const button = country.querySelector('.country-toggle');
    const list = country.querySelector('.country-list');
    const label = country.querySelector('.country-label');
    const flagSlot = country.querySelector('.country-flag');
    const options = [...list.querySelectorAll('[role="option"]')];

    const showMarket = (value) => {
      document.querySelectorAll('[data-market-info]').forEach((el) => {
        el.hidden = el.dataset.marketInfo !== value;
      });
    };
    const selected = () => options.find((o) => o.getAttribute('aria-selected') === 'true') || options[0];

    const setOpen = (open, focusTarget) => {
      list.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (open && focusTarget) focusTarget.focus();
    };

    const choose = (opt) => {
      options.forEach((o) => o.setAttribute('aria-selected', String(o === opt)));
      label.textContent = opt.textContent;
      flagSlot.innerHTML = opt.querySelector('.flag').outerHTML;
      showMarket(opt.dataset.value);
      setOpen(false);
      button.focus();
    };

    showMarket(selected().dataset.value);

    button.addEventListener('click', () => {
      const open = list.hidden;
      setOpen(open, open ? selected() : null);
    });

    button.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && list.hidden) {
        e.preventDefault();
        setOpen(true, selected());
      }
    });

    options.forEach((opt) => {
      opt.addEventListener('click', () => choose(opt));
      opt.addEventListener('keydown', (e) => {
        const i = options.indexOf(opt);
        if (e.key === 'ArrowDown') { e.preventDefault(); options[(i + 1) % options.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); options[(i - 1 + options.length) % options.length].focus(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(opt); }
        else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); button.focus(); }
        else if (e.key === 'Tab') { setOpen(false); }
      });
    });

    document.addEventListener('click', (e) => {
      if (!country.contains(e.target)) setOpen(false);
    });
  }

  // Custom dropdowns for form fields: button + listbox, keyboard support, value kept in a hidden input
  document.querySelectorAll('[data-dd]').forEach((root) => {
    const button = root.querySelector('.dd-toggle');
    const list = root.querySelector('.dd-list');
    const value = root.querySelector('.dd-toggle > span');
    const input = root.querySelector('input[type="hidden"]');
    const options = [...list.querySelectorAll('[role="option"]')];
    const selected = () => options.find((o) => o.getAttribute('aria-selected') === 'true') || options[0];

    const setOpen = (open, focusTarget) => {
      list.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (open && focusTarget) focusTarget.focus();
    };
    const choose = (opt) => {
      options.forEach((o) => o.setAttribute('aria-selected', String(o === opt)));
      value.textContent = opt.textContent;
      input.value = opt.dataset.value;
      setOpen(false);
      button.focus();
    };

    button.addEventListener('click', () => {
      const open = list.hidden;
      setOpen(open, open ? selected() : null);
    });
    button.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && list.hidden) {
        e.preventDefault();
        setOpen(true, selected());
      }
    });
    options.forEach((opt) => {
      opt.addEventListener('click', () => choose(opt));
      opt.addEventListener('keydown', (e) => {
        const i = options.indexOf(opt);
        if (e.key === 'ArrowDown') { e.preventDefault(); options[(i + 1) % options.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); options[(i - 1 + options.length) % options.length].focus(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(opt); }
        else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); button.focus(); }
        else if (e.key === 'Tab') { setOpen(false); }
      });
    });
    document.addEventListener('click', (e) => {
      if (!root.contains(e.target)) setOpen(false);
    });
  });

  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
