// Database structure of the client portal and the admin area. Apply with: npm run migrate
// A migration that has run is never edited: add a new one below it.

export const migrations = [
  {
    id: '001_portal',
    statements: [
      // crypt() and gen_salt() hash passwords with bcrypt inside the database
      `CREATE EXTENSION IF NOT EXISTS pgcrypto`,
      // citext compares email addresses without regard to upper and lower case
      `CREATE EXTENSION IF NOT EXISTS citext`,

      `CREATE TABLE portal.clients (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 160),
         country text NOT NULL CHECK (country IN ('us', 'uk', 'uae')),
         location text CHECK (char_length(location) <= 120),
         account_manager_id uuid,
         staff_read_at timestamptz NOT NULL DEFAULT now(),
         client_read_at timestamptz NOT NULL DEFAULT now(),
         created_at timestamptz NOT NULL DEFAULT now(),
         archived_at timestamptz
       )`,

      // People who can sign in. Clients belong to one client company, staff to none.
      // There is no way to register: rows are created by staff in the admin area.
      `CREATE TABLE portal.users (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         role text NOT NULL CHECK (role IN ('client', 'staff')),
         client_id uuid REFERENCES portal.clients (id) ON DELETE CASCADE,
         email citext NOT NULL UNIQUE CHECK (char_length(email) BETWEEN 3 AND 254),
         name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
         password_hash text,
         status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
         created_at timestamptz NOT NULL DEFAULT now(),
         password_set_at timestamptz,
         last_login_at timestamptz,
         CHECK ((role = 'client') = (client_id IS NOT NULL))
       )`,
      `CREATE INDEX users_client_idx ON portal.users (client_id)`,
      `ALTER TABLE portal.clients ADD CONSTRAINT clients_account_manager_fk
         FOREIGN KEY (account_manager_id) REFERENCES portal.users (id) ON DELETE SET NULL`,

      // The id is the SHA-256 of the cookie value, so a copy of this table signs nobody in
      `CREATE TABLE portal.sessions (
         id text PRIMARY KEY,
         user_id uuid NOT NULL REFERENCES portal.users (id) ON DELETE CASCADE,
         created_at timestamptz NOT NULL DEFAULT now(),
         last_seen_at timestamptz NOT NULL DEFAULT now(),
         expires_at timestamptz NOT NULL,
         user_agent text
       )`,
      `CREATE INDEX sessions_user_idx ON portal.sessions (user_id)`,

      // One-time links for setting a password: invitation, new access, and the very first administrator.
      // The id is the SHA-256 of the token in the link.
      `CREATE TABLE portal.access_links (
         id text PRIMARY KEY,
         purpose text NOT NULL CHECK (purpose IN ('invite', 'reset', 'setup')),
         user_id uuid REFERENCES portal.users (id) ON DELETE CASCADE,
         created_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         created_at timestamptz NOT NULL DEFAULT now(),
         expires_at timestamptz NOT NULL,
         used_at timestamptz,
         CHECK ((purpose = 'setup') = (user_id IS NULL))
       )`,
      `CREATE INDEX access_links_user_idx ON portal.access_links (user_id)`,

      // Sign-in attempts of the last days, to slow down guessing. Email and address are stored as hashes.
      `CREATE TABLE portal.login_attempts (
         id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
         at timestamptz NOT NULL DEFAULT now(),
         email_hash text NOT NULL,
         ip_hash text NOT NULL,
         ok boolean NOT NULL
       )`,
      `CREATE INDEX login_attempts_email_idx ON portal.login_attempts (email_hash, at)`,
      `CREATE INDEX login_attempts_ip_idx ON portal.login_attempts (ip_hash, at)`,

      // One month of a client's books, kept up to date by the account manager
      `CREATE TABLE portal.periods (
         client_id uuid NOT NULL REFERENCES portal.clients (id) ON DELETE CASCADE,
         month date NOT NULL CHECK (extract(day FROM month) = 1),
         status text NOT NULL CHECK (status IN ('open', 'in_progress', 'closed')),
         summary text CHECK (char_length(summary) <= 160),
         progress smallint CHECK (progress BETWEEN 0 AND 100),
         request text CHECK (char_length(request) <= 240),
         revenue numeric(14, 2) CHECK (revenue >= 0),
         expenses numeric(14, 2) CHECK (expenses >= 0),
         updated_at timestamptz NOT NULL DEFAULT now(),
         updated_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         PRIMARY KEY (client_id, month)
       )`,

      `CREATE TABLE portal.messages (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         client_id uuid NOT NULL REFERENCES portal.clients (id) ON DELETE CASCADE,
         author_id uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         from_staff boolean NOT NULL,
         body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
         created_at timestamptz NOT NULL DEFAULT now()
       )`,
      `CREATE INDEX messages_client_idx ON portal.messages (client_id, created_at)`,

      // Documents the client uploads and reports the firm provides. The file itself lies in object storage.
      `CREATE TABLE portal.files (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         client_id uuid NOT NULL REFERENCES portal.clients (id) ON DELETE CASCADE,
         kind text NOT NULL CHECK (kind IN ('document', 'report')),
         title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
         filename text NOT NULL CHECK (char_length(filename) BETWEEN 1 AND 200),
         content_type text NOT NULL,
         size bigint NOT NULL CHECK (size > 0),
         uploaded_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         created_at timestamptz NOT NULL DEFAULT now(),
         reviewed_at timestamptz,
         deleted_at timestamptz
       )`,
      `CREATE INDEX files_client_idx ON portal.files (client_id, kind, created_at)`,

      // Who did what: sign-ins, passwords, access links and changes made in the admin area
      `CREATE TABLE portal.audit_log (
         id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
         at timestamptz NOT NULL DEFAULT now(),
         actor_id uuid,
         action text NOT NULL,
         client_id uuid,
         detail jsonb
       )`,
      `CREATE INDEX audit_log_at_idx ON portal.audit_log (at)`,
    ],
  },
  {
    id: '002_inquiries',
    statements: [
      // Messages from the contact form of the website, shown in the admin area.
      // The address hash only limits how many messages one sender can leave; it is cleared after a day.
      `CREATE TABLE portal.inquiries (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         created_at timestamptz NOT NULL DEFAULT now(),
         name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
         company text CHECK (char_length(company) <= 160),
         email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
         phone text CHECK (char_length(phone) <= 40),
         country text CHECK (country IN ('us', 'uk', 'uae')),
         message text CHECK (char_length(message) <= 5000),
         status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'done')),
         note text CHECK (char_length(note) <= 2000),
         updated_at timestamptz,
         updated_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         client_id uuid REFERENCES portal.clients (id) ON DELETE SET NULL,
         ip_hash text
       )`,
      `CREATE INDEX inquiries_created_idx ON portal.inquiries (created_at DESC)`,
    ],
  },
  {
    id: '003_owner',
    statements: [
      // One person of the team is the owner: colleagues can neither disable that access nor create a password link for it
      `ALTER TABLE portal.users ADD COLUMN is_owner boolean NOT NULL DEFAULT false CHECK (NOT is_owner OR role = 'staff')`,
      `CREATE UNIQUE INDEX users_one_owner_idx ON portal.users (is_owner) WHERE is_owner`,
    ],
  },
  {
    id: '004_client_records',
    statements: [
      // The record of a company: what the firm agreed with it and how it is reached
      `ALTER TABLE portal.clients
         ADD COLUMN stage text NOT NULL DEFAULT 'onboarding' CHECK (stage IN ('onboarding', 'active', 'paused')),
         ADD COLUMN legal_name text CHECK (char_length(legal_name) <= 160),
         ADD COLUMN industry text CHECK (char_length(industry) <= 80),
         ADD COLUMN entity_type text CHECK (char_length(entity_type) <= 80),
         ADD COLUMN tax_number text CHECK (char_length(tax_number) <= 40),
         ADD COLUMN email text CHECK (char_length(email) <= 254),
         ADD COLUMN phone text CHECK (char_length(phone) <= 40),
         ADD COLUMN website text CHECK (char_length(website) <= 200),
         ADD COLUMN address text CHECK (char_length(address) <= 400),
         ADD COLUMN services text[] NOT NULL DEFAULT '{}',
         ADD COLUMN monthly_fee numeric(10, 2) CHECK (monthly_fee >= 0),
         ADD COLUMN client_since date,
         ADD COLUMN year_end smallint CHECK (year_end BETWEEN 1 AND 12),
         ADD COLUMN basis text CHECK (basis IN ('accrual', 'cash'))`,

      // Notes of the team about a client. They never appear in the portal.
      `CREATE TABLE portal.client_notes (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         client_id uuid NOT NULL REFERENCES portal.clients (id) ON DELETE CASCADE,
         author_id uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
         created_at timestamptz NOT NULL DEFAULT now()
       )`,
      `CREATE INDEX client_notes_client_idx ON portal.client_notes (client_id, created_at DESC)`,
    ],
  },
  {
    id: '005_quickbooks',
    statements: [
      // The QuickBooks Online company of a client. Both tokens are encrypted by the app (security.js),
      // so a copy of this table opens no books.
      `CREATE TABLE portal.qbo_connections (
         client_id uuid PRIMARY KEY REFERENCES portal.clients (id) ON DELETE CASCADE,
         realm_id text NOT NULL UNIQUE,
         environment text NOT NULL CHECK (environment IN ('sandbox', 'production')),
         status text NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'expired')),
         access_token text NOT NULL,
         access_expires_at timestamptz NOT NULL,
         refresh_token text NOT NULL,
         refresh_expires_at timestamptz NOT NULL,
         connected_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         connected_at timestamptz NOT NULL DEFAULT now(),
         synced_at timestamptz,
         attempted_at timestamptz,
         sync_started_at timestamptz,
         sync_error text,
         company jsonb,
         balances jsonb
       )`,

      // Started connections: ties the answer from Intuit to the person and the client it was started for
      `CREATE TABLE portal.qbo_states (
         id text PRIMARY KEY,
         user_id uuid NOT NULL REFERENCES portal.users (id) ON DELETE CASCADE,
         client_id uuid REFERENCES portal.clients (id) ON DELETE CASCADE,
         expires_at timestamptz NOT NULL
       )`,

      // The profit and loss statement of each month as QuickBooks reports it. Only the team sees these
      // figures; a client sees what is saved in portal.periods.
      `CREATE TABLE portal.qbo_months (
         client_id uuid NOT NULL REFERENCES portal.qbo_connections (client_id) ON DELETE CASCADE,
         month date NOT NULL CHECK (extract(day FROM month) = 1),
         income numeric(16, 2) NOT NULL,
         cogs numeric(16, 2) NOT NULL,
         expenses numeric(16, 2) NOT NULL,
         other_income numeric(16, 2) NOT NULL,
         other_expenses numeric(16, 2) NOT NULL,
         net_income numeric(16, 2) NOT NULL,
         PRIMARY KEY (client_id, month)
       )`,
    ],
  },
  {
    id: '006_quickbooks_in_step',
    statements: [
      // work: what there is to do in the books (open invoices and bills, transactions without a category).
      // synced_at: until when the figures are known to be right. changed_at: Intuit reported a change that is not read yet.
      // 'sample' marks a test client with invented figures (scripts/db/sample-client.mjs); it is never read from Intuit.
      `ALTER TABLE portal.qbo_connections
         ADD COLUMN work jsonb,
         ADD COLUMN full_read_at timestamptz,
         ADD COLUMN changed_at timestamptz,
         DROP CONSTRAINT qbo_connections_environment_check,
         ADD CONSTRAINT qbo_connections_environment_check CHECK (environment IN ('sandbox', 'production', 'sample'))`,
    ],
  },
  {
    id: '007_work_for_clients',
    statements: [
      // books_from: the first month the firm keeps the books. books_due_day: until which day of the following month a
      // month is closed. is_firm marks the firm's own company, whose invoices in QuickBooks are our invoices to clients;
      // billing_id is the client's number as a customer there.
      `ALTER TABLE portal.clients
         ADD COLUMN books_from date NOT NULL DEFAULT date_trunc('month', now())::date CHECK (extract(day FROM books_from) = 1),
         ADD COLUMN books_due_day smallint NOT NULL DEFAULT 15 CHECK (books_due_day BETWEEN 1 AND 28),
         ADD COLUMN is_firm boolean NOT NULL DEFAULT false,
         ADD COLUMN billing_id text`,
      `UPDATE portal.clients SET books_from = date_trunc('month', created_at)::date`,
      `CREATE UNIQUE INDEX clients_one_firm_idx ON portal.clients (is_firm) WHERE is_firm`,

      // steps: what is done in a month, as { step: { at, by } }
      `ALTER TABLE portal.periods
         ADD COLUMN steps jsonb NOT NULL DEFAULT '{}',
         ADD COLUMN closed_at timestamptz,
         ADD COLUMN closed_by uuid REFERENCES portal.users (id) ON DELETE SET NULL`,
      `UPDATE portal.periods SET closed_at = updated_at, closed_by = updated_by WHERE status = 'closed'`,

      // What the firm plans to do for a client. A repeating task leaves the next one behind when it is done.
      `CREATE TABLE portal.tasks (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         client_id uuid NOT NULL REFERENCES portal.clients (id) ON DELETE CASCADE,
         title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
         due date,
         repeat text CHECK (repeat IN ('month', 'quarter', 'year')),
         created_at timestamptz NOT NULL DEFAULT now(),
         created_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         done_at timestamptz,
         done_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         CHECK (repeat IS NULL OR due IS NOT NULL)
       )`,
      `CREATE INDEX tasks_client_idx ON portal.tasks (client_id, done_at)`,

      // Questions to a client about a transaction (txn: kind and number in QuickBooks, like "Purchase/145").
      // The question itself is a message in the conversation with the client.
      `CREATE TABLE portal.txn_questions (
         client_id uuid NOT NULL REFERENCES portal.clients (id) ON DELETE CASCADE,
         txn text NOT NULL,
         month date NOT NULL CHECK (extract(day FROM month) = 1),
         message_id uuid NOT NULL REFERENCES portal.messages (id) ON DELETE CASCADE,
         PRIMARY KEY (client_id, txn)
       )`,

      // The invoices of the firm to its clients, copied from the firm's own QuickBooks company
      `CREATE TABLE portal.firm_invoices (
         id text PRIMARY KEY,
         customer_id text NOT NULL,
         customer_name text,
         customer_email text,
         number text,
         issued date,
         due date,
         total numeric(14, 2) NOT NULL,
         balance numeric(14, 2) NOT NULL,
         currency text
       )`,
      `CREATE INDEX firm_invoices_customer_idx ON portal.firm_invoices (customer_id, issued DESC)`,

      // accounts: the chart of accounts. ledger: the invented books of a test client, which stand in for QuickBooks.
      `ALTER TABLE portal.qbo_connections ADD COLUMN accounts jsonb, ADD COLUMN ledger jsonb`,
    ],
  },
  {
    id: '008_closed_figures',
    statements: [
      // The figures of QuickBooks at the moment a month was closed, to notice when it is changed afterwards
      `ALTER TABLE portal.periods ADD COLUMN figures jsonb`,
    ],
  },
  {
    id: '009_documents',
    statements: [
      // The files among the attachments of a client's QuickBooks company; qbo_id is their number there. The files
      // themselves stay in QuickBooks. entries: the transactions a file belongs to, as [{ entity, id }]. A file is done
      // when it belongs to one, or when settled_at is set: a bank statement (of an account and a month), or nothing to record.
      `CREATE TABLE portal.documents (
         client_id uuid NOT NULL REFERENCES portal.qbo_connections (client_id) ON DELETE CASCADE,
         qbo_id text NOT NULL,
         name text NOT NULL,
         type text,
         size integer NOT NULL DEFAULT 0,
         kind text NOT NULL DEFAULT 'other' CHECK (kind IN ('bill', 'invoice', 'statement', 'other')),
         note text CHECK (char_length(note) <= 500),
         from_client boolean NOT NULL DEFAULT false,
         sent_at timestamptz NOT NULL DEFAULT now(),
         sent_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         entries jsonb NOT NULL DEFAULT '[]',
         settled_at timestamptz,
         settled_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         account_id text,
         month date CHECK (extract(day FROM month) = 1),
         PRIMARY KEY (client_id, qbo_id)
       )`,
      `CREATE INDEX documents_open_idx ON portal.documents (client_id) WHERE settled_at IS NULL AND entries = '[]'`,

      // The balance on the bank's statement at the end of a month, to compare with the account in QuickBooks
      `CREATE TABLE portal.statements (
         client_id uuid NOT NULL REFERENCES portal.qbo_connections (client_id) ON DELETE CASCADE,
         account_id text NOT NULL,
         month date NOT NULL CHECK (extract(day FROM month) = 1),
         balance numeric(16, 2) NOT NULL,
         saved_at timestamptz NOT NULL DEFAULT now(),
         saved_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         PRIMARY KEY (client_id, account_id, month)
       )`,

      // The files of test clients, which have no QuickBooks company to keep them in
      `CREATE TABLE portal.sample_files (
         client_id uuid NOT NULL REFERENCES portal.qbo_connections (client_id) ON DELETE CASCADE,
         id text NOT NULL,
         type text NOT NULL,
         data bytea NOT NULL,
         PRIMARY KEY (client_id, id)
       )`,
    ],
  },
  {
    id: '010_inquiry_to_client',
    statements: [
      // The inquiry a company is connected from; it then belongs to the new client
      `ALTER TABLE portal.qbo_states ADD COLUMN inquiry_id uuid REFERENCES portal.inquiries (id) ON DELETE CASCADE`,
    ],
  },
  {
    id: '011_client_pictures',
    statements: [
      // A copy of each client's picture; data is empty when none was found. made_from: the addresses it was looked up with.
      `CREATE TABLE portal.client_pictures (
         client_id uuid PRIMARY KEY REFERENCES portal.clients (id) ON DELETE CASCADE,
         type text,
         data bytea,
         made_from text NOT NULL,
         looked_at timestamptz NOT NULL DEFAULT now()
       )`,
    ],
  },
  {
    id: '012_services_and_billing',
    statements: [
      // service_terms: what was agreed for each service, { accounting: { fee: '450.00', every: 'month', since: '2026-12-01' } }.
      // The billing fields say whom our own invoices go to; empty ones mean the company itself.
      `ALTER TABLE portal.clients
         ADD COLUMN service_terms jsonb NOT NULL DEFAULT '{}',
         ADD COLUMN billing_name text,
         ADD COLUMN billing_email text,
         ADD COLUMN billing_address text`,
      // The one fee of before belongs to the first service
      `UPDATE portal.clients SET service_terms = jsonb_build_object(services[1], jsonb_build_object('fee', monthly_fee::text, 'every', 'month'))
       WHERE monthly_fee IS NOT NULL AND cardinality(services) > 0`,
    ],
  },
  {
    id: '013_bank_lines',
    statements: [
      // Lines of bank statements that were imported here. txn: the transaction in QuickBooks a line was posted as, or was
      // found as, such as 'Purchase/145'; empty while it waits to be posted. key: the same line is never imported twice.
      `CREATE TABLE portal.bank_lines (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         client_id uuid NOT NULL REFERENCES portal.clients (id) ON DELETE CASCADE,
         account_id text NOT NULL,
         date date NOT NULL,
         text text NOT NULL,
         amount numeric(14, 2) NOT NULL CHECK (amount <> 0),
         key text NOT NULL,
         import uuid NOT NULL,
         txn text,
         added_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         added_at timestamptz NOT NULL DEFAULT now(),
         UNIQUE (client_id, account_id, key)
       )`,
      `CREATE INDEX bank_lines_open ON portal.bank_lines (client_id) WHERE txn IS NULL`,
    ],
  },
  {
    id: '014_book_pages',
    statements: [
      // What the accounting pages read from QuickBooks, for each client on its own. It is good as long as nothing has
      // changed in the books since: content_at is when we last found out about a change.
      `CREATE TABLE portal.book_pages (
         client_id uuid NOT NULL REFERENCES portal.qbo_connections (client_id) ON DELETE CASCADE,
         page text NOT NULL,
         data jsonb NOT NULL,
         read_at timestamptz NOT NULL,
         PRIMARY KEY (client_id, page)
       )`,
      'ALTER TABLE portal.qbo_connections ADD COLUMN content_at timestamptz NOT NULL DEFAULT now()',
    ],
  },
  {
    id: '015_growth',
    statements: [
      // Since when we do nothing for a client, so its fee no longer counts. The rates of the European Central Bank add up
      // fees in different currencies: { EUR: 1, USD, GBP, AED }, each for one euro.
      'ALTER TABLE portal.clients ADD COLUMN paused_at date',
      "UPDATE portal.clients SET paused_at = current_date WHERE stage = 'paused'",
      `CREATE TABLE portal.exchange_rates (
         source text PRIMARY KEY,
         day date NOT NULL,
         rates jsonb NOT NULL,
         read_at timestamptz NOT NULL
       )`,
    ],
  },
  {
    id: '016_letters',
    statements: [
      // Our letterhead, one for the whole firm: { name, owner, street, city, country, email, website, taxNumber, vatId, bank, iban, bic }
      `CREATE TABLE portal.letterhead (
         one boolean PRIMARY KEY DEFAULT true CHECK (one),
         data jsonb NOT NULL,
         updated_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         updated_at timestamptz NOT NULL DEFAULT now()
       )`,
      // Letters we write. letterhead: as it was when the letter was last saved, so an old letter never changes by itself.
      `CREATE TABLE portal.letters (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         client_id uuid REFERENCES portal.clients (id) ON DELETE SET NULL,
         language text NOT NULL CHECK (language IN ('de', 'en')),
         recipient text NOT NULL,
         date date NOT NULL,
         reference text,
         subject text NOT NULL,
         body text NOT NULL,
         closing text,
         signer text,
         letterhead jsonb NOT NULL,
         created_by uuid REFERENCES portal.users (id) ON DELETE SET NULL,
         created_at timestamptz NOT NULL DEFAULT now(),
         updated_at timestamptz NOT NULL DEFAULT now()
       )`,
      'CREATE INDEX letters_date ON portal.letters (date DESC, created_at DESC)',
    ],
  },
];
