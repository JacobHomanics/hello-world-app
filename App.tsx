import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import MyCharacters from './components/MyCharacters';
import { checkSupabase } from './lib/supabase';

type Item = { slot: string; name: string; quality: string };
type Character = { name: string; race: string; level: number; characterClass: string; gear: Item[] | null };

// Standard WoW rarity colors, darkened where needed to read on white.
const QUALITY_COLORS: Record<string, string> = {
  POOR: '#7a7a7a',
  COMMON: '#222',
  UNCOMMON: '#137a00',
  RARE: '#0070dd',
  EPIC: '#a335ee',
  LEGENDARY: '#c26100',
};

const label = (ok: boolean | null) => (ok === null ? 'checking...' : ok ? 'connected' : 'not connected');

export default function App() {
  const [supabaseOk, setSupabaseOk] = useState<boolean | null>(null);
  const [battleNetOk, setBattleNetOk] = useState<boolean | null>(null);
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [character, setCharacter] = useState<Character | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkSupabase().then(setSupabaseOk);
    fetch('/api/battlenet-status')
      .then((res) => res.json())
      .then((data) => setBattleNetOk(data.ok === true))
      .catch(() => setBattleNetOk(false));
  }, []);

  async function lookUp(first = name, last = surname) {
    if (loading) return;
    setLoading(true);
    setError('');
    setCharacter(null);
    try {
      const query = new URLSearchParams({ name: first, surname: last }).toString();
      const res = await fetch(`/api/character?${query}`);
      const data = await res.json();
      if (res.ok) setCharacter(data);
      else setError(data.error);
    } catch {
      setError('Lookup failed. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container}>
      <Text style={styles.title}>WoW Forever Character Lookup</Text>
      <Text style={styles.muted}>US region</Text>

      <MyCharacters
        onSelect={(first, last) => {
          setName(first);
          setSurname(last);
          lookUp(first, last);
        }}
      />

      <TextInput style={styles.input} placeholder="First name" value={name} onChangeText={setName} autoCorrect={false} />
      <TextInput style={styles.input} placeholder="Surname" value={surname} onChangeText={setSurname} autoCorrect={false} onSubmitEditing={() => lookUp()} />
      <Pressable style={styles.button} onPress={() => lookUp()}>
        <Text style={styles.buttonText}>{loading ? 'Looking up...' : 'Look up'}</Text>
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {character ? (
        <View style={styles.card}>
          <Text style={styles.name}>{character.name}</Text>
          <Text>Race: {character.race}</Text>
          <Text>Level: {character.level}</Text>
          <Text>Class: {character.characterClass}</Text>

          <Text style={styles.gearTitle}>Gear</Text>
          {character.gear === null ? <Text style={styles.muted}>Gear is unavailable.</Text> : null}
          {character.gear?.length === 0 ? <Text style={styles.muted}>Nothing equipped.</Text> : null}
          {character.gear?.map((item) => (
            <View key={item.slot} style={styles.item}>
              <Text style={styles.slot}>{item.slot}</Text>
              <Text style={[styles.itemName, { color: QUALITY_COLORS[item.quality] ?? '#222' }]}>{item.name}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.statuses}>
        <Text style={styles.muted}>Supabase: {label(supabaseOk)}</Text>
        <Text style={styles.muted}>Battle.net: {label(battleNetOk)}</Text>
      </View>
      <StatusBar style="auto" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 24, fontWeight: '600', textAlign: 'center' },
  muted: { color: '#666', marginTop: 4 },
  input: { width: '100%', maxWidth: 320, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginTop: 12 },
  button: { width: '100%', maxWidth: 320, backgroundColor: '#111', borderRadius: 8, padding: 14, marginTop: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: '#b00020', marginTop: 16 },
  card: { width: '100%', maxWidth: 320, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 16, marginTop: 16, gap: 4 },
  name: { fontSize: 18, fontWeight: '600' },
  gearTitle: { fontWeight: '600', marginTop: 12 },
  item: { flexDirection: 'row', gap: 12 },
  slot: { width: 80, color: '#666' },
  itemName: { flex: 1 },
  statuses: { marginTop: 32, alignItems: 'center' },
});
