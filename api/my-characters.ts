import { REGION } from '../server/blizzard';

// Uses the signed-in player's own Battle.net token, not the app's.
export async function GET(request: Request) {
  const authorization = request.headers.get('authorization');
  if (!authorization) return Response.json({ error: 'Not signed in.' }, { status: 401 });

  const res = await fetch(
    `https://${REGION}.api.blizzard.com/profile/user/wow?namespace=profile-forever-${REGION}&locale=en_US`,
    { headers: { Authorization: authorization } },
  );
  if (!res.ok) {
    return Response.json({ error: `Battle.net returned an error (${res.status}).` }, { status: 502 });
  }

  const data = await res.json();
  const characters = (data.wow_accounts ?? [])
    .flatMap((account: any) => account.characters ?? [])
    .map((c: any) => {
      const [name, ...rest] = String(c.name ?? '').split(' ');
      return { name, surname: c.surname ?? rest.join(' '), level: c.level };
    });
  return Response.json({ characters });
}
