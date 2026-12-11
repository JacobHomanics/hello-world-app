import { getToken, REGION } from '../server/blizzard';

const NAME = /^\p{L}{2,24}$/u;

// Starts gear history for this character. A failure here must not break the lookup.
async function track(name: string, surname: string) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/track_character`, {
      method: 'POST',
      headers: { apikey: key!, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_name: name, p_surname: surname }),
    });
    if (!res.ok) console.error(`Tracking failed (${res.status})`);
  } catch (error) {
    console.error('Tracking failed', (error as Error).message);
  }
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const name = (params.get('name') ?? '').trim().toLowerCase();
  const surname = (params.get('surname') ?? '').trim().toLowerCase();
  if (!NAME.test(name) || !NAME.test(surname)) {
    return fail(400, 'Enter a first name and surname (letters only).');
  }

  try {
    const token = await getToken();
    const slug = encodeURIComponent(`${name}-${surname}`);
    const get = (path: string) =>
      fetch(
        `https://${REGION}.api.blizzard.com/profile/wow/character/${slug}${path}?namespace=profile-forever-${REGION}&locale=en_US`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
    const [res, gearRes] = await Promise.all([get(''), get('/equipment')]);
    if (res.status === 404) return fail(404, 'Character not found.');
    if (!res.ok) return fail(502, `Battle.net returned an error (${res.status}).`);

    // TEMPORARY: inspect the shape of Blizzard's item data.
    if (new URL(request.url).searchParams.get('raw') === '1') {
      const equipment = await gearRes.json();
      const first = equipment.equipped_items?.[0];
      const media = await fetch(first.media.key.href, { headers: { Authorization: `Bearer ${token}` } });
      return Response.json({ items: equipment.equipped_items, mediaStatus: media.status, media: await media.json() });
    }

    const c = await res.json();
    await track(name, surname);
    // A failed gear request should not hide the character.
    const gear = gearRes.ok
      ? ((await gearRes.json()).equipped_items ?? []).map((item: any) => ({
          slot: item.slot?.name ?? 'Unknown',
          name: item.name ?? 'Unknown item',
          quality: item.quality?.type ?? 'COMMON',
        }))
      : null;

    return Response.json({
      gear,
      name: [c.name, c.surname].filter(Boolean).join(' '),
      race: c.race?.name ?? 'Unknown',
      level: c.level,
      characterClass: c.character_class?.name ?? 'Unknown',
    });
  } catch (error) {
    return fail(502, (error as Error).message);
  }
}
