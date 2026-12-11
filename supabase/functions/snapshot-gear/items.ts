// Turns Blizzard's equipment data into what the app displays.
// Used by this function and by /api/character, so it must not import anything.

export type Line = { t: string; r?: string; c?: 'muted' | 'good' | 'gold' };
export type Item = {
  slot: string;
  name: string;
  quality: string;
  id?: number;
  icon?: string;
  type?: string;
  lines?: Line[];
};

const cache = new Map<number, { icon?: string; level?: number }>();

// Icon and item level are not in the equipment data. They never change, so cache them.
async function extra(raw: any, token: string) {
  const id: number = raw.item?.id;
  const known = cache.get(id);
  if (known) return known;

  const get = async (url?: string) => {
    if (!url) return null;
    try {
      let res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 429) {
        await new Promise((done) => setTimeout(done, 1100));
        res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      }
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  };
  const [media, data] = await Promise.all([
    get(raw.media?.key?.href),
    get(raw.item?.key?.href && `${raw.item.key.href}&locale=en_US`),
  ]);
  const result = { icon: media?.assets?.find((a: any) => a.key === 'icon')?.value, level: data?.level };
  if (result.icon && result.level) cache.set(id, result);
  return result;
}

function tooltip(raw: any, level?: number): Line[] {
  const lines: Line[] = [];
  const add = (t?: unknown, c?: Line['c'], r?: string) => {
    if (typeof t === 'string' && t) lines.push({ t, c, r });
  };

  if (level) add(`Item Level ${level}`, 'gold');
  add(raw.binding?.name);
  add(raw.unique_equipped);
  add(raw.limit_category);
  add(raw.inventory_type?.name, undefined, raw.is_subclass_hidden ? undefined : raw.item_subclass?.name);
  add(raw.weapon?.damage?.display_string, undefined, raw.weapon?.attack_speed?.display_string);
  add(raw.weapon?.dps?.display_string);
  add(raw.armor?.display?.display_string);
  add(raw.shield_block?.display?.display_string);
  for (const s of raw.stats ?? []) if (!s.is_equip_bonus) add(s.display?.display_string);
  for (const e of raw.enchantments ?? []) add(e.display_string, 'good');
  add(raw.durability?.display_string);
  for (const r of Object.values<any>(raw.requirements ?? {})) add(r?.display_string);
  for (const s of raw.stats ?? []) if (s.is_equip_bonus) add(`Equip: ${s.display?.display_string}`, 'good');
  for (const s of raw.spells ?? []) add(s.description, 'good');
  if (raw.set) {
    add(raw.set.display_string, 'gold');
    for (const i of raw.set.items ?? []) add(`  ${i.item?.name}`, i.is_equipped ? undefined : 'muted');
    for (const e of raw.set.effects ?? []) add(e.display_string, e.is_active ? 'good' : 'muted');
  }
  add(raw.description, 'gold');
  const price = raw.sell_price?.display_strings;
  if (price) add(`Sell price: ${price.gold}g ${price.silver}s ${price.copper}c`, 'muted');
  return lines;
}

export const basic = (raw: any): Item => ({
  slot: raw.slot?.name ?? 'Unknown',
  name: raw.name ?? 'Unknown item',
  quality: raw.quality?.type ?? 'COMMON',
});

// A few items at a time: Blizzard rejects large bursts.
export async function detailed(items: any[], token: string): Promise<Item[]> {
  const result: Item[] = [];
  for (let i = 0; i < items.length; i += 4) {
    const batch = items.slice(i, i + 4).map(async (raw) => {
      const { icon, level } = await extra(raw, token);
      return { ...basic(raw), id: raw.item?.id, icon, type: raw.item_subclass?.name, lines: tooltip(raw, level) };
    });
    result.push(...(await Promise.all(batch)));
  }
  return result;
}
