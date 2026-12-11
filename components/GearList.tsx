import { StyleSheet, Text, View } from 'react-native';

import type { Item } from '../lib/history';
import { color, qualityColor } from '../lib/theme';

// Same grouping as the in-game character sheet.
const LEFT = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Shirt', 'Tabard', 'Wrist'];
const WEAPONS = ['Main Hand', 'Off Hand', 'Ranged'];

function Row({ item }: { item: Item }) {
  const tint = qualityColor[item.quality] ?? color.text;
  return (
    <View style={[styles.item, { borderLeftColor: tint }]}>
      <Text style={styles.slot}>{item.slot}</Text>
      <Text style={[styles.name, { color: tint }]}>{item.name}</Text>
    </View>
  );
}

export default function GearList({ gear, columns = false }: { gear: Item[]; columns?: boolean }) {
  if (gear.length === 0) return <Text style={styles.slot}>Nothing equipped.</Text>;

  const order = (slots: string[]) => gear.filter((i) => slots.includes(i.slot)).sort((a, b) => slots.indexOf(a.slot) - slots.indexOf(b.slot));
  const left = order(LEFT);
  const weapons = order(WEAPONS);
  const right = gear.filter((i) => !LEFT.includes(i.slot) && !WEAPONS.includes(i.slot));
  const rows = (items: Item[]) => items.map((item) => <Row key={item.slot} item={item} />);

  if (!columns) return <View style={styles.list}>{rows([...left, ...right, ...weapons])}</View>;

  return (
    <View style={styles.sheet}>
      <View style={styles.column}>{rows(left)}</View>
      <View style={styles.column}>{rows(right)}</View>
      {weapons.length ? <View style={styles.weapons}>{rows(weapons)}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 6 },
  sheet: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  column: { flexGrow: 1, flexBasis: 220, gap: 8 },
  weapons: { width: '100%', gap: 8, marginTop: 8 },
  item: { backgroundColor: color.raised, borderRadius: 6, borderLeftWidth: 3, paddingVertical: 8, paddingHorizontal: 12 },
  slot: { color: color.muted, fontSize: 12 },
  name: { fontSize: 15, marginTop: 2 },
});
