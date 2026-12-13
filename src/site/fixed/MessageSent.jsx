// Shown after the contact form was sent without scripts.
export const meta = { path: 'message-sent/index.html', title: 'Message sent — Lohre & Co. Financial Group', className: 'not-found', noindex: true };

export default function MessageSent() {
  return (
    <>
      <h1>Thank you for your message.</h1>
      <p className="muted">Your message has been sent. We will reply within one business day.</p>
      <a className="btn btn-primary" href="/">Back to the homepage</a>
    </>
  );
}
