#!/usr/bin/env node
/**
 * Create (or reset) an admin login with email + password and give it a team role.
 *
 *   NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… \
 *     node scripts/create_admin.mjs owner@example.com "Full Name" [owner|staff|delivery]
 *
 * The password is asked for on the terminal (not passed as an argument, so it stays out of shell history).
 * Run it once for Satish (owner); he can then add staff from Admin → Team & settings.
 * Uses the service-role key, so run it only on a trusted machine. Sign in at /admin/login.
 */
import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

const [email, name = "", role = "owner"] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) exit("Usage: node scripts/create_admin.mjs <email> [name] [owner|staff|delivery]");
if (!["owner", "staff", "delivery"].includes(role)) exit("Role must be owner, staff or delivery.");
if (!url || !key) exit("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (production values for the live store).");

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = process.env.ADMIN_PASSWORD || (await rl.question("Password (min 8 characters): "));
rl.close();
if (password.length < 8) exit("Password must be at least 8 characters.");

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let id;
const { data: made, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
if (made?.user) id = made.user.id;
else if (error && /already|exists|registered/i.test(error.message)) {
  // Existing account: find it and set the new password.
  for (let page = 1; !id; page++) {
    const { data, error: e } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (e) exit(e.message);
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u) id = u.id;
    if (data.users.length < 200) break;
  }
  if (!id) exit("That email exists but couldn't be found. Check the Supabase dashboard.");
  const { error: e } = await db.auth.admin.updateUserById(id, { password, email_confirm: true });
  if (e) exit(e.message);
} else exit(error?.message ?? "Couldn't create the user.");

const patch = { role, ...(name ? { full_name: name } : {}) };
const { error: pe } = await db.from("profiles").upsert({ id, ...patch }, { onConflict: "id" });
if (pe) exit(pe.message);
console.log(`Done: ${email} is ${role}. Sign in at ${process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.indyug.in"}/admin/login`);

function exit(m) {
  console.error(m);
  process.exit(1);
}
