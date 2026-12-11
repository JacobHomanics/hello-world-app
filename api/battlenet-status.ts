import { getToken } from '../server/blizzard';

export async function GET() {
  try {
    await getToken();
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ ok: false, error: (error as Error).message });
  }
}
