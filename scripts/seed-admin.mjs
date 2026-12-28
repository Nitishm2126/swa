/**
 * Secure one-time initial ADMIN provisioner for Skill Wings Academy.
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   ADMIN_USERNAME=abinaya ADMIN_PASSWORD='...' ADMIN_FULL_NAME='Abinaya' \
 *   node scripts/seed-admin.mjs
 *
 * Never hardcode credentials in source control.
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const username = (process.env.ADMIN_USERNAME || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
const fullName = (process.env.ADMIN_FULL_NAME || 'Skill Wings Admin').trim();
const email = (process.env.ADMIN_EMAIL || `${username}@accounts.skillwings.local`).trim();

if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}
if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
  console.error('ADMIN_USERNAME must match ^[a-z0-9._-]{3,32}$.');
  process.exit(1);
}
if (password.length < 10) {
  console.error('ADMIN_PASSWORD must be at least 10 characters.');
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: created, error: authErr } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { username, full_name: fullName, role: 'ADMIN' },
});

if (authErr || !created.user) {
  console.error('Failed to create auth user:', authErr?.message || 'Unknown error');
  process.exit(1);
}

const { error: profileErr } = await admin.from('profiles').insert({
  id: created.user.id,
  username,
  full_name: fullName,
  role: 'ADMIN',
  status: 'ACTIVE',
  email: process.env.ADMIN_EMAIL || null,
  must_change_password: false,
});

if (profileErr) {
  console.error('Created auth user but failed to insert profile:', profileErr.message);
  process.exit(1);
}

console.log(`Initial ADMIN provisioned successfully: @${username} (${created.user.id})`);
