// Database protection tests. Runs the real migrations in an in-process Postgres (PGlite) with Supabase-style
// roles and auth.uid()/auth.jwt() stubs. Run: cd tests && npm i && npm test
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'supabase');
const U = { a: '00000000-0000-0000-0000-00000000000a', b: '00000000-0000-0000-0000-00000000000b', owner: '00000000-0000-0000-0000-0000000000a1', staff: '00000000-0000-0000-0000-0000000000a2', cust: '00000000-0000-0000-0000-0000000000c1' };

export async function freshDb() {
  const db = new PGlite({ extensions: { btree_gist } });
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb ->> 'sub','')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
    grant usage on schema public, auth to anon, authenticated;
    grant execute on function auth.uid(), auth.jwt() to anon, authenticated;`);
  for (const f of readdirSync(path.join(root, 'migrations')).sort()) await db.exec(readFileSync(path.join(root, 'migrations', f), 'utf8'));
  await db.exec(readFileSync(path.join(root, 'seed.sql'), 'utf8'));
  return db;
}
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('  FAIL ' + m); } };

// run SQL as a role with JWT claims inside a rolled-back transaction; returns {rows} or {err}
async function as(db, who, sql, params = []) {
  const claims = who ? JSON.stringify(who) : '{}';
  await db.exec('begin');
  try {
    await db.exec(`set local role ${who === 'anon' ? 'anon' : who ? 'authenticated' : 'anon'}`);
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [who === 'anon' ? '{}' : claims]);
    const r = await db.query(sql, params);
    return { rows: r.rows };
  } catch (e) { return { err: e.message, code: e.code }; }
  finally { await db.exec('rollback'); }
}
// same but keeps the changes (to build fixtures); runs as the superuser
const su = (db, sql) => db.exec(sql);
const jwt = (id, aal = 'aal2', email) => ({ sub: id, aal, email });

const db = await freshDb();
await su(db, `
  insert into auth.users values ('${U.a}','a@x.com'),('${U.b}','b@x.com'),('${U.owner}','o@x.com'),('${U.staff}','s@x.com'),('${U.cust}','c@x.com');
  insert into public.admins (user_id,email,name,role) values ('${U.owner}','o@x.com','Owner','owner'),('${U.staff}','s@x.com','Staff','staff');
  insert into public.invites (code,name,email) values ('ABCDEFG','A','a@x.com'),('HJKLMNP','B','b@x.com');
  insert into public.investors (id,user_id,email,name) values ('11111111-1111-1111-1111-11111111111a','${U.a}','a@x.com','Alice'),('11111111-1111-1111-1111-11111111111b','${U.b}','b@x.com','Bob');
  insert into public.ndas (investor_id,version,signer_name,pdf_path,sha256) values ('11111111-1111-1111-1111-11111111111b','v1','Bob','nda/b.pdf','${'0'.repeat(64)}');
  insert into public.choices (investor_id,kind) values ('11111111-1111-1111-1111-11111111111b','opt');
  insert into public.tickets (id,investor_id,name,email) values ('22222222-2222-2222-2222-22222222222b','11111111-1111-1111-1111-11111111111b','Bob','b@x.com');`);
const IA = '11111111-1111-1111-1111-11111111111a', IB = '11111111-1111-1111-1111-11111111111b';

console.log('Structure');
const tables = (await db.query(`select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'`)).rows;
ok(tables.length >= 15 && tables.every(t => t.relrowsecurity), `row-level security is ON for all ${tables.length} public tables`);
const anonGrants = (await db.query(`select table_name, privilege_type from information_schema.role_table_grants where grantee='anon' and table_schema='public'`)).rows;
ok(anonGrants.every(g => g.privilege_type === 'SELECT' && ['airports', 'pods', 'settings'].includes(g.table_name)), 'anon can only SELECT airports, pods, settings');
ok(!(await db.query(`select 1 from pg_policies where schemaname='public' and (qual ilike '%true%' and cmd in ('INSERT','UPDATE','DELETE'))`)).rows.length, 'no write policy is open to everyone');

console.log('Anonymous visitors');
let r = await as(db, 'anon', 'select * from public.waitlist'); ok(r.err, 'anon cannot read the waitlist');
r = await as(db, 'anon', 'select * from public.investors'); ok(r.err, 'anon cannot read investors');
r = await as(db, 'anon', 'select * from public.invites'); ok(r.err, 'anon cannot read invites (codes cannot be listed)');
r = await as(db, 'anon', `insert into public.waitlist (email,name,age_confirmed) values ('x@y.com','X',true)`); ok(r.err, 'anon cannot insert into the waitlist directly');
r = await as(db, 'anon', `select * from public.settings`); ok(r.rows && r.rows.every(s => s.is_public !== false) && r.rows.length === 2, 'anon sees only public settings');
r = await as(db, 'anon', `select public.join_waitlist('Zed','Zed@Example.com',true)`); ok(r.rows, 'anon can join the waitlist through the function');
await su(db, `select public.join_waitlist('Zed','zed@example.com',true)`);
ok((await db.query(`select count(*)::int n from public.waitlist where email='zed@example.com'`)).rows[0].n === 1, 'duplicate address stores one row and gives the same answer (no enumeration)');
r = await as(db, 'anon', `select public.join_waitlist('Z','not-an-email',true)`); ok(/invalid_email/.test(r.err), 'bad email refused');
r = await as(db, 'anon', `select public.join_waitlist('Z','z2@example.com',false)`); ok(/age_required/.test(r.err), '18+ confirmation required');
r = await as(db, 'anon', `select public.send_contact('Z','z@example.com',repeat('x',4001))`); ok(/invalid_message/.test(r.err), 'oversized message refused');
await su(db, `delete from public.rate_limits`);
let limited = 0; for (let i = 0; i < 12; i++) { const x = await db.query(`select set_config('request.headers','{"x-forwarded-for":"9.9.9.9"}',false)`); try { await db.query(`select public.join_waitlist('R','r${i}@example.com',true)`); } catch (e) { if (/rate_limited/.test(e.message)) limited++; } }
ok(limited >= 2, `rate limit triggers (${limited} of 12 rapid sign-ups refused)`);
await db.query(`select set_config('request.headers','',false)`);

console.log('Investor isolation (IDOR)');
r = await as(db, jwt(U.a, 'aal1'), 'select id from public.investors'); ok(r.rows.length === 1 && r.rows[0].id === IA, 'investor A sees only their own record');
r = await as(db, jwt(U.a, 'aal1'), `select * from public.ndas where investor_id='${IB}'`); ok(r.rows.length === 0, "A cannot read B's NDA");
r = await as(db, jwt(U.a, 'aal1'), `select * from public.choices where investor_id='${IB}'`); ok(r.rows.length === 0, "A cannot read B's choices");
r = await as(db, jwt(U.a, 'aal1'), `select * from public.tickets where id='22222222-2222-2222-2222-22222222222b'`); ok(r.rows.length === 0, "A cannot read B's ticket");
r = await as(db, jwt(U.a, 'aal1'), `insert into public.choices (investor_id,kind) values ('${IB}','opt')`); ok(r.err, 'A cannot write a choice for B');
r = await as(db, jwt(U.a, 'aal1'), `insert into public.choices (investor_id,kind) values ('${IA}','opt') returning id`); ok(r.rows?.length === 1, 'A can write their own choice');
r = await as(db, jwt(U.a, 'aal1'), `update public.investors set name='Mallory' where id='${IB}' returning id`); ok(!r.rows?.length, "A cannot edit B's profile");
r = await as(db, jwt(U.a, 'aal1'), `update public.investors set status='safe_signed' where id='${IA}'`); ok(r.err, 'A cannot change their own status');
r = await as(db, jwt(U.a, 'aal1'), `insert into public.ndas (investor_id,version,signer_name,pdf_path,sha256) values ('${IA}','v2','A','x','${'1'.repeat(64)}')`); ok(r.err, 'A cannot forge an NDA row (server only)');
r = await as(db, jwt(U.a, 'aal1'), `insert into public.safes (investor_id,stage,amount,version,accredited,pdf_path,sha256) values ('${IA}','s',1,'v','t','x','${'1'.repeat(64)}')`); ok(r.err, 'A cannot forge a SAFE row (server only)');
for (const t of ['invites', 'admins', 'audit_log', 'waitlist', 'contact_messages', 'events']) { r = await as(db, jwt(U.a, 'aal1'), `select * from public.${t}`); ok(r.err || r.rows.length === 0, `investor cannot read ${t}`); }

console.log('Admins');
r = await as(db, jwt(U.owner, 'aal1'), 'select * from public.investors'); ok(r.rows.length === 0, 'owner WITHOUT two-factor sees nothing');
r = await as(db, jwt(U.owner, 'aal2'), 'select * from public.investors'); ok(r.rows.length === 2, 'owner with two-factor sees all investors');
r = await as(db, jwt(U.staff, 'aal2'), 'select * from public.invites'); ok(r.rows.length === 2, 'staff admin can read invites');
r = await as(db, jwt(U.staff, 'aal2'), `insert into public.admins (email,name,role) values ('new@x.com','N','owner')`); ok(r.err, 'staff cannot add admins');
r = await as(db, jwt(U.owner, 'aal2'), `insert into public.admins (email,name,role) values ('new@x.com','N','staff') returning id`); ok(r.rows?.length === 1, 'owner can add admins');
r = await as(db, jwt(U.owner, 'aal2'), `insert into public.admins (email,name,role) values ('O@X.com','dup','staff')`); ok(r.err, 'duplicate admin email refused (case-insensitive)');
r = await as(db, jwt(U.staff, 'aal2'), `select public.admin_set_investor_status('${IB}','nda')`); ok(!r.err, 'staff admin can change investor status');
r = await as(db, jwt(U.a, 'aal2'), `select public.admin_set_investor_status('${IB}','nda')`); ok(/forbidden/.test(r.err || ''), 'investor cannot call the admin status function');

console.log('Audit log');
r = await as(db, jwt(U.owner, 'aal2'), `with i as (insert into public.admins (email,name) values ('z@x.com','Z') returning id) select (select count(*) from public.audit_log where action='admins.insert')::int n from i`);
ok(r.rows?.[0]?.n >= 1, 'adding an admin writes an audit entry automatically');
await su(db, `insert into public.audit_log (action) values ('test')`);
r = await as(db, jwt(U.owner, 'aal2'), `update public.audit_log set action='x'`); ok(r.err, 'admin cannot edit the audit log');
r = await as(db, jwt(U.owner, 'aal2'), `delete from public.audit_log`); ok(r.err, 'admin cannot delete audit entries');
try { await db.exec(`delete from public.audit_log`); ok(false, 'superuser delete blocked'); } catch { ok(true, 'even the service role cannot delete audit entries'); }

console.log('Bookings');
const pod = (await db.query(`select id from public.pods limit 1`)).rows[0].id;
const t0 = Math.ceil((Date.now() + 86400000) / 1800000) * 1800000, iso = ms => new Date(ms).toISOString();
r = await as(db, jwt(U.cust, 'aal1'), `select public.request_booking('${pod}','${iso(t0)}','${iso(t0 + 3600000)}')`); ok(/booking_closed/.test(r.err || ''), 'booking requests are refused while the switch is off');
await su(db, `update public.settings set value='true'::jsonb where key='booking_enabled'`);
await su(db, `select set_config('request.jwt.claims','{"sub":"${U.cust}","aal":"aal1"}',false)`);
const bk = await db.query(`select public.request_booking('${pod}','${iso(t0)}','${iso(t0 + 3600000)}') as id`); ok(bk.rows[0].id, 'a customer can request a booking when the switch is on');
for (const [name, s, e, re] of [['overlapping slot is refused', t0 + 1800000, t0 + 5400000, /slot_taken/], ['non-30-minute slot is refused', t0 + 7200000 + 60000, t0 + 9000000, /invalid_slot/], ['end before start is refused', t0 + 9000000, t0 + 7200000, /invalid_slot/]]) {
  try { await db.query(`select public.request_booking('${pod}','${iso(s)}','${iso(e)}')`); ok(false, name); } catch (e2) { ok(re.test(e2.message), name); }
}
await su(db, `select set_config('request.jwt.claims','',false)`);
r = await as(db, jwt(U.a, 'aal1'), 'select * from public.bookings'); ok(r.rows.length === 0, "another user cannot see the customer's booking");
r = await as(db, jwt(U.cust, 'aal1'), `insert into public.bookings (user_id,pod_id,starts_at,ends_at) values ('${U.cust}','${pod}','${iso(t0 + 86400000)}','${iso(t0 + 86400000 + 1800000)}')`); ok(r.err, 'bookings cannot be inserted directly (price/status are server-set)');

console.log('Constraints');
try { await db.exec(`insert into public.investors (user_id,email) values ('${U.cust}','A@X.COM')`); ok(false, 'dup'); } catch { ok(true, 'investor email is unique case-insensitively (database level)'); }
try { await db.exec(`insert into public.invites (code,name,email) values ('ABC1EFG','x','x@x.com')`); ok(false, 'code'); } catch { ok(true, 'invitation code format enforced (no 0/O/1/I)'); }

console.log('Backup and restore (rehearsal)');
const t1 = Date.now(); const dump = await db.dumpDataDir('gzip'); const t2 = Date.now();
const db2 = new PGlite({ loadDataDir: dump, extensions: { btree_gist } }); await db2.waitReady; const t3 = Date.now();
const cnt = async d => (await d.query(`select (select count(*) from public.investors)::int i,(select count(*) from public.ndas)::int n,(select count(*) from public.bookings)::int b,(select count(*) from public.audit_log)::int a`)).rows[0];
const c1 = await cnt(db), c2 = await cnt(db2);
ok(JSON.stringify(c1) === JSON.stringify(c2), `restored copy matches (${JSON.stringify(c2)}); dump ${t2 - t1} ms, restore ${t3 - t2} ms`);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
