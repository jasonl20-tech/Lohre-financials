// Filter field of the glossary and the FAQ page: hides the entries that do not contain the typed text.
// Without JavaScript the field does nothing and every entry stays visible.
(() => {
  const input = document.querySelector('[data-filter-input]');
  const list = document.querySelector('[data-filter-list]');
  if (!input || !list) return;

  const items = [...list.querySelectorAll('[data-filter-item]')];
  const groups = [...list.querySelectorAll('[data-filter-group]')];
  const empty = list.querySelector('[data-filter-empty]');
  const texts = items.map((item) => item.textContent.toLowerCase());

  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    let shown = 0;
    items.forEach((item, i) => {
      const hit = !query || texts[i].includes(query);
      item.hidden = !hit;
      if (hit) shown += 1;
    });
    groups.forEach((group) => { group.hidden = !group.querySelector('[data-filter-item]:not([hidden])'); });
    if (empty) empty.hidden = shown > 0;
  });
})();
