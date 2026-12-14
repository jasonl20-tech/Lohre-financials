// Lohre & Co. — small progressive enhancements (site works without JS)
(() => {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  const setOpen = (open) => {
    if (!header || !toggle) return;
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    const [close, show] = document.documentElement.lang === 'de' ? ['Menü schließen', 'Menü öffnen'] : ['Close menu', 'Open menu'];
    toggle.setAttribute('aria-label', open ? close : show);
  };

  // Menus with a panel are <details> elements: they open without JavaScript too.
  // Here: one open at a time, opened by the pointer on wide screens, closed by Escape,
  // by a click elsewhere and when the focus moves on.
  const menus = [...document.querySelectorAll('.nav-menu')];
  const wide = window.matchMedia('(min-width: 1101px)');
  const hover = window.matchMedia('(hover: hover)');
  const pointerMenus = () => wide.matches && hover.matches;
  const closeMenus = (except) => menus.forEach((m) => { if (m !== except) m.open = false; });
  let closing;
  menus.forEach((menu) => {
    const item = menu.parentElement;
    const summary = menu.querySelector('summary');
    menu.addEventListener('toggle', () => { if (menu.open) closeMenus(menu); });
    item.addEventListener('mouseenter', () => {
      if (!pointerMenus()) return;
      clearTimeout(closing);
      closeMenus(menu);
      menu.open = true;
    });
    item.addEventListener('mouseleave', () => {
      if (!pointerMenus()) return;
      clearTimeout(closing);
      closing = setTimeout(() => { menu.open = false; }, 200);
    });
    // The pointer has already opened the menu, so a mouse click on it must not close it again
    summary.addEventListener('click', (e) => {
      if (e.detail > 0 && pointerMenus() && menu.open) e.preventDefault();
    });
    menu.addEventListener('focusout', (e) => {
      if (wide.matches && e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
    });
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-menu')) closeMenus();
  });

  if (header && toggle) {
    toggle.addEventListener('click', () => setOpen(!header.classList.contains('nav-open')));
    nav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    wide.addEventListener('change', () => { setOpen(false); closeMenus(); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = menus.find((m) => m.open);
    if (open && wide.matches) {
      open.open = false;
      open.querySelector('summary').focus();
    } else if (header?.classList.contains('nav-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Country menu: plain links in a <details> element. Close it on Escape and on a click outside.
  const country = document.querySelector('[data-country]');
  if (country) {
    document.addEventListener('click', (e) => {
      if (!country.contains(e.target)) country.open = false;
    });
    country.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && country.open) {
        e.stopPropagation();
        country.open = false;
        country.querySelector('summary').focus();
      }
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
    const apply = (opt) => {
      options.forEach((o) => o.setAttribute('aria-selected', String(o === opt)));
      value.textContent = opt.textContent;
      input.value = opt.dataset.value;
    };
    const choose = (opt) => {
      apply(opt);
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
