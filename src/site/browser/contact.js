// Sends the contact form without leaving the page. Without JavaScript the form posts normally.
(() => {
  const form = document.querySelector('.contact-form');
  const status = form?.querySelector('.form-status');
  const button = form?.querySelector('button[type="submit"]');
  if (!form || !status || !button) return;

  // The words are in the form itself, because there is a German one, too
  const { sending, sent, failed } = form.dataset;

  const show = (message, isError) => {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    show(sending, false);
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.ok) {
        form.querySelectorAll('input:not([type="hidden"]), textarea').forEach((el) => { el.value = ''; });
        show(sent, false);
      } else {
        show(result?.error || failed, true);
      }
    } catch {
      show(failed, true);
    } finally {
      button.disabled = false;
    }
  });
})();
