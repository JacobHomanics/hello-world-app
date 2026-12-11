import { createClient } from 'npm:@supabase/supabase-js@2';
import { basic, detailed, type Item } from './items.ts';

const CLIENT_ID = '6a003a0f68524696be31ac93a17c8383'; // public identifier
const MAX_TRACKED = 200; // two requests each per minute; Blizzard allows 36,000 an hour
const API = 'https://us.api.blizzard.com/profile/wow/character';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const signature = (level: number, gear: Item[]) =>
  JSON.stringify([level, gear.map((i) => `${i.slot}|${i.name}|${i.quality}`).sort()]);

async function getToken() {
  const secret = Deno.env.get('BLIZZARD_CLIENT_SECRET');
  if (!secret) throw new Error('BLIZZARD_CLIENT_SECRET is not set');
  const res = await fetch('https://oauth.battle.net/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${CLIENT_ID}:${secret}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error(`Battle.net rejected the credentials (${res.status})`);
  return (await res.json()).access_token as string;
}

async function snapshot(token: string, name: string, surname: string) {
  const slug = encodeURIComponent(`${name}-${surname}`.toLowerCase());
  const get = (path: string) =>
    fetch(`${API}/${slug}${path}?namespace=profile-forever-us&locale=en_US`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  const [profileRes, gearRes] = await Promise.all([get(''), get('/equipment')]);
  if (profileRes.status === 404) {
    await db.from('tracked_characters').delete().ilike('name', name).ilike('surname', surname);
  }
  // Never record a partial result, or it would look like gear was removed.
  if (!profileRes.ok || !gearRes.ok) return 'skipped';

  const level: number = (await profileRes.json()).level;
  const raw: any[] = (await gearRes.json()).equipped_items ?? [];
  const gear: Item[] = raw.map(basic);

  const { data: last, error } = await db
    .from('character_snapshots')
    .select('id, level, gear')
    .eq('sample', false)
    .ilike('name', name)
    .ilike('surname', surname)
    .order('taken_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;

  if (last && signature(last.level, last.gear) === signature(level, gear)) {
    // Older snapshots have no icons or tooltips; fill them in once.
    const missing = last.gear.some((i: Item) => !i.icon);
    await db
      .from('character_snapshots')
      .update({ checked_at: new Date().toISOString(), ...(missing && { gear: await detailed(raw, token) }) })
      .eq('id', last.id);
    return 'unchanged';
  }
  const { error: insertError } = await db.from('character_snapshots').insert({ name, surname, level, gear: await detailed(raw, token) });
  if (insertError) throw insertError;
  return 'saved';
}

Deno.serve(async () => {
  try {
    // Claim this run; extra calls inside 50 seconds do nothing.
    const { data: claim } = await db
      .from('snapshot_runs')
      .update({ ran_at: new Date().toISOString() })
      .lt('ran_at', new Date(Date.now() - 50_000).toISOString())
      .select();
    if (!claim?.length) return Response.json({ skipped: 'ran recently' });

    const { data: lists, error } = await db.from('my_characters').select('characters');
    if (error) throw error;
    const { data: lookedUp, error: trackedError } = await db
      .from('tracked_characters')
      .select('name, surname')
      .order('last_looked_up_at', { ascending: false })
      .limit(MAX_TRACKED);
    if (trackedError) throw trackedError;

    // Signed-in players' characters first, then the most recently looked up.
    const unique = new Map<string, { name: string; surname: string }>();
    for (const c of [...(lists ?? []).flatMap((row) => row.characters), ...(lookedUp ?? [])]) {
      const key = `${c.name}-${c.surname}`.toLowerCase();
      if (!unique.has(key)) unique.set(key, c);
    }

    const token = await getToken();
    const results: Record<string, number> = {};
    const queue = [...unique.values()].slice(0, MAX_TRACKED);
    while (queue.length) {
      const batch = await Promise.allSettled(queue.splice(0, 5).map((c) => snapshot(token, c.name, c.surname)));
      for (const r of batch) {
        const key = r.status === 'fulfilled' ? r.value : 'failed';
        results[key] = (results[key] ?? 0) + 1;
      }
    }
    console.log(JSON.stringify(results));
    return Response.json(results);
  } catch (error) {
    console.error((error as Error).message);
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
