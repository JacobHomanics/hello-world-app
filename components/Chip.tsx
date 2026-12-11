import { Pressable, StyleSheet, Text } from 'react-native';

import { color } from '../lib/theme';

export default function Chip({ label, detail, selected, onPress }: { label: string; detail?: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.label}>{label}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', gap: 8, alignItems: 'baseline', borderWidth: 1, borderColor: color.line, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  selected: { borderColor: color.gold, backgroundColor: color.raised },
  pressed: { opacity: 0.7 },
  label: { color: color.text },
  detail: { color: color.muted, fontSize: 12 },
});
