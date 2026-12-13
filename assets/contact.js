// Sends the contact form without leaving the page. Without JavaScript the form posts normally.
(() => {
  const form = document.querySelector('.contact-form');
  const status = form?.querySelector('.form-status');
  const button = form?.querySelector('button[type="submit"]');
  if (!form || !status || !button) return;

  const FAILED = 'Your message could not be sent. Please email us at inquire@lohregroup.com.';

  const show = (message, isError) => {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    show('Sending your message.', false);
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.ok) {
        form.querySelectorAll('input:not([type="hidden"]), textarea').forEach((el) => { el.value = ''; });
        show('Thank you. Your message has been sent, and we will reply within one business day.', false);
      } else {
        show(result?.error || FAILED, true);
      }
    } catch {
      show(FAILED, true);
    } finally {
      button.disabled = false;
    }
  });
})();
