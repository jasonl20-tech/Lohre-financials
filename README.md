# Lohre & Co. Financial Group

Website, client portal and admin area in one project: React, built with Vite, served by Cloudflare Pages.

| Address | What it is | Source |
| --- | --- | --- |
| lohregroup.com | Website, written out as finished pages by the build | `src/site` |
| portal.lohregroup.com | Client portal (React app) | `src/portal` |
| admin.lohregroup.com | Admin area (React app) | `src/admin` |

`src/shared` holds what they have in common, `functions` the server side (data API, contact form), `public` images and settings.

```
npm install
npm run build      writes dist/, which is committed: run it before every commit
npm run migrate    brings the database up to date
npm run check      walks once through QuickBooks (with a stand-in for Intuit), portal and admin against the local preview
```

Texts of the website are in `src/site/content` and `src/site/pages`, country differences in `src/site/regions.js`,
menu and footer in `src/site/structure.js`. How to start the local preview is described in `scripts/db/connect.mjs`.

## QuickBooks Online

QuickBooks is the original and the admin area is built on top of it. What counts is in QuickBooks, never only here:

- **Read there when a page opens:** accounts and their sheets, transactions, documents and reports on the accounting pages.
- **Written there at once:** the category of a transaction, new entries, and documents with the transactions they belong to.
  Documents that clients send in the portal go into the attachments of their company; the database only keeps a list of them.
- **Copied for the client list and the overview:** company details, monthly profit and loss, balances, open invoices and
  bills, and transactions without a category. The copy follows changes in three ways: Intuit reports them ("Webhooks" in the
  Intuit app, endpoint `https://admin.lohregroup.com/api/quickbooks/notices`, live site only), open admin pages ask for them,
  and twice a day everything is read anew.

Our own are the steps of a month, closing it, questions to the client, and the balances of bank statements. Three things
can only be done in QuickBooks, because it offers no interface for them: accepting transactions that are still "For review"
in the bank feed, reconciling an account, and setting the closing date.

`npm run sample` creates three test clients with invented books, `npm run sample -- remove` removes them. Their books are in
the database and answer like QuickBooks, so everything can be tried without a company. Nothing of it reaches QuickBooks.

| In `functions/_app` | |
| --- | --- |
| `intuit.js` | talks to Intuit; the settings it needs are listed at the top. They are secrets of the Pages project and are never committed |
| `quickbooks.js` | keeps the connection of each client and the copy of its figures |
| `ledger.js`, `entries.js` | read the books, and change them |
| `accounting.js`, `posting.js`, `documents.js` | answer the accounting pages |
| `sample.js` | stands in for QuickBooks for the test clients |

## Closed to visitors from Germany

While the secret `SITE_PASSWORD` is set in the Pages project, `functions/_middleware.js` answers visitors from Germany with a
plain error page instead of the public website. Opening `/unlock/` once and entering the password opens the website in that
browser. The portal and the admin area are not affected. Without the secret the website is open to everyone. A new password
closes it again for everyone who used the old one. The secret takes effect with the next deployment. In the local preview
the country comes from the header `X-Test-Country`.
