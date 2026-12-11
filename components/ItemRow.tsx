import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Item } from '../lib/history';
import { color, qualityColor } from '../lib/theme';
import ItemCard from './ItemCard';
import Popup, { type Anchor } from './Popup';

// Hover shows the tooltip; click or tap keeps it open.
export default function ItemRow({ item, label }: { item: Item; label: string }) {
  const row = useRef<View>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [pinned, setPinned] = useState(false);
  const tint = qualityColor[item.quality] ?? color.text;

  const keep = () => clearTimeout(timer.current);
  const open = () => {
    keep();
    row.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  };
  const close = () => {
    keep();
    setPinned(false);
    setAnchor(null);
  };
  // A short delay lets the pointer travel from the row onto the tooltip.
  const leave = () => {
    keep();
    if (!pinned) timer.current = setTimeout(close, 200);
  };

  return (
    <>
      <Pressable
        ref={row}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${item.name}. Show details`}
        style={[styles.item, { borderLeftColor: tint }]}
        onHoverIn={open}
        onHoverOut={leave}
        onPress={() => {
          setPinned(true);
          open();
        }}
      >
        {item.icon ? <Image source={{ uri: item.icon }} style={styles.icon} /> : <View style={styles.icon} />}
        <View style={styles.words}>
          <Text style={styles.label}>{label}</Text>
          <Text style={[styles.name, { color: tint }]}>{item.name}</Text>
        </View>
      </Pressable>
      {anchor ? (
        <Popup anchor={anchor} onClose={close} onEnter={keep} onLeave={leave}>
          <ItemCard item={item} />
        </Popup>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.raised, borderRadius: 6, borderLeftWidth: 3, paddingVertical: 8, paddingHorizontal: 10 },
  icon: { width: 36, height: 36, borderRadius: 4, backgroundColor: color.line },
  words: { flex: 1 },
  label: { color: color.muted, fontSize: 12 },
  name: { fontSize: 15, marginTop: 2 },
});
