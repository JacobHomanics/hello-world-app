import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import GearHistory from './components/GearHistory';
import GearList from './components/GearList';
import MyCharacters from './components/MyCharacters';
import type { Item } from './lib/history';
import { checkSupabase } from './lib/supabase';
import { classColor, color, serif } from './lib/theme';

type Character = { name: string; race: string; level: number; characterClass: string; gear: Item[] | null };

const label = (ok: boolean | null) => (ok === null ? 'checking...' : ok ? 'connected' : 'not connected');
const dot = (ok: boolean | null) => ({ backgroundColor: ok === null ? color.muted : ok ? color.good : color.danger });

export default function App() {
  const wide = useWindowDimensions().width >= 860;
  const [supabaseOk, setSupabaseOk] = useState<boolean | null>(null);
  const [battleNetOk, setBattleNetOk] = useState<boolean | null>(null);
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [character, setCharacter] = useState<Character | null>(null);
  const [tab, setTab] = useState<'gear' | 'history'>('gear');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const surnameInput = useRef<TextInput>(null);
  const scroller = useRef<ScrollView>(null);
  const layoutY = useRef(0);
  const mainY = useRef(0);

  // On narrow screens the result sits below the search, so bring it into view.
  useEffect(() => {
    if (!wide && (character || error)) {
      scroller.current?.scrollTo({ y: styles.container.paddingTop + layoutY.current + mainY.current - 12, animated: true });
    }
  }, [character, error]);

  useEffect(() => {
    checkSupabase().then(setSupabaseOk);
    fetch('/api/battlenet-status')
      .then((res) => res.json())
      .then((data) => setBattleNetOk(data.ok === true))
      .catch(() => setBattleNetOk(false));
  }, []);

  const ready = name.trim() !== '' && surname.trim() !== '';

  // Typing or pasting a full name into the first box splits it across both.
  function changeName(value: string) {
    const [first, last] = value.trim().split(/\s+/);
    if (!last) return setName(value);
    setName(first);
    setSurname(last);
    surnameInput.current?.focus();
  }

  async function lookUp(first = name, last = surname) {
    if (loading || !first.trim() || !last.trim()) return;
    setLoading(true);
    setError('');
    setCharacter(null);
    try {
      const query = new URLSearchParams({ name: first.trim(), surname: last.trim() }).toString();
      const res = await fetch(`/api/character?${query}`);
      const data = await res.json();
      if (res.ok) setCharacter(data);
      else setError(data.error);
    } catch {
      setError('Lookup failed. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  const [firstName, ...rest] = character?.name.split(' ') ?? [];
  const tint = classColor[character?.characterClass ?? ''] ?? color.gold;

  return (
    <ScrollView ref={scroller} style={styles.page} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.shell}>
        <View>
          <Text accessibilityRole="header" style={styles.title}>WoW Forever Character Lookup</Text>
          <Text style={styles.muted}>Gear and history for any character in the US region</Text>
        </View>

        <View style={[styles.layout, wide && styles.layoutWide]} onLayout={(e) => (layoutY.current = e.nativeEvent.layout.y)}>
          <View style={[styles.sidebar, wide && styles.sidebarWide]}>
            <View style={styles.search}>
              <TextInput
                style={styles.input}
                accessibilityLabel="First name"
                placeholder="First name"
                placeholderTextColor={color.muted}
                value={name}
                onChangeText={changeName}
                onSubmitEditing={() => (surname ? lookUp() : surnameInput.current?.focus())}
                autoCorrect={false}
              />
              <TextInput
                ref={surnameInput}
                style={styles.input}
                accessibilityLabel="Surname"
                placeholder="Surname"
                placeholderTextColor={color.muted}
                value={surname}
                onChangeText={setSurname}
                onSubmitEditing={() => lookUp()}
                autoCorrect={false}
              />
              <Pressable
                accessibilityRole="button"
                disabled={!ready || loading}
                style={[styles.button, (!ready || loading) && styles.buttonOff]}
                onPress={() => lookUp()}
              >
                <Text style={styles.buttonText}>{loading ? 'Looking up...' : 'Look up'}</Text>
              </Pressable>
            </View>

            <MyCharacters
              selected={character?.name}
              onSelect={(first, last) => {
                setName(first);
                setSurname(last);
                lookUp(first, last);
              }}
            />
          </View>

          <View style={[styles.main, wide && styles.mainWide]} onLayout={(e) => (mainY.current = e.nativeEvent.layout.y)}>
            {loading ? (
              <View style={styles.empty}>
                <ActivityIndicator color={color.gold} />
              </View>
            ) : character ? (
              <View style={styles.sheet}>
                <View style={[styles.plate, { borderTopColor: tint }]}>
                  <View style={styles.identity}>
                    <Text style={[styles.name, { color: tint }]}>{character.name}</Text>
                    <Text style={styles.summary}>{character.race} {character.characterClass}</Text>
                  </View>
                  <View style={[styles.level, { borderColor: tint }]}>
                    <Text style={styles.levelNumber}>{character.level}</Text>
                    <Text style={styles.levelLabel}>Level</Text>
                  </View>
                </View>

                <View style={styles.tabs} accessibilityRole="tablist">
                  {(['gear', 'history'] as const).map((key) => (
                    <Pressable
                      key={key}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: tab === key }}
                      style={[styles.tab, tab === key && styles.tabOn]}
                      onPress={() => setTab(key)}
                    >
                      <Text style={tab === key ? styles.tabTextOn : styles.tabText}>{key === 'gear' ? 'Gear' : 'History'}</Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.body}>
                  {tab === 'history' ? (
                    <GearHistory key={character.name} name={firstName} surname={rest.join(' ')} />
                  ) : character.gear ? (
                    <GearList gear={character.gear} columns />
                  ) : (
                    <Text style={styles.muted}>Gear is unavailable right now. Try looking up again.</Text>
                  )}
                </View>
              </View>
            ) : (
              <View style={styles.empty}>
                {error ? (
                  <>
                    <Text style={styles.error}>{error}</Text>
                    <Text style={styles.muted}>Check the spelling of both names, then look up again.</Text>
                  </>
                ) : (
                  <Text style={styles.muted}>Search a name or pick a character to see their gear.</Text>
                )}
              </View>
            )}
          </View>
        </View>

        <View style={styles.statuses}>
          {([['Supabase', supabaseOk], ['Battle.net', battleNetOk]] as const).map(([service, ok]) => (
            <View key={service} style={styles.status}>
              <View style={[styles.dot, dot(ok)]} />
              <Text style={styles.statusText}>{service}: {label(ok)}</Text>
            </View>
          ))}
        </View>
      </View>
      <StatusBar style="light" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.night },
  container: { flexGrow: 1, alignItems: 'center', padding: 20, paddingTop: 40 },
  shell: { width: '100%', maxWidth: 960, gap: 24 },
  title: { color: color.gold, fontFamily: serif, fontSize: 30, fontWeight: '700' },
  muted: { color: color.muted, marginTop: 4 },
  layout: { gap: 24 },
  layoutWide: { flexDirection: 'row', alignItems: 'flex-start' },
  sidebar: { gap: 24 },
  sidebarWide: { width: 300 },
  search: { gap: 10 },
  input: { color: color.text, backgroundColor: color.panel, borderWidth: 1, borderColor: color.line, borderRadius: 8, padding: 12, fontSize: 16 },
  button: { backgroundColor: color.gold, borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonOff: { opacity: 0.45 },
  buttonText: { color: color.night, fontWeight: '700' },
  main: {},
  mainWide: { flex: 1 },
  empty: { minHeight: 220, alignItems: 'center', justifyContent: 'center', padding: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: color.line, borderRadius: 12 },
  error: { color: color.danger, fontSize: 16, textAlign: 'center' },
  sheet: { backgroundColor: color.panel, borderRadius: 12, overflow: 'hidden' },
  plate: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderTopWidth: 4 },
  identity: { flex: 1 },
  name: { fontFamily: serif, fontSize: 28, fontWeight: '700' },
  summary: { color: color.text, marginTop: 4, fontSize: 16 },
  level: { width: 68, height: 68, borderRadius: 34, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  levelNumber: { color: color.text, fontFamily: serif, fontSize: 24, fontWeight: '700' },
  levelLabel: { color: color.muted, fontSize: 11 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: color.line, paddingHorizontal: 12 },
  tab: { paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: color.gold },
  tabText: { color: color.muted },
  tabTextOn: { color: color.text, fontWeight: '600' },
  body: { padding: 16 },
  statuses: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginTop: 8 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusText: { color: color.muted, fontSize: 13 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
