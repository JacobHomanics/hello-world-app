import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { describeChanges, type Snapshot } from '../lib/history';
import { supabase } from '../lib/supabase';
import GearList from './GearList';

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// Row level security returns rows only for the signed-in player's own characters.
export default function GearHistory({ name, surname }: { name: string; surname: string }) {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [tab, setTab] = useState<'changes' | 'snapshots'>('changes');
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setSnapshots([]);
    setOpenId(null);
    async function load() {
      const { data } = await supabase
        .from('character_snapshots')
        .select('id, level, gear, taken_at')
        .eq('name', name)
        .eq('surname', surname)
        .order('taken_at', { ascending: false })
        .limit(200);
      if (active && data) setSnapshots(data);
    }
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [name, surname]);

  const changes = describeChanges(snapshots);

  return (
    <View style={styles.box}>
      <Text style={styles.title}>History (last 30 days)</Text>
      {snapshots.length === 0 ? (
        <Text style={styles.muted}>No history yet. Sign in to track your own characters.</Text>
      ) : (
        <>
          <View style={styles.tabs}>
            {(['changes', 'snapshots'] as const).map((key) => (
              <Pressable key={key} onPress={() => setTab(key)}>
                <Text style={tab === key ? styles.activeTab : styles.tab}>
                  {key === 'changes' ? 'Changes' : 'Snapshots'}
                </Text>
              </Pressable>
            ))}
          </View>

          {tab === 'changes' ? (
            <>
              {changes.length === 0 ? <Text style={styles.muted}>No changes since tracking started.</Text> : null}
              {changes.map((change, i) => (
                <View key={`${change.snapshotId}-${i}`}>
                  <Text style={styles.muted}>{when(change.takenAt)}</Text>
                  <Text>{change.text}</Text>
                </View>
              ))}
            </>
          ) : (
            snapshots.map((snapshot) => (
              <View key={snapshot.id} style={styles.snapshot}>
                <Pressable onPress={() => setOpenId(openId === snapshot.id ? null : snapshot.id)}>
                  <Text style={styles.link}>
                    {when(snapshot.taken_at)}, level {snapshot.level}
                  </Text>
                </Pressable>
                {openId === snapshot.id ? <GearList gear={snapshot.gear} /> : null}
              </View>
            ))
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 12, gap: 8 },
  title: { fontWeight: '600' },
  muted: { color: '#666' },
  tabs: { flexDirection: 'row', gap: 16 },
  tab: { color: '#0070dd' },
  activeTab: { fontWeight: '600', textDecorationLine: 'underline' },
  snapshot: { gap: 4 },
  link: { color: '#0070dd' },
});
