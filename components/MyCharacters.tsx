import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { supabase } from '../lib/supabase';
import { color } from '../lib/theme';
import Chip from './Chip';

type Entry = { name: string; surname: string; level: number };

// Shown to visitors who are not signed in.
const EXAMPLES = [
  { name: 'Jake', surname: 'Hotmanics' },
  { name: 'Dot', surname: 'Featherfang' },
  { name: 'Tyr', surname: 'Thunder' },
  { name: 'Gors', surname: 'Swifthoof' },
  { name: 'Korrasor', surname: 'Ra' },
];

type Props = { selected?: string; onSelect: (name: string, surname: string) => void };

export default function MyCharacters({ selected, onSelect }: Props) {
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
  const canSignIn = Platform.OS === 'web';

  const chip = (c: { name: string; surname: string; level?: number }) => {
    const full = `${c.name} ${c.surname}`;
    return (
      <Chip
        key={full}
        label={full}
        detail={c.level ? String(c.level) : undefined}
        selected={selected?.toLowerCase() === full.toLowerCase()}
        onPress={() => onSelect(c.name, c.surname)}
      />
    );
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{session ? 'My characters' : 'Try one of these'}</Text>
      <View style={styles.chips}>{(session ? characters : EXAMPLES).map(chip)}</View>
      {message ? <Text style={styles.muted}>{message}</Text> : null}
      {session ? (
        <Pressable accessibilityRole="button" onPress={() => supabase.auth.signOut()}>
          <Text style={styles.link}>Sign out</Text>
        </Pressable>
      ) : canSignIn ? (
        <>
          <Pressable accessibilityRole="button" style={styles.button} onPress={signIn}>
            <Text style={styles.buttonText}>Sign in with Battle.net</Text>
          </Pressable>
          <Text style={styles.muted}>Sign in to list your own characters.</Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  title: { color: color.text, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  muted: { color: color.muted, fontSize: 13 },
  link: { color: color.gold },
  button: { backgroundColor: '#0e6fd6', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
