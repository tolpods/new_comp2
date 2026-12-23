// Uptime check: GET/POST returns 200 only if the database answers.
import { service, cors } from '../_shared/util.ts';
Deno.serve(async req => {
  const { error } = await service().from('airports').select('code').limit(1);
  return new Response(JSON.stringify({ ok: !error, at: new Date().toISOString() }), { status: error ? 503 : 200, headers: { ...cors(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
});
