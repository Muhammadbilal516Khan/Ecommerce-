/**
 * reset-passwords.mjs
 * Sets all staff and customer accounts to known default passwords.
 * Run once: node scripts/reset-passwords.mjs
 *
 * Default passwords assigned:
 *   Admin (ayesha.admin@omnimart.pk):  Admin@1234
 *   Workers (all):                     Worker@1234
 *   Customer (saad@example.com):       Customer@1234
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dir = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dir, '..', 'data', 'db.json');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

const raw = readFileSync(DB_PATH, { encoding: 'utf8' });
const db = JSON.parse(raw);

// Reset staff passwords
for (const staff of db.staffAccounts || []) {
  const pw = staff.role === 'admin' ? 'Admin@1234' : 'Worker@1234';
  staff.passwordHash = hashPassword(pw);
  console.log(`✓ Staff    ${(staff.email || '').padEnd(40)} → ${pw}`);
}

// Reset customer passwords
for (const cust of db.customers || []) {
  cust.passwordHash = hashPassword('Customer@1234');
  console.log(`✓ Customer ${(cust.email || '').padEnd(38)} → Customer@1234`);
}

// Clear stale sessions (force fresh login for everyone)
db.sessions = [];

writeFileSync(DB_PATH, JSON.stringify(db, null, 2), { encoding: 'utf8' });
console.log('\n✓ Passwords reset and sessions cleared.');
