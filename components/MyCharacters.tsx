import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { supabase } from '../lib/supabase';

type Entry = { name: string; surname: string; level: number };

// Shown to visitors who are not signed in.
const EXAMPLES = [
  { name: 'Jake', surname: 'Hotmanics' },
  { name: 'Dot', surname: 'Featherfang' },
  { name: 'Tyr', surname: 'Thunder' },
  { name: 'Gors', surname: 'Swifthoof' },
];

export default function MyCharacters({ onSelect }: { onSelect: (name: string, surname: string) => void }) {
  const [session, setSession] = useState<Session | null>(null);
  const [characters, setCharacters] = useState<Entry[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const battleNetToken = session?.provider_token;

  useEffect(() => {
    if (!userId) {
      setCharacters([]);
      return;
    }
    load();

    async function load() {
      setMessage('Loading your characters...');
      // Right after sign-in there is a Battle.net token: fetch a fresh list and save it.
      if (battleNetToken) {
        const res = await fetch('/api/my-characters', { headers: { Authorization: `Bearer ${battleNetToken}` } });
        if (res.ok) {
          const { characters: fresh } = await res.json();
          setCharacters(fresh);
          const { error } = await supabase
            .from('my_characters')
            .upsert({ user_id: userId, characters: fresh, fetched_at: new Date().toISOString() });
          setMessage(error ? 'Could not save your list.' : fresh.length ? '' : 'No Forever characters found.');
          return;
        }
      }
      // Otherwise use the saved copy.
      const { data } = await supabase.from('my_characters').select('characters').maybeSingle();
      setCharacters(data?.characters ?? []);
      setMessage(data ? '' : 'Sign out and back in to load your characters.');
    }
  }, [userId, battleNetToken]);

  async function signIn() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'custom:battlenet-oauth',
      options: {
        scopes: 'openid wow.profile',
        redirectTo: Platform.OS === 'web' ? window.location.origin : undefined,
      },
    });
    if (error) setMessage(error.message);
  }

  // Native sign-in needs a deep link, which is not set up yet.
  if (Platform.OS !== 'web') return null;

  return (
    <View style={styles.box}>
      {session ? (
        <>
          <Text style={styles.title}>My characters</Text>
          {characters.map((c) => (
            <Pressable key={`${c.name}-${c.surname}`} style={styles.row} onPress={() => onSelect(c.name, c.surname)}>
              <Text>
                {c.name} {c.surname}
              </Text>
              <Text style={styles.muted}>Level {c.level}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => supabase.auth.signOut()}>
            <Text style={styles.link}>Sign out</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Pressable style={styles.button} onPress={signIn}>
            <Text style={styles.buttonText}>Sign in with Battle.net</Text>
          </Pressable>
          <Text style={styles.muted}>Or try an example:</Text>
          {EXAMPLES.map((c) => (
            <Pressable key={`${c.name}-${c.surname}`} style={styles.row} onPress={() => onSelect(c.name, c.surname)}>
              <Text>
                {c.name} {c.surname}
              </Text>
            </Pressable>
          ))}
        </>
      )}
      {message ? <Text style={styles.muted}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', maxWidth: 320, marginTop: 16, gap: 8 },
  title: { fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12 },
  muted: { color: '#666' },
  link: { color: '#0070dd' },
  button: { backgroundColor: '#0070dd', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
});
