import { createClient } from 'npm:@supabase/supabase-js@2';

const CLIENT_ID = '6a003a0f68524696be31ac93a17c8383'; // public identifier
const API = 'https://us.api.blizzard.com/profile/wow/character';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

type Item = { slot: string; name: string; quality: string };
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
  // Never record a partial result, or it would look like gear was removed.
  if (!profileRes.ok || !gearRes.ok) return 'skipped';

  const level: number = (await profileRes.json()).level;
  const gear: Item[] = ((await gearRes.json()).equipped_items ?? []).map((item: any) => ({
    slot: item.slot?.name ?? 'Unknown',
    name: item.name ?? 'Unknown item',
    quality: item.quality?.type ?? 'COMMON',
  }));

  const { data: last, error } = await db
    .from('character_snapshots')
    .select('id, level, gear')
    .eq('name', name)
    .eq('surname', surname)
    .order('taken_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;

  if (last && signature(last.level, last.gear) === signature(level, gear)) {
    await db.from('character_snapshots').update({ checked_at: new Date().toISOString() }).eq('id', last.id);
    return 'unchanged';
  }
  const { error: insertError } = await db.from('character_snapshots').insert({ name, surname, level, gear });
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
    const unique = new Map<string, { name: string; surname: string }>();
    for (const row of lists ?? []) {
      for (const c of row.characters) unique.set(`${c.name}-${c.surname}`, c);
    }

    const token = await getToken();
    const results: Record<string, number> = {};
    const queue = [...unique.values()];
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
