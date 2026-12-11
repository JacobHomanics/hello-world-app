# hello-world-app

Expo (web, iOS, Android) with Supabase, deployed on Vercel.

```
cp .env.example .env.local   # fill in from Supabase
npm install
npm start
```

Live: https://hello-world-app-rust-two.vercel.app (pushes to `main` deploy automatically)

The app includes a WoW Forever character lookup (US). The `/api` functions need `BLIZZARD_CLIENT_ID` and `BLIZZARD_CLIENT_SECRET`; use `vercel dev` to run them locally.

Sign-in uses a Supabase custom provider named `custom:battlenet-oauth` (OAuth2 type, because Supabase cannot read Battle.net's OIDC signing keys) (web only). Database changes are in `supabase/migrations`.

Items: `supabase/functions/snapshot-gear/items.ts` builds icons and tooltips for both the app and the job. History rows with `sample = true` are invented demo data.

Gear history: the `snapshot-gear` Edge Function runs every minute and saves a snapshot only when level or gear changes. It tracks every looked-up character (and signed-in players' lists), up to 200; no sign-in needed. It needs the `BLIZZARD_CLIENT_SECRET` function secret.
