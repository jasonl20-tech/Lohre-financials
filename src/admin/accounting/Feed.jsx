// How new bank lines get from QuickBooks to us: rules there put them on an account of their own, "Unposted". Intuit gives
// nobody the list "For review", and its rules do not take the accounts for uncategorised transactions.
import { useState } from 'react';
import { post, useAction } from '../../shared/api.js';
import { Notice } from '../../shared/ui.jsx';
import { ToQuickBooks } from '../work.jsx';
import { useClient } from './parts.jsx';

const NAME = 'Unposted';
export const unpostedIn = (accounts) => accounts.find((account) => !account.inactive && account.name.toLowerCase() === NAME.toLowerCase());

export default function Feed({ accounts, vat, close }) {
  const { path, connection, client } = useClient();
  const [request] = useState(() => crypto.randomUUID());
  const add = useAction(() => post(`${path}/account`, { request, name: NAME, type: 'Other Current Asset' }));
  const there = unpostedIn(accounts);
  return (
    <section className="feed">
      <h2 className="client-part">New bank lines from QuickBooks</h2>
      <p>QuickBooks puts every new bank line on the account {NAME}. All that lies there is listed here to be posted, and leaves it when you post it.</p>
      <ol>
        <li>
          <strong>The account</strong>
          {there ? <span>{NAME} is in the chart of accounts.</span> : client.archived ? <span>{NAME} is missing.</span> : <button className="btn btn-ink" type="button" disabled={add.busy} onClick={() => add.run()}>{add.busy ? 'Adding…' : `Add the account ${NAME}`}</button>}
          {add.error && <Notice>{add.error}</Notice>}
        </li>
        <li>
          <strong>What is in the books already</strong>
          <span>If somebody entered payments by hand before, match them in QuickBooks under For review first. The rules post every line and do not look for doubles.</span>
          <ToQuickBooks connection={connection} path="banking">Open For review</ToQuickBooks>
        </li>
        <li>
          <strong>Two rules</strong>
          <span>In QuickBooks under Rules, add one rule for money out and one for money in, both for all bank accounts. Condition: Amount, Doesn’t equal, 0. Category: {NAME}.{vat && ' VAT: No VAT, the right code comes with the posting.'} Leave Auto-post on.</span>
          <ToQuickBooks connection={connection} path="olbrules">Open the rules</ToQuickBooks>
        </li>
      </ol>
      <button className="btn btn-line" type="button" onClick={close}>Close</button>
    </section>
  );
}
