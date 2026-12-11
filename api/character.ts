import { getToken, REGION } from '../server/blizzard';

const NAME = /^\p{L}{2,24}$/u;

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
    const res = await fetch(
      `https://${REGION}.api.blizzard.com/profile/wow/character/${slug}?namespace=profile-forever-${REGION}&locale=en_US`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (res.status === 404) return fail(404, 'Character not found.');
    if (!res.ok) return fail(502, `Battle.net returned an error (${res.status}).`);

    const c = await res.json();
    return Response.json({
      name: [c.name, c.surname].filter(Boolean).join(' '),
      race: c.race?.name ?? 'Unknown',
      level: c.level,
      characterClass: c.character_class?.name ?? 'Unknown',
    });
  } catch (error) {
    return fail(502, (error as Error).message);
  }
}
