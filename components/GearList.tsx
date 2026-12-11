import { StyleSheet, Text, View } from 'react-native';

import type { Item } from '../lib/history';

// Standard WoW rarity colors, darkened where needed to read on white.
const QUALITY_COLORS: Record<string, string> = {
  POOR: '#7a7a7a',
  COMMON: '#222',
  UNCOMMON: '#137a00',
  RARE: '#0070dd',
  EPIC: '#a335ee',
  LEGENDARY: '#c26100',
};

export default function GearList({ gear }: { gear: Item[] }) {
  return (
    <>
      {gear.length === 0 ? <Text style={styles.slot}>Nothing equipped.</Text> : null}
      {gear.map((item) => (
        <View key={item.slot} style={styles.item}>
          <Text style={styles.slot}>{item.slot}</Text>
          <Text style={[styles.name, { color: QUALITY_COLORS[item.quality] ?? '#222' }]}>{item.name}</Text>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12 },
  slot: { width: 80, color: '#666' },
  name: { flex: 1 },
});
