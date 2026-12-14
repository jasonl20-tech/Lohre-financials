// Intuit asks for the address of this page before real companies can be connected ("End User License Agreement").
export const meta = { path: 'terms/index.html', title: 'Terms of Use — Lohre & Co. Financial Group', description: 'Terms of use for the client portal and the accounting software of Lohre & Co. Financial Group.', className: 'legal', inner: 'legal-inner', scripts: true };

export default function Terms() {
  return (
    <>
      <h1>Terms of Use</h1>
      <p className="muted">Last updated: 14 December 2026</p>

      <h2>1. What these terms cover</h2>
      <p>These terms apply to the software that Lohre &amp; Co. Financial Group runs for its accounting work: the admin area (admin.lohregroup.com), which only our team uses, and the client portal (portal.lohregroup.com), which our clients use. The provider is named in our <a href="/legal-notice/">legal notice</a>. What we do for you as your accounting firm is agreed separately with you.</p>

      <h2>2. Who may use it</h2>
      <p>You can use the software only with an account that we have set up for you. Nobody can register on their own. Keep your password to yourself and tell us at once if you think that somebody else knows it.</p>

      <h2>3. Your right to use it</h2>
      <p>While we work for you, you may use the client portal for the accounting of your own company. This right is free of charge, not exclusive and cannot be passed on. You may not copy, sell or change the software, try to get around its security or use it to reach the data of others.</p>

      <h2>4. Connection to QuickBooks Online</h2>
      <p>Our admin area can be connected to your QuickBooks Online company. This happens only after you have given our firm access to your company in QuickBooks and the connection has been approved on a page of Intuit. We never ask for your QuickBooks password.</p>
      <p>Through the connection we read your company details, accounts, transactions and documents, and we write the entries, documents and accounts that your accounting needs into your QuickBooks company. We use this data only to do your accounting. Your books stay in your QuickBooks company.</p>

      <h2>5. Ending the connection</h2>
      <p>You can end the connection at any time: remove our firm in QuickBooks under &ldquo;Manage users&rdquo;, or write to us and we disconnect your company. When we disconnect it, the access and our copy of your books are deleted. Your data in QuickBooks is not affected.</p>

      <h2>6. Availability and liability</h2>
      <p>We maintain the software with care, but we cannot promise that it is available at all times. It depends on services of others, such as QuickBooks Online. Liability follows the law.</p>

      <h2>7. Data protection</h2>
      <p>Our <a href="/privacy/">privacy policy</a> says which personal data we process and which rights you have.</p>

      <h2>8. Intuit and QuickBooks</h2>
      <p>QuickBooks and QuickBooks Online are registered trademarks of Intuit Inc. Lohre &amp; Co. Financial Group is not affiliated with or endorsed by Intuit Inc. Intuit is not a party to these terms.</p>

      <h2>9. Changes and contact</h2>
      <p>We may change these terms when the software changes. The current version is always available on this page. Questions: inquire@lohregroup.com.</p>
    </>
  );
}
