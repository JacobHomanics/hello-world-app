import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { describeChanges, type Snapshot } from '../lib/history';
import { supabase } from '../lib/supabase';
import { color } from '../lib/theme';
import GearList from './GearList';
import ItemRow from './ItemRow';

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// Every looked-up character is tracked, so history is visible to everyone.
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
        .select('id, level, gear, taken_at, sample')
        .ilike('name', name)
        .ilike('surname', surname)
        .order('taken_at', { ascending: false })
        .limit(200);
      if (active && data) setSnapshots(data);
    }
    load();
    const timer = setInterval(load, 20_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [name, surname]);

  const changes = describeChanges(snapshots);

  return (
    <View style={styles.box}>
      <Text style={styles.muted}>Last 30 days</Text>
      {snapshots.some((s) => s.sample) ? (
        <Text style={styles.muted}>Entries marked Sample are invented to show how history looks.</Text>
      ) : null}
      {snapshots.length === 0 ? (
        <Text style={styles.muted}>Tracking started. The first snapshot appears within a minute or two.</Text>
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
                <View key={`${change.snapshotId}-${i}`} style={styles.change}>
                  <View style={styles.stamp}>
                    <Text style={styles.muted}>{when(change.takenAt)}</Text>
                    {change.sample ? <Text style={styles.sample}>Sample</Text> : null}
                  </View>
                  <Text style={styles.text}>{change.text}</Text>
                  {change.from || change.to ? (
                    <View style={styles.swap}>
                      <View style={styles.side}>
                        {change.from ? <ItemRow item={change.from} label="Before" /> : <Text style={styles.muted}>Empty</Text>}
                      </View>
                      <View style={styles.side}>
                        {change.to ? <ItemRow item={change.to} label="After" /> : <Text style={styles.muted}>Removed</Text>}
                      </View>
                    </View>
                  ) : null}
                </View>
              ))}
            </>
          ) : (
            snapshots.map((snapshot) => (
              <View key={snapshot.id} style={styles.snapshot}>
                <Pressable style={styles.stamp} onPress={() => setOpenId(openId === snapshot.id ? null : snapshot.id)}>
                  <Text style={styles.link}>
                    {when(snapshot.taken_at)}, level {snapshot.level}
                  </Text>
                  {snapshot.sample ? <Text style={styles.sample}>Sample</Text> : null}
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
  box: { gap: 12 },
  text: { color: color.text },
  muted: { color: color.muted },
  tabs: { flexDirection: 'row', gap: 20 },
  tab: { color: color.muted },
  activeTab: { color: color.gold, fontWeight: '600' },
  snapshot: { gap: 8 },
  change: { gap: 6, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.line },
  stamp: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  sample: { color: color.muted, fontSize: 11, borderWidth: 1, borderColor: color.line, borderRadius: 4, paddingHorizontal: 6 },
  swap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  side: { flexGrow: 1, flexBasis: 200 },
  link: { color: color.gold },
});
