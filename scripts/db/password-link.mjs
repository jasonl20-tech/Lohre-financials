// Creates a one-time link with which someone of the team chooses a new password, for the case that
// nobody can sign in to the admin area any more.
// Usage: node scripts/db/password-link.mjs <email> [address of the admin area]
import { createLink } from '../../functions/_app/auth.js';
import { connect } from './connect.mjs';

const [email, address = 'https://admin.lohregroup.com'] = process.argv.slice(2);
const db = connect();
const person = email && await db.one(`SELECT id, password_set_at FROM portal.users WHERE email = $1 AND role = 'staff' AND status = 'active'`, [email]);
if (!person) {
  console.error('No active member of the team with this email address.');
  process.exit(1);
}
const token = await createLink(db, { purpose: person.password_set_at ? 'reset' : 'invite', userId: person.id, createdBy: null });
console.log(`${address.replace(/\/+$/, '')}/invite/?token=${token}`);
console.log('The link works once and for 7 days.');
