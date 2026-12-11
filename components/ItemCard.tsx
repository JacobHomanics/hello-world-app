import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Item } from '../lib/history';
import { color, qualityColor, serif } from '../lib/theme';

const tone = { muted: color.muted, good: '#35e03a', gold: color.gold };

export default function ItemCard({ item }: { item: Item }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        {item.icon ? <Image source={{ uri: item.icon }} style={styles.icon} /> : null}
        <Text style={[styles.name, { color: qualityColor[item.quality] ?? color.text }]}>{item.name}</Text>
      </View>
      {item.lines?.map((line, i) => (
        <View key={i} style={styles.line}>
          <Text style={[styles.text, line.c && { color: tone[line.c] }]}>{line.t}</Text>
          {line.r ? <Text style={styles.right}>{line.r}</Text> : null}
        </View>
      ))}
      {item.id ? (
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`https://www.wowhead.com/forever/item=${item.id}`)}>
          <Text style={styles.link}>View on Wowhead</Text>
        </Pressable>
      ) : (
        <Text style={[styles.text, { color: color.muted }]}>Details are not available for this older entry.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#0b0d14', borderWidth: 1, borderColor: color.line, borderRadius: 8, padding: 14, gap: 3 },
  head: { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 6 },
  icon: { width: 36, height: 36, borderRadius: 4 },
  name: { flex: 1, fontFamily: serif, fontSize: 17, fontWeight: '700' },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  text: { color: color.text, fontSize: 13, flexShrink: 1, whiteSpace: 'pre-wrap' } as object,
  right: { color: color.text, fontSize: 13 },
  link: { color: color.gold, fontWeight: '600', marginTop: 10 },
});
