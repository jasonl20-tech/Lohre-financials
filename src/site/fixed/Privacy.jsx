// Placeholders in square brackets have to be filled in before this page is final.
export const meta = { path: 'privacy/index.html', title: 'Privacy Policy — Lohre & Co. Financial Group', description: 'How Lohre & Co. Financial Group processes personal data on this website.', className: 'legal', inner: 'legal-inner', scripts: true };

export default function Privacy() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="muted">Last updated: <span className="ph">[Date]</span></p>

      <p className="notice"><strong>Template — have it reviewed before going live.</strong> This text reflects the site as built: static pages on Cloudflare Pages, a contact form whose messages are stored in our database, a client portal with sign-in and one necessary cookie, client calls on Zoom, no analytics, no advertising, no external fonts or embeds. If you add a booking tool, analytics, file uploads or a connection to accounting software, this policy must be extended. Remove this box afterwards.</p>

      <h2>1. Controller</h2>
      <address>
        <span className="ph">[Full legal name of the business]</span><br />
        <span className="ph">[Street and number]</span><br />
        <span className="ph">[Postcode, City, Country]</span><br />
        Email: <span className="ph">inquire@lohregroup.com</span>
      </address>

      <h2>2. Overview</h2>
      <p>We keep data processing on this website to a minimum. This website does not use tracking, advertising or analytics tools, and it does not load fonts, scripts or other content from third parties. The public pages set no cookies. The client portal sets one necessary cookie when you sign in (see section 5).</p>

      <h2>3. Hosting and delivery</h2>
      <p>This website is hosted on Cloudflare Pages, a service of Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA. When you visit the website, Cloudflare processes technical data that your browser transmits automatically in order to deliver the pages and protect the service against attacks. This may include:</p>
      <ul>
        <li>IP address</li>
        <li>date and time of the request</li>
        <li>requested page or file</li>
        <li>browser type, operating system and referrer URL</li>
      </ul>
      <p>Legal basis is Art. 6(1)(f) GDPR / UK GDPR; our legitimate interest lies in the secure and reliable delivery of this website. We have concluded a data processing agreement with Cloudflare. Transfers of personal data to the United States are based on the EU–US Data Privacy Framework, under which Cloudflare is certified, and additionally on Standard Contractual Clauses.</p>

      <h2>4. Contact form and email</h2>
      <p>If you use our contact form, we process your name, your email address, the country you select and, if you provide them, your company, your phone number and your message. The form is transmitted in encrypted form and stored in our database, where our team reads and answers it; it may also be delivered to our inbox as an email through Cloudflare, Inc. (see section 3). The database is a managed PostgreSQL service of Neon <span className="ph">[legal name and address of the provider]</span>, located in the European Union (Frankfurt, Germany). To protect the form against misuse we keep a keyed hash of your IP address for one day; it only limits how many messages one sender can leave. If you write to us by email, we process your email address and the content of your message.</p>
      <p>We use this information only to respond to your enquiry. Legal basis is Art. 6(1)(b) GDPR / UK GDPR where your enquiry relates to a contract or pre-contractual steps, and Art. 6(1)(f) GDPR / UK GDPR otherwise; our legitimate interest lies in answering enquiries. We delete this data once it is no longer needed, unless statutory retention obligations apply.</p>

      <h2>5. Client portal</h2>
      <p>Clients receive access to our client portal (portal.lohregroup.com) from us; nobody can register there on their own. For your account we process your name, your email address and the company you belong to. Your password is stored only as a salted hash, which we cannot read. In the portal we process the status and figures of your books that we enter for you, and the messages you exchange with us. This data is stored in the database described in section 4.</p>
      <p>When you sign in, the portal sets one cookie that keeps you signed in. It is strictly necessary for the portal, contains only a random identifier, cannot be read by scripts and is not used for tracking. It ends when you sign out, after 12 hours without activity or after 14 days at the latest. To protect accounts we count failed sign-in attempts for a short time, using keyed hashes of the email address and the IP address instead of the values themselves, and we keep a record of sign-ins and changes to accounts.</p>
      <p>Legal basis is Art. 6(1)(b) GDPR / UK GDPR (performance of our contract with you) and, for the protection of accounts, Art. 6(1)(f) GDPR / UK GDPR; our legitimate interest lies in keeping the portal secure. We delete your account data when our work for you has ended and statutory retention obligations no longer apply.</p>
      <h2>6. Video calls</h2>
      <p>We hold calls with clients and prospective clients on Zoom, a service of Zoom Communications, Inc., 55 Almaden Boulevard, San Jose, CA 95113, USA. When you join a call, Zoom processes your display name, your email address if you provide it, audio, video and shared content, as well as technical data such as your IP address, device information and the time and length of the call. This website does not embed Zoom; data is transferred to Zoom only when you join a call.</p>
      <p>Legal basis is Art. 6(1)(b) GDPR / UK GDPR where the call relates to a contract or pre-contractual steps, and Art. 6(1)(f) GDPR / UK GDPR otherwise; our legitimate interest lies in talking to you in person over distance. Zoom may process data in the United States.</p>

      <h2>7. Your rights</h2>
      <p>Subject to the legal requirements, you have the right to:</p>
      <ul>
        <li>access the personal data we hold about you (Art. 15 GDPR)</li>
        <li>rectification of inaccurate data (Art. 16 GDPR)</li>
        <li>erasure (Art. 17 GDPR) and restriction of processing (Art. 18 GDPR)</li>
        <li>data portability (Art. 20 GDPR)</li>
        <li>object to processing based on legitimate interests (Art. 21 GDPR)</li>
        <li>lodge a complaint with a data protection supervisory authority — in the UK, the Information Commissioner's Office (ICO)</li>
      </ul>
      <p>To exercise your rights, please contact us using the details above.</p>

      <h2>8. Changes</h2>
      <p>We may update this policy when our website or services change. The current version is always available on this page.</p>
    </>
  );
}
